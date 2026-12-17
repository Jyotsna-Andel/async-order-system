interface PgError {
  code: string;
  constraint?: string;
}

/** Drizzle may wrap driver errors; walk the `cause` chain to find the Postgres one. */
function findPgError(err: unknown): PgError | undefined {
  let current: unknown = err;
  while (current && typeof current === 'object') {
    if ('code' in current && typeof current.code === 'string') return current as PgError;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

/** True for a unique/primary-key violation (SQLSTATE 23505), optionally on a specific constraint. */
export function isUniqueViolation(err: unknown, constraint?: string): boolean {
  const pgError = findPgError(err);
  return (
    pgError?.code === '23505' && (constraint === undefined || pgError.constraint === constraint)
  );
}
