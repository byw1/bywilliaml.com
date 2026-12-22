import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The slice of Cloudflare's D1 binding this file uses. */
interface D1 {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      all<T>(): Promise<{ results: T[] }>;
    };
  };
}

function db(): D1 {
  const { DB } = getCloudflareContext().env as unknown as { DB?: D1 };
  if (!DB) throw new Error("The D1 binding `DB` is missing. See wrangler.jsonc.");
  return DB;
}

// SQLite stores timestamps and JSON as text, booleans as 0/1 and ids as
// numbers. These lists say which columns to turn back into what the row types
// promise; a new column of one of these kinds has to be added here.
const DATES = new Set([
  "starts_at",
  "ends_at",
  "expires_at",
  "created_at",
  "updated_at",
  "cancelled_at",
]);
const BOOLEANS = new Set(["is_active", "is_primary", "blocks_time", "plus_one"]);
const JSONS = new Set(["availability"]);
const IDS = new Set(["id", "booking_type_id"]);

function revive(column: string, value: unknown): unknown {
  if (value === null) return null;
  if (DATES.has(column)) return new Date(value as string);
  if (BOOLEANS.has(column)) return value === 1;
  if (JSONS.has(column)) return JSON.parse(value as string);
  if (IDS.has(column)) return String(value);
  return value;
}

function bindable(value: unknown): unknown {
  if (value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
}

/**
 * Runs one statement. Placeholders are numbered: ?1, ?2, and so on.
 *
 * D1 runs each statement in its own transaction and writes one at a time.
 * There is no BEGIN, so anything that must be atomic has to be one statement.
 */
export async function query<T extends object>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const { results } = await db()
    .prepare(sql)
    .bind(...params.map(bindable))
    .all<Record<string, unknown>>();
  return results.map(
    (row) =>
      Object.fromEntries(
        Object.entries(row).map(([column, value]) => [column, revive(column, value)]),
      ) as T,
  );
}

export async function queryOne<T extends object>(
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}
