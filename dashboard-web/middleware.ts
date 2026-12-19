import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

// Every page and API route of the dashboard sits behind HTTP Basic auth.
// The password is DASHBOARD_PASSWORD, read at request time (not build time) so it
// never ends up in the built image. Without a password the dashboard fails closed.
// Any user name is accepted; only the password is checked.

export const config = {
  runtime: "nodejs",
  matcher: ["/:path*"],
};

const REALM = 'Basic realm="Garner Quant", charset="UTF-8"';

function configuredPassword(): string {
  return process.env["DASHBOARD_PASSWORD"]?.trim() ?? "";
}

function suppliedPassword(header: string | null): string | null {
  if (!header?.startsWith("Basic ")) return null;
  try {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const separator = decoded.indexOf(":");
    return separator === -1 ? null : decoded.slice(separator + 1);
  } catch {
    return null;
  }
}

function matches(supplied: string, expected: string): boolean {
  const a = Buffer.from(supplied, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function middleware(request: NextRequest) {
  // The container healthcheck and deploy script call this; it returns no data.
  if (request.nextUrl.pathname === "/api/healthz") return NextResponse.next();
  const expected = configuredPassword();
  if (!expected) {
    return new NextResponse("Dashboard locked: no DASHBOARD_PASSWORD is configured on the server.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const supplied = suppliedPassword(request.headers.get("authorization"));
  if (supplied !== null && matches(supplied, expected)) {
    return NextResponse.next();
  }
  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": REALM, "Cache-Control": "no-store" },
  });
}
