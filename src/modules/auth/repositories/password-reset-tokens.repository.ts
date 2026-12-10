import { Injectable } from '@nestjs/common';
import { and, eq, gt, isNull } from 'drizzle-orm';

import type { Database, DbExecutor } from '@database/database.types';
import { InjectDatabase } from '@database/decorators/inject-database.decorator';
import { type NewPasswordResetTokenRecord, passwordResetTokens } from '@database/schema';

@Injectable()
export class PasswordResetTokensRepository {
  constructor(@InjectDatabase() private readonly db: Database) {}

  async create(data: NewPasswordResetTokenRecord, executor: DbExecutor = this.db): Promise<void> {
    await executor.insert(passwordResetTokens).values(data);
  }

  async invalidateForUser(userId: string, executor: DbExecutor = this.db): Promise<void> {
    await executor
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  }

  /** Single-use: atomically marks a valid, unexpired token as used and returns its user id. */
  async consume(tokenHash: string, executor: DbExecutor = this.db): Promise<string | undefined> {
    const now = new Date();
    const [consumed] = await executor
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .returning({ userId: passwordResetTokens.userId });
    return consumed?.userId;
  }
}
