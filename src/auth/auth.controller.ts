import { CurrentUser, Public, type TokenPair } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  type EmailVerifiedResponse,
  type PasswordResetResponse,
  type RegisteredUserResponse,
  toRegisteredUserResponse,
} from './auth.mapper.js';
import {
  type ForgotPasswordInput,
  forgotPasswordSchema,
  type LoginInput,
  loginSchema,
  type RefreshTokenInput,
  refreshTokenSchema,
  type RegisterInput,
  registerSchema,
  type ResetPasswordInput,
  resetPasswordSchema,
  type VerifyEmailInput,
  verifyEmailSchema,
} from './auth.schemas.js';
import { type RateLimit, RateLimited } from '../http/rate-limit.js';
import type { UserAccount } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

// Each call costs a password hash (~0.3 s and 128 MiB). Per address, since
// these callers are anonymous: it does not stop guesses at one account from
// many addresses.
const CREDENTIALS_RATE_LIMIT: RateLimit = { limit: 10, ttl: 60_000 };
// Each call sends an email, to an address the account may not own.
const VERIFICATION_EMAIL_RATE_LIMIT: RateLimit = { limit: 3, ttl: 10 * 60_000 };
// Each call may send an email to whatever address the caller types. Per
// address: these callers are anonymous.
const PASSWORD_RESET_EMAIL_RATE_LIMIT: RateLimit = {
  limit: 5,
  ttl: 10 * 60_000,
};

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @RateLimited(CREDENTIALS_RATE_LIMIT)
  @Post('register')
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
  ): Promise<RegisteredUserResponse> {
    const user = await this.auth.register(body.email, body.password);
    return toRegisteredUserResponse(user);
  }

  @Public()
  @RateLimited(CREDENTIALS_RATE_LIMIT)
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
  @RateLimited(VERIFICATION_EMAIL_RATE_LIMIT)
  @HttpCode(202)
  resendEmailVerification(@CurrentUser() user: UserAccount): Promise<void> {
    return this.auth.resendEmailVerification(user);
  }

  // 202, whatever the address: the email, if any, is sent after the answer.
  @Public()
  @RateLimited(PASSWORD_RESET_EMAIL_RATE_LIMIT)
  @Post('password/forgot')
  @HttpCode(202)
  forgotPassword(
    @Body({ schema: forgotPasswordSchema }) body: ForgotPasswordInput,
  ): void {
    this.auth.requestPasswordReset(body.email);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(200)
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPasswordInput,
  ): Promise<PasswordResetResponse> {
    await this.auth.resetPassword(body.token, body.password);
    return { passwordReset: true };
  }
}
