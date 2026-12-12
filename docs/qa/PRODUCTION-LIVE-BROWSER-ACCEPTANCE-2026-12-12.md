# Apna Ghar — Production Live Browser Acceptance Report (2026-12-12)

**Date:** 12 December 2026 (`09:12:52Z` – `09:16Z` UTC)  
**Target Deployment SHA:** `bb8a9e8ba9b3b672f3a37cbef4668e5110dd458d`  
**Observed `<body data-build-sha>`:** `"local"` (**MISMATCH** — see Findings below)  
**Browser:** Chrome `158.0.0.0` (Windows x64)  
**Frontend URL:** https://apna-ghar-web.yash38688.workers.dev/  
**Backend API Health:** https://apna-ghar-api-w0dk.onrender.com/api/v1/health  
**Mode:** Strictly **READ-ONLY** (no credentials submitted, no mutations, no form submissions)  
**Overall Result:** **PARTIAL**

---

## 1. Summary

- Cloudflare Error `1101` is **resolved**: homepage and all public routes load cleanly with HTTP `200`, zero fatal Next.js errors, and zero horizontal overflow across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`).
- Production backend API health returns HTTP `200` JSON.
- Unauthenticated protection works properly on `/admin`, `/admin/settings`, `/my-listings`, and `/visits` (`307` redirect to `/sign-in?redirect_url=...`).
- Authenticated admin UI checks (`/admin` overview and `/admin/settings`) remain **BLOCKED** pending an authorized admin session.

---

## 2. Public Routes (Verified in Live Browser)

| Route | Status / Redirect | Title | Verdict | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `200` | `Apna Ghar \| Direct Owner Property Marketplace` | **PASS** | No Error `1101`; reload works; API calls `200`. |
| `/search` | `200` | `Explore Properties across India \| Apna Ghar` | **PASS** | Shows `11 verified listings`. One duplicate fetch aborted (`net::ERR_ABORTED`), retry `200`. |
| `/about` | `200` | `About Apna Ghar \| Direct Owner Real Estate Platform` | **PASS** | Renders cleanly. |
| `/services` | `200` | `Real Estate Services & Tools \| Apna Ghar` | **PASS** | Renders cleanly. |
| `/contact` | `200` | `CONTACT & SUPPORT \| Apna Ghar` | **PASS** | Renders cleanly (read-only). |
| `/privacy` | `200` | `PRIVACY POLICY \| Apna Ghar` | **PASS** | Renders cleanly. |
| `/terms` | `200` | `TERMS OF USE \| Apna Ghar` | **PASS** | Renders cleanly. |
| `/robots.txt` | `200` | N/A | **PASS** | Disallows private/admin routes; points to `sitemap.xml`. |
| `/sitemap.xml` | `200` | N/A | **PASS** | Valid XML sitemap (`3,619` bytes). |
| Back / Forward | `/` → `/search` → Back → Forward | Matches route | **PASS** | Works cleanly. |

---

## 3. Admin & Protected Routes (Verified in Live Browser)

| Route | Status / Redirect | Final URL | Verdict | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/admin` | `307` → `200` | `/sign-in?redirect_url=%2Fadmin` | **BLOCKED** *(Auth Redirect PASS)* | Authenticated `AdminOverviewPage` verification blocked (no admin session). |
| `/admin/settings` | `307` → `200` | `/sign-in?redirect_url=%2Fadmin%2Fsettings` | **BLOCKED** *(Auth Redirect PASS)* | Authenticated `AdminSettingsPage` verification blocked (no admin session). |
| `/my-listings` | `307` → `200` | `/sign-in?redirect_url=%2Fmy-listings` | **BLOCKED** *(Auth Redirect PASS)* | Signed-in verification blocked. |
| `/visits` | `307` → `200` | `/sign-in?redirect_url=%2Fvisits` | **BLOCKED** *(Auth Redirect PASS)* | Signed-in verification blocked. |
| `/profile` | `200` | `/profile` | **PASS** *(Guest mode)* | Local-device guest state. Duplicate title suffix `\| Apna Ghar \| Apna Ghar`. |
| `/chat` | `404` | `/chat` | **PASS** *(Expected 404)* | App uses `/messages`. |
| `/post-property` | `404` | `/post-property` | **PASS** *(Expected 404)* | App uses `/list-property`. |

---

## 4. Responsive Checks (Verified in Live Browser)

| Route | Viewport | `scrollWidth` / `innerWidth` | Horizontal Overflow | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| `/` | Desktop `1440×900` | `1425 / 1440` | No | **PASS** |
| `/` | Tablet `768×1024` | `753 / 768` | No | **PASS** |
| `/` | Mobile `390×844` | `390 / 390` | No | **PASS** |
| `/search` | Desktop `1440×900` | `1425 / 1440` | No | **PASS** |
| `/search` | Tablet `768×1024` | `753 / 768` | No | **PASS** |
| `/search` | Mobile `390×844` | `390 / 390` | No | **PASS** |
| `/admin` | All 3 viewports | — | — | **BLOCKED** (unauthenticated) |

---

## 5. API & Network Integration

- `GET https://apna-ghar-api-w0dk.onrender.com/api/v1/health`: **`200 OK`**
- Same-origin `/api/v1/categories` and `/api/v1/properties`: **`200 OK`**
- No CORS errors, no `localhost` or staging requests, no unexpected public-page `401`/`403`/`500`, no exposed secrets.

---

## 6. Production Findings & Follow-up Items

1. **HIGH — Build SHA mismatch:** `<body data-build-sha="local">` observed instead of `bb8a9e8ba9b3b672f3a37cbef4668e5110dd458d` during the live run. Tracked and hardened in **M8.3**.
2. **HIGH — Clerk Development keys in production:** Console warning emitted (`flexible-bison-5494.clerk.accounts.dev`). **BLOCKED** pending owner setup of Clerk Production instance and custom domain.
3. **MEDIUM — Tailwind Play CDN warning:** `cdn.tailwindcss.com` loaded in production HTML. Replaced in **M8.3**.
4. **LOW — Duplicate title suffix:** `/profile` and `/sign-in` render `| Apna Ghar | Apna Ghar`.
5. **LOW — Minor UI polish:** desktop hero `₹0` wrapping, clipped header search placeholder, homepage `10` vs `/search` `11` listing count mismatch, `"Unknown"` attribute badge on mobile cards, faint text bleed behind mobile bottom nav `Post` button, duplicate aborted fetch on `/search`.
6. **LOW — Accessibility warnings:** some form fields lack `id` or `name` attributes (3 on `/`, 1 on `/search`).
