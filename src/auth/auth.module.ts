import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';

/**
 * Sign-up, sign-in and the provider that authenticates bearer tokens. The
 * global guard and its options come from `AuthenticationModule`, in
 * `AppModule`.
 */
@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider],
})
export class AuthModule {}
