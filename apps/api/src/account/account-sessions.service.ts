import { type SessionRecord, SessionService } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { CurrentSessionError, SessionNotFoundError } from './account.errors.js';

/** The sessions of the signed-in account, through the package's `SessionService`. */
@Injectable()
export class AccountSessionsService {
  constructor(private readonly sessions: SessionService) {}

  /**
   * The live sessions of the account: the one of the request first, then the
   * others from the latest activity to the oldest.
   */
  async list(userId: string, currentId: string): Promise<SessionRecord[]> {
    const live = await this.sessions.list(userId);
    const rank = (session: SessionRecord) =>
      session.id === currentId ? Infinity : session.lastActiveAt.getTime();
    return live.toSorted((a, b) => rank(b) - rank(a));
  }

  /**
   * Ends a session of the account. Rejects with `CurrentSessionError` for the
   * one of the request, and with `SessionNotFoundError` for one of another
   * account, one that already ended or one that never existed.
   */
  async end(
    userId: string,
    currentId: string,
    sessionId: string,
  ): Promise<void> {
    if (sessionId === currentId) throw new CurrentSessionError();
    // `revoke` checks the owner: `false` for another account's session.
    if (!(await this.sessions.revoke(sessionId, { userId }))) {
      throw new SessionNotFoundError();
    }
  }

  /** Ends every session of the account but the one of the request. */
  endOthers(userId: string, currentId: string): Promise<void> {
    return this.sessions.revokeAll(userId, { except: currentId });
  }
}
