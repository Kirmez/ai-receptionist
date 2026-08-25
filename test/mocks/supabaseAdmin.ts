import { vi } from "vitest";

// `count` is optional and only meaningful for a `.select(col, { count:
// 'exact', head: true })` query (used by e.g. cron/weekly-report to count
// leads without fetching rows) — real Supabase always includes it, but
// most queries in this codebase never read it, so it's fine to omit.
type QueryResult<T = unknown> = { data: T; error: unknown; count?: number | null };
/** A static canned result, or a function invoked fresh on each `.from(table)`
 * call — use a function (closing over a counter) when a test needs a table
 * queried more than once in a single run to return DIFFERENT results (e.g.
 * an existence check that passes, followed by an ownership check that
 * fails). See app/api/conversations/[id]/messages/route.ts's tests for a
 * real example. */
type TableResponse = QueryResult | (() => QueryResult);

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
 * Supports both `await builder.single()`/`.maybeSingle()` and the
 * "thenable" bare `await builder` form Supabase's query builder also
 * allows (used for list queries with no .single()).
 *
 * Every call to `.insert()`/`.upsert()`/`.update()`/`.delete()` is
 * recorded (per table) and retrievable via `.writes(table)`, so tests can
 * assert not just on what a function returned but on exactly what it
 * tried to write — e.g. that a lead upsert included the right
 * `source`/`instagram_username`, or that a route actually issued a delete
 * and didn't just silently skip it. `.delete()` payload is always
 * `undefined` (real Supabase's `.delete()` takes no argument — the target
 * rows come from the `.eq()`/`.in()` filters instead, which this mock
 * doesn't model) — its presence in the write log is what matters.
 */
export function createSupabaseAdminMock(
  responses: Record<string, TableResponse>,
) {
  const defaultResult: QueryResult = { data: null, error: null };
  const writeLog: Record<
    string,
    { op: "insert" | "upsert" | "update" | "delete"; payload: unknown }[]
  > = {};

  function resolveResult(table: string): QueryResult {
    const entry = responses[table];
    if (!entry) return defaultResult;
    return typeof entry === "function" ? entry() : entry;
  }

  function makeChain(table: string) {
    const result = resolveResult(table);

    function recordWrite(
      op: "insert" | "upsert" | "update" | "delete",
      payload: unknown,
    ) {
      (writeLog[table] ??= []).push({ op, payload });
      return chain;
    }

    const chain: Record<string, unknown> = {
      select: () => chain,
      insert: (payload: unknown) => recordWrite("insert", payload),
      update: (payload: unknown) => recordWrite("update", payload),
      upsert: (payload: unknown) => recordWrite("upsert", payload),
      delete: () => recordWrite("delete", undefined),
      eq: () => chain,
      neq: () => chain,
      in: () => chain,
      not: () => chain,
      is: () => chain,
      gt: () => chain,
      gte: () => chain,
      lt: () => chain,
      lte: () => chain,
      like: () => chain,
      ilike: () => chain,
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
    /** Every insert/upsert/update payload sent to this table, in call order. */
    writes(table: string) {
      return writeLog[table] ?? [];
    },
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

/** Shorthand for a `{ count: 'exact', head: true }` count-only result. */
export function withCount(count: number): QueryResult<null> {
  return { data: null, error: null, count };
}

/** Returns a different canned result on each successive call for the same
 * table — for a table queried more than once in one run with different
 * expected outcomes (see TableResponse doc above). */
export function sequence(...results: QueryResult[]): () => QueryResult {
  let index = 0;
  return () => {
    const result = results[Math.min(index, results.length - 1)];
    index++;
    return result;
  };
}
