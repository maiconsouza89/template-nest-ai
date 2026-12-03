import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';

@Injectable()
export class ExpiredTokensJob {
  constructor(
    private readonly refreshTokens: DrizzleRefreshTokenStore,
    private readonly emailTokens: DrizzleEmailTokenStore,
  ) {}

  // Runs on every instance: the deletes are idempotent, so no lock.
  @Cron(CronExpression.EVERY_HOUR)
  async deleteExpired(): Promise<void> {
    const now = new Date();
    await Promise.all([
      this.refreshTokens.deleteExpired(now),
      this.emailTokens.deleteExpired(now),
    ]);
  }
}
