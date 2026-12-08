import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { MailEmailVerificationHandler } from './email-verification.handler.js';
import { ExpiredTokensJob } from './expired-tokens.job.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { PasswordChangedNotifier } from './password-changed.notifier.js';
import { MailPasswordResetHandler } from './password-reset.handler.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';
import { EmptySessionStore } from './session.store.js';

// The global guard and its options come from `AuthenticationModule`, in `AppModule`.
@Module({
  imports: [UsersModule, OrganizationsModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthProvider,
    DrizzleRefreshTokenStore,
    DrizzleEmailTokenStore,
    EmptySessionStore,
    MailEmailVerificationHandler,
    MailPasswordResetHandler,
    PasswordChangedNotifier,
    ExpiredTokensJob,
  ],
})
export class AuthModule {}
