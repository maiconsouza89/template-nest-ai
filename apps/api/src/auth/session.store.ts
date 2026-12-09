import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, eq, lt, lte } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { sessions } from './sessions.table.js';

type SessionRow = typeof sessions.$inferSelect;

// The contract wants optional fields absent, never `null`.
function toRecord({ mfa, metadata, ...record }: SessionRow): SessionRecord {
  return { ...record, ...(mfa && { mfa }), ...(metadata && { metadata }) };
}

// Registers itself as the `sessions` store of `@nestjs/authentication`,
// whose contract suite checks each method. The package checks the expiry of
// what it reads: an expired session may still be here, until the job of
// expired tokens deletes it.
@Injectable()
export class DrizzleSessionStore implements SessionStore {
  constructor(
    private readonly txHost: TransactionHost<DatabaseAdapter>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [row] = await this.txHost.tx
      .select()
      .from(sessions)
      .where(eq(sessions.id, id));
    return row && toRecord(row);
  }

  async createSession({
    id,
    userId,
    createdAt,
    expiresAt,
    lastActiveAt,
    mfa,
    metadata,
  }: SessionRecord): Promise<void> {
    // Named fields: one the package adds to its record stays out until it
    // has a column.
    await this.txHost.tx.insert(sessions).values({
      id,
      userId,
      createdAt,
      expiresAt,
      lastActiveAt,
      mfa,
      metadata,
    });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    // One conditional write: a session a sign-out deleted stays deleted,
    // and an older touch never moves the time back.
    await this.txHost.tx
      .update(sessions)
      .set({ lastActiveAt })
      .where(and(eq(sessions.id, id), lt(sessions.lastActiveAt, lastActiveAt)));
  }

  async deleteSession(id: string): Promise<boolean> {
    // Whether this call deleted it: of a rotation and a sign-out of one
    // session, only one wins.
    const deleted = await this.txHost.tx
      .delete(sessions)
      .where(eq(sessions.id, id))
      .returning({ id: sessions.id });
    return deleted.length === 1;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.txHost.tx
      .select()
      .from(sessions)
      .where(eq(sessions.userId, userId));
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.txHost.tx.delete(sessions).where(eq(sessions.userId, userId));
  }

  // Past the absolute expiry. One idle for longer than its timeout is
  // refused already, and goes when it reaches this one.
  async deleteExpired(now: Date): Promise<void> {
    await this.txHost.tx.delete(sessions).where(lte(sessions.expiresAt, now));
  }
}
