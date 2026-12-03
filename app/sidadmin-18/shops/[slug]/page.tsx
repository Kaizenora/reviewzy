"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Shop, AccessAuditLog } from "@/types/shop";
import { validateGoogleReviewInput } from "@/lib/google-links";
import StandeeCardPreview from "@/components/StandeeCardPreview";
import AdminAccessModal from "@/components/AdminAccessModal";
import AdminLoginGate from "@/components/AdminLoginGate";
import {
  ArrowLeft,
  BarChart3,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  History,
} from "lucide-react";

export default function AdminShopDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");

  const [authChecked, setAuthChecked] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const [shop, setShop] = useState<Shop | null>(null);
  const [auditLogs, setAuditLogs] = useState<AccessAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState("https://reviewzy.vercel.app");

  // Edit Place ID / Review URL
  const [placeInput, setPlaceInput] = useState("");
  const [savingLink, setSavingLink] = useState(false);
  const [linkMessage, setLinkMessage] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  // Access Toggle Confirmation
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [targetEnabled, setTargetEnabled] = useState(true);
  const [accessBusy, setAccessBusy] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function checkSession() {
    try {
      const res = await fetch("/api/admin/auth/session");
      const data = await res.json();
      setAuthConfigured(Boolean(data.configured));
      if (data.authenticated) {
        setAuthenticated(true);
        await loadShopDetails();
      }
    } finally {
      setAuthChecked(true);
    }
  }

  async function loadShopDetails() {
    setLoading(true);
    try {
      const [shopsRes, logsRes] = await Promise.all([
        fetch("/api/admin/shops"),
        fetch(`/api/admin/shops/${encodeURIComponent(slug)}/access`),
      ]);
      if (shopsRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (shopsRes.ok) {
        const data = await shopsRes.json();
        const found = (data.shops || []).find(
          (s: Shop) => s.slug.toLowerCase() === slug.toLowerCase()
        );
        if (found) {
          setShop(found);
          setPlaceInput(found.placeId || found.googleReviewUrl || "");
        }
      }
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setAuditLogs(logsData.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }

  const handleConfirmAccessToggle = async (confirmationText: string) => {
    if (!shop) return;
    setAccessBusy(true);
    setAccessError(null);

    try {
      const res = await fetch(
        `/api/admin/shops/${encodeURIComponent(shop.slug)}/access`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enabled: targetEnabled,
            confirmation: confirmationText,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccessError(data.error || "Failed to update access.");
        return;
      }

      setConfirmOpen(false);
      setAccessNotice(
        data.warning ||
          `Customer access for ${shop.name} is now ${targetEnabled ? "ON" : "OFF"}.`
      );
      await loadShopDetails();
    } catch (err: any) {
      setAccessError(err?.message || "Network error updating access.");
    } finally {
      setAccessBusy(false);
    }
  };

  const handleSavePlaceIdOrLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setLinkMessage(null);
    setLinkError(null);

    const validation = validateGoogleReviewInput(placeInput);
    if (!validation.valid) {
      setLinkError(validation.error || "Invalid Place ID or review link.");
      return;
    }

    setSavingLink(true);
    try {
      const res = await fetch("/api/admin/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: shop.slug,
          name: shop.name,
          location: shop.location,
          logoLetter: shop.logoLetter,
          logoUrl: shop.logoUrl,
          brandColor: shop.brandColor,
          googleReviewUrl: validation.normalizedUrl,
          placeId: validation.placeId,
          whatWentWellTags: shop.whatWentWellTags,
          category: shop.category,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLinkError(data.error || "Failed to update review destination.");
        return;
      }
      setLinkMessage(`Updated destination: ${validation.normalizedUrl}`);
      await loadShopDetails();
    } catch (err: any) {
      setLinkError(err?.message || "Network error saving review destination.");
    } finally {
      setSavingLink(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center text-sm text-stone-600">
        Verifying session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AdminLoginGate
        configured={authConfigured}
        onAuthenticated={() => {
          setAuthenticated(true);
          loadShopDetails();
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center text-sm text-stone-600">
        Loading store settings...
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-lg font-semibold text-stone-900 mb-2">Store not found</h1>
        <Link href="/sidadmin-18" className="text-sm font-medium text-[#B85422] hover:underline">
          Back to stores list
        </Link>
      </div>
    );
  }

  const isAccessOn = shop.accessEnabled !== false;
  const qrUrl = `${origin}/r/${shop.slug}`;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#181715] py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Breadcrumb & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200">
          <div className="flex items-center gap-3">
            <Link
              href="/sidadmin-18"
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:border-stone-400 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Stores</span>
            </Link>
            <div>
              <h1 className="text-xl font-semibold text-stone-900">{shop.name}</h1>
              <p className="text-xs text-stone-500">
                {shop.location} · /r/{shop.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/report/${shop.slug}?token=${encodeURIComponent(shop.reportToken || "")}`}
              target="_blank"
              className="rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 hover:border-stone-400 inline-flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#B85422]" />
              <span>Open Report</span>
            </Link>
            <Link
              href={`/r/${shop.slug}`}
              target="_blank"
              className="rounded-lg bg-[#B85422] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9E461B] inline-flex items-center gap-1.5"
            >
              <span>Open Customer Flow</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: Access Toggle, Audit Log, Direct Place ID */}
          <div className="lg:col-span-6 space-y-6">
            {/* Access ON/OFF Card */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">
                    Customer QR Access
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    {isAccessOn
                      ? "Customers scanning the QR can view highlights and post reviews."
                      : "Customers see 'This service is currently unavailable'. No data deleted."}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isAccessOn}
                  onClick={() => {
                    setAccessError(null);
                    setTargetEnabled(!isAccessOn);
                    setConfirmOpen(true);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                    isAccessOn
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-stone-300 bg-stone-200 text-stone-800 hover:bg-stone-300"
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isAccessOn ? "bg-emerald-600" : "bg-stone-500"
                    }`}
                  />
                  <span>{isAccessOn ? "Access ON" : "Access OFF"}</span>
                </button>
              </div>

              {accessNotice && (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-700">
                  {accessNotice}
                </div>
              )}

              {/* Audit History */}
              <div className="mt-5 pt-4 border-t border-stone-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-1.5 mb-3">
                  <History className="w-3.5 h-3.5 text-[#B85422]" />
                  <span>Access Change Log</span>
                </h3>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-stone-500">
                    No access state changes recorded yet. Default state: ON.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-lg border border-stone-200 bg-[#F8F7F4] px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold text-stone-900">
                            {log.previousState ? "ON" : "OFF"} → {log.newState ? "ON" : "OFF"}
                          </span>
                          <span className="text-stone-500 ml-2">
                            by {log.changedBy}
                          </span>
                        </div>
                        <span className="text-[11px] text-stone-400">
                          {new Date(log.changedAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Place ID / Direct Google Review Link Card */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-stone-900">
                Direct Google Write-a-Review Link
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Configure a Google Place ID or direct review dialog URL. Customers are sent straight to the star rating and text box rather than the Maps overview.
              </p>

              <form onSubmit={handleSavePlaceIdOrLink} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="detail-place-id"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Place ID or Review Link
                  </label>
                  <input
                    id="detail-place-id"
                    type="text"
                    value={placeInput}
                    onChange={(e) => setPlaceInput(e.target.value)}
                    placeholder="ChIJ... or https://search.google.com/local/writereview?placeid=... or https://g.page/r/.../review"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-mono text-stone-900 outline-none focus:border-[#B85422]"
                  />
                  <p className="mt-1.5 text-[11px] text-stone-500">
                    Current stored URL:{" "}
                    <code className="break-all text-stone-700">{shop.googleReviewUrl}</code>
                  </p>
                </div>

                {linkError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-700" />
                    <span>{linkError}</span>
                  </div>
                )}

                {linkMessage && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-700" />
                    <span className="break-all">{linkMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingLink}
                  className="rounded-xl bg-[#B85422] hover:bg-[#9E461B] text-white px-5 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {savingLink ? "Validating & Saving..." : "Save Direct Review Destination"}
                </button>
              </form>
            </section>
          </div>

          {/* RIGHT COLUMN: Luxury Standee & Centered-Logo QR Studio */}
          <div className="lg:col-span-6">
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-stone-900">
                  Counter QR &amp; Standee Print Files
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Level-H error correction with store logo centered. Download print-ready A6 or A5 PDF and PNG files.
                </p>
              </div>
              <StandeeCardPreview shop={shop} qrUrl={qrUrl} compact />
            </section>
          </div>
        </div>
      </div>

      <AdminAccessModal
        open={confirmOpen}
        shopName={shop.name}
        targetEnabled={targetEnabled}
        busy={accessBusy}
        error={accessError}
        onCancel={() => {
          setConfirmOpen(false);
          setAccessError(null);
        }}
        onConfirm={handleConfirmAccessToggle}
      />
    </div>
  );
}
