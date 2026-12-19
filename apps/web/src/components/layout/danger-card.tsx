import { useId } from 'react';

/**
 * The Danger zone of a tab, of an organization or of the account: one box
 * with the destructive border, its actions, each a `DangerZoneRow`, in
 * rows split by a line. A row that renders nothing leaves no line. No role
 * nor name: the rows are the regions.
 */
export function DangerZone({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-slot="danger-zone"
      className="flex flex-col divide-y overflow-hidden rounded-xl border border-destructive bg-card text-card-foreground"
    >
      {children}
    </div>
  );
}

/**
 * An action of the Danger zone, a region named by its title: the title and
 * what it does on the left, the button that opens its dialog (`action`) on
 * the right, or under them when it does not fit, and what goes below them
 * (`children`), as an alert, across the whole row.
 */
export function DangerZoneRow({
  id,
  title,
  description,
  action,
  children,
}: {
  id?: string;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-slot="danger-zone-row"
      className="flex flex-col gap-3 px-6 py-4"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <h2 id={headingId} className="text-sm font-medium">
            {title}
          </h2>
          <p className="text-[13px] text-muted-foreground">{description}</p>
        </div>
        {action && (
          <div className="flex shrink-0 max-md:[&_button]:h-11">{action}</div>
        )}
      </div>
      {children}
    </section>
  );
}
