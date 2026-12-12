import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import { getResolvedApiBase } from "./app/utils/api";

const isProtectedRoute = createRouteMatcher([
  "/my-listings(.*)",
  "/list-property(.*)",
  "/admin(.*)",
  "/messages(.*)",
  "/visits(.*)",
]);
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);

const clerkHandler = clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    const { userId, getToken } = await auth();
    if (!userId) {
      const signInUrl = new URL("/sign-in", request.url);
      const target = request.nextUrl.pathname + request.nextUrl.search;
      signInUrl.searchParams.set("redirect_url", target || "/messages");
      const redirectResponse = NextResponse.redirect(signInUrl);
      redirectResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
      return redirectResponse;
    }

    if (isAdminRoute(request)) {
      // Delegate admin authorization to the backend AdminAuthGuard so env-var allowlists,
      // DB-role admins, and suspended-account rejection stay 100% consistent and authoritative.
      // Fail closed (403) on missing token, backend errors, or timeouts.
      let isAllowedAdmin = false;
      try {
        const token = await getToken();
        if (token) {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5_000);
          try {
            const verifyRes = await fetch(`${getResolvedApiBase()}/admin/overview`, {
              method: "GET",
              headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
              cache: "no-store",
              signal: controller.signal,
            });
            isAllowedAdmin = verifyRes.ok;
          } finally {
            clearTimeout(timeout);
          }
        }
      } catch {
        isAllowedAdmin = false;
      }

      if (!isAllowedAdmin) {
        const forbiddenResponse = NextResponse.json(
          { error: "You do not have permission to access the Apna Ghar admin workspace." },
          { status: 403 },
        );
        forbiddenResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
        return forbiddenResponse;
      }
    }
  }
});

/**
 * Fail closed for protected routes when Clerk is misconfigured in production.
 */
export default function middleware(request: NextRequest, event: NextFetchEvent) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    if (process.env.NODE_ENV === "production" && isProtectedRoute(request)) {
      return NextResponse.json(
        { error: "Authentication is temporarily unavailable. Please try again later." },
        { status: 503 },
      );
    }
    return NextResponse.next();
  }

  // OpenNext can resolve a second Next.js type version; runtime objects remain
  // the request/event instances supplied by Next.js middleware.
  return clerkHandler(request as any, event as any);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
