import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';
import { themeExtend } from './tailwind.theme-extend';

/**
 * Цвета, радиусы, тени и тайминги берутся из CSS-переменных темы
 * (`src/app/themes.css`) через `themeExtend`. Собственных значений здесь
 * остаётся минимум: то, что от темы не зависит (шкала шрифтов, safe-area,
 * размер цели под палец). Захардкоженные hex ушли — иначе тёмные варианты
 * ATLAS, «Сепии» и Venza красились бы одним цветом.
 */
const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1rem' },
    extend: {
      ...themeExtend,

      fontFamily: {
        ...themeExtend.fontFamily,
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },

      colors: {
        ...themeExtend.colors,
        primary: {
          ...themeExtend.colors.primary,
          // Фирменная шкала логотипа: к теме не привязана, остаётся как была.
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
        },
      },

      boxShadow: {
        ...themeExtend.boxShadow,
        glow: 'var(--shadow-glow, 0 0 0 4px hsl(var(--primary) / 0.12))',
        'glow-strong': '0 0 0 6px hsl(var(--primary) / 0.18), 0 8px 24px hsl(var(--primary) / 0.22)',
      },

      animation: {
        ...themeExtend.animation,
        'fade-in': 'fade-in 200ms ease-out',
        'slide-up': 'slide-up 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scale-in 180ms cubic-bezier(0.16, 1, 0.3, 1)',
      },

      // Letter-spacing — семантически: heading→tight2, body→tightish, eyebrow→wider.
      letterSpacing: {
        tightish: '-0.011em', // body / paragraph
        tight2: '-0.02em',    // H1..H3
        eyebrow: '0.06em',    // uppercase labels (вместо tracking-wide)
      },
      // Дополнительные мелкие размеры с осмысленным line-height. Заменяют
      // захардкоженные text-[10px] / text-[11px] которых в проекте было 60+.
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '-0.005em' }], // 11px
        '3xs': ['0.625rem',  { lineHeight: '0.875rem', letterSpacing: '0' }],    // 10px (микро-чипы, бейджи)
      },
      backdropBlur: { xs: '2px' },
      // mobile safe-area-aware bottom padding: bottom-nav + zazor + iOS notch
      // на md+ media-query это утилита всё ещё работает, но компонент <MobileNav>
      // скрыт через md:hidden — лишний паддинг не мешает.
      padding: {
        'mobile-nav': 'max(6rem, calc(env(safe-area-inset-bottom, 0px) + 5.25rem))',
      },
      // safe-area-aware insets для fixed-элементов
      inset: {
        'safe-bottom': 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))',
      },
      minHeight: {
        // WCAG 2.5.5: 44px минимум для touch-targets
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
