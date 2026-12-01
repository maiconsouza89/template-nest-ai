import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { DatabaseProbe } from '../database/database.probe.js';

// A probe that waits longer than this is as good as failed: the orchestrator
// has its own, short, timeout.
const DATABASE_TIMEOUT = '2s';

/**
 * The probes of the orchestrator, at the root, outside `/api/v1`. A failed
 * check is a 503 problem like any other error; what failed goes to the log,
 * not to the response. That is why Terminus does not document the routes: its
 * 503 has another body.
 */
@Controller({ version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly database: DatabaseProbe,
  ) {}

  /**
   * Liveness: the process answers. It checks no dependency, because a restart
   * does not fix a database that is down.
   */
  @Get('health')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({ description: 'The process is up.' })
  live(): Promise<HealthCheckResult> {
    return this.health.check([]);
  }

  /** Readiness: the app can serve requests, so the database answers. */
  @Get('ready')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({ description: 'The app can serve requests.' })
  ready(): Promise<HealthCheckResult> {
    return this.health.check([
      () =>
        this.indicators
          .check('database')
          .attempt(async () => {
            await this.database.ping();
          })
          .withTimeout(DATABASE_TIMEOUT),
    ]);
  }
}
