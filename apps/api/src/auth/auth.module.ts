import { Module } from '@nestjs/common';
import { AppStorageModule } from '../storage/storage.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { MailEmailVerificationHandler } from './email-verification.handler.js';
import { ExpiredTokensJob } from './expired-tokens.job.js';
import { PasswordChangedNotifier } from './password-changed.notifier.js';
import { MailPasswordResetHandler } from './password-reset.handler.js';
import { SessionAuthProvider } from './session-auth.provider.js';
import { DrizzleSessionStore } from './session.store.js';

// The global guard and its options come from `AuthenticationModule`, in `AppModule`.
@Module({
  // `AppStorageModule` for the URL of the photo in the responses.
  imports: [UsersModule, OrganizationsModule, AppStorageModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionAuthProvider,
    DrizzleSessionStore,
    DrizzleEmailTokenStore,
    MailEmailVerificationHandler,
    MailPasswordResetHandler,
    PasswordChangedNotifier,
    ExpiredTokensJob,
  ],
  // For `account`, which changes the password of the signed-in account.
  exports: [AuthService],
})
export class AuthModule {}
