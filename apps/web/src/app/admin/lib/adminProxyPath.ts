export const ALLOWED_ADMIN_PROXY_ROOTS = new Set([
  "overview",
  "users",
  "properties",
  "categories",
  "audit-logs",
  "settings",
  "plans",
  "reports",
]);

const SAFE_SEGMENT_PATTERN = /^[a-zA-Z0-9_-]+$/;

/**
 * Validates admin proxy path segments to block path traversal (including encoded
 * traversal like %2e%2e), empty/malformed segments, and unexpected API roots.
 * Returns null if invalid.
 */
export function buildSafeAdminUpstreamUrl(
  apiBase: string,
  pathParts: string[],
  search = "",
): string | null {
  if (!Array.isArray(pathParts) || pathParts.length === 0) {
    return null;
  }

  const normalizedSegments: string[] = [];
  for (const raw of pathParts) {
    if (typeof raw !== "string" || raw.length === 0 || raw.length > 128) {
      return null;
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      return null;
    }

    // Reject single/double dots, encoded traversal, slashes, null bytes, or unsafe chars
    if (
      decoded !== raw ||
      decoded.includes("..") ||
      !SAFE_SEGMENT_PATTERN.test(decoded)
    ) {
      return null;
    }

    normalizedSegments.push(decoded);
  }

  const root = normalizedSegments[0];
  if (!ALLOWED_ADMIN_PROXY_ROOTS.has(root)) {
    return null;
  }

  const cleanBase = apiBase.replace(/\/$/, "");
  if (root === "reports") {
    const subPath = normalizedSegments.slice(1).join("/");
    return subPath
      ? `${cleanBase}/property-reports/admin/${subPath}${search}`
      : `${cleanBase}/property-reports/admin${search}`;
  }

  return `${cleanBase}/admin/${normalizedSegments.join("/")}${search}`;
}
