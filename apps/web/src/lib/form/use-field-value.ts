'use client';

import { type RefObject, useCallback, useSyncExternalStore } from 'react';

/**
 * What the field of `ref` holds now, as typed, even before React hydrated
 * the page or as the browser restored it; `null` in the HTML of the server.
 */
export function useFieldValue(ref: RefObject<HTMLInputElement | null>) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const input = ref.current;
      input?.addEventListener('input', onChange);
      return () => input?.removeEventListener('input', onChange);
    },
    [ref],
  );
  return useSyncExternalStore(
    subscribe,
    () => ref.current?.value ?? null,
    () => null,
  );
}
