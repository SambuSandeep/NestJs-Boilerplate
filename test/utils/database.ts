import { sql } from 'drizzle-orm';

import type { Database } from '../../src/database/database.types';

/** Guards destructive test helpers against ever touching a non-test database. */
export function assertTestDatabase(databaseUrl: string): void {
  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, '');

  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Refusing to use database "${databaseName}" for tests: name must end with _test`,
    );
  }
}

export async function truncateAllTables(db: Database): Promise<void> {
  await db.execute(sql`TRUNCATE TABLE users, refresh_tokens, password_reset_tokens CASCADE`);
}
