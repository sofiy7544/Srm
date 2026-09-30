import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { Providers } from '@/components/providers';
import './globals.css';
import './themes.css';
/* Шрифты лежат в пакете, а не тянутся с внешнего домена: прод работает без
   выхода в интернет, и сборка не зависит от доступности Google Fonts.
   Inter — основной, Playfair Display — заголовки темы Venza. */
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/cyrillic-400.css';
import '@fontsource/inter/cyrillic-500.css';
import '@fontsource/inter/cyrillic-600.css';
import '@fontsource/inter/cyrillic-700.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-600.css';
import '@fontsource/playfair-display/cyrillic-500.css';
import '@fontsource/playfair-display/cyrillic-600.css';

export const metadata: Metadata = {
  title: 'MaybSrm',
  description: 'Self-hosted CRM для агентств недвижимости',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  // No-flash скрипт: применяем тему до первого рендера React,
  // чтобы не было «вспышки» светлой темы у пользователя с выбранной тёмной.
  // No-flash скрипт: тема применяется до первого рендера React, иначе у
  // пользователя с тёмным оформлением мелькает светлый экран. Семейство и
  // режим хранятся отдельно; старые значения (light/dark/midnight/sepia)
  // переводятся в новую пару здесь же — иначе выбор сбросился бы на ATLAS.
  const themeScript = `
    (function () {
      try {
        var root = document.documentElement;
        var legacy = { light: ['atlas','light'], dark: ['atlas','dark'], midnight: ['atlas','dark'],
                       sepia: ['sepia','light'], system: ['atlas','system'] };
        var themes = ['atlas','sepia','venza'];
        var modes = ['light','dark','system'];
        var storedTheme = localStorage.getItem('crm-theme');
        var storedMode = localStorage.getItem('crm-theme-mode');
        var theme, mode;
        if (themes.indexOf(storedTheme) >= 0) {
          theme = storedTheme;
          mode = modes.indexOf(storedMode) >= 0 ? storedMode : 'light';
        } else if (storedTheme && legacy[storedTheme]) {
          theme = legacy[storedTheme][0];
          mode = legacy[storedTheme][1];
        } else {
          theme = 'atlas';
          mode = 'light';
        }
        var dark = mode === 'dark' ||
          (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        if (dark) root.classList.add('dark'); else root.classList.remove('dark');
        root.setAttribute('data-theme', theme);
        root.setAttribute('data-family', theme === 'sepia' ? 'classic' : theme);
        root.style.colorScheme = dark ? 'dark' : 'light';
      } catch (e) {}
    })();
  `;

  return (
    <html lang={locale} suppressHydrationWarning>
      <head suppressHydrationWarning>
        {/* Theme bootstrap. suppressHydrationWarning here is essential because
            some browser extensions (BIS, Honey, Grammarly, etc.) wipe or inject
            attributes/scripts in <head>/<body> *before* React hydrates. Without
            this, every refresh logs a hydration mismatch for users with those
            extensions. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
