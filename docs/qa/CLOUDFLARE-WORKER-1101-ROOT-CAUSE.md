# Cloudflare Worker Error 1101 — Root Cause & Fix

**Date:** 12 December 2026  
**Branch:** `fix/cloudflare-worker-1101` (from `origin/main` `7069eac`)  
**Failing Live Version:** `e8b3b122-4ab5-4bee-9ad1-27495a31a3d0` (HTTP `500` / Error `1101` on `/`, `/robots.txt`, `/api/v1/health`, `/icon.svg`)  
**Last Working Version:** `f219df73-3086-4a50-a3c0-579a06acd30b` (`54ffad1`, 2026-11-19)

---

## 1. Live Runtime Exception (Captured via `wrangler tail apna-ghar-web`)

```json
{
  "outcome": "exception",
  "scriptVersion": { "id": "e8b3b122-4ab5-4bee-9ad1-27495a31a3d0" },
  "exceptions": [
    {
      "name": "ReferenceError",
      "message": "e is not defined",
      "timestamp": 1797064008808,
      "stack": "    at .open-next/server-functions/default/node_modules/next/dist/server/load-manifest.external.js (.open-next/server-functions/default/apps/web/handler.mjs:83:64176)\n    at .open-next/server-functions/default/apps/web/handler.mjs:2:740\n    at .open-next/server-functions/default/node_modules/next/dist/server/require.js (.open-next/server-functions/default/apps/web/handler.mjs:903:247117)\n    at .open-next/server-functions/default/apps/web/handler.mjs:2:740\n    at .open-next/server-functions/default/node_modules/next/dist/server/next-server.js (.open-next/server-functions/default/apps/web/handler.mjs:919:4973)\n    at .open-next/server-functions/default/apps/web/handler.mjs:2:740\n    at .open-next/server-functions/default/apps/web/handler.mjs (.open-next/server-functions/default/apps/web/handler.mjs:935:721)\n    at __init (worker.js:13:58)\n    at .open-next/server-functions/default/handler.mjs (.open-next/server-functions/default/handler.mjs:1:1)\n    at __init (worker.js:13:58)"
    }
  ]
}
```

Comparison via `wrangler versions view` confirmed that working version `f219df73` and failing version `e8b3b122` had **identical** `compatibility_date` (`2026-10-29`), `compatibility_flags` (`nodejs_compat`), secrets (`CLERK_SECRET_KEY`), and bindings (`ASSETS`, `API_UPSTREAM_URL`, `INTERNAL_API_URL`, `NEXT_PUBLIC_API_BASE_URL`).

---

## 2. Exact Root Cause

1. Root `package.json` Cloudflare scripts ran:
   ```
   npm install --no-save --package-lock=false --workspaces=false @opennextjs/cloudflare@1.20.13 wrangler@4.154.0
   ```
2. `@opennextjs/cloudflare@1.20.13` declares peer dependency:
   ```json
   "next": ">=15.5.28 <16 || >=16.4.1"
   ```
3. Because `--package-lock=false` ignored the locked `next@14.2.35`, `npm` silently resolved the latest `next` peer dependency at deploy time:
   - **2026-11-19 (`54ffad1`):** resolved **`next@16.4.6`** → compatible (`BARE_E_COUNT: 0`).
   - **2026-12-12 (`864c8df` doc-only commit & `7069eac`):** resolved **`next@16.5.1`** → **broken**!
4. In `next@16.5.1`, `page_client-reference-manifest.js` wraps `clientModules` entries with `e(<id>, l[0])`. OpenNext's `factorManifestValue()` (`@opennextjs/cloudflare/dist/cli/build/patches/plugins/load-manifest.js`) hoists those values to module top-level:
   ```js
   var vef3 = {"[project]/node_modules/next/dist/esm/client/components/layout-router.js": e(39756, l[0]), ...}
   ```
   Because `e` and `l` are not defined at module top-level, the Worker crashes immediately on boot with `ReferenceError: e is not defined` (**487** bare `e(...)` occurrences reproduced locally at `handler.mjs:83:64176`).

This also explains why the doc-only commit `864c8df` (zero code changes vs `54ffad1`) failed the exact same SHA verification step.

---

## 3. Minimal Fix

Pinned **`next@16.4.6`** (the exact last known working production version) alongside `@opennextjs/cloudflare@1.20.13` and `wrangler@4.154.0` in the four Cloudflare scripts inside root `package.json`:
- `preview:cloudflare`
- `deploy:cloudflare`
- `upload:cloudflare`
- `build:cloudflare`

No changes were made to `wrangler.jsonc`, `compatibility_date`, auth, entitlements, secrets, or SHA verification.

---

## 4. Verification

- **Before fix (`next@16.5.1` auto-installed):** `load-manifest.external.js` in `handler.mjs:83:64176` contained **487** bare `e(...)` references matching the live `wrangler tail` stack trace character-for-character.
- **After fix (`next@16.4.6` pinned):** `npm run build:cloudflare` completed cleanly with **`BARE_E_COUNT: 0`**.
- **Follow-up (recommended for a future milestone):** Upgrade `apps/web/package.json` and `package-lock.json` cleanly to a locked, supported Next.js + OpenNext version once `@opennextjs/cloudflare` supports Next `16.5+`, eliminating the runtime `npm install --no-save` step altogether.
