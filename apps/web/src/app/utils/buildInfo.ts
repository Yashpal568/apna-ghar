/**
 * Resolves the build commit SHA consistently across server/client bundles.
 * Falls back to "local" only when no build-time SHA env var is injected.
 * Production builds enforce a real SHA via scripts/verify-build-output.mjs.
 */
export function getBuildSha(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_BUILD_SHA,
    process.env.GITHUB_SHA,
    process.env.CF_PAGES_COMMIT_SHA,
  ];
  for (const raw of candidates) {
    const value = typeof raw === "string" ? raw.trim() : "";
    if (value && value !== "local" && value !== "unknown") {
      return value;
    }
  }
  return "local";
}
