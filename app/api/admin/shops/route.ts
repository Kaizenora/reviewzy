import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/admin-auth";
import {
  deleteShop,
  generateReportToken,
  getAllShops,
  getShopBySlug,
  saveShop,
} from "@/lib/supabase";
import { validateGoogleReviewInput } from "@/lib/google-links";
import { Shop } from "@/types/shop";

export async function GET(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shops = await getAllShops();
  return NextResponse.json({ shops });
}

export async function POST(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const slug = String(body.slug || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");
    const name = String(body.name || "").trim();

    if (!slug || !name) {
      return NextResponse.json(
        { error: "Business name and slug are required." },
        { status: 400 }
      );
    }

    const existingShop = await getShopBySlug(slug);
    const rawPlaceOrUrl = String(
      body.placeId || body.googleReviewUrl || ""
    ).trim();

    let finalGoogleReviewUrl = existingShop?.googleReviewUrl || "";
    let finalPlaceId = existingShop?.placeId;

    // Preserve legacy URL only if editing an existing shop without changing its Google URL field
    const isUnchangedLegacy =
      Boolean(existingShop) &&
      !String(body.placeId || "").trim() &&
      String(body.googleReviewUrl || "").trim() === existingShop?.googleReviewUrl;

    if (!isUnchangedLegacy) {
      const validation = validateGoogleReviewInput(rawPlaceOrUrl);
      if (!validation.valid || !validation.normalizedUrl) {
        return NextResponse.json(
          { error: validation.error || "Invalid Google Place ID or review link." },
          { status: 400 }
        );
      }
      finalGoogleReviewUrl = validation.normalizedUrl;
      finalPlaceId = validation.placeId || finalPlaceId;
    }

    const shopPayload: Shop = {
      id: existingShop?.id || `shop_${Date.now()}`,
      slug,
      name,
      location: String(body.location || "").trim() || "Local Branch",
      logoLetter:
        String(body.logoLetter || name.charAt(0)).toUpperCase().slice(0, 2) || "S",
      logoUrl: body.logoUrl ? String(body.logoUrl).trim() : undefined,
      brandColor: String(body.brandColor || "#B45309"),
      googleReviewUrl: finalGoogleReviewUrl,
      placeId: finalPlaceId,
      whatWentWellTags: Array.isArray(body.whatWentWellTags)
        ? body.whatWentWellTags.map((t: unknown) => String(t).trim()).filter(Boolean)
        : existingShop?.whatWentWellTags || [],
      couldBeBetterTags: [],
      category: String(body.category || "General").trim(),
      createdAt: existingShop?.createdAt || new Date().toISOString(),
      accessEnabled:
        existingShop?.accessEnabled !== undefined
          ? existingShop.accessEnabled
          : true,
      accessUpdatedBy: existingShop?.accessUpdatedBy || null,
      accessUpdatedAt: existingShop?.accessUpdatedAt || null,
      reportToken: existingShop?.reportToken || generateReportToken(),
      timezone: existingShop?.timezone || "Asia/Kolkata",
      googleConnected: existingShop?.googleConnected || false,
      googleAccountId: existingShop?.googleAccountId,
      googleLocationId: existingShop?.googleLocationId,
      googleAccessToken: existingShop?.googleAccessToken,
      googleRefreshToken: existingShop?.googleRefreshToken,
      googleTokenExpiry: existingShop?.googleTokenExpiry,
      googleLastSyncedAt: existingShop?.googleLastSyncedAt,
      googleLastError: existingShop?.googleLastError,
      googleSyncStatus: existingShop?.googleSyncStatus || "idle",
    };

    const saved = await saveShop(shopPayload);
    return NextResponse.json({ shop: saved });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save business" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }

  await deleteShop(slug);
  return NextResponse.json({ deleted: true, slug });
}
