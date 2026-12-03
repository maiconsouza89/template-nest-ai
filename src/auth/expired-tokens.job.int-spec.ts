import { AuthorizationModule } from '@nestjs/authorization';
import { InMemoryMailTransport, MailModule } from '@nestjs/mail';
import type { TestingModule } from '@nestjs/testing';
import { authenticationStorageProvider } from '../../test/authentication-storage.js';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import {
  organizationInvitations,
  organizations,
} from '../organizations/organizations.table.js';
import { users } from '../users/users.table.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { emailTokens } from './email-tokens.table.js';
import { ExpiredTokensJob } from './expired-tokens.job.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';
import {
  refreshTokens,
  revokedRefreshTokenFamilies,
} from './refresh-tokens.table.js';

const HOUR_MS = 60 * 60 * 1000;

describe('ExpiredTokensJob', () => {
  let module: TestingModule;
  let db: Database;
  let job: ExpiredTokensJob;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      imports: [
        OrganizationsModule,
        AuthorizationModule.forRoot(),
        MailModule.forRoot({ transport: new InMemoryMailTransport() }),
      ],
      providers: [
        ExpiredTokensJob,
        DrizzleRefreshTokenStore,
        DrizzleEmailTokenStore,
        authenticationStorageProvider(),
      ],
    });
    db = testDatabase(module);
    job = module.get(ExpiredTokensJob);
  });

  afterAll(async () => {
    await module.close();
  });

  it('deletes the expired rows of the four tables, and only those', async () => {
    const past = new Date(Date.now() - HOUR_MS);
    const future = new Date(Date.now() + HOUR_MS);
    const refreshToken = (id: string, familyExpiresAt: Date) => ({
      id,
      familyId: id,
      userId: 'user',
      createdAt: past,
      expiresAt: familyExpiresAt,
      familyExpiresAt,
    });
    const emailToken = (id: string, expiresAt: Date) => ({
      id,
      purpose: 'password-reset' as const,
      userId: 'user',
      email: 'ana@example.com',
      createdAt: past,
      expiresAt,
    });
    await db
      .insert(refreshTokens)
      .values([refreshToken('expired', past), refreshToken('live', future)]);
    await db.insert(revokedRefreshTokenFamilies).values([
      { familyId: 'expired', expiresAt: past },
      { familyId: 'live', expiresAt: future },
    ]);
    await db
      .insert(emailTokens)
      .values([emailToken('expired', past), emailToken('live', future)]);

    const [{ id: invitedBy }] = await db
      .insert(users)
      .values({ email: 'ana@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
    const [{ id: organizationId }] = await db
      .insert(organizations)
      .values({ name: 'Acme' })
      .returning({ id: organizations.id });
    const invitation = (email: string, expiresAt: Date) => ({
      organizationId,
      email,
      role: 'member' as const,
      invitedBy,
      tokenHash: email,
      expiresAt,
    });
    await db
      .insert(organizationInvitations)
      .values([
        invitation('expired@example.com', past),
        invitation('live@example.com', future),
      ]);

    await job.deleteExpired();

    const ids = (rows: { id: string }[]) => rows.map((row) => row.id);
    expect(ids(await db.select().from(refreshTokens))).toEqual(['live']);
    expect(await db.select().from(revokedRefreshTokenFamilies)).toEqual([
      { familyId: 'live', expiresAt: future },
    ]);
    expect(ids(await db.select().from(emailTokens))).toEqual(['live']);
    expect(
      (await db.select().from(organizationInvitations)).map((row) => row.email),
    ).toEqual(['live@example.com']);
  });
});
