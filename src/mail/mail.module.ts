import { join } from 'node:path';
import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { FileTemplateEngine, MailModule, SmtpTransport } from '@nestjs/mail';
import { appConfig } from '../config/app.config.js';
import { mailConfig } from '../config/mail.config.js';

/**
 * Registers the mailer: SMTP from `SMTP_URL`, sender from `MAIL_FROM` and the
 * templates of `src/mail/templates/`. Inject `Mailer` from any module and send
 * with `mailer.send({ to, subject, template, context })` or a mail class.
 *
 * A send is tried 3 times, waiting up to 1s and then up to 2s (the waits are
 * jittered), before it throws. Errors that a retry cannot fix (an invalid
 * message, a 5xx SMTP reply) throw at once.
 */
@Module({
  imports: [
    MailModule.forRootAsync({
      inject: [mailConfig.KEY, appConfig.KEY],
      useFactory: (
        mail: ConfigType<typeof mailConfig>,
        app: ConfigType<typeof appConfig>,
      ) => ({
        transport: new SmtpTransport({
          url: mail.smtpUrl,
          // The defaults run from 30s to 5m per step: with the retries, a
          // server that is down or stalls would hold a send, and the request
          // awaiting it, for minutes.
          timeouts: {
            connect: '5s',
            greeting: '5s',
            command: '10s',
            data: '30s',
          },
        }),
        from: mail.from,
        templates: new FileTemplateEngine({
          dir: join(import.meta.dirname, 'templates'),
          layout: 'layout',
          // In development an edited template shows up without a restart.
          cache: app.nodeEnv !== 'development',
        }),
        // The package's defaults, written out so an upgrade cannot change them.
        retry: {
          attempts: 3,
          backoff: { delay: '1s', factor: 2, maxDelay: '30s', jitter: 'full' },
        },
      }),
    }),
  ],
})
export class AppMailModule {}
