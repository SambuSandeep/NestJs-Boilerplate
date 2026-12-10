import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import type { Database, DbExecutor } from '@database/database.types';
import { InjectDatabase } from '@database/decorators/inject-database.decorator';
import { type NewUserRecord, type UserRecord, users } from '@database/schema';

@Injectable()
export class UsersRepository {
  constructor(@InjectDatabase() private readonly db: Database) {}

  async findById(id: string, executor: DbExecutor = this.db): Promise<UserRecord | undefined> {
    const [user] = await executor.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  async findByEmail(
    email: string,
    executor: DbExecutor = this.db,
  ): Promise<UserRecord | undefined> {
    const [user] = await executor.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  }

  async create(data: NewUserRecord, executor: DbExecutor = this.db): Promise<UserRecord> {
    const [user] = await executor.insert(users).values(data).returning();
    if (!user) {
      throw new Error('Insert into users returned no rows');
    }
    return user;
  }

  async updatePasswordHash(
    id: string,
    passwordHash: string,
    executor: DbExecutor = this.db,
  ): Promise<void> {
    await executor.update(users).set({ passwordHash }).where(eq(users.id, id));
  }
}
