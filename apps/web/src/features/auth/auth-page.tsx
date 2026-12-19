import type { ReactNode } from 'react';

/**
 * The main button of an account page: 44px, with text of 16px, as wide as
 * the column, the size of the approved frames.
 */
export const AUTH_ACTION_CLASS = 'h-11 w-full rounded-sm text-base';

// The fields of an account page, by their slots: 44px, with text of 16px,
// as the approved frames. The password field is a group around its input.
const AUTH_FIELDS_CLASS = [
  '[&_[data-slot=input]]:h-11 [&_[data-slot=input]]:rounded-sm [&_[data-slot=input]]:px-3 [&_[data-slot=input]]:text-base',
  '[&_[data-slot=input-group]]:h-11 [&_[data-slot=input-group]]:rounded-sm [&_[data-slot=input-group-control]]:pl-3 [&_[data-slot=input-group-control]]:text-base',
].join(' ');

interface AuthPageProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * The content of an account page, with no card: the title, what it is for
 * and the rest, one under the other in the column of the frame.
 */
export function AuthPage({ title, description, children }: AuthPageProps) {
  return (
    <div className={`flex flex-col gap-5 ${AUTH_FIELDS_CLASS}`}>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      {children}
    </div>
  );
}
