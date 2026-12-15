import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';

/** The links under the main button of an account page, one per line. */
export function AuthLinks({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-center gap-2">{children}</div>;
}

/** One of the `AuthLinks`: a link with the look of a link button. */
export function AuthLink({
  href,
  children,
}: {
  href: Route;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonVariants({ variant: 'link' })}>
      {children}
    </Link>
  );
}
