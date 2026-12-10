import type { ConfigType } from '@nestjs/config';
import { registerAs } from '@nestjs/config';

import { validateEnv } from './env.validation';

export const authConfig = registerAs('auth', () => {
  const env = validateEnv(process.env);

  return {
    accessToken: {
      secret: env.JWT_ACCESS_SECRET,
      ttlSeconds: env.JWT_ACCESS_TTL_SECONDS,
    },
    refreshToken: {
      secret: env.JWT_REFRESH_SECRET,
      ttlSeconds: env.JWT_REFRESH_TTL_SECONDS,
    },
    issuer: env.JWT_ISSUER ?? env.APP_NAME,
    audience: env.JWT_AUDIENCE ?? env.APP_NAME,
    passwordResetTtlSeconds: env.PASSWORD_RESET_TTL_SECONDS,
  };
});

export type AuthConfig = ConfigType<typeof authConfig>;
