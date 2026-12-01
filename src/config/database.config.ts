import { registerAs } from '@nestjs/config';
import { readEnv } from './env.schema.js';

/** Inject with `@Inject(databaseConfig.KEY) config: ConfigType<typeof databaseConfig>`. */
export const databaseConfig = registerAs('database', () => {
  const env = readEnv();
  return {
    url: env.DATABASE_URL,
  };
});
