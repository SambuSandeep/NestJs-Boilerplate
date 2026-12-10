import type { OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { PgTransactionConfig } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';

import { DRIZZLE, PG_POOL } from './database.constants';
import type { Database, DbTransaction } from './database.types';

@Injectable()
export class DatabaseService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(PG_POOL) private readonly pool: Pool,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ping();
    this.logger.log('Database connection established');
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.pool.ended) {
      return;
    }

    await this.pool.end();
    this.logger.log('Database pool closed');
  }

  /** Runs the callback in a transaction; it is rolled back if the callback throws. */
  transaction<T>(
    callback: (tx: DbTransaction) => Promise<T>,
    config?: PgTransactionConfig,
  ): Promise<T> {
    return this.db.transaction(callback, config);
  }

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }
}
