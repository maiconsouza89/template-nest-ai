import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, asc, count, eq, gt } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { type Page, type PageParams, toPage } from '../database/page.js';
import { users } from '../users/users.table.js';
import {
  type Organization,
  organizationMembers,
  type OrganizationRole,
  organizations,
} from './organizations.table.js';

/** An organization as one of its members sees it: with their role in it. */
export type MemberOrganization = Organization & { role: OrganizationRole };

/** A member of an organization. */
export interface Member {
  userId: string;
  email: string;
  role: OrganizationRole;
  joinedAt: Date;
}

const memberOrganizationColumns = {
  id: organizations.id,
  name: organizations.name,
  role: organizationMembers.role,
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
  role: organizationMembers.role,
  joinedAt: organizationMembers.createdAt,
};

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

  async rename(organizationId: string, name: string): Promise<Organization> {
    const [updated] = await this.txHost.tx
      .update(organizations)
      .set({ name })
      .where(eq(organizations.id, organizationId))
      .returning();
    return updated;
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

  async findMemberPage(
    organizationId: string,
    { limit, cursor }: PageParams,
  ): Promise<Page<Member>> {
    const rows = await this.txHost.tx
      .select(memberColumns)
      .from(organizationMembers)
      .innerJoin(users, eq(users.id, organizationMembers.userId))
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          cursor ? gt(organizationMembers.userId, cursor) : undefined,
        ),
      )
      .orderBy(asc(organizationMembers.userId))
      .limit(limit + 1);
    return toPage(rows, limit, (member) => member.userId);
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

  /** The members, tasks and invitations go with it: the foreign keys cascade. */
  async delete(organizationId: string): Promise<boolean> {
    const deleted = await this.txHost.tx
      .delete(organizations)
      .where(eq(organizations.id, organizationId))
      .returning({ id: organizations.id });
    return deleted.length === 1;
  }

  async removeMember(organizationId: string, userId: string): Promise<boolean> {
    const deleted = await this.txHost.tx
      .delete(organizationMembers)
      .where(membershipOf(organizationId, userId))
      .returning({ userId: organizationMembers.userId });
    return deleted.length === 1;
  }
}
