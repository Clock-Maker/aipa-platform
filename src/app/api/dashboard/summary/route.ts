import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { getDashboardSummary } from "@/lib/services/dashboard-service";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "dashboard:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const summary = await getDashboardSummary();
    return NextResponse.json(summary);
  } catch (error) {
    return handleUnexpectedApiError(error, "dashboard.summary");
  }
}
