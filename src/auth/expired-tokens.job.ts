import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';

@Injectable()
export class ExpiredTokensJob {
  constructor(
    private readonly refreshTokens: DrizzleRefreshTokenStore,
    private readonly emailTokens: DrizzleEmailTokenStore,
    private readonly organizations: OrganizationsService,
  ) {}

  // Runs on every instance: the deletes are idempotent, so no lock. The
  // invitations to organizations carry a mailed token too.
  @Cron(CronExpression.EVERY_HOUR)
  async deleteExpired(): Promise<void> {
    const now = new Date();
    await Promise.all([
      this.refreshTokens.deleteExpired(now),
      this.emailTokens.deleteExpired(now),
      this.organizations.deleteExpiredInvitations(now),
    ]);
  }
}
