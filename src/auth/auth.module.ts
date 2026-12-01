import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { MailEmailVerificationHandler } from './email-verification.handler.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';

/**
 * Sign-up, sign-in, token refresh, sign-out, email verification, the provider
 * that authenticates bearer tokens, the stores that keep the refresh tokens
 * and the email tokens, and the handler that mails the verification links. The global guard
 * and its options come from `AuthenticationModule`, in `AppModule`.
 */
@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthProvider,
    DrizzleRefreshTokenStore,
    DrizzleEmailTokenStore,
    MailEmailVerificationHandler,
  ],
})
export class AuthModule {}
