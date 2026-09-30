'use client';

/**
 * Themed Sonner Toaster — mounted once at the app shell.
 *
 * Use `import { toast } from 'sonner'` anywhere to fire toasts.
 * For Undo: toast.success('Lead moved', { action: { label: 'Undo', onClick: ... } }).
 */

import { Toaster as SonnerToaster } from 'sonner';
import { useTheme } from '@/components/theme-provider';

export function Toaster() {
  // Режим уже разрешён провайдером в light или dark — Sonner понимает ровно это.
  const sonnerTheme = useTheme().resolvedTheme;
  return (
    <SonnerToaster
      theme={sonnerTheme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        className:
          'rounded-xl border border-border shadow-lift bg-surface text-foreground text-sm tracking-tightish',
        descriptionClassName: 'text-xs text-muted-foreground',
      }}
    />
  );
}
