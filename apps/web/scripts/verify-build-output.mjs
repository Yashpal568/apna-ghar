import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const htmlCandidates = [
  resolve(process.cwd(), "apps/web/.next/server/app/index.html"),
  resolve(process.cwd(), ".next/server/app/index.html"),
];

const htmlPath = htmlCandidates.find((candidate) => existsSync(candidate));
if (!htmlPath) {
  console.error("ERROR: Could not find built index.html to verify.", htmlCandidates);
  process.exit(1);
}

const html = readFileSync(htmlPath, "utf8");
const errors = [];

// 1. Ensure Tailwind Play CDN is never shipped in production HTML
if (html.includes("cdn.tailwindcss.com")) {
  errors.push("Built HTML still references https://cdn.tailwindcss.com (runtime Play CDN).");
}

// 2. Ensure data-build-sha attribute exists and is valid when REQUIRE_BUILD_SHA=1
const shaMatch = html.match(/data-build-sha="([^"]*)"/);
const observedSha = shaMatch ? shaMatch[1].trim() : "";
const requireSha = process.env.REQUIRE_BUILD_SHA === "1";
const expectedSha = (process.env.EXPECTED_BUILD_SHA || process.env.NEXT_PUBLIC_BUILD_SHA || "").trim();

if (!shaMatch) {
  errors.push("Built HTML is missing the data-build-sha attribute.");
} else if (requireSha && (!observedSha || observedSha === "local" || observedSha === "unknown")) {
  errors.push(
    `REQUIRE_BUILD_SHA=1 failed: built HTML has invalid data-build-sha="${observedSha}".`
  );
} else if (expectedSha && expectedSha !== "local" && expectedSha !== "unknown" && observedSha !== expectedSha) {
  errors.push(
    `Build SHA mismatch: expected data-build-sha="${expectedSha}", got "${observedSha}".`
  );
}

if (errors.length > 0) {
  console.error("Build output verification FAILED:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Build output verification PASSED: no Tailwind Play CDN, data-build-sha="${observedSha}" (${htmlPath})`
);
