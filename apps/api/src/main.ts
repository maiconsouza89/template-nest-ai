// Temporary comment: proves that a change to the API alone skips the e2e of the web (CA-04 of the spec 008).
import { ShutdownSignal } from '@nestjs/common';
import { ConfigModule, type ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { appConfig } from './config/app.config.js';
import { httpConfig } from './config/http.config.js';
import { configureApp, createHttpAdapter } from './configure-app.js';

async function bootstrap() {
  // The adapter is built before the app, so its options cannot be injected:
  // wait for `.env` to be loaded and read the namespace directly.
  await ConfigModule.envVariablesLoaded;
  const http = httpConfig();
  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    createHttpAdapter(http),
    // Holds the boot lines until `configureApp` installs the logger.
    { bufferLogs: true },
  );
  const { port } = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
  configureApp(app, http);
  // Exits with 0 after the shutdown hooks: Nest's default re-sends the signal,
  // which an orchestrator reports as a failure and PID 1 of a container ignores.
  app.enableShutdownHooks([ShutdownSignal.SIGTERM, ShutdownSignal.SIGINT], {
    useProcessExit: true,
  });
  // 0.0.0.0 so the app is reachable from outside a container.
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
