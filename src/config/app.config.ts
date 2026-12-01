import { registerAs } from '@nestjs/config';
import { readEnv } from './env.schema.js';

/** Inject with `@Inject(appConfig.KEY) config: ConfigType<typeof appConfig>`. */
export const appConfig = registerAs('app', () => {
  const env = readEnv();
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
  };
});
