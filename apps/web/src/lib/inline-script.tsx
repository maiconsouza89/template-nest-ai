/**
 * An inline script, as in the guide of Next (Preventing flash before
 * hydration, InlineScript): it runs on a full load only; on the client, the
 * type turns it into text, and React keeps the state it already has.
 */
export function InlineScript({ script }: { script: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
