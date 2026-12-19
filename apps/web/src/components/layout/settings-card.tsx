import { useId } from 'react';
import { cn } from 'cn';

// The fields of the card are 36px tall, and up to 360px wide; below `md`,
// they are 44px tall, as the controls of every page on a phone.
const CARD_FIELDS = [
  '[&_[data-slot=input]]:h-11 [&_[data-slot=input-group]]:h-11 md:[&_[data-slot=input]]:h-9 md:[&_[data-slot=input-group]]:h-9',
  '[&_[data-slot=field]]:max-w-90',
].join(' ');

/**
 * A card of settings, as Nome or Senha: a region named by its `title`,
 * with its parts as children, `SettingsCardContent` and, if it has one,
 * `SettingsCardFooter`. In parts, for a form to wrap the content and the
 * footer with `className="contents"`, its button inside it. `headingId`
 * gives the title the id another element points to.
 */
export function SettingsCard({
  title,
  headingId,
  children,
}: {
  title: string;
  headingId?: string;
  children: React.ReactNode;
}) {
  const generatedId = useId();
  const id = headingId ?? generatedId;
  return (
    <section
      aria-labelledby={id}
      data-slot="settings-card"
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground',
        CARD_FIELDS,
      )}
    >
      <div className="px-6 pt-6 pb-4">
        <h2 id={id} className="text-lg leading-7 font-semibold">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

/** The fields, or what the card shows, under its title. */
export function SettingsCardContent({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="flex flex-col gap-4 px-6 pb-6">{children}</div>;
}

/**
 * The footer of the card, on the muted fill: the `hint`, if any, on the
 * left, and the button on the right, 44px tall on a phone.
 */
export function SettingsCardFooter({
  hint,
  children,
}: {
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      data-slot="settings-card-footer"
      className="flex flex-wrap items-center justify-end gap-x-4 gap-y-3 border-t bg-muted px-6 py-3 max-md:[&_button]:h-11"
    >
      {hint && (
        <p className="min-w-0 flex-1 text-[13px] text-muted-foreground">
          {hint}
        </p>
      )}
      {children}
    </div>
  );
}
