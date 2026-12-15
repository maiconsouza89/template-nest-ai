/**
 * What the tabs with dialogs tell a browser without JavaScript: the lists
 * show, but managing them needs it.
 */
export function OrganizationNoScript() {
  return (
    <noscript>
      <p className="text-sm">
        Para gerenciar a organização, ligue o JavaScript do navegador.
      </p>
    </noscript>
  );
}
