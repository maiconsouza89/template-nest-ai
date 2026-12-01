import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { appConfig } from '../config/app.config.js';
import { DatabaseModule } from '../database/database.module.js';
import { HealthController } from './health.controller.js';

/**
 * Serves `GET /health` and `GET /ready`. After SIGTERM both answer 503 and
 * the app keeps serving for `SHUTDOWN_DELAY_MS` before it closes.
 */
@Module({
  imports: [
    DatabaseModule,
    TerminusModule.forRootAsync({
      inject: [appConfig.KEY],
      useFactory: (config: ConfigType<typeof appConfig>) => ({
        gracefulShutdownTimeoutMs: config.shutdownDelayMs,
      }),
    }),
  ],
  controllers: [HealthController],
})
export class HealthModule {}
