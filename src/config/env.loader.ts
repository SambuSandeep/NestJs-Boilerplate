import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function getEnvFilePaths(): string[] {
  const nodeEnv = process.env['NODE_ENV'] ?? 'development';

  return [`.env.${nodeEnv}.local`, `.env.${nodeEnv}`].map((file) => resolve(process.cwd(), file));
}

/**
 * Loads env files into process.env for standalone scripts (migrations, seeds, drizzle-kit)
 * that run outside the Nest ConfigModule. Existing variables are never overwritten.
 */
export function loadEnvFiles(): void {
  for (const file of getEnvFilePaths()) {
    if (existsSync(file)) {
      process.loadEnvFile(file);
    }
  }
}
