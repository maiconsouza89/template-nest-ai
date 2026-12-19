import type { Metadata } from 'next';
import { GettingStarted } from '@/features/onboarding/steps/getting-started';
import { AuthFrame } from '@/features/shell/auth-frame';

// A blocking route: the steps show the data of the API without JavaScript.
export const instant = false;

export const metadata: Metadata = { title: 'Primeiros passos' };

export default function GettingStartedPage({
  searchParams,
}: PageProps<'/getting-started'>) {
  return (
    <AuthFrame brand={false}>
      <GettingStarted searchParams={searchParams} />
    </AuthFrame>
  );
}
