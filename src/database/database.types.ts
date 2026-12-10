import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type * as schema from './schema';

export type DatabaseSchema = typeof schema;

export type Database = NodePgDatabase<DatabaseSchema>;

export type DbTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Accepted by repository methods so they can run either standalone or inside a transaction. */
export type DbExecutor = Database | DbTransaction;
