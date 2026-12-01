import { Public } from '@nestjs/authentication';
import {
  Controller,
  Get,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  type HealthIndicatorFunction,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { DatabaseProbe } from '../database/database.probe.js';
import { ExpectedUnavailableException } from '../http/expected-unavailable.exception.js';

// A probe that waits longer than this is as good as failed: the orchestrator
// has its own, short, timeout.
const DATABASE_TIMEOUT = '2s';

/**
 * The probes of the orchestrator, at the root, outside `/api/v1`. A failed
 * check is a 503 problem like any other error; what failed goes to the log,
 * not to the response. That is why Terminus does not document the routes: its
 * 503 has another body. Public: the orchestrator has no credentials. Not
 * rate limited: every probe comes from the same few addresses.
 */
@Public()
@SkipThrottle()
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
    return this.check([]);
  }

  /** Readiness: the app can serve requests, so the database answers. */
  @Get('ready')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({ description: 'The app can serve requests.' })
  ready(): Promise<HealthCheckResult> {
    return this.check([
      () =>
        this.indicators
          .check('database')
          .attempt(async () => {
            await this.database.ping();
          })
          .withTimeout(DATABASE_TIMEOUT),
    ]);
  }

  /**
   * Terminus logs what failed and throws a 503. It is rethrown as the kind
   * the error filter does not log again.
   */
  private async check(
    indicators: HealthIndicatorFunction[],
  ): Promise<HealthCheckResult> {
    try {
      return await this.health.check(indicators);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw new ExpectedUnavailableException(error.getResponse(), {
          cause: error,
        });
      }
      throw error;
    }
  }
}
