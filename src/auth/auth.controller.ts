import { CurrentUser, Public, type TokenPair } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  type EmailVerifiedResponse,
  type RegisteredUserResponse,
  toRegisteredUserResponse,
} from './auth.mapper.js';
import {
  type LoginInput,
  loginSchema,
  type RefreshTokenInput,
  refreshTokenSchema,
  type RegisterInput,
  registerSchema,
  type VerifyEmailInput,
  verifyEmailSchema,
} from './auth.schemas.js';
import type { UserAccount } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
  ): Promise<RegisteredUserResponse> {
    const user = await this.auth.register(body.email, body.password);
    return toRegisteredUserResponse(user);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) body: LoginInput): Promise<TokenPair> {
    return this.auth.login(body.email, body.password);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(
    @Body({ schema: refreshTokenSchema }) body: RefreshTokenInput,
  ): Promise<TokenPair> {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @Can.Anyone()
  @HttpCode(204)
  logout(
    @Body({ schema: refreshTokenSchema }) body: RefreshTokenInput,
  ): Promise<void> {
    return this.auth.logout(body.refreshToken);
  }

  // A POST, never a GET: mail scanners and link previews follow the links of
  // an email, and would spend the token.
  @Public()
  @Post('email/verify')
  @HttpCode(200)
  async verifyEmail(
    @Body({ schema: verifyEmailSchema }) body: VerifyEmailInput,
  ): Promise<EmailVerifiedResponse> {
    await this.auth.verifyEmail(body.token);
    return { emailVerified: true };
  }

  @Post('email/verification')
  @Can.Anyone()
  @HttpCode(202)
  resendEmailVerification(@CurrentUser() user: UserAccount): Promise<void> {
    return this.auth.resendEmailVerification(user);
  }
}
