import { NextRequest, NextResponse } from "next/server";
import {
  getShopBySlug,
  getGoogleReviews,
  getReviewLogsAsReportItems,
} from "@/lib/supabase";
import { getGoogleOAuthCredentials, isGoogleSyncEnabled } from "@/lib/google-config";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const token = searchParams.get("token");

  if (!slug) {
    return NextResponse.json({ error: "Missing required slug" }, { status: 400 });
  }

  const shop = await getShopBySlug(slug);
  if (!shop) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  // Scoped access verification
  if (shop.reportToken && shop.reportToken !== token) {
    return NextResponse.json({ error: "Unauthorized: Invalid token" }, { status: 403 });
  }

  const oauthCreds = getGoogleOAuthCredentials();
  const hasScraper = Boolean(
    (process.env.OUTSCRAPER_API_KEY && process.env.OUTSCRAPER_API_KEY.trim()) ||
      (process.env.SERPAPI_API_KEY && process.env.SERPAPI_API_KEY.trim())
  );
  const googleIntegrationAvailable =
    (oauthCreds.isConfigured && isGoogleSyncEnabled()) || hasScraper;

  const googleReviews = await getGoogleReviews(slug);
  const reviewLogs = googleReviews.length === 0 ? await getReviewLogsAsReportItems(slug) : [];
  const usingReviewLogs = googleReviews.length === 0;
  const reviews = usingReviewLogs ? reviewLogs : googleReviews;

  return NextResponse.json({
    shop: {
      id: shop.id,
      slug: shop.slug,
      name: shop.name,
      location: shop.location,
      logoUrl: shop.logoUrl,
      logoLetter: shop.logoLetter,
      brandColor: shop.brandColor,
      googleReviewUrl: shop.googleReviewUrl,
      timezone: shop.timezone || "Asia/Kolkata",
      googleConnected: Boolean(shop.googleConnected),
      googleLastSyncedAt: shop.googleLastSyncedAt,
      googleLastError: shop.googleLastError,
      googleSyncStatus: shop.googleSyncStatus || "idle",
      reportToken: shop.reportToken,
    },
    reviews,
    dataSource: usingReviewLogs ? "review_logs" : "google_reviews",
    googleIntegrationAvailable,
  });
}
