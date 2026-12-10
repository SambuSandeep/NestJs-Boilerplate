import type { Pool } from 'pg';

import { DatabaseService } from '@database/database.service';
import type { Database } from '@database/database.types';

describe('DatabaseService', () => {
  let db: { execute: jest.Mock; transaction: jest.Mock };
  let pool: { end: jest.Mock; ended: boolean };
  let service: DatabaseService;

  beforeEach(() => {
    db = { execute: jest.fn().mockResolvedValue(undefined), transaction: jest.fn() };
    pool = { end: jest.fn().mockResolvedValue(undefined), ended: false };
    service = new DatabaseService(db as unknown as Database, pool as unknown as Pool);
  });

  it('verifies connectivity on module init', async () => {
    await service.onModuleInit();

    expect(db.execute).toHaveBeenCalledTimes(1);
  });

  it('propagates connection failures on module init', async () => {
    db.execute.mockRejectedValue(new Error('connection refused'));

    await expect(service.onModuleInit()).rejects.toThrow('connection refused');
  });

  it('delegates transactions to drizzle with the given config', async () => {
    db.transaction.mockImplementation((callback: (tx: unknown) => Promise<string>) =>
      callback('tx'),
    );
    const callback = jest.fn().mockResolvedValue('result');

    await expect(service.transaction(callback, { isolationLevel: 'serializable' })).resolves.toBe(
      'result',
    );
    expect(callback).toHaveBeenCalledWith('tx');
    expect(db.transaction).toHaveBeenCalledWith(callback, { isolationLevel: 'serializable' });
  });

  it('closes the pool on shutdown', async () => {
    await service.onApplicationShutdown();

    expect(pool.end).toHaveBeenCalledTimes(1);
  });

  it('does not close an already ended pool', async () => {
    pool.ended = true;

    await service.onApplicationShutdown();

    expect(pool.end).not.toHaveBeenCalled();
  });
});
