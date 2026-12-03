import { NextRequest, NextResponse } from "next/server";
import { updateBusinessGoogleSync, getShopBySlug } from "@/lib/supabase";
import { getGoogleOAuthCredentials } from "@/lib/google-config";
import {
  discoverGoogleBusinessLocation,
  syncBusinessGoogleReviews,
} from "@/lib/google-sync";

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
  const code = searchParams.get("code");
  const stateRaw = searchParams.get("state");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  let slug = "";
  let token = "";
  let stateRedirectUri = "";

  if (stateRaw) {
    try {
      // Support both base64url (new) and base64 (legacy)
      const jsonStr = Buffer.from(stateRaw, "base64url").toString("utf8");
      const decoded = JSON.parse(jsonStr);
      slug = decoded.slug || "";
      token = decoded.token || "";
      stateRedirectUri = decoded.redirectUri || "";
    } catch {
      try {
        const decoded = JSON.parse(Buffer.from(stateRaw, "base64").toString("utf8"));
        slug = decoded.slug || "";
        token = decoded.token || "";
        stateRedirectUri = decoded.redirectUri || "";
      } catch {
        // Invalid state
      }
    }
  }

  const baseUrl = resolveRequestOrigin(req);

  if (error || !slug) {
    const errMsg =
      errorDescription ||
      error ||
      "Invalid or expired Google authorization state.";
    const redirectUrl = slug
      ? `${baseUrl}/report/${slug}?token=${encodeURIComponent(token)}&error=${encodeURIComponent(errMsg)}`
      : `${baseUrl}/?error=${encodeURIComponent(errMsg)}`;
    return NextResponse.redirect(redirectUrl);
  }

  const shop = await getShopBySlug(slug);
  if (!shop) {
    return NextResponse.redirect(
      `${baseUrl}/?error=${encodeURIComponent("Business not found.")}`
    );
  }

  if (shop.reportToken && shop.reportToken !== token) {
    return NextResponse.redirect(
      `${baseUrl}/report/${slug}?error=${encodeURIComponent("Unauthorized report token.")}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${baseUrl}/report/${slug}?token=${encodeURIComponent(token)}&error=${encodeURIComponent(
        "Missing authorization code returned by Google."
      )}`
    );
  }

  const { clientId, clientSecret, redirectUri, isConfigured, missing } =
    getGoogleOAuthCredentials(baseUrl);

  if (!isConfigured) {
    const errMsg = `Google OAuth environment variables missing (${missing.join(", ")}).`;
    return NextResponse.redirect(
      `${baseUrl}/report/${slug}?token=${encodeURIComponent(token)}&error=${encodeURIComponent(errMsg)}`
    );
  }

  const effectiveRedirectUri = stateRedirectUri || redirectUri;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: effectiveRedirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      let friendlyErr = `Google token exchange failed (${tokenRes.status}).`;
      try {
        const parsed = JSON.parse(errText);
        friendlyErr = parsed.error_description || parsed.error || friendlyErr;
      } catch {
        // use raw text
      }

      await updateBusinessGoogleSync(slug, {
        googleLastError: friendlyErr,
        googleSyncStatus: "failed",
      });

      return NextResponse.redirect(
        `${baseUrl}/report/${slug}?token=${encodeURIComponent(
          token || shop.reportToken || ""
        )}&error=${encodeURIComponent(friendlyErr)}`
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token;
    const expiresIn = Number(tokenData.expires_in || 3600);
    const tokenExpiry = new Date(Date.now() + expiresIn * 1000).toISOString();

    const discovered = await discoverGoogleBusinessLocation(accessToken, shop);

    await updateBusinessGoogleSync(slug, {
      googleConnected: true,
      googleAccessToken: accessToken,
      googleRefreshToken: refreshToken || shop.googleRefreshToken,
      googleTokenExpiry: tokenExpiry,
      googleAccountId: discovered.accountId || shop.googleAccountId,
      googleLocationId: discovered.locationId || shop.googleLocationId,
      googleSyncStatus: "idle",
      googleLastError: discovered.error || null,
    });

    const syncRes = await syncBusinessGoogleReviews(slug);
    const reportUrl = new URL(`${baseUrl}/report/${slug}`);
    reportUrl.searchParams.set("token", token || shop.reportToken || "");
    reportUrl.searchParams.set("connected", "true");
    if (!syncRes.success && syncRes.error) {
      reportUrl.searchParams.set("syncWarning", syncRes.error);
    }

    return NextResponse.redirect(reportUrl.toString());
  } catch (exchangeErr: any) {
    const msg = exchangeErr?.message || "Unexpected error during Google token exchange.";
    await updateBusinessGoogleSync(slug, {
      googleLastError: msg,
      googleSyncStatus: "failed",
    });

    return NextResponse.redirect(
      `${baseUrl}/report/${slug}?token=${encodeURIComponent(
        token || shop.reportToken || ""
      )}&error=${encodeURIComponent(msg)}`
    );
  }
}
