import { connection } from 'next/server';
import { getRequestApi } from '@/lib/api/request-api';
import { getHealth } from './get-health.api';
import { HealthStatusView } from './health-status-view';

export async function HealthStatus() {
  // Before anything reads the environment or the API: without it, the build
  // prerenders the component and writes "API down" into the static HTML.
  await connection();
  return <HealthStatusView health={await getHealth(await getRequestApi())} />;
}
