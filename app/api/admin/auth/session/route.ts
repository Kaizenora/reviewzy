import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  isAdminAuthConfigured,
} from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  return NextResponse.json({
    authenticated: Boolean(session),
    configured: isAdminAuthConfigured(),
    admin: session
      ? { username: session.username, displayName: session.displayName }
      : null,
  });
}
