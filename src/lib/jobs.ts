import { expireLists } from "./lists/queries";
import { sendReminders } from "./notify";

/**
 * In-process scheduler (PRD §5.1 Jobs): one process per deployment, so a
 * simple interval is enough. Every job is idempotent, so running it after a
 * restart or twice in a row is harmless.
 */
const HOUR = 60 * 60 * 1000;

async function tick() {
  try {
    expireLists();
    const sent = await sendReminders();
    if (sent) console.info(`[jobs] sent ${sent} reminder(s)`);
  } catch (err) {
    console.error("[jobs] tick failed", err);
  }
}

export function startJobs() {
  const g = globalThis as unknown as { __iwishlistJobs?: NodeJS.Timeout };
  if (g.__iwishlistJobs) return;
  setTimeout(tick, 10_000); // shortly after boot
  g.__iwishlistJobs = setInterval(tick, HOUR);
  g.__iwishlistJobs.unref();
}
