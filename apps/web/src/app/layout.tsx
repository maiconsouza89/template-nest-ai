import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ActiveOrganizationName } from '@/features/active-organization/active-organization-name';
import { ChooseOrganizationGate } from '@/features/active-organization/choose-organization-gate';
import { UserMenu } from '@/features/auth/user-menu/user-menu';
import './globals.css';

export const metadata: Metadata = {
  title: 'Template Nest AI',
  description: 'Web do template: Next.js chamando a API pelo servidor.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b">
          <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-6">
            <Link href="/" className="font-semibold">
              Template Nest AI
            </Link>
            {/* Read the cookies on every request: the rest is prerendered. */}
            <div className="flex items-center gap-3">
              <Suspense fallback={null}>
                <ActiveOrganizationName />
              </Suspense>
              <Suspense fallback={null}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
          {children}
        </main>
        <Suspense fallback={null}>
          <ChooseOrganizationGate />
        </Suspense>
      </body>
    </html>
  );
}
