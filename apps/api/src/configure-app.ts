import { VersioningType } from '@nestjs/common';
import { type NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import type { HttpConfig } from './config/http.config.js';
import { setupOpenApi } from './http/openapi.js';
import { ProblemDetailsFilter } from './http/problem-details.filter.js';
import { requestIdMiddleware } from './http/request-id.middleware.js';
import { ValidationPipe } from './http/validation.pipe.js';

// Longer than the idle timeout of a load balancer (60 s on an AWS ALB), or it
// reuses a connection the app has just closed and answers 502.
const KEEP_ALIVE_TIMEOUT_MS = 65_000;

// Trusted proxies are an adapter option, so they are set here.
export function createHttpAdapter(config: HttpConfig): NodeAdapter {
  return new NodeAdapter({ trustProxy: config.trustProxy });
}

/**
 * Where the routes live: business routes under /api/v1, the probes at the
 * root. `openapi.cli.ts` calls it too, so the paths of the written document
 * are the served ones.
 */
export function configureRouting(app: NestNodeApplication): void {
  app.setGlobalPrefix('api', { exclude: ['health', 'ready'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
}

/**
 * The application-wide HTTP setup. `main.ts` and the e2e tests both call it,
 * so tests exercise the same pipeline as production: add global setup here.
 */
export function configureApp(
  app: NestNodeApplication,
  config: HttpConfig,
): void {
  // Releases the boot lines `bufferLogs` held, through Pino.
  app.useLogger(app.get(Logger));
  configureRouting(app);

  const server = app.getHttpServer();
  server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
  // Node requires it above the keep-alive timeout.
  server.headersTimeout = KEEP_ALIVE_TIMEOUT_MS + 1_000;

  // Before the request logger, which is not mounted outside /api: every
  // response carries the id, a 404 the adapter answers there too.
  app.use(requestIdMiddleware);
  app.use(
    helmet({
      // The directive breaks Swagger UI on plain HTTP outside localhost.
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    }),
  );
  // A write a browser sends from another origin is a 403, signed in or not:
  // the session cookie must not do what another site's page asks. The web
  // calls from its server, with no `Origin`, and passes. An origin that CORS
  // opens to browser code may call the public writes too, but not sign in:
  // the package refuses a sign-in from an origin out of
  // `session.trustedOrigins`, which stays empty.
  app.enableCsrfProtection({ trustedOrigins: config.corsOrigins });
  // With no origin listed, CORS stays off and browsers block cross-origin calls.
  if (config.corsOrigins.length > 0) {
    app.enableCors({
      origin: config.corsOrigins,
      // Lets browser code read the request id and how long to wait after a 429.
      exposedHeaders: [
        'X-Request-Id',
        'Retry-After',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
      ],
    });
  }
  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
  if (config.openapiEnabled) setupOpenApi(app);
}
