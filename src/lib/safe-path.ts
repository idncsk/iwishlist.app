/** Returns `path` if it is a same-origin relative path, else `fallback`. Prevents open redirects. */
export function safePath(path: string | null | undefined, fallback = "/dashboard"): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  return path;
}
