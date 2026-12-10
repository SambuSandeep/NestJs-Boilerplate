import { Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';

import type { Database, DbExecutor } from '@database/database.types';
import { InjectDatabase } from '@database/decorators/inject-database.decorator';
import {
  type NewRefreshTokenRecord,
  type RefreshTokenRecord,
  refreshTokens,
} from '@database/schema';

@Injectable()
export class RefreshTokensRepository {
  constructor(@InjectDatabase() private readonly db: Database) {}

  async create(data: NewRefreshTokenRecord, executor: DbExecutor = this.db): Promise<void> {
    await executor.insert(refreshTokens).values(data);
  }

  async findById(
    id: string,
    executor: DbExecutor = this.db,
  ): Promise<RefreshTokenRecord | undefined> {
    const [token] = await executor
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id))
      .limit(1);
    return token;
  }

  /**
   * Atomically marks an active token as used. Returns false when the token was already
   * revoked, which signals reuse (including concurrent refresh attempts).
   */
  async revokeIfActive(
    id: string,
    replacedById: string | null,
    executor: DbExecutor = this.db,
  ): Promise<boolean> {
    const revoked = await executor
      .update(refreshTokens)
      .set({ revokedAt: new Date(), replacedById })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    return revoked.length > 0;
  }

  async revokeFamily(familyId: string, executor: DbExecutor = this.db): Promise<number> {
    const revoked = await executor
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    return revoked.length;
  }

  async revokeAllForUser(userId: string, executor: DbExecutor = this.db): Promise<number> {
    const revoked = await executor
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    return revoked.length;
  }
}
