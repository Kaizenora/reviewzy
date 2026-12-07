"use client";

import React, { useEffect, useState, useRef } from "react";
import { Shop } from "@/types/shop";
import {
  getAllShops,
  saveShop,
  deleteShop,
  generateReportToken,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { DEFAULT_SHOPS } from "@/lib/default-shops";
import Link from "next/link";
import {
  Store,
  Plus,
  QrCode,
  Check,
  Database,
  ArrowRight,
  Copy,
  ExternalLink,
  Edit2,
  Trash2,
  Upload,
  X,
  BarChart3,
  Download,
  FileDown,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { ShopMark, DesignedBySG, Wordmark } from "@/components/ui";
import { LuxuryQrCard } from "@/components/LuxuryQrCard";
import {
  QrCardMode,
  LEGACY_CLASSIC_SLUGS,
  getSavedQrCardMode,
  saveQrCardMode,
} from "@/lib/qr-preferences";
import {
  optimizeLogoFile,
  downloadLuxuryQrPng,
  downloadLuxuryQrPdfA5,
} from "@/lib/qr-card-export";

export default function PrivateAdminPage() {
  const [shops, setShops] = useState<Shop[]>(DEFAULT_SHOPS);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShopSlug, setEditingShopSlug] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copiedReportSlug, setCopiedReportSlug] = useState<string | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [origin, setOrigin] = useState("https://reviewzy.vercel.app");

  // Shop form state
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [slug, setSlug] = useState("");
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [googleUrlEditedManually, setGoogleUrlEditedManually] = useState(false);
  const [brandColor, setBrandColor] = useState("#E36427");
  const [logoLetter, setLogoLetter] = useState("M");
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [whatWentWellStr, setWhatWentWellStr] = useState(
    "Tasty food, Friendly staff, Quick service, Nice ambience, Clean place"
  );
  const [category, setCategory] = useState("Cafe & Restaurant");
  const [formCardMode, setFormCardMode] = useState<QrCardMode>("dark");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Admin QR Card preview modal state
  const [qrPreviewShop, setQrPreviewShop] = useState<Shop | null>(null);
  const [qrPreviewMode, setQrPreviewMode] = useState<QrCardMode>("dark");
  const [qrPrefsMap, setQrPrefsMap] = useState<Record<string, QrCardMode>>({});
  const [exportingQr, setExportingQr] = useState<"png" | "pdf" | null>(null);
  const [exportQrError, setExportQrError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hiddenQrCanvasRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    loadShops();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (qrPreviewShop) setQrPreviewShop(null);
        else if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen, qrPreviewShop]);

  async function loadShops() {
    setLoading(true);
    const data = await getAllShops();
    setShops(data);
    const nextPrefs: Record<string, QrCardMode> = {};
    data.forEach((s) => {
      nextPrefs[s.slug.toLowerCase()] = getSavedQrCardMode(s.slug);
    });
    setQrPrefsMap(nextPrefs);
    setLoading(false);
  }

  const handleOpenCreateModal = () => {
    setEditingShopSlug(null);
    setName("");
    setLocation("");
    setSlug("");
    setGoogleReviewUrl("");
    setGoogleUrlEditedManually(false);
    setBrandColor("#D4A853");
    setLogoLetter("R");
    setLogoUrl("");
    setWhatWentWellStr(
      "Tasty food, Friendly staff, Quick service, Nice ambience, Clean place"
    );
    setCategory("Cafe & Restaurant");
    setFormCardMode("dark");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (shop: Shop) => {
    setEditingShopSlug(shop.slug);
    setName(shop.name);
    setLocation(shop.location);
    setSlug(shop.slug);
    setGoogleReviewUrl(shop.googleReviewUrl);
    setGoogleUrlEditedManually(true);
    setBrandColor(shop.brandColor || "#D4A853");
    setLogoLetter(shop.logoLetter || shop.name.charAt(0).toUpperCase());
    setLogoUrl(shop.logoUrl || "");
    setWhatWentWellStr(shop.whatWentWellTags?.join(", ") || "");
    setCategory(shop.category || "General");
    setFormCardMode(getSavedQrCardMode(shop.slug));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenQrPreview = (shop: Shop) => {
    const savedMode = getSavedQrCardMode(shop.slug);
    setQrPreviewShop(shop);
    setQrPreviewMode(savedMode);
    setExportQrError(null);
  };

  const handleChangePreviewMode = (mode: QrCardMode) => {
    if (!qrPreviewShop) return;
    setQrPreviewMode(mode);
    saveQrCardMode(qrPreviewShop.slug, mode);
    setQrPrefsMap((prev) => ({
      ...prev,
      [qrPreviewShop.slug.toLowerCase()]: mode,
    }));
    setExportQrError(null);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingShopSlug) {
      const autoSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      setSlug(autoSlug);
      setLogoLetter(val.trim().charAt(0).toUpperCase() || "R");
      if (!googleUrlEditedManually) {
        setGoogleReviewUrl(
          val.trim()
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${val.trim()} ${location.trim()}`.trim()
              )}`
            : ""
        );
      }
    }
  };

  const handleLocationChange = (val: string) => {
    setLocation(val);
    if (!editingShopSlug && !googleUrlEditedManually && name.trim()) {
      setGoogleReviewUrl(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name.trim()} ${val.trim()}`.trim()
        )}`
      );
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingLogo(true);
    try {
      const optimizedDataUrl = await optimizeLogoFile(file);
      setLogoUrl(optimizedDataUrl);
    } catch (err: any) {
      setFormError(err?.message || "Failed to process image.");
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanSlug = (editingShopSlug || slug)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!name.trim() || !cleanSlug) {
      setFormError("Business name and URL slug are required.");
      return;
    }

    setSaving(true);
    try {
      const existingShop = shops.find((s) => s.slug.toLowerCase() === cleanSlug);
      const shopPayload: Shop = {
        id: editingShopSlug
          ? existingShop?.id || `shop_${Date.now()}`
          : `shop_${Date.now()}`,
        slug: cleanSlug,
        name: name.trim(),
        location: location.trim() || "Local Branch",
        logoLetter: logoLetter.trim() || name.trim().charAt(0).toUpperCase(),
        logoUrl: logoUrl.trim() || undefined,
        brandColor,
        googleReviewUrl:
          googleReviewUrl.trim() ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${name.trim()} ${location.trim()}`.trim()
          )}`,
        whatWentWellTags: whatWentWellStr
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        couldBeBetterTags: [],
        category: category.trim() || "General",
        createdAt: existingShop?.createdAt || new Date().toISOString(),
        reportToken: existingShop?.reportToken || generateReportToken(),
        timezone: existingShop?.timezone || "Asia/Kolkata",
        googleConnected: existingShop?.googleConnected || false,
        googleSyncStatus: existingShop?.googleSyncStatus || "idle",
        googleLastSyncedAt: existingShop?.googleLastSyncedAt,
        googleLastError: existingShop?.googleLastError,
      };

      const saved = await saveShop(shopPayload);
      saveQrCardMode(saved.slug, formCardMode);
      await loadShops();
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(
        err?.message || "Could not save business. Check connection and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteShop = async (shopSlug: string) => {
    if (confirm("Are you sure you want to delete this business?")) {
      await deleteShop(shopSlug);
      await loadShops();
    }
  };

  const copyShopUrl = (shopSlug: string) => {
    const url = `${window.location.origin}/r/${shopSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(shopSlug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const copyReportUrl = (shopSlug: string, reportToken?: string) => {
    const token = reportToken || "";
    const url = `${window.location.origin}/report/${shopSlug}?token=${encodeURIComponent(token)}`;
    navigator.clipboard.writeText(url);
    setCopiedReportSlug(shopSlug);
    setTimeout(() => setCopiedReportSlug(null), 2000);
  };

  const handleCopySchema = () => {
    const sql = `-- ==============================================================================
-- REVIEWZY MULTI-TENANT ARCHITECTURE & SUPABASE SCHEMA
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  category TEXT DEFAULT 'General',
  brand_color TEXT DEFAULT '#E36427',
  logo_letter TEXT DEFAULT 'M',
  logo_url TEXT,
  google_review_url TEXT NOT NULL,
  what_went_well_tags JSONB NOT NULL DEFAULT '["Tasty food", "Friendly staff", "Nice ambience"]'::jsonb,
  could_be_better_tags JSONB NOT NULL DEFAULT '["Slow service", "Too noisy", "Overpriced"]'::jsonb,
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.review_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  business_slug TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  selected_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_text TEXT NOT NULL,
  tone TEXT DEFAULT 'standard',
  action_status TEXT DEFAULT 'copied_and_opened_google',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active businesses by slug" ON public.businesses FOR SELECT USING (is_active = true);
CREATE POLICY "Public can insert and update businesses" ON public.businesses FOR ALL USING (true);
CREATE POLICY "Customers can insert review submissions" ON public.review_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can view review logs" ON public.review_logs FOR SELECT USING (true);`;

    navigator.clipboard.writeText(sql);
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 2500);
  };

  const handleDownloadPreviewPng = async () => {
    if (!qrPreviewShop || (qrPreviewMode !== "dark" && qrPreviewMode !== "light")) return;
    const qrCanvas = hiddenQrCanvasRef.current?.querySelector("canvas");
    if (!qrCanvas) return;
    setExportingQr("png");
    setExportQrError(null);
    try {
      await downloadLuxuryQrPng(qrPreviewShop, qrPreviewMode, qrCanvas);
    } catch (err: any) {
      setExportQrError(err?.message || "Failed to export PNG.");
    } finally {
      setExportingQr(null);
    }
  };

  const handleDownloadPreviewPdf = async () => {
    if (!qrPreviewShop || (qrPreviewMode !== "dark" && qrPreviewMode !== "light")) return;
    const qrCanvas = hiddenQrCanvasRef.current?.querySelector("canvas");
    if (!qrCanvas) return;
    setExportingQr("pdf");
    setExportQrError(null);
    try {
      await downloadLuxuryQrPdfA5(qrPreviewShop, qrPreviewMode, qrCanvas);
    } catch (err: any) {
      setExportQrError(err?.message || "Failed to export A5 PDF.");
    } finally {
      setExportingQr(null);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-paper-100">
      {/* TOP BAR */}
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Wordmark />
            <span className="pill pill-gold">Admin</span>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Link href="/" target="_blank" className="btn btn-secondary btn-sm flex-1 sm:flex-initial">
              <span>Preview Customer App</span>
              <ExternalLink className="h-3.5 w-3.5 text-ink-500" />
            </Link>
            <button onClick={handleOpenCreateModal} className="btn btn-primary btn-sm flex-1 sm:flex-initial">
              <Plus className="h-4 w-4" />
              <span>New Business</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        {/* CONNECTION STATUS */}
        <div className="card mb-8 flex animate-rise flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex min-w-0 items-start gap-3.5">
            <div
              className={`mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border ${
                isSupabaseConfigured
                  ? "border-ok-line bg-ok-bg text-ok-fg"
                  : "border-warn-line bg-warn-bg text-warn-fg"
              }`}
            >
              <Database className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">
                  {isSupabaseConfigured ? "Database Synced" : "Local Storage Mode"}
                </span>
                <span className={`pill py-0 ${isSupabaseConfigured ? "pill-ok" : "pill-warn"}`}>
                  <span className="dot" />
                  {isSupabaseConfigured ? "Live" : "Offline"}
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-500">
                {isSupabaseConfigured
                  ? "Changes save directly to your multi-tenant Supabase database and apply immediately to QR scans."
                  : "Supabase credentials are not configured in this environment. Shops are saved locally in this browser."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySchema}
            className="btn btn-secondary btn-sm self-start sm:self-center"
          >
            {copiedSchema ? (
              <>
                <Check className="h-4 w-4 text-ok-fg" strokeWidth={2.5} />
                <span className="text-ok-fg">Copied SQL Schema</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-ink-500" />
                <span>Copy SQL Schema</span>
              </>
            )}
          </button>
        </div>

        {/* SHOPS LIST */}
        <section className="animate-rise [animation-delay:80ms]">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                Active Businesses <span className="tabular text-ink-500">({shops.length})</span>
              </h1>
              <p className="mt-1 text-[13px] text-ink-500">
                Edit business details, upload logos, and preview or download Dark &amp; Light A5 QR cards.
              </p>
            </div>
            <button onClick={handleOpenCreateModal} className="btn btn-ghost btn-sm">
              <Plus className="h-4 w-4" />
              <span>Add Shop</span>
            </button>
          </div>

          {loading ? (
            <div className="card divide-y divide-line">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-4 p-5">
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-paper-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-40 animate-pulse rounded bg-paper-200" />
                    <div className="h-3 w-24 animate-pulse rounded bg-paper-200" />
                  </div>
                </div>
              ))}
              <p className="sr-only">Loading shops...</p>
            </div>
          ) : shops.length === 0 ? (
            <div className="card px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-paper-100">
                <Store className="h-5 w-5 text-ink-500" />
              </div>
              <p className="mb-5 text-sm text-ink-500">No businesses yet.</p>
              <button onClick={handleOpenCreateModal} className="btn btn-primary btn-md">
                <Plus className="h-4 w-4" />
                <span>Create Business</span>
              </button>
            </div>
          ) : (
            <ul className="card divide-y divide-line overflow-hidden">
              {shops.map((s) => {
                const slugKey = s.slug.toLowerCase();
                const cardMode = qrPrefsMap[slugKey] || (LEGACY_CLASSIC_SLUGS.has(slugKey) ? "classic" : "dark");
                const cardLabel =
                  cardMode === "dark"
                    ? "QR: Dark"
                    : cardMode === "light"
                    ? "QR: Light"
                    : "QR: Classic";

                return (
                  <li
                    key={s.slug}
                    className="group flex flex-col gap-4 p-4 transition-colors duration-200 hover:bg-paper-50 sm:p-5"
                  >
                    {/* Line 1: identity + status */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(s)}
                        className="flex min-w-0 items-center gap-3 text-left"
                        title="Click to edit details"
                      >
                        <ShopMark shop={s} size="sm" />
                        <div className="min-w-0">
                          <h3 className="flex items-center gap-1.5 font-sans text-[15px] font-semibold leading-tight text-ink">
                            <span className="truncate">{s.name}</span>
                            <Edit2 className="h-3 w-3 flex-shrink-0 text-ink-500 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                          </h3>
                          <p className="mt-0.5 truncate text-[13px] text-ink-500">
                            {s.location} · <span className="text-ink-500">/r/{s.slug}</span>
                          </p>
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="pill pill-neutral">{s.category || "Shop"}</span>
                        <span className="pill pill-gold">{cardLabel}</span>
                      </div>
                    </div>

                    {/* Line 2: keywords */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="mr-1 text-ink-500">
                        Highlights ({s.whatWentWellTags?.length || 0})
                      </span>
                      {s.whatWentWellTags?.slice(0, 4).map((tag) => (
                        <span key={tag} className="pill pill-neutral gap-1 bg-white">
                          <Check className="h-3 w-3 text-gold-700" strokeWidth={2.5} />
                          {tag}
                        </span>
                      ))}
                      {(s.whatWentWellTags?.length || 0) > 4 && (
                        <span className="text-ink-500">
                          +{s.whatWentWellTags.length - 4} more
                        </span>
                      )}
                    </div>

                    {/* Line 3: actions */}
                    <div className="flex flex-col gap-3 border-t border-line pt-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => copyShopUrl(s.slug)}
                          className="btn btn-ghost btn-sm"
                          title="Copy customer review link"
                        >
                          {copiedSlug === s.slug ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2.5} />
                              <span className="text-ok-fg">Copied QR link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy QR Link</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => copyReportUrl(s.slug, s.reportToken)}
                          className="btn btn-ghost btn-sm"
                          title="Copy private report URL"
                        >
                          {copiedReportSlug === s.slug ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2.5} />
                              <span className="text-ok-fg">Copied report link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy Report URL</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/report/${s.slug}?token=${encodeURIComponent(s.reportToken || "")}`}
                          target="_blank"
                          className="btn btn-secondary btn-sm"
                          title="Open Private Review Report"
                        >
                          <BarChart3 className="h-3.5 w-3.5 text-ink-500" />
                          <span>Report</span>
                        </Link>
                        <button onClick={() => handleOpenEditModal(s)} className="btn btn-secondary btn-sm">
                          <Edit2 className="h-3.5 w-3.5 text-ink-500" />
                          <span>Edit &amp; Logo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenQrPreview(s)}
                          className="btn btn-secondary btn-sm"
                        >
                          <QrCode className="h-3.5 w-3.5 text-gold-700" />
                          <span>QR Card</span>
                        </button>
                        <Link
                          href={`/r/${s.slug}/qr?card=${encodeURIComponent(cardMode)}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <span>Stand Page</span>
                        </Link>
                        <Link href={`/r/${s.slug}`} target="_blank" className="btn btn-secondary btn-sm">
                          <span>Test Flow</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDeleteShop(s.slug)}
                          className="icon-btn hover:bg-bad-bg hover:text-bad-fg"
                          title="Delete Business"
                          aria-label={`Delete ${s.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* FOOTER */}
        <footer className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Reviewzy · All rights reserved</p>
          <DesignedBySG />
        </footer>
      </main>

      {/* ADMIN QR CARD PREVIEW & EXPORT MODAL */}
      {qrPreviewShop && (
        <div
          className="fixed inset-0 z-50 flex animate-fade items-end justify-center bg-ink/40 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrPreviewShop(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-preview-title"
            className="flex max-h-[92dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-[24px] border border-line bg-white shadow-pop sm:rounded-2xl"
          >
            {/* Offscreen QR canvas for PNG & A5 PDF generation */}
            <div ref={hiddenQrCanvasRef} className="sr-only" aria-hidden="true">
              <QRCodeCanvas
                value={`${origin}/r/${qrPreviewShop.slug}`}
                size={640}
                level="H"
                bgColor="#FFFFFF"
                fgColor="#000000"
                includeMargin={false}
              />
            </div>

            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 id="qr-preview-title" className="truncate font-display text-lg font-semibold text-ink">
                  QR Card · {qrPreviewShop.name}
                </h2>
                <p className="text-xs text-ink-500">
                  Choose Dark or Light card and download print-ready A5 PNG or PDF
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrPreviewShop(null)}
                className="icon-btn"
                aria-label="Close QR preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-paper-100 px-5 py-5 sm:px-6">
              {/* Theme Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="segmented" role="group" aria-label="QR card theme">
                  <button
                    type="button"
                    aria-pressed={qrPreviewMode === "dark"}
                    onClick={() => handleChangePreviewMode("dark")}
                    className={`segment ${qrPreviewMode === "dark" ? "segment-active" : ""}`}
                  >
                    Dark Card
                  </button>
                  <button
                    type="button"
                    aria-pressed={qrPreviewMode === "light"}
                    onClick={() => handleChangePreviewMode("light")}
                    className={`segment ${qrPreviewMode === "light" ? "segment-active" : ""}`}
                  >
                    Light Card
                  </button>
                  {LEGACY_CLASSIC_SLUGS.has(qrPreviewShop.slug.toLowerCase()) && (
                    <button
                      type="button"
                      aria-pressed={qrPreviewMode === "classic"}
                      onClick={() => handleChangePreviewMode("classic")}
                      className={`segment ${qrPreviewMode === "classic" ? "segment-active" : ""}`}
                    >
                      Classic
                    </button>
                  )}
                </div>

                <Link
                  href={`/r/${qrPreviewShop.slug}/qr?card=${encodeURIComponent(qrPreviewMode)}`}
                  target="_blank"
                  className="btn btn-secondary btn-sm"
                >
                  <span>Full Page</span>
                  <ExternalLink className="h-3.5 w-3.5 text-ink-500" />
                </Link>
              </div>

              {exportQrError && (
                <p className="rounded-xl border border-bad-line bg-bad-bg px-3.5 py-2 text-xs text-bad-fg">
                  {exportQrError}
                </p>
              )}

              {/* Card Preview */}
              {qrPreviewMode === "classic" ? (
                <div className="card p-6 text-center">
                  <ShopMark shop={qrPreviewShop} size="md" className="mx-auto mb-3" />
                  <p className="font-display text-base font-semibold text-ink">
                    {qrPreviewShop.name}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    Legacy Classic Stand is active for this shop. Switch to Dark Card or Light Card above to preview and download the new A5 template.
                  </p>
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[300px]">
                  <LuxuryQrCard
                    shop={qrPreviewShop}
                    theme={qrPreviewMode}
                    qrValue={`${origin}/r/${qrPreviewShop.slug}`}
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white px-5 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-6">
              {qrPreviewMode !== "classic" && (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadPreviewPng}
                    disabled={exportingQr !== null}
                    className="btn btn-secondary btn-md"
                  >
                    <Download className="h-4 w-4 text-ink-500" />
                    <span>{exportingQr === "png" ? "Saving PNG..." : "Download PNG"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPreviewPdf}
                    disabled={exportingQr !== null}
                    className="btn btn-primary btn-md"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>{exportingQr === "pdf" ? "Saving PDF..." : "Download PDF (A5)"}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT SHOP DIALOG */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex animate-fade items-end justify-center bg-ink/40 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shop-dialog-title"
            className="flex max-h-[92dvh] w-full max-w-xl animate-rise flex-col overflow-hidden rounded-t-[24px] border border-line bg-white shadow-pop sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
              <h2 id="shop-dialog-title" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <Store className="h-5 w-5 text-gold-700" />
                <span>{editingShopSlug ? `Edit: ${name || "Business"}` : "Create New Business"}</span>
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="icon-btn" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveShop} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                {formError && (
                  <div className="rounded-xl border border-bad-line bg-bad-bg px-4 py-3 text-sm text-bad-fg">
                    {formError}
                  </div>
                )}

                {/* LOGO */}
                <div className="panel p-4">
                  <span className="label">Shop Logo (Upload Image or Letter Badge)</span>
                  <div className="flex items-start gap-4">
                    <ShopMark
                      shop={{
                        name: name || "Reviewzy",
                        logoUrl: logoUrl || undefined,
                        logoLetter: logoLetter || name.charAt(0) || "R",
                        brandColor,
                      }}
                      size="md"
                      className="h-16 w-16"
                    />

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingLogo}
                          className="btn btn-secondary btn-sm"
                        >
                          <Upload className="h-3.5 w-3.5 text-ink-500" />
                          <span>{uploadingLogo ? "Optimizing..." : "Upload Logo Image"}</span>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                        {logoUrl && (
                          <button
                            type="button"
                            onClick={() => setLogoUrl("")}
                            className="btn btn-ghost btn-sm text-bad-fg hover:bg-bad-bg hover:text-bad-fg"
                          >
                            Remove Logo
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:items-center">
                        <input
                          type="text"
                          placeholder="Or paste image URL (https://...)"
                          value={logoUrl}
                          onChange={(e) => setLogoUrl(e.target.value)}
                          className="input h-10 min-w-0 flex-1"
                        />
                        <label className="flex items-center gap-1.5 text-[13px] text-ink-500">
                          <span>Letter:</span>
                          <input
                            type="text"
                            maxLength={2}
                            placeholder="R"
                            value={logoLetter}
                            onChange={(e) => setLogoLetter(e.target.value.toUpperCase())}
                            className="input h-10 w-12 px-0 text-center font-semibold"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* NAME & LOCATION */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="f-name">Business Name *</label>
                    <input
                      id="f-name"
                      type="text"
                      required
                      placeholder="e.g. Cafe Mokka"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="f-location">Location / Area *</label>
                    <input
                      id="f-location"
                      type="text"
                      required
                      placeholder="e.g. Kothrud, Pune"
                      value={location}
                      onChange={(e) => handleLocationChange(e.target.value)}
                      className="input"
                    />
                  </div>
                </div>

                {/* SLUG, CATEGORY, COLOUR */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="label" htmlFor="f-slug">URL Slug *</label>
                    <div className="input flex items-center gap-0.5 focus-within:border-gold focus-within:ring-4 focus-within:ring-gold/15">
                      <span className="text-ink-500">/r/</span>
                      <input
                        id="f-slug"
                        type="text"
                        required
                        disabled={Boolean(editingShopSlug)}
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        className="w-full bg-transparent font-medium text-ink outline-none disabled:text-ink-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label" htmlFor="f-category">Category</label>
                    <input
                      id="f-category"
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="f-color">Brand Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Pick brand color"
                        value={brandColor}
                        onChange={(e) => setBrandColor(e.target.value)}
                        className="h-11 w-11 flex-shrink-0 cursor-pointer rounded-xl border border-line bg-white p-1"
                      />
                      <input
                        id="f-color"
                        type="text"
                        value={brandColor}
                        onChange={(e) => setBrandColor(e.target.value)}
                        className="input font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>

                {/* QR CARD STYLE PER SHOP */}
                <div>
                  <span className="label">QR Card Template Style</span>
                  <div className="segmented" role="group" aria-label="QR card style">
                    <button
                      type="button"
                      aria-pressed={formCardMode === "dark"}
                      onClick={() => setFormCardMode("dark")}
                      className={`segment ${formCardMode === "dark" ? "segment-active" : ""}`}
                    >
                      Dark Card
                    </button>
                    <button
                      type="button"
                      aria-pressed={formCardMode === "light"}
                      onClick={() => setFormCardMode("light")}
                      className={`segment ${formCardMode === "light" ? "segment-active" : ""}`}
                    >
                      Light Card
                    </button>
                    {editingShopSlug && LEGACY_CLASSIC_SLUGS.has(editingShopSlug.toLowerCase()) && (
                      <button
                        type="button"
                        aria-pressed={formCardMode === "classic"}
                        onClick={() => setFormCardMode("classic")}
                        className={`segment ${formCardMode === "classic" ? "segment-active" : ""}`}
                      >
                        Classic Stand
                      </button>
                    )}
                  </div>
                  <p className="hint">Choose Dark or Light for your printable A5 QR card.</p>
                </div>

                {/* GOOGLE DESTINATION */}
                <div>
                  <label className="label" htmlFor="f-google">
                    Google Review Destination URL *
                  </label>
                  <input
                    id="f-google"
                    type="url"
                    required
                    placeholder="https://search.google.com/local/writereview?placeid=... or Maps URL"
                    value={googleReviewUrl}
                    onChange={(e) => {
                      setGoogleUrlEditedManually(true);
                      setGoogleReviewUrl(e.target.value);
                    }}
                    className="input"
                  />
                  <p className="hint">
                    Use <code className="code break-all">https://search.google.com/local/writereview?placeid=...</code> to open the Google review sheet directly on customers&apos; phones.
                  </p>
                </div>

                {/* KEYWORDS */}
                <div>
                  <label className="label" htmlFor="f-keywords">
                    Customer Review Highlights (comma-separated)
                  </label>
                  <textarea
                    id="f-keywords"
                    rows={3}
                    value={whatWentWellStr}
                    onChange={(e) => setWhatWentWellStr(e.target.value)}
                    className="textarea"
                  />
                  <p className="hint">
                    Customers tap these chips on their phone to draft a natural Google review.
                  </p>
                </div>

                {/* REPORT URL INFO */}
                <div className="panel p-4">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                      <BarChart3 className="h-3.5 w-3.5 text-gold-700" />
                      Private Review Report
                    </span>
                    <span className="pill pill-neutral bg-white">Scoped Token</span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-ink-500">
                    Hosted at{" "}
                    <code className="code break-all">/report/{slug || "slug"}?token=&lt;secret_token&gt;</code>
                    . Only owners with this link can view their shop&apos;s report.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-line bg-paper-50 px-5 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-6">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-ghost btn-md">
                  Cancel
                </button>
                <button type="submit" disabled={saving || uploadingLogo} className="btn btn-primary btn-md">
                  {saving ? "Saving..." : editingShopSlug ? "Save Changes" : "Create Business"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
