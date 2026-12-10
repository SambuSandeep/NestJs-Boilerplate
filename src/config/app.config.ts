import type { ConfigType } from '@nestjs/config';
import { registerAs } from '@nestjs/config';

import { validateEnv } from './env.validation';

export const appConfig = registerAs('app', () => {
  const env = validateEnv(process.env);

  return {
    name: env.APP_NAME,
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    host: env.HOST,
    port: env.PORT,
  };
});

export type AppConfig = ConfigType<typeof appConfig>;
