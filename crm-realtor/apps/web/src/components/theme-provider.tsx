'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Тема состоит из двух независимых частей.
 *
 *  - Семейство (`theme`) задаёт характер: ATLAS — плотный сине-графитовый,
 *    «Сепия» — тёплый бумажный, Venza — спокойный зелёный с воздухом.
 *  - Режим (`mode`) отвечает только за светлое или тёмное исполнение.
 *
 * Раньше это был один список, где «Сепия» и «Полночь» стояли в одном ряду со
 * «Светлой» и «Тёмной», поэтому тёмный вариант был лишь у одной темы. Теперь
 * тёмный есть у каждой: `data-theme` держит семейство, класс `.dark` — режим.
 * Палитры живут в `src/app/themes.css`.
 */
export const THEMES = ['atlas', 'sepia', 'venza'] as const;
export type Theme = (typeof THEMES)[number];

export const MODES = ['light', 'dark', 'system'] as const;
export type Mode = (typeof MODES)[number];

/** Что фактически применено к <html>: нужно тостам и системным элементам. */
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  mode: Mode;
  resolvedTheme: ResolvedTheme;
  setTheme: (t: Theme) => void;
  setMode: (m: Mode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_KEY = 'crm-theme';
const MODE_KEY = 'crm-theme-mode';

export const DEFAULT_THEME: Theme = 'atlas';
export const DEFAULT_MODE: Mode = 'light';

/** Старые значения из localStorage: у пользователя уже что-то выбрано, терять нельзя. */
const LEGACY: Readonly<Record<string, { theme: Theme; mode: Mode }>> = {
  light: { theme: 'atlas', mode: 'light' },
  dark: { theme: 'atlas', mode: 'dark' },
  midnight: { theme: 'atlas', mode: 'dark' },
  sepia: { theme: 'sepia', mode: 'light' },
  system: { theme: 'atlas', mode: 'system' },
};

function isTheme(v: unknown): v is Theme {
  return typeof v === 'string' && (THEMES as readonly string[]).includes(v);
}
function isMode(v: unknown): v is Mode {
  return typeof v === 'string' && (MODES as readonly string[]).includes(v);
}

function readStored(): { theme: Theme; mode: Mode } {
  if (typeof window === 'undefined') return { theme: DEFAULT_THEME, mode: DEFAULT_MODE };
  try {
    const rawTheme = window.localStorage.getItem(THEME_KEY);
    const rawMode = window.localStorage.getItem(MODE_KEY);
    if (isTheme(rawTheme)) return { theme: rawTheme, mode: isMode(rawMode) ? rawMode : DEFAULT_MODE };
    if (rawTheme && rawTheme in LEGACY) return LEGACY[rawTheme];
  } catch {
    /* приватный режим: localStorage недоступен */
  }
  return { theme: DEFAULT_THEME, mode: DEFAULT_MODE };
}

function systemPrefersDark(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolve(mode: Mode, sysDark: boolean): ResolvedTheme {
  return mode === 'dark' || (mode === 'system' && sysDark) ? 'dark' : 'light';
}

function apply(theme: Theme, resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.setAttribute('data-theme', theme);
  /* Отдельный атрибут семейства: по нему различаются плотность и типографика. */
  root.setAttribute('data-family', theme === 'sepia' ? 'classic' : theme);
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(DEFAULT_THEME);
  const [mode, setModeState] = useState<Mode>(DEFAULT_MODE);
  const [sysDark, setSysDark] = useState(false);

  // первичная гидрация: до неё значения совпадают с no-flash скриптом в layout
  useEffect(() => {
    const stored = readStored();
    const dark = systemPrefersDark();
    setThemeState(stored.theme);
    setModeState(stored.mode);
    setSysDark(dark);
    apply(stored.theme, resolve(stored.mode, dark));
  }, []);

  // системную настройку слушаем всегда: режим могут переключить на «как в системе»
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    apply(theme, resolve(mode, sysDark));
  }, [theme, mode, sysDark]);

  const setTheme = useCallback((t: Theme) => {
    try {
      window.localStorage.setItem(THEME_KEY, t);
    } catch {
      /* ignore */
    }
    setThemeState(t);
  }, []);

  const setMode = useCallback((m: Mode) => {
    try {
      window.localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
    setModeState(m);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, mode, resolvedTheme: resolve(mode, sysDark), setTheme, setMode }),
    [theme, mode, sysDark, setTheme, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: DEFAULT_THEME,
      mode: DEFAULT_MODE,
      resolvedTheme: 'light',
      setTheme: () => undefined,
      setMode: () => undefined,
    };
  }
  return ctx;
}
