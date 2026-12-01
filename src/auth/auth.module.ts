import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';

/**
 * Sign-up, sign-in, token refresh, sign-out, the provider that authenticates
 * bearer tokens and the store that keeps the refresh tokens. The global guard
 * and its options come from `AuthenticationModule`, in `AppModule`.
 */
@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider, DrizzleRefreshTokenStore],
})
export class AuthModule {}
