import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { appConfig } from './app.config.js';
import { authConfig } from './auth.config.js';
import { databaseConfig } from './database.config.js';
import { httpConfig } from './http.config.js';
import { mailConfig } from './mail.config.js';
import { organizationsConfig } from './organizations.config.js';
import { storageConfig } from './storage.config.js';

// Copies `.env` to `process.env` and registers the typed namespaces, which
// validate it at boot (`loadEnv`). Global: inject a namespace by its `KEY`.
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        appConfig,
        authConfig,
        databaseConfig,
        httpConfig,
        mailConfig,
        organizationsConfig,
        storageConfig,
      ],
    }),
  ],
})
export class AppConfigModule {}
