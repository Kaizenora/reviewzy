"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Shop } from "@/types/shop";
import { getShopBySlug } from "@/lib/supabase";
import { getShopBySlugFromDefaults } from "@/lib/default-shops";
import StandeeCardPreview from "@/components/StandeeCardPreview";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";

export default function ShopQrPage() {
  const params = useParams();
  const slug = (params?.slug as string) || "cafe-mokka";

  const [shop, setShop] = useState<Shop | null>(
    () => getShopBySlugFromDefaults(slug) || null
  );
  const [currentUrl, setCurrentUrl] = useState(
    `https://reviewzy.vercel.app/r/${slug}`
  );

  useEffect(() => {
    async function load() {
      if (slug) {
        const found = await getShopBySlug(slug);
        if (found) {
          setShop(found);
        }
      }
    }
    load();
    if (typeof window !== "undefined") {
      setCurrentUrl(`${window.location.origin}/r/${slug}`);
    }
  }, [slug]);

  if (!shop) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#181715] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-semibold mb-2">Shop Not Found</h1>
        <p className="text-sm text-stone-500 mb-4">Slug: {slug}</p>
        <Link href="/" className="text-sm font-semibold text-[#B85422] hover:underline">
          Return to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] py-8 px-4 flex flex-col items-center text-[#181715]">
      {/* Top action bar */}
      <div className="w-full max-w-lg flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
        <Link
          href={`/r/${shop.slug}`}
          className="text-xs font-medium text-stone-600 hover:text-stone-900 flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to customer review page</span>
        </Link>

        <Link
          href={`/r/${shop.slug}`}
          target="_blank"
          className="text-xs font-medium text-[#B85422] hover:underline flex items-center gap-1"
        >
          <span>Open customer link</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {/* Luxury Printable QR Standee Preview + A6/A5 PDF & PNG Export */}
      <StandeeCardPreview shop={shop} qrUrl={currentUrl} />
    </div>
  );
}
