import { NextRequest, NextResponse } from "next/server";
import { getResolvedApiBase } from "../../../../utils/api";

const API_BASE = getResolvedApiBase();

const privateHeaders = {
  "Cache-Control": "private, no-cache, no-store, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function buildUpstreamUrl(pathParts: string[], search: string): string {
  // Bridge /admin/reports -> /property-reports/admin (still protected by AdminAuthGuard upstream)
  if (pathParts[0] === "reports") {
    const subPath = pathParts.slice(1).join("/");
    return subPath
      ? `${API_BASE}/property-reports/admin/${subPath}${search}`
      : `${API_BASE}/property-reports/admin${search}`;
  }
  const path = pathParts.join("/");
  return `${API_BASE}/admin/${path}${search}`;
}

async function forward(request: NextRequest, resolvedParams: { path?: string[] }) {
  const pathParts = Array.isArray(resolvedParams?.path) ? resolvedParams.path : [];
  const auth = request.headers.get("authorization");

  // Always fail closed at the proxy when no bearer token is supplied,
  // while keeping AdminAuthGuard on the NestJS backend as the authoritative check.
  if (!auth || !auth.startsWith("Bearer ") || !auth.slice(7).trim()) {
    return NextResponse.json(
      { message: "Bearer token required" },
      { status: 401, headers: privateHeaders }
    );
  }

  const url = buildUpstreamUrl(pathParts, request.nextUrl.search);

  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: auth,
  };

  const init: RequestInit = {
    method: request.method,
    headers,
    cache: "no-store",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    headers["Content-Type"] = request.headers.get("content-type") || "application/json";
    const body = await request.text().catch(() => "");
    if (body) init.body = body;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const upstreamRes = await fetch(url, { ...init, signal: controller.signal });
    const payload = await upstreamRes.json().catch(() => null);
    return NextResponse.json(payload ?? {}, {
      status: upstreamRes.status,
      headers: privateHeaders,
    });
  } catch {
    return NextResponse.json(
      { message: "Admin service upstream connection timeout or error." },
      { status: 503, headers: privateHeaders }
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const resolved = await params;
  return forward(request, resolved);
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const resolved = await params;
  return forward(request, resolved);
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const resolved = await params;
  return forward(request, resolved);
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const resolved = await params;
  return forward(request, resolved);
}
