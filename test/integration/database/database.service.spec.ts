import { ConfigModule } from '@nestjs/config';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';

import { Role } from '@common/enums/role.enum';
import { configModuleOptions } from '@config/config.options';
import { DRIZZLE } from '@database/database.constants';
import { isUniqueViolation } from '@database/database.errors';
import { DatabaseModule } from '@database/database.module';
import { DatabaseService } from '@database/database.service';
import type { Database } from '@database/database.types';
import { type NewUserRecord, users } from '@database/schema';

const EMAIL = 'integration-db@example.com';

function buildUser(overrides: Partial<NewUserRecord> = {}): NewUserRecord {
  return {
    name: 'Integration User',
    email: EMAIL,
    passwordHash: 'not-a-real-hash',
    role: Role.USER,
    ...overrides,
  };
}

describe('DatabaseService (integration)', () => {
  let moduleRef: TestingModule;
  let service: DatabaseService;
  let db: Database;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(configModuleOptions), DatabaseModule],
    }).compile();
    await moduleRef.init();

    service = moduleRef.get(DatabaseService);
    db = moduleRef.get<Database>(DRIZZLE);
  });

  afterEach(async () => {
    await db.delete(users).where(eq(users.email, EMAIL));
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('connects to the test database', async () => {
    await expect(service.ping()).resolves.toBeUndefined();
  });

  it('commits a successful transaction', async () => {
    await service.transaction(async (tx) => {
      await tx.insert(users).values(buildUser());
    });

    const rows = await db.select().from(users).where(eq(users.email, EMAIL));
    expect(rows).toHaveLength(1);
  });

  it('rolls back a transaction when the callback throws', async () => {
    await expect(
      service.transaction(async (tx) => {
        await tx.insert(users).values(buildUser());
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');

    const rows = await db.select().from(users).where(eq(users.email, EMAIL));
    expect(rows).toHaveLength(0);
  });

  it('enforces the unique email constraint', async () => {
    await db.insert(users).values(buildUser());

    const error: unknown = await db
      .insert(users)
      .values(buildUser())
      .catch((caught: unknown) => caught);

    expect(isUniqueViolation(error, 'users_email_unique')).toBe(true);
  });

  it('rejects non-lowercase emails at the database level', async () => {
    await expect(
      db.insert(users).values(buildUser({ email: 'Mixed@Example.com' })),
    ).rejects.toThrow();
  });

  it('defaults role, active flag and timestamps', async () => {
    const [created] = await db
      .insert(users)
      .values({ name: 'Defaults', email: EMAIL, passwordHash: 'x' })
      .returning();

    expect(created).toMatchObject({ role: Role.USER, isActive: true });
    expect(created?.createdAt).toBeInstanceOf(Date);
    expect(created?.updatedAt).toBeInstanceOf(Date);
  });
});
