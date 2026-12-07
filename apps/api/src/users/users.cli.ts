import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConfigModule } from '../config/config.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { UsersModule } from './users.module.js';
import { UsersService } from './users.service.js';

// The `users:promote <email>` script: makes an existing user an admin. A
// failure (no such user, invalid environment) exits with 1.

// Only what the command needs: no HTTP server, no mailer.
@Module({ imports: [AppConfigModule, DatabaseModule, UsersModule] })
class UsersCliModule {}

const args = process.argv.slice(2);
const email = args[0]?.trim();
if (args.length !== 1 || !email) {
  console.error(
    'Usage: users:promote <email> (in the image: node dist/users/users.cli.js <email>)',
  );
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(UsersCliModule, {
  logger: ['error', 'warn'],
});
try {
  const user = await app.get(UsersService).promoteToAdmin(email);
  console.log(`${user.email} is now an admin.`);
} finally {
  await app.close();
}
