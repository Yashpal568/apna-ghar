# Milestones

> **Reconciled:** 12 December 2026 (against `origin/main` commit `91a64bb` and live-browser acceptance report on `bb8a9e8`).

## M0 — Product and technology decisions — COMPLETE
- React Native Community CLI selected for the eventual mobile app.
- NestJS + TypeScript selected for the backend modular monolith.
- Next.js selected for public SEO website and dedicated admin area.
- Clerk selected as identity provider.
- MongoDB Atlas selected for persistence.
- Cloudinary selected as listing-image, video, and private attachment provider.
- Blue/green branding and 5-theme light/dark system confirmed.
- Free launch with payment collection disabled; subscription entitlements remain part of the backend design.

## M1 — Foundation implementation — COMPLETE (subject to remaining CI quality-gate gaps)
- npm workspaces, shared packages, environment validation, API health/readiness, tests and CI (`ci.yml`, `quality-checks.yml`, `production-api-smoke.yml`).
- Remaining CI quality-gate gaps (`lint:web` and `npm audit` gating, linking `deploy-cloudflare.yml` to `ci.yml`) are tracked in [M8.3-M9-REMAINING-TASKS.md](roadmap/M8.3-M9-REMAINING-TASKS.md).

## M2 — Web experience — IMPLEMENTATION COMPLETE; PUBLIC LIVE BROWSER ACCEPTANCE PASSED
- Responsive marketing/home page, property search/filter/sort/pagination, property detail pages, city/category landing pages, customer accounts, favorites, owner workspace (`/my-listings`), listing wizard (`/list-property`), messaging (`/messages`), visits (`/visits`), help, forgot-password, appearance, and redesigned trust/legal pages.
- Public routes and responsive Desktop/Tablet/Mobile checks passed in the 12 Dec 2026 live-browser run. Minor UI polish items are tracked in M8.3–M9.

## M3 — Backend domain and identity — IMPLEMENTATION COMPLETE; AUTHENTICATED ACCEPTANCE STILL PENDING
- Clerk server-side JWT verification, profile sync, roles/permissions, versioned REST API, property/category/user/saved/contact/report/visit/conversation/offer domains, validation, consistent errors, unit and E2E test coverage.
- Authenticated live-production acceptance across real buyer/owner/admin sessions remains pending.

## M4 — Dedicated admin and moderation — IMPLEMENTATION COMPLETE; AUTHENTICATED ADMIN ACCEPTANCE STILL PENDING
- Server-protected admin access (`AdminAuthGuard`), DB-backed overview metrics, users, listings, categories, reports, moderation, audit log, platform settings (`platform_settings`), and plans (`admin_plans`) implemented and merged.
- `/admin` overview route regression restored (`3b134cf`) with `/admin/settings` preserved as a separate route.
- Live authenticated browser acceptance of `/admin` and `/admin/settings` remains **BLOCKED** pending an authorized admin session.

## M5 — Marketing SEO and growth foundations — PARTIAL
- Implemented: metadata, canonical URLs, `sitemap.xml`, `robots.txt`, JSON-LD schemas (`Organization`, `WebSite`, `BreadcrumbList`, `RealEstateListing`), city/category landing pages, private-route `noindex`.
- Remaining: raster 1200×630 OG image (currently `/icon.svg`), Cloudflare-active analytics (Vercel script is gated on `VERCEL === '1'`), duplicate `<title>` suffix on `/profile` and `/sign-in`, hardcoded fallback URLs in `sitemap.ts` / `property/[id]/page.tsx`.

## M6 — Security and reliability — CORE SECURITY IMPLEMENTATION COMPLETE; REMAINING PRODUCTION HARDENING TRACKED
- Implemented: server-side auth & ownership guards, participant-scoped messaging privacy, signed private attachment delivery, DTO validation (`whitelist` + `forbidNonWhitelisted`), baseline security headers, rate limiting, suspended-admin rejection, admin proxy path validation, immutable audit log, DB-backed admin settings/plans, and removal of hardcoded QA admin ID.
- Remaining: Clerk Development-to-Production migration (owner action), non-admin proxy wildcard CORS cleanup, Tailwind Play CDN removal (in progress in M8.3), CSP header, distributed rate limiting, monitoring/alerting, and MongoDB backup/restore drill.

## M7 — SaaS-ready entitlements — IMPLEMENTED AND MERGED
- Plan catalog persisted in MongoDB `admin_plans`, Free (`free-community`) default assignment, strict fail-closed numeric/flag validation, required DI in enforcement services, `GET /api/v1/entitlements/me`, and server-side enforcement for `maxActiveListings`, `instantMessaging`, and `visitScheduling`.
- Payment collection remains strictly disabled (`₹0` zero-brokerage guarantee).

## M8 — MongoDB, Cloudinary & Production Hardening — PARTIAL (production hardening and remaining integration cleanup)
- MongoDB Atlas schemas/indexes and Cloudinary uploads for images, videos, and private conversation attachments are implemented and live.
- Remaining M8.3+ work: build SHA verification hardening, Tailwind Play CDN removal, Cloudinary orphan asset cleanup, `properties.service.ts` query/category cleanup, owner enquiry count wiring, and remaining hardening items in [M8.3-M9-REMAINING-TASKS.md](roadmap/M8.3-M9-REMAINING-TASKS.md).

## M9 — Release QA — IN PROGRESS (public browser acceptance passed; authenticated and release checks remain)
- Completed: public live-browser acceptance test on 12 Dec 2026 ([PRODUCTION-LIVE-BROWSER-ACCEPTANCE-2026-12-12.md](qa/PRODUCTION-LIVE-BROWSER-ACCEPTANCE-2026-12-12.md)), M7 functional acceptance & frontend regression reports.
- Remaining: authenticated buyer/owner/admin production browser acceptance, Clerk production migration, monitoring/alerting, backup/restore drill, and final release sign-off.

## M10 — Mobile application (LAST) — DEFERRED
- React Native Community CLI workspace remains parked until web, backend, security, hardening, and M9 release QA are accepted.
