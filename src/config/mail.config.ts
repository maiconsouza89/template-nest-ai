import { registerAs } from '@nestjs/config';
import { readEnv } from './env.schema.js';

/** Inject with `@Inject(mailConfig.KEY) config: ConfigType<typeof mailConfig>`. */
export const mailConfig = registerAs('mail', () => {
  const env = readEnv();
  return {
    smtpUrl: env.SMTP_URL,
    from: env.MAIL_FROM,
  };
});
