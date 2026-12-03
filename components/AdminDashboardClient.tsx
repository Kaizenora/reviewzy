"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Shop } from "@/types/shop";
import { validateGoogleReviewInput } from "@/lib/google-links";
import ShopQRCode from "./ShopQRCode";
import StandeeCardPreview from "./StandeeCardPreview";
import AdminAccessModal from "./AdminAccessModal";
import AdminLoginGate from "./AdminLoginGate";
import {
  Store,
  Plus,
  QrCode,
  Check,
  ArrowRight,
  Copy,
  ExternalLink,
  Edit2,
  Trash2,
  Upload,
  X,
  BarChart3,
  LogOut,
  Settings,
  AlertTriangle,
} from "lucide-react";

interface AdminUser {
  username: string;
  displayName: string;
}

export default function AdminDashboardClient() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(false);
  const [origin, setOrigin] = useState("https://reviewzy.vercel.app");

  // Create / Edit Shop Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [slug, setSlug] = useState("");
  const [placeOrUrl, setPlaceOrUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [savingShop, setSavingShop] = useState(false);
  const [brandColor, setBrandColor] = useState("#B85422");
  const [logoLetter, setLogoLetter] = useState("M");
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [whatWentWellStr, setWhatWentWellStr] = useState(
    "Courteous staff, Clean premises, Prompt service, Good value, Reliable quality"
  );
  const [category, setCategory] = useState("Retail & Services");

  // QR & Standee Generator Modal inside Admin
  const [qrModalShop, setQrModalShop] = useState<Shop | null>(null);

  // Access Toggle Confirmation Dialog State
  const [accessTarget, setAccessTarget] = useState<{
    shop: Shop;
    targetEnabled: boolean;
  } | null>(null);
  const [accessBusy, setAccessBusy] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Copy states
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copiedReportSlug, setCopiedReportSlug] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkSession() {
    try {
      const res = await fetch("/api/admin/auth/session");
      const data = await res.json();
      setAuthConfigured(Boolean(data.configured));
      if (data.authenticated && data.admin) {
        setAdminUser(data.admin);
        loadShops();
      }
    } catch {
      // keep unauthenticated
    } finally {
      setAuthChecked(true);
    }
  }

  async function loadShops() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shops");
      if (res.status === 401) {
        setAdminUser(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setShops(data.shops || []);
      }
    } finally {
      setLoading(false);
    }
  }

  const handleSignOut = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setAdminUser(null);
    setShops([]);
  };

  const handleOpenCreateModal = () => {
    setEditingShop(null);
    setName("");
    setLocation("");
    setSlug("");
    setPlaceOrUrl("");
    setFormError(null);
    setBrandColor("#B85422");
    setLogoLetter("S");
    setLogoUrl("");
    setWhatWentWellStr(
      "Courteous staff, Clean premises, Prompt service, Good value, Reliable quality"
    );
    setCategory("Retail & Services");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (shop: Shop) => {
    setEditingShop(shop);
    setName(shop.name);
    setLocation(shop.location);
    setSlug(shop.slug);
    setPlaceOrUrl(shop.placeId || shop.googleReviewUrl || "");
    setFormError(null);
    setBrandColor(shop.brandColor || "#B85422");
    setLogoLetter(shop.logoLetter || shop.name.charAt(0).toUpperCase());
    setLogoUrl(shop.logoUrl || "");
    setWhatWentWellStr(shop.whatWentWellTags?.join(", ") || "");
    setCategory(shop.category || "General");
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingShop) {
      const autoSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      setSlug(autoSlug);
      setLogoLetter(val.charAt(0).toUpperCase() || "S");
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        setFormError("Logo image must be smaller than 3 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetSlug = (editingShop?.slug || slug).trim();
    if (!name.trim() || !targetSlug) {
      setFormError("Business name and slug are required.");
      return;
    }

    const isUnchangedLegacy =
      Boolean(editingShop) &&
      placeOrUrl.trim() === (editingShop?.placeId || editingShop?.googleReviewUrl || "").trim();

    if (!isUnchangedLegacy) {
      const validation = validateGoogleReviewInput(placeOrUrl);
      if (!validation.valid) {
        setFormError(validation.error || "Invalid Place ID or Google review URL.");
        return;
      }
    }

    setSavingShop(true);
    try {
      const res = await fetch("/api/admin/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: targetSlug,
          name: name.trim(),
          location: location.trim() || "Local Branch",
          logoLetter: logoLetter || name.charAt(0).toUpperCase(),
          logoUrl: logoUrl.trim() || undefined,
          brandColor,
          googleReviewUrl: placeOrUrl.trim(),
          whatWentWellTags: whatWentWellStr
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          category,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Failed to save store.");
        return;
      }
      await loadShops();
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Network error saving store.");
    } finally {
      setSavingShop(false);
    }
  };

  const handleDeleteShop = async (shopSlug: string, shopName: string) => {
    if (confirm(`Delete "${shopName}" permanently? This cannot be undone.`)) {
      await fetch(`/api/admin/shops?slug=${encodeURIComponent(shopSlug)}`, {
        method: "DELETE",
      });
      await loadShops();
    }
  };

  const handleConfirmAccessToggle = async (confirmationText: string) => {
    if (!accessTarget) return;
    setAccessBusy(true);
    setAccessError(null);

    try {
      const res = await fetch(
        `/api/admin/shops/${encodeURIComponent(accessTarget.shop.slug)}/access`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enabled: accessTarget.targetEnabled,
            confirmation: confirmationText,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccessError(data.error || "Failed to update access state.");
        return;
      }

      if (data.warning) {
        setStatusNotice(data.warning);
      } else {
        setStatusNotice(
          `${accessTarget.shop.name} customer access turned ${
            accessTarget.targetEnabled ? "ON" : "OFF"
          }.`
        );
      }

      setAccessTarget(null);
      await loadShops();
    } catch (err: any) {
      setAccessError(err?.message || "Network error updating access state.");
    } finally {
      setAccessBusy(false);
    }
  };

  const copyShopUrl = (shopSlug: string) => {
    const url = `${origin}/r/${shopSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(shopSlug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const copyReportUrl = (shopSlug: string, reportToken?: string) => {
    const url = `${origin}/report/${shopSlug}?token=${encodeURIComponent(reportToken || "")}`;
    navigator.clipboard.writeText(url);
    setCopiedReportSlug(shopSlug);
    setTimeout(() => setCopiedReportSlug(null), 2000);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center text-sm text-stone-600">
        Verifying session...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <AdminLoginGate
        configured={authConfigured}
        onAuthenticated={(admin) => {
          setAdminUser(admin);
          loadShops();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#181715] py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {/* HEADER */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xl font-semibold tracking-tight text-stone-900">
                Reviewzy Administration
              </span>
              <span className="bg-[#B85422]/10 text-[#B85422] border border-[#B85422]/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                Signed in: {adminUser.displayName}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Manage store profiles, Google Place IDs, access controls, QR codes with logos, and printable A6/A5 standees.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="text-xs font-medium text-stone-700 hover:text-stone-900 px-3.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-400 inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Landing Page</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
            </Link>

            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="bg-[#B85422] hover:bg-[#9E461B] text-white text-xs font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Store</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="text-xs font-medium text-stone-600 hover:text-stone-900 px-3 py-2 rounded-lg border border-stone-200 bg-white inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        {statusNotice && (
          <div className="mb-6 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-700 flex items-center justify-between gap-3 shadow-sm">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* SHOPS LIST */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-stone-600 uppercase tracking-wider">
              Configured Stores ({shops.length})
            </h2>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-stone-200 bg-white py-12 text-center text-sm text-stone-500">
              Loading stores...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {shops.map((s) => {
                const isAccessOn = s.accessEnabled !== false;
                const shopUrl = `${origin}/r/${s.slug}`;
                const hasDirectLink =
                  Boolean(s.placeId) ||
                  s.googleReviewUrl.includes("search.google.com/local/writereview") ||
                  s.googleReviewUrl.includes("g.page/r/");

                return (
                  <div
                    key={s.slug}
                    className={`rounded-2xl border bg-white p-5 shadow-sm flex flex-col justify-between transition-colors ${
                      isAccessOn ? "border-stone-200" : "border-stone-300 bg-stone-50/70"
                    }`}
                  >
                    <div>
                      {/* Top Header Row */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {s.logoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={s.logoUrl}
                              alt={s.name}
                              className="w-12 h-12 rounded-xl object-cover border border-stone-200 flex-shrink-0"
                            />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-semibold text-lg flex-shrink-0"
                              style={{ backgroundColor: s.brandColor || "#B85422" }}
                            >
                              {s.logoLetter || s.name.charAt(0)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <Link
                              href={`/sidadmin-18/shops/${s.slug}`}
                              className="font-semibold text-stone-900 text-base hover:text-[#B85422] transition-colors truncate block"
                            >
                              {s.name}
                            </Link>
                            <p className="text-xs text-stone-500 truncate">{s.location}</p>
                          </div>
                        </div>

                        {/* Access ON/OFF Toggle */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isAccessOn}
                            aria-label={`Toggle customer access for ${s.name}`}
                            onClick={() => {
                              setAccessError(null);
                              setAccessTarget({
                                shop: s,
                                targetEnabled: !isAccessOn,
                              });
                            }}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              isAccessOn
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                : "border-stone-300 bg-stone-200 text-stone-700 hover:bg-stone-300"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isAccessOn ? "bg-emerald-600" : "bg-stone-500"
                              }`}
                            />
                            <span>Access: {isAccessOn ? "ON" : "OFF"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteShop(s.slug, s.name)}
                            className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                            title="Delete store"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Middle Preview: Inline QR with Logo + Meta */}
                      <div className="mt-4 flex items-center gap-4 rounded-xl border border-stone-200 bg-[#F8F7F4] p-3.5">
                        <div className="rounded-xl border border-stone-200 bg-white p-2 flex-shrink-0 shadow-xs">
                          <ShopQRCode shop={s} url={shopUrl} size={86} />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="rounded-md bg-white border border-stone-200 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                              {s.category || "General"}
                            </span>
                            {s.googleConnected ? (
                              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                                Google Connected
                              </span>
                            ) : (
                              <span className="rounded-md bg-white border border-stone-200 px-2 py-0.5 text-[11px] text-stone-500">
                                Google Not Connected
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-stone-500 truncate">
                            Review link:{" "}
                            <span
                              className={
                                hasDirectLink
                                  ? "text-stone-800 font-medium"
                                  : "text-amber-700 font-medium"
                              }
                            >
                              {hasDirectLink
                                ? "Direct review dialog configured"
                                : "Legacy URL (add Place ID for direct dialog)"}
                            </span>
                          </p>

                          {s.accessUpdatedAt && (
                            <p className="text-[11px] text-stone-400 truncate">
                              Access updated by {s.accessUpdatedBy || "admin"}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-4 pt-3.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => copyShopUrl(s.slug)}
                          className="text-stone-600 hover:text-stone-900 font-medium inline-flex items-center gap-1"
                        >
                          {copiedSlug === s.slug ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied QR Link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy QR Link</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => copyReportUrl(s.slug, s.reportToken)}
                          className="text-stone-600 hover:text-stone-900 font-medium inline-flex items-center gap-1"
                        >
                          {copiedReportSlug === s.slug ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied Report Link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#B85422]" />
                              <span>Report Link</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/sidadmin-18/shops/${s.slug}`}
                          className="rounded-lg border border-stone-200 bg-white hover:border-stone-400 text-stone-800 px-2.5 py-1.5 font-medium inline-flex items-center gap-1"
                        >
                          <Settings className="w-3.5 h-3.5 text-stone-600" />
                          <span>Details</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => setQrModalShop(s)}
                          className="rounded-lg border border-stone-200 bg-white hover:border-stone-400 text-stone-800 px-2.5 py-1.5 font-medium inline-flex items-center gap-1"
                        >
                          <QrCode className="w-3.5 h-3.5 text-[#B85422]" />
                          <span>QR Standee</span>
                        </button>

                        <Link
                          href={`/report/${s.slug}?token=${encodeURIComponent(s.reportToken || "")}`}
                          target="_blank"
                          className="rounded-lg border border-stone-200 bg-white hover:border-stone-400 text-stone-800 px-2.5 py-1.5 font-medium inline-flex items-center gap-1"
                        >
                          <BarChart3 className="w-3.5 h-3.5 text-[#B85422]" />
                          <span>Report</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(s)}
                          className="rounded-lg border border-stone-200 bg-white hover:border-stone-400 text-stone-800 px-2.5 py-1.5 font-medium inline-flex items-center gap-1"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-stone-600" />
                          <span>Edit</span>
                        </button>

                        <Link
                          href={`/r/${s.slug}`}
                          target="_blank"
                          className="rounded-lg bg-[#B85422] hover:bg-[#9E461B] text-white px-3 py-1.5 font-semibold inline-flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CREATE / EDIT SHOP MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white text-stone-900 rounded-2xl border border-stone-200 p-6 max-w-xl w-full shadow-xl my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-stone-200">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Store className="w-5 h-5 text-[#B85422]" />
                  <span>{editingShop ? `Edit Store: ${name}` : "Add Store"}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-stone-400 hover:text-stone-800 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveShop} className="space-y-4">
                {/* Logo Upload */}
                <div className="bg-[#F8F7F4] p-4 rounded-xl border border-stone-200">
                  <label className="text-xs font-semibold text-stone-800 block mb-2">
                    Store Logo
                  </label>
                  <div className="flex items-center gap-4">
                    {logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={logoUrl}
                        alt="Logo Preview"
                        className="w-14 h-14 rounded-xl object-cover border border-stone-200 bg-white flex-shrink-0"
                      />
                    ) : (
                      <div
                        className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-semibold text-xl flex-shrink-0"
                        style={{ backgroundColor: brandColor }}
                      >
                        {logoLetter || name.charAt(0) || "S"}
                      </div>
                    )}

                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="bg-white border border-stone-300 hover:border-stone-500 text-stone-800 text-xs font-medium px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#B85422]" />
                          <span>Upload Image</span>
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
                            className="text-xs text-red-700 hover:underline font-medium"
                          >
                            Remove image
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Or paste image URL (https://...)"
                          value={logoUrl}
                          onChange={(e) => setLogoUrl(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-stone-300 text-xs bg-white outline-none focus:border-[#B85422]"
                        />
                        <input
                          type="text"
                          maxLength={2}
                          value={logoLetter}
                          onChange={(e) => setLogoLetter(e.target.value.toUpperCase())}
                          aria-label="Fallback monogram letter"
                          className="w-10 py-1.5 text-center font-semibold rounded-lg border border-stone-300 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Name & Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      Store Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className="w-full text-sm px-3.5 py-2 rounded-xl border border-stone-300 bg-white outline-none focus:border-[#B85422]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      Location / Area *
                    </label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full text-sm px-3.5 py-2 rounded-xl border border-stone-300 bg-white outline-none focus:border-[#B85422]"
                    />
                  </div>
                </div>

                {/* Slug, Category, Brand Color */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      URL Slug *
                    </label>
                    <div className="flex items-center text-xs text-stone-500 border border-stone-300 rounded-xl px-2.5 py-2 bg-stone-50">
                      <span>/r/</span>
                      <input
                        type="text"
                        required
                        disabled={Boolean(editingShop)}
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        className="w-full bg-transparent outline-none font-medium text-stone-900 disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-xl border border-stone-300 bg-white outline-none focus:border-[#B85422]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      Logo Accent Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={brandColor}
                        onChange={(e) => setBrandColor(e.target.value)}
                        className="w-9 h-9 rounded-lg border border-stone-200 cursor-pointer p-0.5 bg-white"
                      />
                      <input
                        type="text"
                        value={brandColor}
                        onChange={(e) => setBrandColor(e.target.value)}
                        className="w-full text-xs px-2.5 py-2 rounded-xl border border-stone-300 bg-white uppercase font-mono outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Place ID / Direct Review Link */}
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Google Place ID or Direct Review Link *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ChIJ... or https://search.google.com/local/writereview?placeid=... or https://g.page/r/.../review"
                    value={placeOrUrl}
                    onChange={(e) => setPlaceOrUrl(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white outline-none focus:border-[#B85422] font-mono"
                  />
                  <p className="text-[11px] text-stone-500 mt-1">
                    Accepted formats: Place ID (<code>ChIJ...</code>),{" "}
                    <code>https://search.google.com/local/writereview?placeid=...</code>, or{" "}
                    <code>https://g.page/r/&lt;CODE&gt;/review</code>. Plain Maps or{" "}
                    <code>maps.app.goo.gl</code> links are rejected.
                  </p>
                </div>

                {/* Review Highlights */}
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Customer Highlight Options (comma-separated)
                  </label>
                  <textarea
                    rows={3}
                    value={whatWentWellStr}
                    onChange={(e) => setWhatWentWellStr(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white outline-none focus:border-[#B85422] leading-relaxed"
                  />
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-700" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="text-xs font-semibold text-stone-600 hover:text-stone-900 px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingShop}
                    className="bg-[#B85422] hover:bg-[#9E461B] text-white text-xs font-semibold px-6 py-2.5 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {savingShop
                      ? "Saving..."
                      : editingShop
                      ? "Save Changes"
                      : "Create Store"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* IN-ADMIN QR & STANDEE STUDIO MODAL */}
        {qrModalShop && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#F8F7F4] text-stone-900 rounded-2xl border border-stone-200 p-6 max-w-2xl w-full shadow-2xl my-8 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-stone-200">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">
                    QR Standee Generator · {qrModalShop.name}
                  </h2>
                  <p className="text-xs text-stone-500">
                    Print-ready A6 &amp; A5 PDF and PNG exports with centered store logo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQrModalShop(null)}
                  className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200 hover:text-stone-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <StandeeCardPreview
                shop={qrModalShop}
                qrUrl={`${origin}/r/${qrModalShop.slug}`}
                compact
              />
            </div>
          </div>
        )}

        {/* ACCESS TOGGLE CONFIRMATION MODAL */}
        <AdminAccessModal
          open={Boolean(accessTarget)}
          shopName={accessTarget?.shop.name || ""}
          targetEnabled={Boolean(accessTarget?.targetEnabled)}
          busy={accessBusy}
          error={accessError}
          onCancel={() => {
            setAccessTarget(null);
            setAccessError(null);
          }}
          onConfirm={handleConfirmAccessToggle}
        />

        <footer className="mt-12 pt-6 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} Kaizenora · Reviewzy</p>
          <p>Protected Store Management Portal</p>
        </footer>
      </div>
    </div>
  );
}
