/**
 * What is above the members: the search on the left and the `actions` on
 * the right, as "Convidar"; on a phone, the actions below the search.
 */
export function MembersToolbar({
  search,
  actions,
}: {
  search: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 md:flex-row">
      {search}
      {actions && <div className="flex gap-2 self-start">{actions}</div>}
    </div>
  );
}
