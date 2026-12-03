"use client";

import React, { useState } from "react";
import { Shop } from "@/types/shop";
import ShopQRCode from "./ShopQRCode";
import {
  StandeeSize,
  StandeeTheme,
  STANDEE_DIMENSIONS_MM,
  downloadStandeePdf,
  downloadStandeePng,
} from "@/lib/qr-standee";
import { Download, Printer, Star, Check } from "lucide-react";

interface Props {
  shop: Shop;
  qrUrl: string;
  compact?: boolean;
}

export default function StandeeCardPreview({ shop, qrUrl, compact = false }: Props) {
  const [theme, setTheme] = useState<StandeeTheme>("cream");
  const [size, setSize] = useState<StandeeSize>("a6");
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportDone, setExportDone] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const isDark = theme === "obsidian";

  const handleDownload = async (format: "png" | "pdf", targetSize: StandeeSize) => {
    const key = `${targetSize}-${format}`;
    setExporting(key);
    setExportError(null);
    setExportDone(null);
    try {
      if (format === "png") {
        await downloadStandeePng({ shop, qrUrl, size: targetSize, theme });
      } else {
        await downloadStandeePdf({ shop, qrUrl, size: targetSize, theme });
      }
      setExportDone(key);
      setTimeout(() => setExportDone(null), 2500);
    } catch (err: any) {
      setExportError(err?.message || "Failed to generate print file.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Controls Bar */}
      <div className="w-full max-w-lg flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden">
        {/* Theme Selector */}
        <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white p-1 text-xs font-medium shadow-sm">
          <button
            type="button"
            onClick={() => setTheme("cream")}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              theme === "cream"
                ? "bg-[#181715] text-white"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Cream Ivory
          </button>
          <button
            type="button"
            onClick={() => setTheme("obsidian")}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              theme === "obsidian"
                ? "bg-[#181715] text-white"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Obsidian Gold
          </button>
        </div>

        {/* Print Size Selector */}
        <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white p-1 text-xs font-medium shadow-sm">
          {(["a6", "a5"] as StandeeSize[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                size === s
                  ? "bg-[#B85422] text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              {STANDEE_DIMENSIONS_MM[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* Luxury Printable Standee Card Preview */}
      <div
        className={`relative mx-auto rounded-[28px] p-5 sm:p-6 transition-colors shadow-xl select-none print:shadow-none print:rounded-none ${
          size === "a5" ? "w-full max-w-[400px]" : "w-full max-w-[340px]"
        } ${
          isDark
            ? "bg-[#12110F] text-[#FAF6EE] border border-[#3A3122]"
            : "bg-[#FAF5EC] text-[#181715] border border-[#E5D8C3]"
        }`}
      >
        {/* Inner Hairline Frame */}
        <div
          className={`rounded-[20px] px-5 py-7 flex flex-col items-center text-center border ${
            isDark ? "border-[#C59B5F]/50" : "border-[#DECBAE]"
          }`}
        >
          {/* Kicker */}
          <p
            className={`text-[10px] font-bold uppercase tracking-[0.26em] ${
              isDark ? "text-[#D4AF6E]" : "text-[#B85A2B]"
            }`}
          >
            {shop.category || shop.location}
          </p>

          {/* Shop Name */}
          <h2
            className="mt-2 font-serif font-bold tracking-tight leading-tight text-2xl sm:text-[28px]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            {shop.name}
          </h2>

          {/* Rules + 5 Stars */}
          <div className="mt-3 flex items-center justify-center gap-3 w-full max-w-[220px]">
            <span
              className={`h-px flex-1 ${
                isDark ? "bg-[#D4AF6E]/35" : "bg-[#DECBAE]"
              }`}
            />
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-3.5 h-3.5 ${
                    isDark
                      ? "fill-[#D4AF6E] text-[#D4AF6E]"
                      : "fill-[#C6632D] text-[#C6632D]"
                  }`}
                />
              ))}
            </div>
            <span
              className={`h-px flex-1 ${
                isDark ? "bg-[#D4AF6E]/35" : "bg-[#DECBAE]"
              }`}
            />
          </div>

          {/* Editorial Headline */}
          <p
            className="mt-4 text-lg sm:text-xl font-bold italic leading-snug"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Enjoyed your visit?
            <br />
            Share your experience.
          </p>

          {/* Viewfinder Corner Brackets + QR Plate */}
          <div className="relative mt-6 mb-5 p-3">
            {/* Corner brackets */}
            <span
              className={`absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 rounded-tl-xl ${
                isDark ? "border-[#D4AF6E]" : "border-[#C6632D]"
              }`}
            />
            <span
              className={`absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 rounded-tr-xl ${
                isDark ? "border-[#D4AF6E]" : "border-[#C6632D]"
              }`}
            />
            <span
              className={`absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 rounded-bl-xl ${
                isDark ? "border-[#D4AF6E]" : "border-[#C6632D]"
              }`}
            />
            <span
              className={`absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 rounded-br-xl ${
                isDark ? "border-[#D4AF6E]" : "border-[#C6632D]"
              }`}
            />

            <div
              className={`rounded-2xl p-3.5 shadow-sm ${
                isDark ? "bg-[#FAF6EE]" : "bg-white"
              }`}
            >
              <ShopQRCode
                shop={shop}
                url={qrUrl}
                size={compact ? 168 : 188}
                fgColor="#141210"
                bgColor={isDark ? "#FAF6EE" : "#FFFFFF"}
              />
            </div>
          </div>

          {/* Scan instructions */}
          <p className="text-[11px] font-bold uppercase tracking-[0.22em]">
            SCAN · PICK · POST
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              isDark ? "text-[#C7BFB3]" : "text-[#6E655A]"
            }`}
          >
            Scan and share your experience on Google
          </p>

          {/* Footer */}
          <p
            className={`mt-6 text-[9px] font-semibold uppercase tracking-[0.22em] ${
              isDark ? "text-[#8E867A]" : "text-[#8F8578]"
            }`}
          >
            THANK YOU FOR VISITING
          </p>
        </div>
      </div>

      {/* Print & Export Actions */}
      <div className="mt-6 w-full max-w-lg space-y-3 print:hidden">
        {exportError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {exportError}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(["a6", "a5"] as StandeeSize[]).map((targetSize) =>
            (["pdf", "png"] as const).map((fmt) => {
              const key = `${targetSize}-${fmt}`;
              const isBusy = exporting === key;
              const isSuccess = exportDone === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => handleDownload(fmt, targetSize)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs font-semibold text-stone-800 hover:border-stone-400 hover:bg-stone-50 transition-colors disabled:opacity-50"
                >
                  {isSuccess ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#B85422]" />
                  )}
                  <span>
                    {isBusy
                      ? "Exporting..."
                      : `${targetSize.toUpperCase()} ${fmt.toUpperCase()}`}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500 pt-1">
          <span className="truncate max-w-[70%] font-mono text-[11px]">
            QR URL: {qrUrl}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#181715] px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print ({size.toUpperCase()})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
