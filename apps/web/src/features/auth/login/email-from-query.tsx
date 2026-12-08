'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Fills the email field of id `inputId` with the `email` of the URL, when
 * the field is empty: the login of an invitation comes with the address
 * invited. Apart from the form, and inside its own `<Suspense>`, as
 * `NextInput`: reading the query string keeps a component out of the
 * prerendered page. Without JavaScript the field stays empty.
 */
export function EmailFromQuery({ inputId }: { inputId: string }) {
  const email = useSearchParams().get('email');
  useEffect(() => {
    const input = document.getElementById(inputId);
    // The value, not the default: React writes the default of the field
    // again on each render of the form.
    if (email && input instanceof HTMLInputElement && input.value === '') {
      input.value = email;
    }
  }, [email, inputId]);
  return null;
}
