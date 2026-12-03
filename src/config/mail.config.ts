import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

/** Inject with `@Inject(mailConfig.KEY) config: ConfigType<typeof mailConfig>`. */
export const mailConfig = registerAs('mail', () => {
  const env = loadEnv();
  return {
    smtpUrl: env.SMTP_URL,
    from: env.MAIL_FROM,
  };
});
