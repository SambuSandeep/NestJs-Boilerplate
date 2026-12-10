import { Logger } from '@nestjs/common';
import { z } from 'zod';

import { Role } from '@common/enums/role.enum';
import { PasswordHasherService } from '@common/security/password-hasher.service';
import { databaseConfig } from '@config/database.config';
import { loadEnvFiles } from '@config/env.loader';
import { validateEnv } from '@config/env.validation';

import { createDatabase, createPool } from '../database.factory';
import { buildDemoUsers, seedUsers, type UserSeed } from './users.seed';

const seedEnvSchema = z.object({
  SEED_ADMIN_NAME: z.string().min(1).default('Administrator'),
  SEED_ADMIN_EMAIL: z.email(),
  SEED_ADMIN_PASSWORD: z.string().min(12, 'must be at least 12 characters'),
});

async function runSeed(): Promise<void> {
  const logger = new Logger('Seed');

  loadEnvFiles();
  const { NODE_ENV } = validateEnv(process.env);
  const parsed = seedEnvSchema.safeParse({
    SEED_ADMIN_NAME: process.env['SEED_ADMIN_NAME'] || undefined,
    SEED_ADMIN_EMAIL: process.env['SEED_ADMIN_EMAIL'],
    SEED_ADMIN_PASSWORD: process.env['SEED_ADMIN_PASSWORD'],
  });
  if (!parsed.success) {
    throw new Error(`Invalid seed configuration:\n${z.prettifyError(parsed.error)}`);
  }
  const seedEnv = parsed.data;

  const seeds: UserSeed[] = [
    {
      name: seedEnv.SEED_ADMIN_NAME,
      email: seedEnv.SEED_ADMIN_EMAIL,
      password: seedEnv.SEED_ADMIN_PASSWORD,
      role: Role.ADMIN,
    },
  ];
  if (NODE_ENV !== 'production') {
    seeds.push(...buildDemoUsers(seedEnv.SEED_ADMIN_PASSWORD));
  }

  const config = databaseConfig();
  const pool = createPool(config);
  const db = createDatabase(pool, config);

  try {
    const result = await db.transaction((tx) => seedUsers(tx, new PasswordHasherService(), seeds));
    logger.log(`Users seeded: ${result.inserted} inserted, ${result.skipped} already existed`);
  } finally {
    await pool.end();
  }
}

runSeed().catch((error: unknown) => {
  new Logger('Seed').error('Seeding failed', error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
