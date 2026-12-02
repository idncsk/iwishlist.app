#!/usr/bin/env node
/**
 * `npm run start`: runs the standalone build in place (for manual runs; the
 * systemd/Docker setups run server.js from a copied release instead).
 *
 * - Copies static assets and public/ next to server.js (standalone builds
 *   don't include them).
 * - Loads .env files from the project root, without overriding variables
 *   that are already set.
 * - Makes a relative DATABASE_URL absolute against the project root: the
 *   standalone server changes into .next/standalone, and a database there
 *   would be wiped by the next build.
 */
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, ".next", "standalone");
const server = path.join(out, "server.js");

if (!existsSync(server)) {
  console.error("No standalone build found. Run `npm run build` first.");
  process.exit(1);
}

cpSync(path.join(root, ".next", "static"), path.join(out, ".next", "static"), { recursive: true });
if (existsSync(path.join(root, "public"))) cpSync(path.join(root, "public"), path.join(out, "public"), { recursive: true });

// Highest priority first; process.loadEnvFile never overrides existing variables.
for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  const p = path.join(root, file);
  if (existsSync(p)) process.loadEnvFile(p);
}

process.env.NODE_ENV ??= "production";
const dbUrl = process.env.DATABASE_URL ?? "file:./data/iwishlist.db";
const dbPath = dbUrl.replace(/^file:/, "");
if (!path.isAbsolute(dbPath)) process.env.DATABASE_URL = `file:${path.join(root, dbPath)}`;

await import(pathToFileURL(server).href);
