import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { HealthLink } from '@/features/home/health-link';
import { HomeGreeting } from '@/features/home/home-greeting';
import { HomeGreetingSkeleton } from '@/features/home/home-greeting-skeleton';

export const metadata: Metadata = { title: 'Início' };

export default function HomePage() {
  return (
    <>
      <PageBar crumbs={[{ label: 'Início' }]} />
      <PageBody width="form">
        <Suspense fallback={<HomeGreetingSkeleton />}>
          <HomeGreeting />
        </Suspense>
        <HealthLink />
      </PageBody>
    </>
  );
}
