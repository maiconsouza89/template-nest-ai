import { Inject, Logger, Module, type OnModuleInit } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { appConfig } from '../config/app.config.js';
import { httpConfig } from '../config/http.config.js';
import { DEFAULT_RATE_LIMIT, rateLimitTracker } from './rate-limit.js';

/**
 * Limits the requests of each caller: a global guard that answers 429 with
 * `Retry-After` past the limit. Import it after `AuthenticationModule`:
 * global guards run in the order of the imports, and the limit is per user
 * only if the user is already known.
 *
 * The counters live in the memory of the process, so each instance of the app
 * counts on its own.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [DEFAULT_RATE_LIMIT],
      getTracker: rateLimitTracker,
      // One counter per caller for the whole API: the package's default key
      // would give each route a counter of its own.
      generateKey: (_context, tracker) => tracker,
      errorMessage: 'Too many requests.',
    }),
  ],
  providers: [
    ThrottlerGuard,
    // `useExisting`, so a test can replace the guard: one registered with
    // `useClass` cannot be overridden.
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
  ],
})
export class RateLimitModule implements OnModuleInit {
  private readonly logger = new Logger(RateLimitModule.name);

  constructor(
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
    @Inject(httpConfig.KEY)
    private readonly http: ConfigType<typeof httpConfig>,
  ) {}

  onModuleInit(): void {
    // Behind a proxy that is not trusted, every anonymous caller has the
    // address of the proxy, and they all share one limit.
    if (this.app.nodeEnv === 'production' && this.http.trustProxy === false) {
      this.logger.warn(
        'TRUST_PROXY is false: behind a load balancer or reverse proxy, all anonymous clients share one rate limit. Set it to the address of the proxy.',
      );
    }
  }
}
