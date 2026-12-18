import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, asc, count, eq, gt, ilike, sql } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { containsPattern } from '../database/like.js';
import {
  mapPage,
  type Page,
  type PageParams,
  toPage,
} from '../database/page.js';
import { users } from '../users/users.table.js';
import { encodeMemberCursor, type MemberCursor } from './member-cursor.js';
import {
  type Organization,
  organizationMembers,
  type OrganizationRole,
  organizations,
} from './organizations.table.js';

/**
 * An organization as one of its members sees it: with their role in it, and
 * how many members and owners it has.
 */
export type MemberOrganization = Organization & {
  role: OrganizationRole;
  memberCount: number;
  ownerCount: number;
};

/** A member of an organization. */
export interface Member {
  userId: string;
  email: string;
  name: string | null;
  photoKey: string | null;
  role: OrganizationRole;
  joinedAt: Date;
}

/** Which page of members to read: `limit` after `after`, those matching `q`. */
export interface MemberPageParams {
  limit: number;
  /** A part of the email, whatever the case. */
  q?: string;
  after?: MemberCursor;
}

// How many members of the organization of the row there are, the owners
// only with `owners`: a subquery per row, over the primary key. The
// `organization_members` inside is its own: `organizations.id` is the row's.
const membersOfRow = (owners?: 'owners') =>
  sql<number>`(select count(*) from ${organizationMembers} where ${organizationMembers.organizationId} = ${organizations.id}${owners ? sql` and ${organizationMembers.role} = 'owner'` : sql``})`.mapWith(
    Number,
  );

const memberOrganizationColumns = {
  id: organizations.id,
  name: organizations.name,
  logoKey: organizations.logoKey,
  role: organizationMembers.role,
  memberCount: membersOfRow(),
  ownerCount: membersOfRow('owners'),
  createdAt: organizations.createdAt,
  updatedAt: organizations.updatedAt,
};

// The membership of `userId` in `organizationId`: the primary key.
const membershipOf = (organizationId: string, userId: string) =>
  and(
    eq(organizationMembers.organizationId, organizationId),
    eq(organizationMembers.userId, userId),
  );

const memberColumns = {
  userId: organizationMembers.userId,
  email: users.email,
  name: users.name,
  photoKey: users.photoKey,
  role: organizationMembers.role,
  joinedAt: organizationMembers.createdAt,
};

// The members who joined after `cursor`, or at the same instant with a
// greater user id. A row comparison: the index starts the walk at the cursor.
const afterMember = ({ joinedAt, userId }: MemberCursor) =>
  sql`(${organizationMembers.createdAt}, ${organizationMembers.userId}) > (${joinedAt}::timestamptz, ${userId}::uuid)`;

// A user reaches an organization only through a membership: every read for a
// user joins `organization_members` on them.
@Injectable()
export class OrganizationsRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  async create(name: string): Promise<Organization> {
    const [created] = await this.txHost.tx
      .insert(organizations)
      .values({ name })
      .returning();
    return created;
  }

  async addMember(
    organizationId: string,
    userId: string,
    role: OrganizationRole,
  ): Promise<void> {
    await this.txHost.tx
      .insert(organizationMembers)
      .values({ organizationId, userId, role });
  }

  /** Adds the membership unless there is one: then its role stays. */
  async addMemberUnlessMember(
    organizationId: string,
    userId: string,
    role: OrganizationRole,
  ): Promise<void> {
    await this.txHost.tx
      .insert(organizationMembers)
      .values({ organizationId, userId, role })
      .onConflictDoNothing();
  }

  async findForMember(
    organizationId: string,
    userId: string,
  ): Promise<MemberOrganization | undefined> {
    const [organization] = await this.txHost.tx
      .select(memberOrganizationColumns)
      .from(organizationMembers)
      .innerJoin(
        organizations,
        eq(organizations.id, organizationMembers.organizationId),
      )
      .where(membershipOf(organizationId, userId));
    return organization;
  }

  async findPageForMember(
    userId: string,
    { limit, cursor }: PageParams,
  ): Promise<Page<MemberOrganization>> {
    // Keyset paging: no OFFSET, and one row more than the page to learn
    // whether there is a next one.
    const rows = await this.txHost.tx
      .select(memberOrganizationColumns)
      .from(organizationMembers)
      .innerJoin(
        organizations,
        eq(organizations.id, organizationMembers.organizationId),
      )
      .where(
        and(
          eq(organizationMembers.userId, userId),
          cursor ? gt(organizationMembers.organizationId, cursor) : undefined,
        ),
      )
      .orderBy(asc(organizationMembers.organizationId))
      .limit(limit + 1);
    return toPage(rows, limit);
  }

  /** Every organization of the member, by id: no page. */
  async findAllForMember(userId: string): Promise<MemberOrganization[]> {
    return this.txHost.tx
      .select(memberOrganizationColumns)
      .from(organizationMembers)
      .innerJoin(
        organizations,
        eq(organizations.id, organizationMembers.organizationId),
      )
      .where(eq(organizationMembers.userId, userId))
      .orderBy(asc(organizationMembers.organizationId));
  }

  async rename(organizationId: string, name: string): Promise<void> {
    await this.txHost.tx
      .update(organizations)
      .set({ name })
      .where(eq(organizations.id, organizationId));
  }

  /**
   * Writes the key of the logo, `null` for none, and returns the one the row
   * held; `undefined` when there is no such organization. The row stays
   * locked until the transaction ends, so two writes read the key one after
   * the other: the file of each previous key is deleted once.
   */
  async setLogoKey(
    organizationId: string,
    logoKey: string | null,
  ): Promise<
    { previousKey: string | null; organization: Organization } | undefined
  > {
    const [current] = await this.txHost.tx
      .select({ logoKey: organizations.logoKey })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      // As `lock` does: members can still be added meanwhile.
      .for('no key update');
    if (!current) return undefined;
    const [organization] = await this.txHost.tx
      .update(organizations)
      .set({ logoKey })
      .where(eq(organizations.id, organizationId))
      .returning();
    return { previousKey: current.logoKey, organization };
  }

  /**
   * Locks the organization until the transaction ends, so the changes to it
   * and its members happen one at a time: the roles read after the lock are
   * still the roles when the change is written. Locks only when `userId` is a
   * member: someone else holds no lock on it. Does not block members being
   * added, nor reads. Call it inside `@Transactional()`, then read the members
   * in a query of their own: this one may return a membership read before the
   * wait. Resolves the name of the organization, `undefined` for someone
   * who is not a member.
   */
  async lock(
    organizationId: string,
    userId: string,
  ): Promise<string | undefined> {
    const [locked] = await this.txHost.tx
      .select({ name: organizations.name })
      .from(organizations)
      .innerJoin(
        organizationMembers,
        eq(organizationMembers.organizationId, organizations.id),
      )
      .where(membershipOf(organizationId, userId))
      .for('no key update', { of: organizations });
    return locked?.name;
  }

  async findMember(
    organizationId: string,
    userId: string,
  ): Promise<Member | undefined> {
    const [member] = await this.txHost.tx
      .select(memberColumns)
      .from(organizationMembers)
      .innerJoin(users, eq(users.id, organizationMembers.userId))
      .where(membershipOf(organizationId, userId));
    return member;
  }

  // `email` as stored: in lower case.
  async hasMemberWithEmail(
    organizationId: string,
    email: string,
  ): Promise<boolean> {
    const [member] = await this.txHost.tx
      .select({ userId: organizationMembers.userId })
      .from(organizationMembers)
      .innerJoin(users, eq(users.id, organizationMembers.userId))
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          eq(users.email, email),
        ),
      );
    return member !== undefined;
  }

  /**
   * The members in the order they joined, the user id breaking the ties of
   * the same instant: the index on `(organization_id, created_at, user_id)`.
   */
  async findMemberPage(
    organizationId: string,
    { limit, q, after }: MemberPageParams,
  ): Promise<Page<Member>> {
    const joinedAt = organizationMembers.createdAt;
    const rows = await this.txHost.tx
      .select({
        ...memberColumns,
        // For the cursor: in UTC, to the microsecond the column keeps.
        joinedAtText: sql<string>`to_char(${joinedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(organizationMembers)
      .innerJoin(users, eq(users.id, organizationMembers.userId))
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          q ? ilike(users.email, containsPattern(q)) : undefined,
          after ? afterMember(after) : undefined,
        ),
      )
      .orderBy(asc(joinedAt), asc(organizationMembers.userId))
      .limit(limit + 1);
    const page = toPage(rows, limit, (row) =>
      encodeMemberCursor({ joinedAt: row.joinedAtText, userId: row.userId }),
    );
    return mapPage(
      page,
      ({ userId, email, name, photoKey, role, joinedAt }) => ({
        userId,
        email,
        name,
        photoKey,
        role,
        joinedAt,
      }),
    );
  }

  async countOwners(organizationId: string): Promise<number> {
    const [{ owners }] = await this.txHost.tx
      .select({ owners: count() })
      .from(organizationMembers)
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          eq(organizationMembers.role, 'owner'),
        ),
      );
    return owners;
  }

  async setRole(
    organizationId: string,
    userId: string,
    role: OrganizationRole,
  ): Promise<boolean> {
    const updated = await this.txHost.tx
      .update(organizationMembers)
      .set({ role })
      .where(membershipOf(organizationId, userId))
      .returning({ userId: organizationMembers.userId });
    return updated.length === 1;
  }

  /**
   * The members, tasks and invitations go with it: the foreign keys cascade.
   * Resolves the key of the logo the row held, whose file is then the
   * caller's to delete; `undefined` when there is no such organization.
   */
  async delete(
    organizationId: string,
  ): Promise<{ logoKey: string | null } | undefined> {
    const [deleted] = await this.txHost.tx
      .delete(organizations)
      .where(eq(organizations.id, organizationId))
      .returning({ logoKey: organizations.logoKey });
    return deleted;
  }

  async removeMember(organizationId: string, userId: string): Promise<boolean> {
    const deleted = await this.txHost.tx
      .delete(organizationMembers)
      .where(membershipOf(organizationId, userId))
      .returning({ userId: organizationMembers.userId });
    return deleted.length === 1;
  }
}
