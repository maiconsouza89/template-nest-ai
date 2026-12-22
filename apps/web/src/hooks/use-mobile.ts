import * as React from 'react';

const MOBILE_BREAKPOINT = 768;
// Also read by the inline script of src/components/layout/sidebar-toggle.tsx.
export const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

// The window read as an external store, not set in an effect: the rule
// react-hooks/set-state-in-effect of the lint refuses the version of the CLI.
function subscribe(onChange: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    // The server and the first render: the computer.
    () => false,
  );
}
