import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

const INVITATION_TTL_DAYS = 7;

/** Inject with `@Inject(organizationsConfig.KEY) config: ConfigType<typeof organizationsConfig>`. */
export const organizationsConfig = registerAs('organizations', () => {
  const env = loadEnv();
  return {
    invitationUrl: env.ORGANIZATION_INVITATION_URL,
    // Without a trailing slash: a link appends `/<id>`.
    organizationUrl: env.ORGANIZATION_URL.replace(/\/+$/, ''),
    invitationTtlDays: INVITATION_TTL_DAYS,
  };
});
