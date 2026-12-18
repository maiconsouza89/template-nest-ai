import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, asc, eq, getColumns, gt, inArray, lte, sql } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { type Page, type PageParams, toPage } from '../database/page.js';
import { type Person, users } from '../users/users.table.js';
import {
  type Invitation,
  type InvitationRole,
  organizationInvitations,
  organizations,
} from './organizations.table.js';

export type NewInvitation = Omit<
  typeof organizationInvitations.$inferInsert,
  'id' | 'createdAt'
>;

/** What the link of an invitation shows before it is accepted. */
export type InvitationPreview = Pick<
  Invitation,
  'email' | 'role' | 'expiresAt'
> & { organizationName: string };

/**
 * An invitation with who sent it: a member, or someone who was one; `null`
 * once their account is deleted.
 */
export type InvitationWithInviter = Invitation & {
  inviter: Person | null;
};

// An invitation is pending until it expires, at the instant it expires.
const pending = (now: Date) => gt(organizationInvitations.expiresAt, now);

const excluded = (column: string) => sql.raw(`excluded."${column}"`);

@Injectable()
export class OrganizationInvitationsRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  /**
   * Saves the invitation in place of the one the organization has for the
   * email, if any: a new id and token, so the old link and id stop working.
   * One statement, so two concurrent invitations leave one row.
   */
  async save(invitation: NewInvitation): Promise<Invitation> {
    const [saved] = await this.txHost.tx
      .insert(organizationInvitations)
      .values({
        organizationId: invitation.organizationId,
        email: invitation.email,
        role: invitation.role,
        invitedBy: invitation.invitedBy,
        tokenHash: invitation.tokenHash,
        expiresAt: invitation.expiresAt,
      })
      .onConflictDoUpdate({
        target: [
          organizationInvitations.organizationId,
          organizationInvitations.email,
        ],
        set: {
          id: excluded('id'),
          role: excluded('role'),
          invitedBy: excluded('invited_by'),
          tokenHash: excluded('token_hash'),
          createdAt: excluded('created_at'),
          expiresAt: excluded('expires_at'),
        },
      })
      .returning();
    return saved;
  }

  async findPendingPage(
    organizationId: string,
    now: Date,
    { limit, cursor }: PageParams,
  ): Promise<Page<InvitationWithInviter>> {
    // A left join: the invitation of a deleted account stays, with no inviter.
    const rows = await this.txHost.tx
      .select({
        ...getColumns(organizationInvitations),
        inviter: {
          id: users.id,
          email: users.email,
          name: users.name,
          photoKey: users.photoKey,
        },
      })
      .from(organizationInvitations)
      .leftJoin(users, eq(users.id, organizationInvitations.invitedBy))
      .where(
        and(
          eq(organizationInvitations.organizationId, organizationId),
          pending(now),
          cursor ? gt(organizationInvitations.id, cursor) : undefined,
        ),
      )
      .orderBy(asc(organizationInvitations.id))
      .limit(limit + 1);
    return toPage(rows, limit);
  }

  async delete(organizationId: string, id: string): Promise<boolean> {
    const deleted = await this.txHost.tx
      .delete(organizationInvitations)
      .where(
        and(
          eq(organizationInvitations.organizationId, organizationId),
          eq(organizationInvitations.id, id),
        ),
      )
      .returning({ id: organizationInvitations.id });
    return deleted.length === 1;
  }

  /**
   * Deletes and returns the pending invitation of the token, when it is for
   * `email`. One statement: of several concurrent calls, the database lets
   * exactly one delete the row, and only that one gets it back.
   */
  async consume(
    tokenHash: string,
    email: string,
    now: Date,
  ): Promise<Invitation | undefined> {
    const [consumed] = await this.txHost.tx
      .delete(organizationInvitations)
      .where(
        and(
          eq(organizationInvitations.tokenHash, tokenHash),
          eq(organizationInvitations.email, email),
          pending(now),
        ),
      )
      .returning();
    return consumed;
  }

  /** The pending invitation of the token, with the name of its organization. */
  async findPendingPreview(
    tokenHash: string,
    now: Date,
  ): Promise<InvitationPreview | undefined> {
    const [found] = await this.txHost.tx
      .select({
        organizationName: organizations.name,
        email: organizationInvitations.email,
        role: organizationInvitations.role,
        expiresAt: organizationInvitations.expiresAt,
      })
      .from(organizationInvitations)
      .innerJoin(
        organizations,
        eq(organizations.id, organizationInvitations.organizationId),
      )
      .where(
        and(eq(organizationInvitations.tokenHash, tokenHash), pending(now)),
      );
    return found;
  }

  async isPending(tokenHash: string, now: Date): Promise<boolean> {
    const [found] = await this.txHost.tx
      .select({ id: organizationInvitations.id })
      .from(organizationInvitations)
      .where(
        and(eq(organizationInvitations.tokenHash, tokenHash), pending(now)),
      );
    return found !== undefined;
  }

  /** Deletes the invitations `invitedBy` sent to the organization with one of `roles`. */
  async deleteAllOf(organizationId: string): Promise<void> {
    await this.txHost.tx
      .delete(organizationInvitations)
      .where(eq(organizationInvitations.organizationId, organizationId));
  }

  async deleteSentBy(
    organizationId: string,
    invitedBy: string,
    roles: readonly InvitationRole[],
  ): Promise<void> {
    await this.txHost.tx
      .delete(organizationInvitations)
      .where(
        and(
          eq(organizationInvitations.organizationId, organizationId),
          eq(organizationInvitations.invitedBy, invitedBy),
          inArray(organizationInvitations.role, [...roles]),
        ),
      );
  }

  async deleteExpired(now: Date): Promise<void> {
    await this.txHost.tx
      .delete(organizationInvitations)
      .where(lte(organizationInvitations.expiresAt, now));
  }
}
