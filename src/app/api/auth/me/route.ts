import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/api-helpers";
import { listPermissionsForRole } from "@/lib/authorization";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "auth:profile:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  return NextResponse.json({
    user: authResult.session,
    permissions: listPermissionsForRole(authResult.session.role),
  });
}
