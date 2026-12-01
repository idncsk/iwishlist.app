export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // Fail fast on bad site config, then bring the DB schema up to date.
  const { getSites } = await import("@/lib/sites");
  getSites();

  const { runMigrations } = await import("@/db/migrate");
  runMigrations();

  if (process.env.DISABLE_JOBS !== "1") {
    const { startJobs } = await import("@/lib/jobs");
    startJobs();
  }
}
