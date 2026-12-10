import { DatabaseError } from 'pg';

import {
  getPostgresError,
  isPostgresError,
  isUniqueViolation,
  PostgresErrorCode,
} from '@database/database.errors';

function createPgError(code: string, constraint?: string): DatabaseError {
  const error = new DatabaseError('duplicate key value', 0, 'error');
  error.code = code;
  error.constraint = constraint;
  return error;
}

describe('database errors', () => {
  it('finds a Postgres error wrapped in a cause chain', () => {
    const pgError = createPgError(PostgresErrorCode.UniqueViolation);
    const wrapped = new Error('Failed query', { cause: pgError });

    expect(getPostgresError(wrapped)).toBe(pgError);
  });

  it('returns undefined for non-database errors', () => {
    expect(getPostgresError(new Error('boom'))).toBeUndefined();
    expect(getPostgresError('not an error')).toBeUndefined();
  });

  it('matches error codes', () => {
    const wrapped = new Error('Failed query', {
      cause: createPgError(PostgresErrorCode.ForeignKeyViolation),
    });

    expect(isPostgresError(wrapped, PostgresErrorCode.ForeignKeyViolation)).toBe(true);
    expect(isPostgresError(wrapped, PostgresErrorCode.UniqueViolation)).toBe(false);
  });

  it('detects unique violations, optionally by constraint name', () => {
    const error = createPgError(PostgresErrorCode.UniqueViolation, 'users_email_unique');

    expect(isUniqueViolation(error)).toBe(true);
    expect(isUniqueViolation(error, 'users_email_unique')).toBe(true);
    expect(isUniqueViolation(error, 'other_constraint')).toBe(false);
  });
});
