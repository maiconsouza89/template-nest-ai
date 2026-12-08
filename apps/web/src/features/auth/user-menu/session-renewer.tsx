'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { renew } from './actions';

/**
 * Renews the session from the browser, once, and shows nothing. For the
 * header of a page that was rendered with an access token that is due and
 * does not redirect to `/session/refresh`, as a public one: a Server Action
 * writes the cookie, and its answer renders the header again.
 */
export function SessionRenewer() {
  const router = useRouter();
  useEffect(() => {
    // The answer of the action only renders the page again when it wrote
    // the cookie: not when another tab had just renewed.
    void renew().then(() => router.refresh());
  }, [router]);
  return null;
}
