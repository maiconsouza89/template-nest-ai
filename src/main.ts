import { ConfigModule, type ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { appConfig } from './config/app.config.js';
import { httpConfig } from './config/http.config.js';
import { configureApp, createHttpAdapter } from './configure-app.js';
import { createAppLogger } from './http/app-logger.js';

async function bootstrap() {
  // The adapter is built before the app, so its options cannot be injected:
  // wait for `.env` to be loaded and read the namespace directly.
  await ConfigModule.envVariablesLoaded;
  const http = httpConfig();
  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    createHttpAdapter(http),
    // Holds the boot lines until the logger below, which depends on the
    // configuration, is in place.
    { bufferLogs: true },
  );
  const { nodeEnv, port } = app.get<ConfigType<typeof appConfig>>(
    appConfig.KEY,
  );
  app.useLogger(createAppLogger(nodeEnv));
  configureApp(app, http);
  // On SIGTERM or SIGINT, runs the shutdown hooks (the wait of the health
  // module, then closing the server, the pool and the mailer) before exiting.
  app.enableShutdownHooks();
  // 0.0.0.0 so the app is reachable from outside a container.
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
