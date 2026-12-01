import type { NestNodeApplication } from '@nestjs/platform-node';

/**
 * Applies the application-wide HTTP setup (prefix, pipes, filters, security
 * middleware). `main.ts` and the e2e tests both call it, so tests exercise the
 * same pipeline as production. Add global setup here, never in `main.ts`.
 */
export function configureApp(_app: NestNodeApplication): void {
  // No global setup yet.
}
