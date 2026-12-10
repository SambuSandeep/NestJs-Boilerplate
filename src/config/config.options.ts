import type { ConfigModuleOptions } from '@nestjs/config';

import { appConfig } from './app.config';
import { authConfig } from './auth.config';
import { databaseConfig } from './database.config';
import { getEnvFilePaths } from './env.loader';
import { validateEnv } from './env.validation';
import { redisConfig } from './redis.config';

export const configModuleOptions: ConfigModuleOptions = {
  isGlobal: true,
  cache: true,
  envFilePath: getEnvFilePaths(),
  load: [appConfig, databaseConfig, authConfig, redisConfig],
  validate: validateEnv,
};
