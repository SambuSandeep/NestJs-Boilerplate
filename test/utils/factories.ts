import { Role } from '@common/enums/role.enum';
import type { UserRecord } from '@database/schema';

export function buildUserRecord(overrides: Partial<UserRecord> = {}): UserRecord {
  const now = new Date('2026-01-01T00:00:00.000Z');

  return {
    id: '7f3c8a2e-0d4b-4c59-9a7e-2f1d6b8c9e01',
    name: 'Jane Doe',
    email: 'jane@example.com',
    passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$fake$hash',
    role: Role.USER,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}
