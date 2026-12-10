import { Module } from '@nestjs/common';
import { Pool } from 'pg';

import { type DatabaseConfig, databaseConfig } from '@config/database.config';

import { DRIZZLE, PG_POOL } from './database.constants';
import { createDatabase, createPool } from './database.factory';
import { DatabaseService } from './database.service';

@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [databaseConfig.KEY],
      useFactory: (config: DatabaseConfig) => createPool(config),
    },
    {
      provide: DRIZZLE,
      inject: [PG_POOL, databaseConfig.KEY],
      useFactory: (pool: Pool, config: DatabaseConfig) => createDatabase(pool, config),
    },
    DatabaseService,
  ],
  exports: [DRIZZLE, DatabaseService],
})
export class DatabaseModule {}
