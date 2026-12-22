import type { ReactNode } from 'react';
import { Logo } from './logo';

/**
 * The pages outside the app that ask nothing of the user (the status of the
 * API, the missing page and the error): only the logo, at the top left, and
 * the content in the middle. The account pages have the `AuthFrame`. It
 * reads no session, so the error page, a Client Component, uses it too.
 */
export function OutsideAppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="p-4">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-16">
        {children}
      </main>
    </div>
  );
}
