import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HealthStatus } from '@/features/health/health-status';
import { OutsideAppLayout } from '@/features/shell/outside-app-layout';

export const metadata: Metadata = { title: 'Saúde da API' };

export default function HealthPage() {
  return (
    <OutsideAppLayout>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>
            <h1>Saúde da API</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* The status is read on every request: the rest is prerendered. */}
          <Suspense
            fallback={<p className="text-muted-foreground">Verificando…</p>}
          >
            <HealthStatus />
          </Suspense>
          <Link href="/" className="inline-block underline underline-offset-4">
            Voltar ao início
          </Link>
        </CardContent>
      </Card>
    </OutsideAppLayout>
  );
}
