import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/supabase";
import { buildGoogleAuthUrl } from "@/lib/google-config";

function resolveRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return req.nextUrl.origin;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const token = searchParams.get("token");

  if (!slug || !token) {
    return NextResponse.json(
      { error: "Missing required parameters: slug and token." },
      { status: 400 }
    );
  }

  const shop = await getShopBySlug(slug);
  if (!shop) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  // Scoped access verification
  if (shop.reportToken && shop.reportToken !== token) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid report access token." },
      { status: 403 }
    );
  }

  const origin = resolveRequestOrigin(req);
  const result = buildGoogleAuthUrl(slug, token, origin);

  if (!result.ok || !result.authUrl) {
    return NextResponse.json(
      {
        error: result.error || "Unable to initialize Google OAuth.",
        missing: result.missing,
        redirectUri: result.redirectUri,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    authUrl: result.authUrl,
    redirectUri: result.redirectUri,
  });
}
