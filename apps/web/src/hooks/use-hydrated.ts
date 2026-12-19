import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * Whether React hydrated the page: `false` in the HTML of the server. What
 * only works with JavaScript renders only when it is `true`, so the page
 * without JavaScript does not show it.
 */
export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
