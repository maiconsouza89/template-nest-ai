import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { type UserAccount, UsersService } from '../users/users.service.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UserAccount;
  }
}

/**
 * Authenticates the session cookie (`__Host-sid`). The package reads the
 * cookie, finds the session and checks its expiries; this loads its user on
 * every request, so a changed role or a deleted account takes effect at once.
 */
@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<UserAccount> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    // Without it the provider is never asked, and every route answers 401.
    registry.registerProvider(this);
  }

  protected async validate({
    userId,
  }: SessionRecord): Promise<UserAccount | null> {
    // The ids of the package are strings: one that is not a user id is
    // nobody here, and must not reach the `uuid` column.
    if (!z.uuid().safeParse(userId).success) return null;
    // No user ends the session: the account was deleted after the sign-in.
    return (await this.users.findById(userId)) ?? null;
  }
}
