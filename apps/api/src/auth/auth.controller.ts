import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  toUserResponse,
  type UserResponse,
  userResponseSchema,
} from '../users/users.mapper.js';
import type { UserAccount } from '../users/users.service.js';
import {
  type EmailVerifiedResponse,
  emailVerifiedResponseSchema,
  type PasswordResetResponse,
  passwordResetResponseSchema,
  type TokenPairResponse,
  tokenPairResponseSchema,
  toTokenPairResponse,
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
import { AuthService } from './auth.service.js';

// Each call costs a password hash (~0.3 s and 128 MiB).
const CREDENTIALS_RATE_LIMIT = { default: { limit: 10, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle(CREDENTIALS_RATE_LIMIT)
  @Post('register')
  @ApiCreatedResponse({
    description:
      'The account. With `organizationName`, it owns that new organization, and a link to verify its email goes to it. With `invitationToken`, it is a member of the organization of the invitation, its email verified.',
    standardSchema: userResponseSchema,
  })
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
  ): Promise<UserResponse> {
    return toUserResponse(await this.auth.register(body));
  }

  @Public()
  @Throttle(CREDENTIALS_RATE_LIMIT)
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'The tokens of the new session.',
    standardSchema: tokenPairResponseSchema,
  })
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
  ): Promise<TokenPairResponse> {
    return toTokenPairResponse(
      await this.auth.login(body.email, body.password),
    );
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'A new pair; the refresh token sent is spent.',
    standardSchema: tokenPairResponseSchema,
  })
  async refresh(
    @Body({ schema: refreshTokenSchema }) body: RefreshTokenInput,
  ): Promise<TokenPairResponse> {
    return toTokenPairResponse(await this.auth.refresh(body.refreshToken));
  }

  @Post('logout')
  @ApiBearerAuth()
  @Can.Anyone()
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The refresh token was revoked.' })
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
  @ApiOkResponse({
    description: 'The email of the account is verified.',
    standardSchema: emailVerifiedResponseSchema,
  })
  async verifyEmail(
    @Body({ schema: verifyEmailSchema }) body: VerifyEmailInput,
  ): Promise<EmailVerifiedResponse> {
    await this.auth.verifyEmail(body.token);
    return { emailVerified: true };
  }

  @Post('email/verification')
  @ApiBearerAuth()
  @Can.Anyone()
  // Each call sends an email.
  @Throttle({ default: { limit: 3, ttl: 10 * 60_000 } })
  @HttpCode(202)
  @ApiAcceptedResponse({
    description:
      'Unless the email is verified, a new link goes to it; earlier ones stop working.',
  })
  resendEmailVerification(@CurrentUser() user: UserAccount): Promise<void> {
    return this.auth.resendEmailVerification(user);
  }

  // 202, whatever the address: the email, if any, is sent after the answer.
  // Each call may send an email to whatever address the caller types.
  @Public()
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  @Post('password/forgot')
  @HttpCode(202)
  @ApiAcceptedResponse({
    description:
      'Whatever the address: if it has an account, a reset link goes to it.',
  })
  forgotPassword(
    @Body({ schema: forgotPasswordSchema }) body: ForgotPasswordInput,
  ): void {
    this.auth.requestPasswordReset(body.email);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(200)
  @ApiOkResponse({
    description:
      'The password was changed, and the refresh tokens of the account revoked.',
    standardSchema: passwordResetResponseSchema,
  })
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPasswordInput,
  ): Promise<PasswordResetResponse> {
    await this.auth.resetPassword(body.token, body.password);
    return { passwordReset: true };
  }
}
