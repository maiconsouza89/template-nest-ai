import { VersioningType } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { ProblemDetailsFilter } from './http/problem-details.filter.js';
import { requestIdMiddleware } from './http/request-id.middleware.js';
import { requestLogMiddleware } from './http/request-log.middleware.js';
import { ValidationPipe } from './http/validation.pipe.js';

/**
 * Applies the application-wide HTTP setup (prefix, pipes, filters, security
 * middleware). `main.ts` and the e2e tests both call it, so tests exercise the
 * same pipeline as production. Add global setup here, never in `main.ts`
 * (which only picks the logger, so that tests keep Nest's default one).
 */
export function configureApp(app: NestNodeApplication): void {
  // Business routes live under /api/v1. The prefix is part of the version, not
  // a global prefix, for two reasons: version-neutral controllers (health
  // checks) stay at the root, and Nest only sends unknown routes to the
  // exception filter inside a global prefix, when there is one.
  app.enableVersioning({
    type: VersioningType.URI,
    prefix: 'api/v',
    defaultVersion: '1',
  });

  app.use(requestIdMiddleware);
  app.use(requestLogMiddleware);
  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
}
