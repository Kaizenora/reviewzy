"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Shop } from "@/types/shop";
import { getShopBySlug } from "@/lib/supabase";
import { getShopBySlugFromDefaults } from "@/lib/default-shops";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Printer, ArrowLeft, ExternalLink, Download, FileDown } from "lucide-react";
import { ShopMark, Stars, GoogleG, DesignedBySG } from "@/components/ui";
import { LuxuryQrCard } from "@/components/LuxuryQrCard";
import {
  QrCardMode,
  getDefaultQrCardMode,
  getSavedQrCardMode,
  saveQrCardMode,
} from "@/lib/qr-preferences";
import {
  downloadLuxuryQrPdfA5,
  downloadLuxuryQrPng,
} from "@/lib/qr-card-export";
import Link from "next/link";

export default function ShopQrPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = ((params?.slug as string) || "cafe-mokka").toLowerCase();
  const cardQuery = searchParams.get("card") as QrCardMode | null;

  const [shop, setShop] = useState<Shop | null>(
    () => getShopBySlugFromDefaults(slug) || null
  );
  const [loading, setLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState(
    `https://reviewzy.vercel.app/r/${slug}`
  );
  const [cardMode, setCardMode] = useState<QrCardMode>(() =>
    getDefaultQrCardMode(slug)
  );
  const [classicTheme, setClassicTheme] = useState<"white" | "dark">("white");
  const [exporting, setExporting] = useState<"png" | "pdf" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const hiddenQrCanvasRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      cardQuery === "classic" ||
      cardQuery === "dark" ||
      cardQuery === "light"
    ) {
      setCardMode(cardQuery);
    } else {
      setCardMode(getSavedQrCardMode(slug));
    }
  }, [slug, cardQuery]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (slug) {
        const found = await getShopBySlug(slug);
        if (active && found) {
          setShop(found);
        }
      }
      if (active) setLoading(false);
    }
    load();
    if (typeof window !== "undefined") {
      setCurrentUrl(`${window.location.origin}/r/${slug}`);
    }
    return () => {
      active = false;
    };
  }, [slug]);

  const handleSelectMode = (mode: QrCardMode) => {
    setCardMode(mode);
    saveQrCardMode(slug, mode);
    setExportError(null);
  };

  const getQrCanvas = (): HTMLCanvasElement | null => {
    return hiddenQrCanvasRef.current?.querySelector("canvas") || null;
  };

  const handleDownloadPng = async () => {
    if (!shop || (cardMode !== "dark" && cardMode !== "light")) return;
    const qrCanvas = getQrCanvas();
    if (!qrCanvas) return;
    setExporting("png");
    setExportError(null);
    try {
      await downloadLuxuryQrPng(shop, cardMode, qrCanvas);
    } catch (err: any) {
      setExportError(err?.message || "Could not export PNG.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!shop || (cardMode !== "dark" && cardMode !== "light")) return;
    const qrCanvas = getQrCanvas();
    if (!qrCanvas) return;
    setExporting("pdf");
    setExportError(null);
    try {
      await downloadLuxuryQrPdfA5(shop, cardMode, qrCanvas);
    } catch (err: any) {
      setExportError(err?.message || "Could not export A5 PDF.");
    } finally {
      setExporting(null);
    }
  };

  if (loading && !shop) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper-100 p-6">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-gold" />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper-100 p-6 text-center">
        <div className="card w-full max-w-sm animate-rise p-8">
          <h1 className="mb-1 font-display text-xl font-semibold text-ink">
            Shop not found
          </h1>
          <p className="mb-6 text-sm text-ink-500">
            Slug: <span className="code">{slug}</span>
          </p>
          <Link href="/" className="btn btn-secondary btn-md">
            Return to home
          </Link>
        </div>
      </div>
    );
  }

  const qrValue = currentUrl || `https://reviewzy.vercel.app/r/${shop.slug}`;
  const isClassic = cardMode === "classic";
  const isDarkStand = classicTheme === "dark";

  return (
    <div className="flex min-h-[100dvh] flex-col items-center bg-paper-100 px-4 py-6 sm:py-10 print:bg-white print:p-0">
      {/* Offscreen high-res QR canvas for PNG & A5 PDF export */}
      <div ref={hiddenQrCanvasRef} className="sr-only" aria-hidden="true">
        <QRCodeCanvas
          value={qrValue}
          size={640}
          level="H"
          bgColor="#FFFFFF"
          fgColor="#000000"
          includeMargin={false}
        />
      </div>

      {/* Top action bar */}
      <div className="mb-6 flex w-full max-w-2xl animate-fade flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/r/${shop.slug}`} className="btn btn-ghost btn-sm">
          <ArrowLeft className="h-4 w-4" />
          <span>Customer flow</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="segmented" role="group" aria-label="QR card template">
            <button
              type="button"
              aria-pressed={cardMode === "dark"}
              onClick={() => handleSelectMode("dark")}
              className={`segment ${cardMode === "dark" ? "segment-active" : ""}`}
            >
              Dark Card
            </button>
            <button
              type="button"
              aria-pressed={cardMode === "light"}
              onClick={() => handleSelectMode("light")}
              className={`segment ${cardMode === "light" ? "segment-active" : ""}`}
            >
              Light Card
            </button>
            <button
              type="button"
              aria-pressed={cardMode === "classic"}
              onClick={() => handleSelectMode("classic")}
              className={`segment ${cardMode === "classic" ? "segment-active" : ""}`}
            >
              Classic
            </button>
          </div>

          {isClassic ? (
            <>
              <div className="segmented" role="group" aria-label="Classic stand theme">
                <button
                  type="button"
                  aria-pressed={!isDarkStand}
                  onClick={() => setClassicTheme("white")}
                  className={`segment ${!isDarkStand ? "segment-active" : ""}`}
                >
                  White
                </button>
                <button
                  type="button"
                  aria-pressed={isDarkStand}
                  onClick={() => setClassicTheme("dark")}
                  className={`segment ${isDarkStand ? "segment-active" : ""}`}
                >
                  Dark
                </button>
              </div>
              <button onClick={() => window.print()} className="btn btn-primary btn-sm">
                <Printer className="h-4 w-4" />
                <span>Print stand</span>
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exporting !== null}
                className="btn btn-secondary btn-sm"
              >
                <Download className="h-4 w-4 text-ink-500" />
                <span>{exporting === "png" ? "Saving PNG..." : "PNG"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exporting !== null}
                className="btn btn-primary btn-sm"
              >
                <FileDown className="h-4 w-4" />
                <span>{exporting === "pdf" ? "Saving PDF..." : "PDF (A5)"}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-secondary btn-sm"
                title="Print card"
              >
                <Printer className="h-4 w-4 text-ink-500" />
              </button>
            </div>
          )}
        </div>
      </div>

      {exportError && (
        <p className="mb-4 rounded-xl border border-bad-line bg-bad-bg px-3.5 py-2 text-xs text-bad-fg print:hidden">
          {exportError}
        </p>
      )}

      {/* CARD RENDER */}
      {isClassic ? (
        <div
          className={`relative mx-auto flex w-full max-w-sm animate-rise flex-col items-center overflow-hidden rounded-[28px] border px-7 pb-6 pt-10 text-center shadow-lift transition-colors duration-200 print:w-[360px] print:max-w-none print:shadow-none ${
            isDarkStand
              ? "border-night-700 bg-night text-white"
              : "border-line bg-white text-ink"
          }`}
        >
          {shop.slug.toLowerCase() === "chandukaka-jewels" && (
            <ShopMark shop={shop} size="lg" className="mb-4" />
          )}
          <h2
            className={`font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] ${
              isDarkStand ? "text-white" : "text-ink"
            }`}
          >
            {shop.name}
          </h2>
          <p className={`mt-1 text-sm ${isDarkStand ? "text-white/60" : "text-ink-500"}`}>
            {shop.location}
          </p>

          <div className="mt-6 flex w-full items-center justify-center gap-3 px-5 py-2">
            <GoogleG className="h-10 w-10 flex-shrink-0" />
            <div className="text-left">
              <div
                className={`font-display text-[22px] font-semibold leading-[1.1] tracking-[-0.01em] ${
                  isDarkStand ? "text-white" : "text-ink"
                }`}
              >
                Review us
                <br />
                on Google
              </div>
              <Stars className="mt-1.5 h-3.5 w-3.5" />
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-line bg-white p-3">
            <QRCodeSVG
              value={qrValue}
              size={196}
              level="H"
              includeMargin={true}
            />
          </div>

          <p
            className={`mt-5 text-sm font-semibold ${
              isDarkStand ? "text-gold" : "text-gold-700"
            }`}
          >
            Point phone camera to review in 30s
          </p>
          <p className={`mt-1 text-xs ${isDarkStand ? "text-white/60" : "text-ink-500"}`}>
            No app download needed · Instant auto-draft
          </p>

          <div
            className={`mt-7 flex w-full items-center justify-between border-t pt-4 text-xs ${
              isDarkStand ? "border-night-700 text-white/60" : "border-line text-ink-500"
            }`}
          >
            <span>Powered by Reviewzy</span>
            <DesignedBySG tone={isDarkStand ? "dark" : "light"} />
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-[390px] animate-rise print:w-[148mm] print:max-w-none">
          <LuxuryQrCard
            shop={shop}
            theme={cardMode}
            qrValue={qrValue}
            className="print:shadow-none"
          />
        </div>
      )}

      <Link
        href={`/r/${shop.slug}`}
        target="_blank"
        className="mt-6 inline-flex max-w-full items-center gap-1.5 px-2 text-xs text-ink-500 transition-colors duration-200 hover:text-ink print:hidden"
      >
        <span className="truncate">Open customer link: {currentUrl}</span>
        <ExternalLink className="h-3 w-3 flex-shrink-0" />
      </Link>
    </div>
  );
}
