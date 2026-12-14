import type { ReactNode } from 'react';

/**
 * The main button of an account page: centered, under the fields, with the
 * size of the approved frames.
 */
export const AUTH_ACTION_CLASS = 'h-10 min-w-40 self-center';

interface AuthPageProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * The content of an account page, with no card: the title, what it is for
 * and the rest, one under the other in the column of the layout.
 */
export function AuthPage({ title, description, children }: AuthPageProps) {
  return (
    <div className="flex flex-col gap-6 sm:px-6">
      <h1 className="text-center text-2xl font-semibold">{title}</h1>
      {description && (
        <p className="text-center text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {children}
    </div>
  );
}
