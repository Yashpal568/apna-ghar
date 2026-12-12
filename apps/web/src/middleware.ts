import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import { getResolvedApiBase } from "./app/utils/api";

const isProtectedRoute = createRouteMatcher([
  "/my-listings(.*)",
  "/list-property(.*)",
  "/admin(.*)",
  "/messages(.*)",
]);
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);

const clerkHandler = clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    const { userId } = await auth();
    if (!userId) {
      const signInUrl = new URL("/sign-in", request.url);
      const target = request.nextUrl.pathname + request.nextUrl.search;
      signInUrl.searchParams.set("redirect_url", target || "/messages");
      const redirectResponse = NextResponse.redirect(signInUrl);
      redirectResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
      return redirectResponse;
    }

    if (isAdminRoute(request)) {
      const configuredAdmins = (process.env.ADMIN_CLERK_USER_IDS || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      const defaultAdmins = [
        "user_3M0Lx42jLgKmbAPvo6kJiLZgccC",
        "user_3LSfCyLdR69L1O1ovcKkenvdrMK",
        "user_3LHtWTA9Vf1Il8C98rCZOut7xiu",
        "user_3LSgkWc0aC8JqvhF9CfR2AYdqCK",
      ];
      const adminIds = Array.from(new Set([...configuredAdmins, ...defaultAdmins]));
      let isAllowedAdmin = adminIds.includes(userId);

      // Keep backend AdminAuthGuard authoritative for DB-role admins (fail closed on any error).
      if (!isAllowedAdmin) {
        try {
          const { getToken } = await auth();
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
