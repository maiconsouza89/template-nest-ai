'use client';

import { CircleCheckIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { Alert, AlertTitle } from '@/components/ui/alert';

/**
 * The success notice of a page of the shell (`?notice=<name>`), of text
 * `message`. Without JavaScript, the alert of the page, in the content.
 * With it, a toast, and then the `params` of the notice leave the URL,
 * the rest of the query and the hash staying: a reload does not show it
 * again. The `NoticeToaster` of the shell shows the toast.
 */
export function NoticeToast({
  message,
  params,
}: {
  message: string;
  params: readonly string[];
}) {
  // Runs again when the same notice comes back, as on saving twice: the
  // component stays, and the query changes.
  const query = useSearchParams().toString();
  const names = params.join();
  useEffect(() => {
    const url = new URL(window.location.href);
    // Without the notice in the URL of now, it was shown already: Strict
    // Mode, or the cached page of a step back in the history.
    if (!url.searchParams.has('notice')) return;
    // The role is on the text: the items of the Sonner have none.
    toast.success(<span role="status">{message}</span>);
    // Only after the toast: the notice does not leave unseen.
    for (const name of names.split(',')) url.searchParams.delete(name);
    // The native API, which Next keeps in its router, without asking the
    // server for the page again.
    window.history.replaceState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [query, message, names]);
  return (
    // Only without JavaScript: with it, the alert would show until the
    // hydration and then leave.
    <noscript>
      <Alert role="status">
        <CircleCheckIcon />
        <AlertTitle>{message}</AlertTitle>
      </Alert>
    </noscript>
  );
}
