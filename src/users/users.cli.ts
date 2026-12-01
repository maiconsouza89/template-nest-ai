import { type INestApplicationContext, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { appConfig } from '../config/app.config.js';
import { DatabaseModule } from '../database/database.module.js';
import { createAppLogger } from '../http/app-logger.js';
import { UserNotFoundError } from './users.errors.js';
import { UsersModule } from './users.module.js';
import { UsersService } from './users.service.js';

type Output = Pick<Console, 'log' | 'error'>;
type Users = Pick<UsersService, 'promoteToAdmin'>;

/** What the process exits with. */
export const EXIT = { ok: 0, userNotFound: 1, usage: 2, failed: 3 } as const;

/**
 * `npm run users:promote -- <email>`: makes an existing user an admin. Runs
 * the compiled code, like `start:prod`: build first.
 *
 * `connect` is only called with valid arguments, so the usage is printed
 * without a database or a valid environment. Resolves with the exit code.
 */
export async function promote(
  args: string[],
  connect: () => Promise<Users>,
  output: Output = console,
): Promise<number> {
  const [email] = args;
  if (args.length !== 1 || !email.trim()) {
    output.error('Usage: npm run users:promote -- <email>');
    return EXIT.usage;
  }
  try {
    const users = await connect();
    const user = await users.promoteToAdmin(email);
    output.log(`${user.email} is now an admin.`);
    // The operator chose the account by its address: say when nobody has
    // proved to own it.
    if (!user.emailVerified) {
      output.log('Warning: this account has not verified its email.');
    }
    return EXIT.ok;
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      output.error(`No user has the email ${email}.`);
      return EXIT.userNotFound;
    }
    // Invalid environment, database unreachable: not the answer "no such
    // user", so a script can tell them apart.
    output.error('users:promote failed.', error);
    return EXIT.failed;
  }
}

// Only when run as a program, not when a test imports `promote`.
if (import.meta.main) {
  let app: INestApplicationContext | undefined;
  try {
    process.exitCode = await promote(process.argv.slice(2), async () => {
      // Imported here because importing it already validates the environment.
      const { AppConfigModule } = await import('../config/config.module.js');
      // Only the modules the command needs: no HTTP server, no mailer.
      @Module({ imports: [AppConfigModule, DatabaseModule, UsersModule] })
      class UsersCliModule {}

      app = await NestFactory.createApplicationContext(UsersCliModule, {
        bufferLogs: true,
        // Reject instead of exiting, so `promote` reports the failure.
        abortOnError: false,
      });
      const { nodeEnv } = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
      // The logger of the app, without the boot lines: the output is the result.
      const logger = createAppLogger(nodeEnv);
      logger.setLogLevels(['error', 'warn']);
      app.useLogger(logger);
      return app.get(UsersService);
    });
  } finally {
    await app?.close();
  }
}
