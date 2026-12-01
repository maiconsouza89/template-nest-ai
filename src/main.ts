import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { appConfig } from './config/app.config.js';
import { configureApp } from './configure-app.js';
import { createAppLogger } from './http/app-logger.js';

async function bootstrap() {
  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    new NodeAdapter(),
    // Holds the boot lines until the logger below, which depends on the
    // configuration, is in place.
    { bufferLogs: true },
  );
  const { nodeEnv, port } = app.get<ConfigType<typeof appConfig>>(
    appConfig.KEY,
  );
  app.useLogger(createAppLogger(nodeEnv));
  configureApp(app);
  // 0.0.0.0 so the app is reachable from outside a container.
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
