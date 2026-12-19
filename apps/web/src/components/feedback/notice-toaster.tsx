'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { useIsMobile } from '@/hooks/use-mobile';

const TOAST = '[data-sonner-toast]';
const LABEL = 'Notificações';

// Above the floating "Nova tarefa" of the phone: its 48px, 16px from the
// bottom, and 16px more.
const PHONE_OFFSET = { bottom: 80 };

const crosses = (a: DOMRect, b: DOMRect) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Closes the toasts when one covers the element with the focus: the focus
 * is never hidden (WCAG 2.4.11).
 */
export function dismissIfCoveringFocus() {
  // Most of the time there is no toast: no layout read then.
  const toasts = document.querySelectorAll(TOAST);
  const focused = document.activeElement;
  if (!toasts.length || !focused || focused === document.body) return;
  const box = focused.getBoundingClientRect();
  if (Array.from(toasts).some((t) => crosses(t.getBoundingClientRect(), box))) {
    toast.dismiss();
  }
}

/**
 * Where the shell shows its toasts: at the bottom right, each for 5
 * seconds, read as a status without taking the focus. Below `md`, higher,
 * above the floating button of the page. A toast that covers the element
 * with the focus closes, when it shows and when the focus moves.
 */
export function NoticeToaster() {
  const isMobile = useIsMobile();
  useEffect(() => {
    // A toast that shows: checked when it comes, and when it ends sliding
    // in, where it stays. Only the region of the Sonner, always there, is
    // watched, and not the whole page.
    const region = document.querySelector(`section[aria-label="${LABEL}"]`);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          // The first toast comes inside the list of the Sonner, which only
          // exists while there are toasts.
          const items = node.matches(TOAST)
            ? [node]
            : node.querySelectorAll<HTMLElement>(TOAST);
          for (const item of items) {
            dismissIfCoveringFocus();
            item.addEventListener('transitionend', (event) => {
              if (event.target === item && event.propertyName === 'transform')
                dismissIfCoveringFocus();
            });
          }
        }
      }
    });
    if (region) observer.observe(region, { childList: true, subtree: true });
    document.addEventListener('focusin', dismissIfCoveringFocus);
    return () => {
      observer.disconnect();
      document.removeEventListener('focusin', dismissIfCoveringFocus);
    };
  }, []);
  return (
    <Toaster
      duration={5000}
      // The shortcuts of the app are those of the palette, and the toast
      // has no action to reach.
      hotkey={[]}
      customAriaLabel={LABEL}
      // Below 600px, by the Sonner; from 600px to `md`, here. On the
      // computer, its 24px.
      mobileOffset={PHONE_OFFSET}
      offset={isMobile ? PHONE_OFFSET : undefined}
    />
  );
}
