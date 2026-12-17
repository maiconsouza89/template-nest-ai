import { Public } from '@nestjs/authentication';
import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { DatabaseProbe } from '../database/database.probe.js';
import {
  livenessResponseSchema,
  readinessResponseSchema,
} from './health-check.schema.js';

// The probes of the orchestrator, outside `/api/v1`. A failed check is a 503
// problem like any other error, so Terminus's own documentation, which has
// its 503 body, is off.
@Public()
@SkipThrottle()
@Controller({ version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly database: DatabaseProbe,
  ) {}

  // Liveness checks no dependency: a restart does not fix a database.
  @Get('health')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({
    description: 'The process is up; no check runs.',
    standardSchema: livenessResponseSchema,
  })
  live(): Promise<HealthCheckResult> {
    return this.health.check([]);
  }

  // The bucket of the images stays out on purpose: without it only the
  // uploads fail (503 `storage_unavailable`), while taking the app out of the
  // load balancer would take every other route with them.
  @Get('ready')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({
    description:
      'The app can serve requests: the database answers. The bucket of the images is not checked.',
    standardSchema: readinessResponseSchema,
  })
  ready(): Promise<HealthCheckResult> {
    return this.health.check([
      () =>
        this.indicators
          .check('database')
          .attempt(() => this.database.ping())
          .withTimeout('2s'),
    ]);
  }
}
