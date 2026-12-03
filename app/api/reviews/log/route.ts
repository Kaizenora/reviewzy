import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug, logReviewGenerated } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const shopSlug = String(body.shopSlug || "").trim().toLowerCase();
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t))
      : [];
    const reviewText = String(body.reviewText || "").trim();
    const tone = String(body.tone || "standard");
    const actionStatus = String(body.actionStatus || "copied_and_opened_google");

    if (!shopSlug || !reviewText) {
      return NextResponse.json(
        { error: "Missing shopSlug or reviewText" },
        { status: 400 }
      );
    }

    const shop = await getShopBySlug(shopSlug);
    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    if (shop.accessEnabled === false) {
      return NextResponse.json(
        { error: "This service is currently unavailable." },
        { status: 403 }
      );
    }

    await logReviewGenerated({
      shopSlug,
      rating,
      tags,
      reviewText,
      tone,
      actionStatus,
    });

    return NextResponse.json({ logged: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to log review" },
      { status: 500 }
    );
  }
}
