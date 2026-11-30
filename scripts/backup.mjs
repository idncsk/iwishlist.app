#!/usr/bin/env node
// Online, consistent SQLite backup (safe while the app is running).
//   DATABASE_URL=file:/data/iwishlist.db BACKUP_DIR=/data/backups BACKUP_KEEP=14 node scripts/backup.mjs
// Restore: stop the app, copy a backup file over the database path, start the app.
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const dbPath = path.resolve((process.env.DATABASE_URL ?? "file:./data/iwishlist.db").replace(/^file:/, ""));
const dir = path.resolve(process.env.BACKUP_DIR ?? path.join(path.dirname(dbPath), "backups"));
const keep = Number(process.env.BACKUP_KEEP ?? 14);

fs.mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const target = path.join(dir, `iwishlist-${stamp}.db`);

const db = new Database(dbPath, { readonly: true, fileMustExist: true });
await db.backup(target);
db.close();
console.log(`backup written: ${target}`);

const old = fs
  .readdirSync(dir)
  .filter((f) => /^iwishlist-.*\.db$/.test(f))
  .sort()
  .reverse()
  .slice(keep);
for (const f of old) fs.unlinkSync(path.join(dir, f));
if (old.length) console.log(`removed ${old.length} old backup(s)`);
