import { NestFactory } from '@nestjs/core';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    new NodeAdapter(),
  );
  configureApp(app);
  // 0.0.0.0 so the app is reachable from outside a container.
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();
