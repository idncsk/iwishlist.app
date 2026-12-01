import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

/** Liveness + readiness: 200 when the app runs and the DB answers. */
export async function GET() {
  await connection(); // always evaluate at request time, never prerender
  try {
    db.get(sql`select 1`);
    return Response.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ status: "error", db: "unavailable" }, { status: 503 });
  }
}
