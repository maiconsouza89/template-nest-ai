import { z } from 'zod';

// The bodies of `/health` and `/ready` when they answer 200: the
// `HealthCheckResult` of Terminus, and their OpenAPI components. A failed
// check answers a 503 problem instead, so `error` is always empty.

const noChecksSchema = z.object({}).describe('Always empty.');

export const livenessResponseSchema = z
  .object({
    status: z.literal('ok'),
    info: noChecksSchema,
    error: noChecksSchema,
    details: noChecksSchema,
  })
  .meta({
    id: 'LivenessResponse',
    example: { status: 'ok', info: {}, error: {}, details: {} },
  });

// One entry per check, by its name. Terminus adds what it measured to the
// status, such as the `responseTime` of the database, in ms.
const checksSchema = z.record(
  z.string(),
  z.looseObject({ status: z.literal('up') }),
);

export const readinessResponseSchema = z
  .object({
    status: z.literal('ok'),
    info: checksSchema.describe('The checks that passed: all of them.'),
    error: noChecksSchema,
    details: checksSchema.describe('Every check.'),
  })
  .meta({
    id: 'ReadinessResponse',
    example: {
      status: 'ok',
      info: { database: { status: 'up', responseTime: 3 } },
      error: {},
      details: { database: { status: 'up', responseTime: 3 } },
    },
  });
