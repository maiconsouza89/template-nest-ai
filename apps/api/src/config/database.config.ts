import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

/** Inject with `@Inject(databaseConfig.KEY) config: ConfigType<typeof databaseConfig>`. */
export const databaseConfig = registerAs('database', () => {
  const env = loadEnv();
  return {
    url: env.DATABASE_URL,
  };
});
