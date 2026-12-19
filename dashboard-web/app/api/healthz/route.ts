import { NextResponse } from "next/server";

// Unauthenticated liveness check for the container healthcheck and deploy script.
// It returns no dashboard data.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
