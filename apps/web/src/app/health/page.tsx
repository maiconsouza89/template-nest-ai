import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { HealthStatus } from '@/features/health/health-status';

export const metadata: Metadata = { title: 'Saúde da API' };

export default function HealthPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Saúde da API</h1>
      {/* The status is read on every request: the rest is prerendered. */}
      <Suspense
        fallback={<p className="mt-6 text-neutral-600">Verificando…</p>}
      >
        <HealthStatus />
      </Suspense>
      <Link href="/" className="mt-8 inline-block underline">
        Voltar ao início
      </Link>
    </>
  );
}
