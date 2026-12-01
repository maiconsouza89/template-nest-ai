import type { ModuleMetadata } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { configureApp } from '../src/configure-app.js';

/**
 * Builds an initialized app the way `main.ts` does: same adapter, same
 * `configureApp`. Close it with `app.close()` when the suite ends.
 */
export async function createTestApp(
  metadata: ModuleMetadata,
): Promise<NestNodeApplication> {
  const moduleFixture = await Test.createTestingModule(metadata).compile();
  const app = moduleFixture.createNestApplication<NestNodeApplication>(
    new NodeAdapter(),
  );
  configureApp(app);
  await app.init();
  return app;
}
