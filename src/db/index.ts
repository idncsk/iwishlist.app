import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export type DB = BetterSQLite3Database<typeof schema>;

function resolveDbPath(): string {
  const url = process.env.DATABASE_URL ?? "file:./data/iwishlist.db";
  const p = url.startsWith("file:") ? url.slice("file:".length) : url;
  return path.resolve(p);
}

function open(): DB {
  // `next build` imports server modules but never needs data. Without this it
  // creates an empty ./data/iwishlist.db in the checkout (the build does not
  // load the server's env file).
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return drizzle(new Database(":memory:"), { schema });
  }
  const file = resolveDbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("synchronous = NORMAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  return drizzle(sqlite, { schema });
}

// Reuse one connection across hot reloads in dev.
const g = globalThis as unknown as { __iwishlistDb?: DB };
export const db: DB = (g.__iwishlistDb ??= open());

export { schema };
