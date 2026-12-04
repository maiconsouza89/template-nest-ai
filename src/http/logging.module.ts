import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import pino, { type DestinationStream } from 'pino';

/** Where the log lines go: stdout, or a stream a test reads. */
export const LOG_DESTINATION = Symbol('LOG_DESTINATION');

// Polled every few seconds by the orchestrator. Lines written while answering
// them, like the error of a failed check, keep the request id.
const PROBES = ['/health', '/ready'];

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
            // Lines written during a request carry its `reqId`, not the
            // whole request.
            quietReqLogger: true,
            redact: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
            ],
            autoLogging: { ignore: (req) => PROBES.includes(req.url ?? '') },
          },
          destination,
        ],
      }),
    }),
  ],
})
export class LoggingModule {}
