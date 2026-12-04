import type { IncomingMessage } from 'node:http';
import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import pino, { type DestinationStream } from 'pino';
import { ensureRequestId } from './request-id.middleware.js';

/** Where the log lines go: stdout, or a stream a test reads. */
export const LOG_DESTINATION = Symbol('LOG_DESTINATION');

// Masked at the root of a logged object and one level down, by exact name:
// `Authorization` or a deeper `password` is written as is. String messages are
// never masked: never interpolate a secret.
const REDACTED_KEYS = [
  'password',
  'passwordHash',
  'authorization',
  'cookie',
  'set-cookie',
  'secret',
  'accessToken',
  'refreshToken',
  'token',
];

// Polled every few seconds by the orchestrator: no request line, but lines
// written while answering them, like the error of a failed check, keep the
// request id. Swagger UI is outside /api, where the middleware is not mounted.
const PROBES = new Set(['/health', '/ready']);

type RoutedRequest = IncomingMessage & {
  originalUrl?: string;
  route?: { path: string };
  user?: { id: string };
};

// Added to the request line when the response finishes, once the route has
// matched and the authentication guard has set the user. The route pattern,
// never the path: it can carry ids and secrets.
function requestFields(req: RoutedRequest, line: object): object {
  return {
    ...line,
    method: req.method,
    route: req.route?.path ?? 'unmatched',
    ...(req.user && { userId: req.user.id }),
  };
}

@Module({
  imports: [
    LoggerModule.forRootAsync({
      providers: [
        { provide: LOG_DESTINATION, useFactory: () => pino.destination(1) },
      ],
      inject: [LOG_DESTINATION],
      useFactory: (destination: DestinationStream) => ({
        pinoHttp: [
          {
            // The id of `X-Request-Id`, named as in the error body.
            genReqId: ensureRequestId,
            customAttributeKeys: { reqId: 'requestId' },
            // Lines written during a request, and the request line, carry its
            // id instead of the whole request.
            quietReqLogger: true,
            quietResLogger: true,
            formatters: { level: (label: string) => ({ level: label }) },
            serializers: {
              // Never written: no work for a request nothing logs.
              req: () => undefined,
              res: (res: { statusCode: number }) => ({
                statusCode: res.statusCode,
              }),
            },
            redact: REDACTED_KEYS.flatMap((key) => [
              `["${key}"]`,
              `*["${key}"]`,
            ]),
            customSuccessObject: (req, _res, line) => requestFields(req, line),
            customErrorObject: (req, _res, _err, line) =>
              requestFields(req, line),
            customLogLevel: (_req, res, err) =>
              err || res.statusCode >= 500 ? 'error' : 'info',
            autoLogging: {
              ignore: (req: RoutedRequest) =>
                PROBES.has((req.originalUrl ?? req.url ?? '').split('?', 1)[0]),
            },
          },
          destination,
        ],
      }),
    }),
  ],
})
export class LoggingModule {}
