import { DatabaseError } from 'pg';

export const PostgresErrorCode = {
  UniqueViolation: '23505',
  ForeignKeyViolation: '23503',
  NotNullViolation: '23502',
  CheckViolation: '23514',
  InvalidTextRepresentation: '22P02',
  SerializationFailure: '40001',
  DeadlockDetected: '40P01',
} as const;

export type PostgresErrorCode = (typeof PostgresErrorCode)[keyof typeof PostgresErrorCode];

const MAX_CAUSE_DEPTH = 5;

/** Drizzle wraps driver errors (DrizzleQueryError), so the Postgres error may sit in `cause`. */
export function getPostgresError(error: unknown): DatabaseError | undefined {
  let current: unknown = error;

  for (let depth = 0; depth < MAX_CAUSE_DEPTH && current instanceof Error; depth++) {
    if (current instanceof DatabaseError) {
      return current;
    }
    current = current.cause;
  }

  return undefined;
}

export function isPostgresError(error: unknown, code: PostgresErrorCode): boolean {
  return getPostgresError(error)?.code === code;
}

export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  const pgError = getPostgresError(error);

  return (
    pgError?.code === PostgresErrorCode.UniqueViolation &&
    (constraint === undefined || pgError.constraint === constraint)
  );
}
