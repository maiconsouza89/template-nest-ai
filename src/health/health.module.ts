import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { appConfig } from '../config/app.config.js';
import { DatabaseModule } from '../database/database.module.js';
import { HealthController } from './health.controller.js';

// How long the app keeps serving after SIGTERM, with the probes answering
// 503, so the load balancer stops routing to it before it closes.
const SHUTDOWN_DELAY_MS = 5_000;

@Module({
  imports: [
    DatabaseModule,
    TerminusModule.forRootAsync({
      inject: [appConfig.KEY],
      useFactory: (config: ConfigType<typeof appConfig>) => ({
        gracefulShutdownTimeoutMs:
          config.nodeEnv === 'production' ? SHUTDOWN_DELAY_MS : 0,
      }),
    }),
  ],
  controllers: [HealthController],
})
export class HealthModule {}
