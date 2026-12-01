import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AppMailModule } from './mail/mail.module.js';

@Module({
  imports: [AppConfigModule, DatabaseModule, AppMailModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
