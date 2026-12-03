import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.username || body.email || "");
    const password = String(body.password || "");

    const verified = verifyAdminCredentials(identifier, password);
    if (!verified.valid || !verified.admin) {
      return NextResponse.json(
        { error: verified.error || "Invalid credentials" },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(verified.admin);
    const res = NextResponse.json({
      authenticated: true,
      admin: verified.admin,
    });

    res.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to authenticate" },
      { status: 400 }
    );
  }
}
