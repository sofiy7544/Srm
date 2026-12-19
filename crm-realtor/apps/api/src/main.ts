import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import * as path from 'path';
import * as argon2 from 'argon2';
import { UserRole } from '@prisma/client';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

async function bootstrap() {
  const isProd = process.env.NODE_ENV === 'production';

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
    rawBody: true,
  });

  const config = app.get(ConfigService);
  // PORT is injected by Render/Railway/Fly; API_PORT used locally
  const port = Number(process.env.PORT ?? config.get<number>('API_PORT', 3001));
  const webOrigin = config.get<string>('WEB_ORIGIN');

  // SECURITY: in production we must NOT reflect arbitrary origins while
  // credentials:true (that lets any site make authenticated cross-origin
  // requests for a logged-in user). Require an explicit allow-list.
  if (isProd && !webOrigin) {
    throw new Error(
      'WEB_ORIGIN must be set in production: refusing to start with credentialed CORS that reflects arbitrary origins.',
    );
  }

  // Security headers
  app.use((_req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // CORS с credentials (cookie-аутентификация cross-site). Если WEB_ORIGIN задан —
  // разрешаем только эти источники; если нет — отражаем Origin запроса (нельзя
  // ставить '*' вместе с credentials). credentials всегда true, иначе браузер
  // не сохранит httpOnly-cookie логина и сессия не держится.
  const allowList = webOrigin ? webOrigin.split(',').map((s) => s.trim()) : null;
  app.enableCors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // server-to-server / curl
      if (!allowList || allowList.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.use(cookieParser());

  // Раздача локально загруженных медиа (LocalStorageProvider кладёт файлы в
  // UPLOAD_DIR и строит URL вида <base>/uploads/<key>). Регистрируем ДО
  // глобального префикса 'api', чтобы путь оставался /uploads/*, не /api/uploads.
  const uploadDir = path.resolve(config.get<string>('UPLOAD_DIR', 'uploads'));
  app.use('/uploads', express.static(uploadDir, { maxAge: '7d', fallthrough: false }));

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Catch-all exception filter — never leaks internal details in production,
  // maps Prisma errors to sensible HTTP statuses, logs everything server-side.
  app.useGlobalFilters(new AllExceptionsFilter());

  // Бутстрап админа — ТОЛЬКО создание первой учётки, если её ещё нет.
  // SECURITY:
  //  - в production обязателен INITIAL_ADMIN_PASSWORD (иначе fail-fast); нет
  //    вшитого дефолтного пароля admin12345;
  //  - пароль/роль задаются лишь при СОЗДАНИИ. Существующую учётку не трогаем,
  //    чтобы не перезатирать сменённый оператором пароль при каждом рестарте.
  try {
    const prisma = app.get(PrismaService);
    const email = process.env.INITIAL_ADMIN_EMAIL ?? 'admin@crm.local';
    const password = process.env.INITIAL_ADMIN_PASSWORD;
    if (isProd && !password) {
      throw new Error('INITIAL_ADMIN_PASSWORD must be set in production to seed the admin account.');
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing) {
      const passwordHash = await argon2.hash(password ?? 'admin12345'); // fallback только для dev
      await prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName: process.env.INITIAL_ADMIN_NAME ?? 'Admin',
          role: UserRole.ADMIN,
        },
      });
      Logger.warn(`Админ создан: ${email} — смените пароль после первого входа`, 'Bootstrap');
    } else {
      Logger.log(`Админ уже существует: ${email} (пароль/роль не изменяются при старте)`, 'Bootstrap');
    }
  } catch (e) {
    if (isProd) throw e; // в проде отсутствие пароля админа — причина не стартовать
    Logger.error(`Не удалось обеспечить админа: ${(e as Error).message}`, 'Bootstrap');
  }

  // Bind 0.0.0.0 — иначе на Railway/Docker сервер слушает только localhost
  // и внешний healthcheck (/api/health) не достучится → деплой падает.
  await app.listen(port, '0.0.0.0');
  Logger.log(`API ready at http://localhost:${port}/api`, 'Bootstrap');
}

void bootstrap();
