import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AccountModule } from './account/account.module.js';
import { AuthModule } from './auth/auth.module.js';
import { sessionMetadata } from './auth/session-metadata.js';
import { authConfig } from './config/auth.config.js';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { LoggingModule } from './http/logging.module.js';
import { RateLimitModule } from './http/rate-limit.module.js';
import { AppMailModule } from './mail/mail.module.js';
import { OrganizationsModule } from './organizations/organizations.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    AppConfigModule,
    // Before the modules that register middleware, so the request logger runs first.
    LoggingModule,
    DatabaseModule,
    AppMailModule,
    HealthModule,
    ScheduleModule.forRoot(),
    // Registers the global guard: every route needs a signed-in user unless
    // it is marked `@Public()`. The credential provider is in `AuthModule`.
    AuthenticationModule.forRootAsync({
      inject: [authConfig.KEY],
      useFactory: (auth: ConfigType<typeof authConfig>) => ({
        // Kept in PostgreSQL by the store of `AuthModule`. The web keeps the
        // cookie and sends it back from its server, which sends no `Origin`:
        // no `trustedOrigins`.
        session: {
          cookieName: auth.sessionCookieName,
          idleTtl: auth.sessionIdleTtl,
          absoluteTtl: auth.sessionAbsoluteTtl,
          touchInterval: auth.sessionTouchInterval,
          // The user agent and the IP of every sign-in, for the list of
          // sessions of the account.
          metadata: sessionMetadata,
        },
        // The handlers that mail the links are in `AuthModule`.
        emailVerification: {
          url: auth.emailVerificationUrl,
          ttl: `${auth.emailVerificationTtlHours}h`,
        },
        passwordReset: {
          url: auth.passwordResetUrl,
          ttl: `${auth.passwordResetTtlHours}h`,
        },
      }),
    }),
    // After authentication, so that a signed-in user has a limit of their own
    // instead of sharing the one of their address.
    RateLimitModule,
    // After authentication, whose guard sets the user this one reads. A route
    // that declares no check (`@Can()`, `@Can.Anyone()` or `@Public()`) is
    // denied.
    AuthorizationModule.forRoot(),
    AuthModule,
    UsersModule,
    TasksModule,
    OrganizationsModule,
    // After the modules it imports.
    AccountModule,
  ],
})
export class AppModule {}
