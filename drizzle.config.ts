import { defineConfig } from 'drizzle-kit';

import { databaseConfig } from './src/config/database.config';
import { loadEnvFiles } from './src/config/env.loader';

loadEnvFiles();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema/index.ts',
  out: './src/database/migrations',
  dbCredentials: { url: databaseConfig().url },
  strict: true,
  verbose: true,
});
