/**
 * What the tabs of the account with dialogs tell a browser without
 * JavaScript: what they show is there, but managing it needs it.
 */
export function AccountNoScript() {
  return (
    <noscript>
      <p className="text-sm">
        Para gerenciar a conta, ligue o JavaScript do navegador.
      </p>
    </noscript>
  );
}
