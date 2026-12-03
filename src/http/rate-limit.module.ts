import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

// Import it after `AuthenticationModule`: global guards run in the order of
// the imports, and the limit is per user only if the user is already known.
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      getTracker: (req) => (req.user ? `user:${req.user.id}` : `ip:${req.ip}`),
      errorMessage: 'Too many requests.',
    }),
  ],
  providers: [
    ThrottlerGuard,
    // `useExisting`, so a test can replace the guard: `useClass` cannot be overridden.
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
  ],
})
export class RateLimitModule {}
