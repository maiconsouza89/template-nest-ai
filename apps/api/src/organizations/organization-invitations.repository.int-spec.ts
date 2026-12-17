import type { TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { users } from '../users/users.table.js';
import { OrganizationInvitationsRepository } from './organization-invitations.repository.js';
import { organizations } from './organizations.table.js';

describe('OrganizationInvitationsRepository', () => {
  let module: TestingModule;
  let db: Database;
  let repository: OrganizationInvitationsRepository;
  let organizationId: string;
  let ana: string;

  const now = new Date('2026-12-07T12:00:00.000Z');
  const expiresAt = new Date('2026-12-14T12:00:00.000Z');

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      providers: [OrganizationInvitationsRepository],
    });
    db = testDatabase(module);
    repository = module.get(OrganizationInvitationsRepository);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    await db.delete(users);
    await db.delete(organizations);
    [{ id: ana }] = await db
      .insert(users)
      .values({ email: 'ana@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
    [{ id: organizationId }] = await db
      .insert(organizations)
      .values({ name: 'Acme' })
      .returning({ id: organizations.id });
    await repository.save({
      organizationId,
      email: 'bia@example.com',
      role: 'admin',
      invitedBy: ana,
      tokenHash: 'hash-of-bia',
      expiresAt,
    });
  });

  describe('findPendingPreview', () => {
    it('reads the email, the role and the expiry of the invitation, with the name of its organization', async () => {
      await expect(
        repository.findPendingPreview('hash-of-bia', now),
      ).resolves.toEqual({
        organizationName: 'Acme',
        email: 'bia@example.com',
        role: 'admin',
        expiresAt,
      });
    });

    it('finds nothing for another token, or once the invitation expires', async () => {
      await expect(
        repository.findPendingPreview('hash-of-nobody', now),
      ).resolves.toBeUndefined();
      await expect(
        repository.findPendingPreview('hash-of-bia', expiresAt),
      ).resolves.toBeUndefined();
    });
  });
  describe('findPendingPage', () => {
    it('gives who sent each invitation, with their email', async () => {
      const page = await repository.findPendingPage(organizationId, now, {
        limit: 10,
      });

      expect(page).toEqual({
        items: [
          expect.objectContaining({
            email: 'bia@example.com',
            invitedBy: ana,
            inviter: {
              id: ana,
              email: 'ana@example.com',
              name: null,
              photoKey: null,
            },
          }),
        ],
        nextCursor: null,
      });
    });

    it('keeps the invitation of a deleted account, with no inviter', async () => {
      await db.delete(users).where(eq(users.id, ana));

      const page = await repository.findPendingPage(organizationId, now, {
        limit: 10,
      });

      expect(page.items).toEqual([
        expect.objectContaining({
          email: 'bia@example.com',
          invitedBy: null,
          inviter: null,
        }),
      ]);
    });
  });
});
