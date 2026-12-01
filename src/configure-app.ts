import { VersioningType } from '@nestjs/common';
import { type NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import helmet from 'helmet';
import type { HttpConfig } from './config/http.config.js';
import { setupOpenApi } from './http/openapi.js';
import { ProblemDetailsFilter } from './http/problem-details.filter.js';
import { requestIdMiddleware } from './http/request-id.middleware.js';
import { requestLogMiddleware } from './http/request-log.middleware.js';
import { ValidationPipe } from './http/validation.pipe.js';

/** Largest request body accepted; a larger one is answered with 413. */
const BODY_LIMIT = '100kb';

/**
 * The HTTP adapter of the app. Trusted proxies are an adapter option, so they
 * are set here and not in `configureApp`.
 */
export function createHttpAdapter(config: HttpConfig): NodeAdapter {
  return new NodeAdapter({ trustProxy: config.trustProxy });
}

/**
 * Applies the application-wide HTTP setup (prefix, pipes, filters, security
 * middleware). `main.ts` and the e2e tests both call it, so tests exercise the
 * same pipeline as production. Add global setup here, never in `main.ts`
 * (which only does what belongs to the process: the logger, so that tests
 * keep Nest's default one, and the shutdown signals).
 */
export function configureApp(
  app: NestNodeApplication,
  config: HttpConfig,
): void {
  // Business routes live under /api/v1. The prefix is part of the version, not
  // a global prefix, for two reasons: version-neutral controllers (health
  // checks) stay at the root, and Nest only sends unknown routes to the
  // exception filter inside a global prefix, when there is one.
  app.enableVersioning({
    type: VersioningType.URI,
    prefix: 'api/v',
    defaultVersion: '1',
  });

  // Node closes an idle connection after 5 s by default, sooner than the load
  // balancer gives up on it.
  const server = app.getHttpServer();
  server.keepAliveTimeout = config.keepAliveTimeoutMs;
  // Node requires it above the keep-alive timeout.
  server.headersTimeout = config.keepAliveTimeoutMs + 1_000;

  app.use(requestIdMiddleware);
  app.use(requestLogMiddleware);
  app.use(
    helmet({
      contentSecurityPolicy: {
        // The directive makes a browser fetch the assets of Swagger UI over
        // HTTPS, which breaks `/docs` on plain HTTP outside localhost. HSTS
        // already keeps an HTTPS deployment on HTTPS.
        directives: { upgradeInsecureRequests: null },
      },
    }),
  );
  // With no origin listed, CORS stays off: no response carries CORS headers,
  // a preflight gets a 404, and browsers block every cross-origin call.
  if (config.corsOrigins.length > 0) {
    app.enableCors({
      origin: config.corsOrigins,
      // Lets browser code read the id of a successful response too, and how
      // long to wait after a 429.
      exposedHeaders: [
        'X-Request-Id',
        'Retry-After',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
      ],
    });
  }
  app.useBodyParser('json', { limit: BODY_LIMIT });
  app.useBodyParser('urlencoded', { limit: BODY_LIMIT, extended: true });
  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
  if (config.openapiEnabled) setupOpenApi(app);
}
