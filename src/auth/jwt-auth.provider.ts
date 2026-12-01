import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { type UserAccount, UsersService } from '../users/users.service.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UserAccount;
    // `TokenService.issue()` returns an access token alone.
    refreshTokens: false;
  }
}

/**
 * Authenticates `Authorization: Bearer <access token>`. The token only says
 * who the user is: the user is loaded on every request, so a changed role or
 * a deleted account takes effect at once.
 */
@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<UserAccount> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    // Verifies with the `accessToken` options of `AuthenticationModule`.
    super();
    registry.registerProvider(this);
  }

  protected async validate({ sub }: JwtClaims): Promise<UserAccount | null> {
    // A subject that is not a user id (a token another service signed with
    // the same secret) is nobody here, and must not reach the `uuid` column.
    if (!z.uuid().safeParse(sub).success) return null;
    // No user rejects the token: the account was deleted after it was issued.
    return (await this.users.findById(sub!)) ?? null;
  }
}
