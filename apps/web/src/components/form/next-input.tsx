'use client';

import { useSearchParams } from 'next/navigation';

/**
 * Sends the `next` of the URL with the form. Apart from the form, and inside
 * its own `<Suspense>`: reading the query string keeps a component out of
 * the prerendered page, and the form has to be in it to work without
 * JavaScript. The Server Action is what checks the value.
 */
export function NextInput() {
  const next = useSearchParams().get('next');
  return next === null ? null : (
    <input type="hidden" name="next" value={next} />
  );
}
