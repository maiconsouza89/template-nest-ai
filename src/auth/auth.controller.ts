import { type AccessTokenResult, Public } from '@nestjs/authentication';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  type RegisteredUserResponse,
  toRegisteredUserResponse,
} from './auth.mapper.js';
import {
  type LoginInput,
  loginSchema,
  type RegisterInput,
  registerSchema,
} from './auth.schemas.js';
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
  login(
    @Body({ schema: loginSchema }) body: LoginInput,
  ): Promise<AccessTokenResult> {
    return this.auth.login(body.email, body.password);
  }
}
