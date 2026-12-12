# Apna Ghar — Post-M7 Product Gap Audit (M8 Planning)

**Date:** 12 December 2026  
**Repository:** `Yashpal568/apna-ghar` (`main`)  
**Audited Commit:** `54ffad18ad988b33beaf9c0780daff2401f6f386`  
**Audit Mode:** READ-ONLY (no application code, roadmap docs, or production data modified)  
**Scope:** Full reconciliation of `docs/08-milestones.md`, `docs/18-web-first-delivery-roadmap.md`, backend (`apps/api`), web (`apps/web`), shared packages (`packages/*`), and CI/CD (`.github/workflows/*`).

---

## 1. Executive Summary

Apna Ghar has a working, live end-to-end marketplace deployed on **Cloudflare Workers / OpenNext** (`apps/web`) and **Render** (`apps/api`) backed by **MongoDB Atlas**, **Clerk (Dev instance)**, and **Cloudinary**. Core buyer, owner, messaging, offer negotiation, visit request, and admin moderation workflows are implemented and verified as of commit `54ffad1`.

However, this code-level audit uncovered a clear split between **what is genuinely production-persisted** and **what is still stubbed, hardcoded, in-memory, or missing**:

- **Real & Working:** MongoDB Atlas persistence for properties, users, saved properties, property reports, visit requests, conversations, messages, offers, uploaded attachment metadata, categories, and audit logs; Clerk server-side JWT verification; Cloudinary uploads for images, videos, and private conversation attachments with magic-byte checks; SEO metadata, `sitemap.xml`, `robots.txt`, JSON-LD schemas, and city/category landing pages; unit/security/E2E test suites and CI verification.
- **High-Risk Gaps Found in Code:**
  1. **Unauthenticated In-Memory Admin Proxies:** `/api/v1/admin/settings` and `/api/v1/admin/plans` live purely as mutable module-level variables inside `apps/web/src/app/api/v1/admin/[...path]/route.ts`, with **no auth check**, **no MongoDB persistence**, and **no backend enforcement**.
  2. **Hardcoded QA Account in Production Admin Allowlists:** `[REDACTED QA CLERK USER ID]` (`UserB Test`, a QA owner account) is hardcoded in `defaultAdmins` in both `apps/api/src/properties/admin-auth.guard.ts` and `apps/web/src/middleware.ts`, and `ADMIN_CLERK_USER_IDS` is hardcoded in `.github/workflows/deploy-cloudflare.yml`.
  3. **Wildcard CORS on Same-Origin Proxies:** Seven Next.js `/api/v1/*` proxy routes (including `/api/v1/admin/[...path]` and `/api/v1/conversations/[...path]`) emit `Access-Control-Allow-Origin: *`.
  4. **Tailwind Play CDN in Production:** `apps/web/src/app/layout.tsx` loads `<script src="https://cdn.tailwindcss.com"></script>` on every page, hurting LCP/CLS, caching, and CSP hardening.
  5. **Clerk Development Instance in Production:** Live deployments and CI workflows still use `pk_test_` dev keys with strict usage limits.
  6. **No Real SaaS Entitlements Backend:** `packages/entitlement-core/index.ts` defines 6 feature keys, and `/admin/plans` displays 3 tiers, but there is **no NestJS plans/entitlements module, schema, or server-side quota enforcement**.
  7. **No Observability, Alerting, Notifications, or Backup Automation:** Zero error monitoring (e.g., Sentry), zero analytics on Cloudflare Workers (Vercel Analytics is gated on `VERCEL === '1'`), zero email/SMS/push notifications for messages/offers/visits, and zero automated backup/restore verification workflow.

> **Important Note on Milestone Numbering:** `docs/08-milestones.md` still reflects an outdated sequence (it lists M7 as SaaS entitlements and M8 as MongoDB/Cloudinary integration — both of which were diverged from in actual delivery). MongoDB, Cloudinary, messaging, offers, visits, and the admin redesign are already shipped; **SaaS entitlements backend**, **security/config hardening**, **notifications**, and **production ops/observability** are what actually remain.

---

## 2. Completed vs. Incomplete Milestone Matrix

Reconciled against `docs/08-milestones.md`, `docs/18-web-first-delivery-roadmap.md`, and actual code:

| Milestone (`08-milestones.md`) | Roadmap Phase (`18-web-first`) | Actual Code Status | Evidence & Key Gaps |
| :--- | :--- | :--- | :--- |
| **M0** — Product & tech decisions | Phase 0 | **COMPLETE** | Architecture, stack, branding, light/dark themes, free-launch policy all decided. |
| **M1** — Foundation & CI | Phase 0 | **COMPLETE** (with CI gaps) | Workspaces, health/readiness (`health.controller.ts`), `ci.yml`, `quality-checks.yml` green. *Gap:* `lint:web` and `npm audit` are not run in CI; `deploy-cloudflare.yml` does not gate on `ci.yml`. |
| **M2** — Web experience | Phase 1 | **COMPLETE** | Homepage, search/filter/sort/pagination, detail pages, city/category landings, profile, saved homes, listing wizard, `/my-listings`, `/messages`, mobile bottom nav & shadcn drawer. *Gaps:* Tailwind Play CDN, no map view, hardcoded fallback metadata in `property/[id]/page.tsx`. |
| **M3** — Backend domain & identity | Phase 2 | **COMPLETE** | NestJS modular monolith (`Health`, `Properties`, `Users`, `Conversations`, `Categories`, `Admin`), Clerk JWT guard, DTO validation, pagination, reports, visits, offers. *Gaps:* No OpenAPI/Swagger docs, no `NotificationsModule`, no `SettingsModule`, no full-text or geospatial search. |
| **M4** — Dedicated admin & moderation | Phase 3 | **PARTIALLY COMPLETE** | Overview, users (list/detail/suspend/reactivate), listings (list/detail/moderate), reports queue, categories (toggle/edit), audit logs are DB-backed. *Gaps:* `/admin/settings` and `/admin/plans` are **in-memory only & unauthenticated in the Next.js proxy**; no create-category API/UI; no role editor; no support ticket workflow. |
| **M5** — Marketing SEO & growth | Phase 4 | **PARTIALLY COMPLETE** | `metadataBase`, canonicals, `sitemap.ts`, `robots.ts`, JSON-LD (`Organization`, `WebSite`, `BreadcrumbList`, `RealEstateListing`), city/category landing pages, `noindex` on private routes. *Gaps:* OG image is `/icon.svg` (not 1200×630 PNG/JPG); `sitemap.ts` has hardcoded fallback `/property/werwtw-mvuzhfat`; `sameAs: []`; **no analytics active on Cloudflare Workers** (only Vercel script gated on `VERCEL === '1'`). |
| **M6** — Security & reliability | Phase 5 | **PARTIALLY COMPLETE** | Security headers, `HttpExceptionFilter`, `ValidationPipe` (`whitelist` + `forbidNonWhitelisted`), `PrivateCacheInterceptor`, `RateLimitGuard`, magic-byte upload checks, private conversation attachment access control, legal pages (`/privacy`, `/terms`, `/safety`, `/guidelines`). *Gaps:* Hardcoded `defaultAdmins` incl. QA user `[REDACTED QA CLERK USER ID]`; wildcard CORS on Next.js API proxies; no CSP header; in-memory rate limiter (non-distributed); no dependency scanning; no Sentry/alerting; no verified backup/restore automation. |
| **M7** — SaaS-ready entitlements | Phase 6 | **NOT IMPLEMENTED** (backend) | `packages/entitlement-core/index.ts` exists (6 feature keys) and `/admin/plans` UI renders 3 tiers from an in-memory array in the proxy route. **Zero** MongoDB schema, NestJS service, or server-side quota/feature-flag enforcement exists. Billing rightly remains disabled. |
| **M8** — MongoDB & Cloudinary integration | Phase 7 | **MOSTLY COMPLETE** (ahead of schedule) | MongoDB Atlas schemas/indexes and Mongoose models are live for all domains. Cloudinary uploads work for listing images, listing videos, and private conversation attachments. *Gaps:* **No Cloudinary asset deletion/orphan cleanup** when listings or images are removed; `uploadVideo` does not return `publicId`; `CATEGORY_MAP` in `properties.service.ts` hardcodes MongoDB ObjectIds; no `$text` or `2dsphere` indexes. |
| **M9** — Release QA | Phase 8 | **IN PROGRESS** | M7 functional acceptance & frontend regression reports completed (`docs/qa/`). *Gaps:* Still on Clerk Dev instance, no staging environment, no error monitoring, no backup/restore drill, no load/perf audit. |
| **M10** — Mobile application | Phase 9 | **PARKED (as intended)** | `apps/mobile` has typecheck wiring only. Correctly deferred until web/backend/ops stabilize. |

---

## 3. Feature-by-Feature Audit

### 3.1 Buyer Experience
- **Confirmed Implemented:**
  - Search, filters (`q`, `city`, `locality`, `state`, `categoryId`/`type`, `listingType`, `minPrice`, `maxPrice`, `minBedrooms`, `minBathrooms`, `furnishing`), sort (`newest`, `price_asc`, `price_desc`), and pagination (`limit` max 50, `page`).
  - Property detail pages (`/property/[id]`) with SEO metadata, images, contact owner CTA, save/unsave toggle, report listing, and visit request flows.
  - Saved properties (`/saved`) with persistence and fixed delete race condition.
  - Direct messaging (`/messages`), formal offer submission, counter-offers, offer status tracking, and walkthrough tour scheduling.
  - Mobile bottom navigation and redesigned mobile profile sheet/drawer.
- **Confirmed Gaps & Issues:**
  - **Bug in `properties.service.ts` (lines 84–91 & 126–136):** Passing both `id` and `q` to `GET /properties` causes `filter.$or` from `id` to be overwritten by `filter.$or` from `q`.
  - **No Saved Searches / Price Drop Alerts:** Buyers can bookmark properties, not search criteria.
  - **No Map / Radius / Landmark Search:** `Property` schema lacks geo coordinates (`location.coordinates` + `2dsphere` index).
  - **No Property Comparison or Share Cards:** No side-by-side compare or WhatsApp-friendly raster OG image preview.
  - **No Buyer Notifications:** Replies, offer acceptances/rejections, and visit confirmations are only visible when polling/opening `/messages`.
  - **No Empty/Error Analytics Tracking:** `/contact` page (`[slug]/page.tsx`) describes support channels but provides no actual support ticket form or email address.
  - **Middleware Gap:** `/profile` and `/saved` are not listed in `isProtectedRoute` in `apps/web/src/middleware.ts` (protected client-side instead of edge redirect).

### 3.2 Seller / Owner Experience
- **Confirmed Implemented:**
  - 3-step listing creation & editing wizard (`/list-property`) with draft save, edit mode (`?edit=id`), photo/video uploads via Cloudinary, and owner auto-promotion (`promoteToOwner`).
  - Owner workspace (`/my-listings`) with counts, status badges, view counts, hide/publish toggle confirmation modal, and soft delete confirmation.
  - Owner messaging, offer accept/decline/counter, and visit request confirm/decline inside `/messages`.
- **Confirmed Gaps & Issues:**
  - **Enquiries Metric Not Wired:** `/my-listings/page.tsx` explicitly renders `— enquiries · tracking not enabled yet`.
  - **No Image Reordering / Primary Cover Management or Asset Cleanup:** Deleting a listing or removing photos does not delete files from Cloudinary (`public_id` not tracked for images/videos on the `Property` schema).
  - **No Video `publicId` Returned:** `POST /properties/videos` returns `{ url, resourceType: 'video' }` without `publicId`.
  - **No `maxPhotosPerListing` Server Enforcement:** `CreatePropertyDto` allows up to 30 images and 5 videos statically; the admin setting `maxPhotosPerListing: 15` is never enforced.
  - **No Owner Listing Expiry / Renewal or Lead Export.**
  - **No Owner Notifications** (email/push) when a new buyer inquiry, offer, or visit request arrives.

### 3.3 Admin Experience
- **Confirmed Implemented (DB-backed):**
  - `/admin` overview aggregates, `/admin/users` (search/filter/detail/suspend/reactivate), `/admin/listings` (search/filter/inspect drawer/moderate status), `/admin/reports` (status tabs & resolve/dismiss with notes), `/admin/categories` (toggle active, edit label/icon/sortOrder), `/admin/audit-logs` (paginated, filterable, immutable `updatedAt: false`).
- **Confirmed Gaps & Issues:**
  - **CRITICAL — Unauthenticated In-Memory `/admin/settings` and `/admin/plans`:** Handled inside `apps/web/src/app/api/v1/admin/[...path]/route.ts` with module-level `let runtimeSettings` / `let runtimePlans`. Changes vanish on cold start/redeploy, differ across Worker isolates, are **not audited**, are **not protected by `AdminAuthGuard`**, and are **not read by the NestJS API**.
  - **Hardcoded Health Cards in `/admin/settings`:** Clerk (`Active (Enforced)`, `flexible-bison-5494`) and Cloudinary (`Active Cloud`, `vub5bfcq`) statuses are hardcoded strings in `admin/settings/page.tsx` rather than live checks.
  - **No Category Creation or Deletion API/UI:** Only toggle and update exist.
  - **No User Role Management Endpoint/UI:** Admins cannot promote/demote roles from the console.
  - **No Support Inbox / Contact Form Pipeline.**
  - **No Audit Log Export (CSV/JSON)** or admin action logging for settings/plan changes.

### 3.4 Backend & Infrastructure
- **Confirmed Implemented:**
  - Clean NestJS 10 modular monolith with `ConfigModule` env validation, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `forbidUnknownValues`), `HttpExceptionFilter` (no stack traces leaked in HTTP response), `RateLimitGuard` (global, decorator-overridable), `PrivateCacheInterceptor`, baseline security headers, and `/health` + `/health/ready`.
  - Proper Mongoose compound indexes on `Property`, `UserProfile`, and `AuditLog`.
- **Confirmed Gaps & Issues:**
  - **Hardcoded `defaultAdmins` in Backend & Middleware:** Both `apps/api/src/properties/admin-auth.guard.ts` and `apps/web/src/middleware.ts` hardcode 5 Clerk IDs including the QA test account `[REDACTED QA CLERK USER ID]`.
  - **Hardcoded Category ObjectIds:** `apps/api/src/properties/properties.service.ts` lines 99–110 hardcode MongoDB ObjectIds in `CATEGORY_MAP` instead of resolving categories dynamically from MongoDB.
  - **Regex Search Performance:** Unanchored `new RegExp(..., 'i')` queries across `title`, `description`, and location fields cannot use standard B-tree indexes efficiently (needs `$text` index or dedicated search strategy).
  - **No Geospatial Schema/Index (`2dsphere`).**
  - **In-Memory Rate Limiter:** `RateLimitGuard` uses a local `Map`, which resets on every restart/deploy and does not coordinate across multiple instances.
  - **No `ConfigService` Consistency:** `PropertiesController` reads `process.env.CLOUDINARY_*` directly instead of `ConfigService`.
  - **No OpenAPI / Swagger Documentation** (called for in Phase 2 roadmap).
  - **No `packages/contracts` Reuse:** `packages/contracts/index.ts` is only 4 lines long; API and Web duplicate types manually.
  - **No Error Tracking / Structured Logging / Metrics** (Sentry, OpenTelemetry, Pino/JSON logs, or request correlation IDs).
  - **No Automated Backup / Restore Testing.**
  - **Free-Tier Render Cold Starts & Suspension Risk:** As observed in earlier M6 verification, free-tier limits can suspend or spin down the backend.

### 3.5 SEO & Growth
- **Confirmed Implemented:**
  - `metadataBase`, title templates, canonical URLs, `robots.ts` blocking private/admin routes, dynamic `sitemap.ts`, JSON-LD (`Organization`, `WebSite`, `BreadcrumbList`, `RealEstateListing`), and city/category landing pages (`mumbai`, `delhi`, `bengaluru`, `hyderabad`, `pune`, `amritsar`, `apartments`, `houses`, `plots`, `villas`, `commercial`, `pg`).
- **Confirmed Gaps & Issues:**
  - **SVG OG Image:** `DEFAULT_OG_IMAGE` points to `/icon.svg` (`512×512`), which breaks rich link previews on WhatsApp, X, Facebook, and LinkedIn (requires 1200×630 PNG/JPG).
  - **Hardcoded Fallback URLs:** `sitemap.ts` falls back to `/property/werwtw-mvuzhfat`, and `property/[id]/page.tsx` keeps `KNOWN_VERIFIED_METADATA` for two hardcoded IDs.
  - **No Analytics on Cloudflare Workers:** `layout.tsx` only renders `/_vercel/insights/script.js` when `process.env.VERCEL === '1'`. Zero analytics runs on Cloudflare Workers.
  - **Incomplete `Organization` Schema:** `sameAs: []`, no contact point or logo raster asset.
  - **Sitemap Limit Cap:** `GET /properties?limit=500` caps dynamic sitemap entries at 500 properties (no pagination loop or sitemap index).

### 3.6 Production Readiness & DevOps
- **Confirmed Implemented:**
  - `ci.yml` runs typecheck, API unit tests, API E2E tests (with `mongo:7` service container), API build, web build, and Cloudflare artifact build.
  - `deploy-cloudflare.yml` verifies the deployed Worker serves the exact `data-build-sha` matching `github.sha`.
  - `production-api-smoke.yml` exists for smoke checks.
- **Confirmed Gaps & Issues:**
  - **Clerk Development Instance (`pk_test_`):** Usage-limited and explicitly warned against in console and GitHub Actions.
  - **Tailwind Play CDN in Production (`layout.tsx` line 72):** No PostCSS build pipeline; blocks strict CSP headers and adds runtime JS/CSS overhead.
  - **Unsupported Next.js Flag:** `build:cloudflare` passes `--dangerouslyUseUnsupportedNextVersion` (Next 14.2.21 with `@opennextjs/cloudflare@1.20.13`).
  - **Unlinked Deploy Pipeline:** `deploy-cloudflare.yml` triggers directly on push to `main` in parallel with `ci.yml` instead of waiting for `CI` to succeed.
  - **Missing CI Quality Gates:** Neither `npm run lint:web` nor `npm audit` / dependency scanning runs in CI.
  - **Hardcoded Secrets/IDs in Workflows:** `pk_test_...` and `ADMIN_CLERK_USER_IDS` are committed in plain text in `.github/workflows/`.
  - **No Documented Rollback / Backup Runbook or Staging Environment.**

---

## 4. Prioritized Gap Register

### Critical (Fix Before Real Public Launch)
| ID | Gap | Exact Location | Risk / Impact |
| :--- | :--- | :--- | :--- |
| **C1** | **Unauthenticated in-memory admin routes** (`/admin/settings`, `/admin/plans`) | `apps/web/src/app/api/v1/admin/[...path]/route.ts` | Any unauthenticated caller can read/mutate in-memory settings/plans; changes disappear on redeploy/isolate recycle and are never audited or enforced. |
| **C2** | **QA test account hardcoded as production admin** (`[REDACTED QA CLERK USER ID]`) | `apps/api/src/properties/admin-auth.guard.ts:36`, `apps/web/src/middleware.ts:34` | Permanent admin privilege escalation for a test user account even if `ADMIN_CLERK_USER_IDS` is updated or `role` in DB is `USER`. |
| **C3** | **Clerk Development Instance in production** | `deploy-cloudflare.yml`, live env | Strict usage limits, dev-mode warnings, unsuitable for real customer auth. |

### High Priority
| ID | Gap | Exact Location | Risk / Impact |
| :--- | :--- | :--- | :--- |
| **H1** | **Wildcard CORS (`*`) on same-origin Next.js API proxies** | 7 routes under `apps/web/src/app/api/v1/` (incl. `admin/[...path]`, `conversations/[...path]`) | Unnecessarily weakens browser origin isolation compared to the strict NestJS allowlist. |
| **H2** | **Tailwind Play CDN loaded in production** | `apps/web/src/app/layout.tsx:72` | Runtime compilation overhead, FOUC/CLS risk, prevents strict CSP `script-src`. |
| **H3** | **No SaaS entitlements backend / enforcement** | `packages/entitlement-core/index.ts`, missing API module | Plans/quotas displayed in `/admin/plans` are fake/in-memory; `maxActiveListings` and `maxPhotosPerListing` are unenforced. |
| **H4** | **No observability / error monitoring / alerting** | `apps/api`, `apps/web` | Silent 5xx crashes, cold-start timeouts, or webhook/upload failures go undetected. |
| **H5** | **No Cloudinary deletion / orphan asset cleanup** | `apps/api/src/properties/properties.controller.ts`, `property.schema.ts` | Deleted listings/images accumulate indefinitely on free-tier Cloudinary quota. |
| **H6** | **Deploy workflow does not wait for CI** | `.github/workflows/deploy-cloudflare.yml` | A broken commit on `main` can deploy to production before tests finish. |

### Medium Priority
| ID | Gap | Exact Location | Risk / Impact |
| :--- | :--- | :--- | :--- |
| **M1** | **No notification system (email/in-app/push)** | Missing `NotificationsModule` | Buyers/owners miss messages, offers, and visit confirmations unless manually checking `/messages`. |
| **M2** | **Query bug: `id` + `q` overwrite `filter.$or`** | `apps/api/src/properties/properties.service.ts:86-136` | Unexpected search results when both params are supplied. |
| **M3** | **Hardcoded category ObjectIds in `CATEGORY_MAP`** | `apps/api/src/properties/properties.service.ts:99-110` | Brittle across environments/re-seeds; ignores dynamic admin category edits. |
| **M4** | **Owner enquiries count not tracked** | `apps/web/src/app/my-listings/page.tsx:82` | Owners see `— enquiries (tracking not enabled yet)`. |
| **M5** | **No raster OG image (1200×630 PNG/JPG)** | `apps/web/src/app/utils/seo.ts:14` | Broken link previews on WhatsApp/X/LinkedIn for shared listings. |
| **M6** | **No analytics running on Cloudflare Workers** | `apps/web/src/app/layout.tsx:129` | Zero visibility into traffic, funnels, or search demand. |
| **M7** | **No CSP header & no `lint:web` / `npm audit` in CI** | `apps/api/src/main.ts`, `.github/workflows/ci.yml` | Reduced XSS defense-in-depth and unmonitored dependency CVEs. |
| **M8** | **Hardcoded fallback IDs in SEO** | `sitemap.ts:73`, `property/[id]/page.tsx:25-40` | Stale URLs emitted if API hiccups during crawl/SSR. |
| **M9** | **No create-category or role-management admin flows** | `apps/api/src/admin/admin.controller.ts` | Incomplete admin lifecycle control. |
| **M10** | **In-memory rate limiter** | `apps/api/src/common/guards/rate-limit.guard.ts` | Resets on restart/deploy; ineffective across multiple Render instances. |

### Low Priority
| ID | Gap | Exact Location | Risk / Impact |
| :--- | :--- | :--- | :--- |
| **L1** | No OpenAPI / Swagger docs | `apps/api` | Harder frontend/mobile contract alignment. |
| **L2** | Thin `packages/contracts` (4 lines) | `packages/contracts/index.ts` | Type drift between API and Web. |
| **L3** | No map / geospatial (`2dsphere`) search | `property.schema.ts` | Future UX enhancement for discovery. |
| **L4** | No saved searches / price-drop alerts | Missing domain | Retention enhancement. |
| **L5** | No sitemap pagination (>500 listings) | `apps/web/src/app/sitemap.ts:42` | Only relevant once >500 active listings exist. |
| **L6** | React Native mobile app (`apps/mobile`) | Parked | Correctly deferred until M8/M9 stabilize. |
| **L7** | `/contact` has no ticket form or email | `apps/web/src/app/[slug]/page.tsx:128` | Static copy only. |
| **L8** | `Next.js 14` + `--dangerouslyUseUnsupportedNextVersion` | `apps/web/package.json` | Technical debt for OpenNext compatibility. |

---

## 5. Production Risks & Technical Debt Summary

1. **Auth & Admin Trust Boundary:** Hardcoded `defaultAdmins` (with a QA account) + unauthenticated Next.js proxy routes for `/admin/settings` and `/admin/plans` are the sharpest security debt in the codebase.
2. **Data/UI Illusion Risk:** Admins toggling switches in `/admin/settings` or editing plans in `/admin/plans` receive green success banners even though nothing persists to MongoDB and nothing changes backend behavior.
3. **Free-Tier Operational Fragility:** Render cold starts/allocations, Cloudinary orphan accumulation, and Clerk dev limits all threaten reliability as real users arrive.
4. **Performance & Security Header Debt:** Loading `cdn.tailwindcss.com` in production blocks moving to a real CSP and unnecessarily slows mobile page loads.
5. **Search Scalability:** Unanchored regex search works at 10–100 listings but will degrade into slow collection scans as inventory grows.

---

## 6. Recommended Next Milestone — M8: Production Hardening, Real Admin Config & SaaS Entitlements

Rather than jumping to new cosmetic features or mobile, **M8** should close every Critical/High gap discovered above while staying within **₹0 additional paid infrastructure** (or explicitly approving Clerk Production when ready for launch):

### Exact Scope of M8
1. **Admin & Security Integrity (Closes C1, C2, H1, M9)**
   - Remove hardcoded `defaultAdmins` (especially QA account `[REDACTED QA CLERK USER ID]`) from `admin-auth.guard.ts` and `middleware.ts`; rely strictly on `ADMIN_CLERK_USER_IDS` env var + DB `role === 'ADMIN'`.
   - Remove `ADMIN_CLERK_USER_IDS` literal from `.github/workflows/deploy-cloudflare.yml` (move to GitHub Actions secret/variable).
   - Remove `Access-Control-Allow-Origin: *` from all 7 Next.js `/api/v1/*` proxy routes (same-origin only).
   - Move `/admin/settings` and `/admin/plans` into real **NestJS modules protected by `AdminAuthGuard`** with MongoDB schemas (`platform_settings`, `plans`, `user_entitlements`) and immutable `AuditLog` entries on every change.
   - Add live server-side health indicators for Cloudinary and Clerk in `/admin/settings` instead of hardcoded strings.
   - Add `POST /admin/categories` and `PATCH /admin/users/:userId/role` (audited).

2. **SaaS-Ready Entitlements Engine (Closes H3, keeps billing disabled)**
   - Implement `EntitlementsModule` in `apps/api` using `FEATURE_KEYS` from `packages/entitlement-core`.
   - Assign Free plan automatically on user creation (`free-community`).
   - Enforce server-side quotas on `POST /properties` (`maxActiveListings`) and `POST /properties/images` / `POST /properties/videos` (`maxPhotosPerListing` / video flag).
   - Keep payment collection strictly disabled (`₹0` zero-brokerage guarantee).

3. **Build, Performance & SEO Cleanup (Closes H2, H6, M5, M6, M7, M8)**
   - Replace `https://cdn.tailwindcss.com` with compiled build-time Tailwind CSS (PostCSS) in `apps/web`.
   - Generate and wire a real `1200×630` PNG OG image (`DEFAULT_OG_IMAGE`).
   - Remove hardcoded fallback URLs/metadata from `sitemap.ts` and `property/[id]/page.tsx`.
   - Wire Cloudflare Web Analytics (free) or privacy-friendly analytics so live traffic is measurable.
   - Gate `deploy-cloudflare.yml` on `CI` success; add `npm run lint:web` and `npm audit --audit-level=high` to CI.
   - Fix `properties.service.ts` `filter.$or` overwrite bug (M2) and replace hardcoded `CATEGORY_MAP` ObjectIds with DB lookup (M3).

4. **Cloudinary Lifecycle & Observability (Closes H4, H5, M4)**
   - Store `imagePublicIds` / `videoPublicIds` (or structured media objects) on `Property`, return `publicId` from `POST /properties/videos`, and delete orphaned assets from Cloudinary on image removal or hard cleanup.
   - Wire real enquiry counts (`conversations` count per `propertyId`) in `/my-listings`.
   - Add structured JSON logging with request IDs + free-tier error reporting (Sentry free tier or structured log alerts) and document a backup/restore verification drill for MongoDB Atlas.

5. **Out of Scope for M8 (Defer to M9/M10)**
   - Paid billing/Stripe/Razorpay checkout.
   - React Native mobile app (`apps/mobile`).
   - Map/geospatial search (`2dsphere`) & saved search alerts (good candidates for M9 Growth).
   - Migrating Clerk from Dev to Production (requires owner decision on custom domain & Clerk production instance setup).

---

## 7. Suggested Implementation Order & Acceptance Criteria

| Step | Workstream | Acceptance Criteria |
| :--- | :--- | :--- |
| **1** | **Security & Auth Cleanup** | Zero QA IDs or hardcoded `defaultAdmins` in code/workflows; unauthenticated requests to `/api/v1/admin/settings` and `/api/v1/admin/plans` return `401`; non-admin requests return `403`; zero wildcard CORS `*` on proxy routes. |
| **2** | **DB-Backed Admin Settings & Plans + Entitlements** | `platform_settings`, `plans`, and `entitlements` persisted in MongoDB Atlas; edits survive redeploy/restart and write `AuditLog` entries; Free plan enforces `maxActiveListings` and `maxPhotosPerListing` server-side; unit & E2E tests pass. |
| **3** | **Backend Bugfixes & Media Cleanup** | `GET /properties?id=X&q=Y` combines filters with `$and` (regression test); categories resolved from DB (no hardcoded ObjectIds); `POST /properties/videos` returns `publicId`; `/my-listings` shows real enquiry counts; Cloudinary cleanup helper tested. |
| **4** | **Build, Tailwind, SEO & CI Gates** | `cdn.tailwindcss.com` removed from `layout.tsx` and verified visually (light/dark, mobile/desktop); 1200×630 PNG OG image live; hardcoded sitemap/property fallbacks removed; `lint:web` runs in CI; `deploy-cloudflare.yml` waits for `CI`. |
| **5** | **Observability & Launch Prep** | Structured request-ID logs live; error monitoring configured; MongoDB backup/restore runbook verified once against a test DB; Clerk Production migration checklist ready for owner sign-off. |

---

## 8. Assumptions & Missing Evidence

- **Render Environment Variables:** This audit inspected the committed repository and local `.env` files (read-only metadata only); live Render Dashboard secret values and MongoDB Atlas backup snapshot settings were not directly queried in this read-only audit.
- **Live Clerk Production Migration Readiness:** Custom domain ownership and DNS configuration for moving off `flexible-bison-5494.clerk.accounts.dev` were not verified here.
- **GitHub Actions History:** `gh` CLI is not installed in this local environment, so CI/deploy green status is taken as stated by the prompt and corroborated by the workflow definitions in `.github/workflows/`.
