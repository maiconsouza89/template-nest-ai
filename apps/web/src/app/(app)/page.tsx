import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HealthLink } from '@/features/home/health-link';
import { HomeGreeting } from '@/features/home/home-greeting';
import { HomeGreetingSkeleton } from '@/features/home/home-greeting-skeleton';

export const metadata: Metadata = { title: 'Início' };

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<HomeGreetingSkeleton />}>
        <HomeGreeting />
      </Suspense>
      <HealthLink />
    </div>
  );
}
