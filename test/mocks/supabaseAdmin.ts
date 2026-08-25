import { vi } from "vitest";

type QueryResult<T = unknown> = { data: T; error: unknown };

/**
 * Minimal stand-in for supabaseAdmin's chainable query builder.
 *
 * Keyed by TABLE NAME, not by the specific filter chain used to reach it —
 * this tests the business logic that CONSUMES the query result (given this
 * data, does the function decide correctly?), not whether the exact
 * .eq()/.in()/.select() chain matches real Postgres semantics. That's a
 * deliberate, standard trade-off for unit/integration tests backed by a
 * mock instead of a real database: it can't catch "queried the wrong
 * column," but it's fast, deterministic, and — critically — can never
 * touch the live Supabase project the way a misconfigured integration test
 * against a real connection could.
 *
 * Every table this app queries is touched at most once per function call
 * in the functions this mock is built for (checkAppointmentAvailability,
 * appointmentService) with a result whose shape the caller actually reads
 * — see each test file for which tables need entries. If you're testing a
 * function that queries the same table twice expecting two different
 * results in one call, this mock is too simple for that case; reach for
 * `responses[table]` being a function/queue instead of a static value.
 *
 * Supports both `await builder.single()`/`.maybeSingle()` and the
 * "thenable" bare `await builder` form Supabase's query builder also
 * allows (used for list queries with no .single()).
 */
export function createSupabaseAdminMock(
  responses: Record<string, QueryResult>,
) {
  const defaultResult: QueryResult = { data: null, error: null };

  function makeChain(table: string) {
    const result = responses[table] ?? defaultResult;

    const chain: Record<string, unknown> = {
      select: () => chain,
      insert: () => chain,
      update: () => chain,
      upsert: () => chain,
      delete: () => chain,
      eq: () => chain,
      neq: () => chain,
      in: () => chain,
      not: () => chain,
      order: () => chain,
      limit: () => chain,
      single: () => Promise.resolve(result),
      maybeSingle: () => Promise.resolve(result),
      then: (
        onResolve: (value: QueryResult) => unknown,
        onReject?: (reason: unknown) => unknown,
      ) => Promise.resolve(result).then(onResolve, onReject),
    };

    return chain;
  }

  return {
    from: vi.fn((table: string) => makeChain(table)),
  };
}

/** Shorthand for a successful single-row result. */
export function ok<T>(data: T): QueryResult<T> {
  return { data, error: null };
}

/** Shorthand for a query error result. */
export function fail(message = "mock query error"): QueryResult<null> {
  return { data: null, error: { message } };
}
