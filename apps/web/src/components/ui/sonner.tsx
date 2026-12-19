'use client';

// Changed by the template: the theme of the web, not `next-themes`, which
// the web does not use (docs/web/reference/tema.md).
import { useTheme } from '@/lib/theme/use-theme';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from 'lucide-react';

const Toaster = ({ ...props }: ToasterProps) => {
  const [theme] = useTheme();

  return (
    <Sonner
      theme={theme}
      // Changed by the template: the font of the app, not the system one of
      // the Sonner. Its styles are not in a layer, so they win over the
      // utilities without the `!`.
      className="toaster group font-sans!"
      icons={{
        success: (
          // Changed by the template: the color of the state only on the icon,
          // as in the frame `Toast`.
          <CircleCheckIcon className="size-4 text-success" />
        ),
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      toastOptions={{
        // Changed by the template: the frame `Toast`, 8px between the icon
        // and the text, the text in 14px, weight 500, line of 20px, and the
        // shadow `shadow/floating`. The `!`, as on the `className` above.
        classNames: {
          toast:
            'cn-toast gap-2! text-sm! shadow-[0_2px_6px_-2px_oklch(0.145_0_0/0.16),0_8px_24px_-4px_oklch(0.145_0_0/0.16)]!',
          title: 'font-medium! leading-5!',
          icon: 'm-0!',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
