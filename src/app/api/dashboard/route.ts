import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { buildDashboardPayload } from "@/lib/dashboardData";

export async function GET() {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(buildDashboardPayload(user));
}
