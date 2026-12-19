import { render, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { dismissIfCoveringFocus, NoticeToaster } from './notice-toaster';

// The Toaster of the Sonner, and a spy for closing the toasts.
vi.mock('sonner', async (importOriginal) => ({
  ...(await importOriginal<typeof import('sonner')>()),
  toast: { dismiss: vi.fn() },
}));

// jsdom has no layout: each box is given.
const box = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
  }) as DOMRect;

/** A toast at the bottom right of a window of 1440 by 900. */
function toastItem() {
  const item = document.createElement('li');
  item.dataset.sonnerToast = '';
  item.getBoundingClientRect = () => box(1060, 824, 356, 52);
  return item;
}

/** A button with the focus, in the box `button`. */
function focusedButton(button: DOMRect) {
  const focused = document.createElement('button');
  focused.getBoundingClientRect = () => button;
  document.body.append(focused);
  focused.focus();
}

/** A toast, and a button with the focus. */
function screenWith(button: DOMRect) {
  document.body.append(toastItem());
  focusedButton(button);
}

beforeEach(() => {
  document.body.replaceChildren();
  vi.mocked(toast.dismiss).mockClear();
});

describe('dismissIfCoveringFocus', () => {
  it('closes the toasts when one covers the element with the focus', () => {
    screenWith(box(1300, 850, 100, 36));

    dismissIfCoveringFocus();

    expect(toast.dismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps the toasts when none covers it', () => {
    screenWith(box(24, 24, 100, 36));

    dismissIfCoveringFocus();

    expect(toast.dismiss).not.toHaveBeenCalled();
  });

  it('keeps the toasts without an element with the focus', () => {
    screenWith(box(1300, 850, 100, 36));
    (document.activeElement as HTMLElement).blur();

    dismissIfCoveringFocus();

    expect(toast.dismiss).not.toHaveBeenCalled();
  });
});

describe('NoticeToaster', () => {
  beforeAll(() => {
    // jsdom has no media queries: the computer.
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList;
  });

  it('closes a toast that shows over the element with the focus', async () => {
    render(<NoticeToaster />);
    focusedButton(box(1300, 850, 100, 36));

    // The first toast comes inside the list the Sonner then adds.
    const list = document.createElement('ol');
    list.append(toastItem());
    screen.getByRole('region', { name: 'Notificações' }).append(list);

    await waitFor(() => expect(toast.dismiss).toHaveBeenCalledTimes(1));
  });
});
