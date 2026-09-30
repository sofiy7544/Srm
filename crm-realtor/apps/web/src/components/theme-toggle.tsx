'use client';

import { useTranslations } from 'next-intl';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MODES, THEMES, useTheme, type Mode, type Theme } from '@/components/theme-provider';

/**
 * Две группы вместо одного списка: сверху характер оформления, снизу светлое
 * или тёмное исполнение. Тёмный режим есть у каждой темы, поэтому выбирать
 * между «Сепией» и «Тёмной» больше не приходится.
 */
const SWATCH: Record<Theme, readonly [string, string, string]> = {
  atlas: ['#121A24', '#F5F7FA', '#235F91'],
  sepia: ['#F2EDE3', '#F9F6F0', '#A6541D'],
  venza: ['#F7F4EC', '#FFFEFB', '#344A39'],
};

const MODE_ICON: Record<Mode, React.ComponentType<{ className?: string }>> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

export function ThemeToggle() {
  const t = useTranslations('theme');
  const { theme, mode, resolvedTheme, setTheme, setMode } = useTheme();
  const ActiveIcon = resolvedTheme === 'dark' ? Moon : theme === 'atlas' ? Sun : Palette;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label={t('title')}>
          <ActiveIcon className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        <DropdownMenuLabel>{t('title')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {THEMES.map((value) => (
          <DropdownMenuItem key={value} onSelect={() => setTheme(value)}>
            <span
              aria-hidden
              className="mr-2 grid h-4 w-4 shrink-0 grid-cols-2 overflow-hidden rounded-[5px] border border-border"
            >
              <span style={{ background: SWATCH[value][0] }} />
              <span style={{ background: SWATCH[value][2] }} />
              <span className="col-span-2" style={{ background: SWATCH[value][1] }} />
            </span>
            <span className="flex-1">{t(value)}</span>
            {theme === value && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('modeTitle')}</DropdownMenuLabel>
        {MODES.map((value) => {
          const Icon = MODE_ICON[value];
          return (
            <DropdownMenuItem key={value} onSelect={() => setMode(value)}>
              <Icon className="mr-2 h-4 w-4 text-muted-foreground" />
              <span className="flex-1">{t(value)}</span>
              {mode === value && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
