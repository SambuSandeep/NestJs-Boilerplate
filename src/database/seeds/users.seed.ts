import { Role } from '@common/enums/role.enum';
import type { PasswordHasherService } from '@common/security/password-hasher.service';

import type { DbExecutor } from '../database.types';
import { type NewUserRecord, users } from '../schema';

export interface UserSeed {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface SeedUsersResult {
  inserted: number;
  skipped: number;
}

/** Idempotent: users whose email already exists are left untouched. */
export async function seedUsers(
  db: DbExecutor,
  hasher: PasswordHasherService,
  seeds: readonly UserSeed[],
): Promise<SeedUsersResult> {
  const records: NewUserRecord[] = await Promise.all(
    seeds.map(async (seed) => ({
      name: seed.name,
      email: seed.email.toLowerCase(),
      passwordHash: await hasher.hash(seed.password),
      role: seed.role,
    })),
  );

  const inserted = await db
    .insert(users)
    .values(records)
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });

  return { inserted: inserted.length, skipped: records.length - inserted.length };
}

export function buildDemoUsers(password: string): UserSeed[] {
  return [
    { name: 'Demo Manager', email: 'manager@example.com', password, role: Role.MANAGER },
    { name: 'Demo User', email: 'user@example.com', password, role: Role.USER },
  ];
}
