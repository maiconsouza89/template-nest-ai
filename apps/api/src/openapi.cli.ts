import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { type NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { configureRouting } from './configure-app.js';
import { createOpenApiDocument } from './http/openapi.js';

// The `openapi` script: writes the OpenAPI document to `openapi.json`, at the
// root of the app, without listening. The file is committed, and the CI fails
// when it differs from what this writes.

// From `dist/`, wherever the command runs.
const OUTPUT = join(import.meta.dirname, '..', 'openapi.json');

const app = await NestFactory.create<NestNodeApplication>(
  AppModule,
  new NodeAdapter(),
  // Builds the module graph without creating providers or running lifecycle
  // hooks: no environment, database or SMTP server is needed.
  // Only errors: every run would print the boot lines and the preview warning.
  { preview: true, logger: ['error'] },
);
// Not `configureApp`: it uses providers the preview mode does not create.
configureRouting(app);
await writeFile(
  OUTPUT,
  `${JSON.stringify(createOpenApiDocument(app), null, 2)}\n`,
);
await app.close();
console.log(`Wrote ${OUTPUT}.`);
