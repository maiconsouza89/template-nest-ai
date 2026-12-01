import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { appConfig } from './app.config.js';
import { authConfig } from './auth.config.js';
import { databaseConfig } from './database.config.js';
import { httpConfig } from './http.config.js';
import { mailConfig } from './mail.config.js';
import { validateEnv } from './env.schema.js';

/**
 * Loads `.env`, validates the environment at boot and registers the typed
 * namespaces. Global: inject a namespace by its `KEY` from any module.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      load: [appConfig, authConfig, databaseConfig, httpConfig, mailConfig],
    }),
  ],
})
export class AppConfigModule {}
