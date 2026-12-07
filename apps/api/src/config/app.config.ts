import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

/** Inject with `@Inject(appConfig.KEY) config: ConfigType<typeof appConfig>`. */
export const appConfig = registerAs('app', () => {
  const env = loadEnv();
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
  };
});
