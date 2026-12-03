"use client";

import React, { useEffect, useState, useMemo, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Shop, GoogleReview } from "@/types/shop";
import {
  computeReportMetrics,
  formatInTimezone,
  DateRangeFilter,
  StarRatingFilter,
} from "@/lib/report-metrics";
import {
  Star,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";

function ReportPageInner() {
  const params = useParams();
  const searchParams = useSearchParams();

  const slug = (params?.slug as string) || "";
  const token = searchParams.get("token") || "";
  const justConnected = searchParams.get("connected") === "true";
  const oauthErrorParam = searchParams.get("error");
  const syncWarningParam = searchParams.get("syncWarning");

  const [shop, setShop] = useState<Shop | null>(null);
  const [reviews, setReviews] = useState<GoogleReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(syncWarningParam);
  const [connectError, setConnectError] = useState<string | null>(oauthErrorParam);
  const [connecting, setConnecting] = useState(false);

  const [dateFilter, setDateFilter] = useState<DateRangeFilter>("30d");
  const [starFilter, setStarFilter] = useState<StarRatingFilter>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  useEffect(() => {
    if (oauthErrorParam) setConnectError(oauthErrorParam);
    if (syncWarningParam) setSyncError(syncWarningParam);
  }, [oauthErrorParam, syncWarningParam]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, token]);

  async function loadData() {
    if (!slug) return;
    setLoading(true);

    try {
      const res = await fetch(
        `/api/google/reviews?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(token)}`
      );

      if (res.status === 401 || res.status === 403) {
        setIsAuthorized(false);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || "Failed to load report data.");
      }

      const data = await res.json();
      setShop(data.shop);
      setReviews(data.reviews || []);
      setIsAuthorized(true);
    } catch (err: any) {
      setConnectError(err?.message || "Unable to load Google report.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConnectGoogle() {
    if (connecting) return;
    setConnecting(true);
    setConnectError(null);

    try {
      const res = await fetch(
        `/api/google/auth-url?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(token)}`
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.authUrl) {
        setConnectError(
          data.error ||
            "Could not start Google OAuth flow. Verify Google OAuth environment variables and redirect URI settings."
        );
        setConnecting(false);
        return;
      }

      // Full-page redirect avoids browser popup blockers completely
      window.location.assign(data.authUrl);
    } catch (err: any) {
      setConnectError(
        err?.message || "Network error while starting Google authorization."
      );
      setConnecting(false);
    }
  }

  async function handleSyncNow() {
    if (!shop || syncing) return;
    setSyncing(true);
    setSyncError(null);

    try {
      const res = await fetch("/api/google/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: shop.slug, token }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setSyncError(data.error || "Sync failed");
      } else {
        await loadData();
      }
    } catch (err: any) {
      setSyncError(err?.message || "Network error during sync");
    } finally {
      setSyncing(false);
    }
  }

  const metrics = useMemo(() => {
    return computeReportMetrics(
      reviews,
      shop?.timezone || "Asia/Kolkata",
      dateFilter,
      starFilter,
      customStart,
      customEnd
    );
  }, [reviews, shop?.timezone, dateFilter, starFilter, customStart, customEnd]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-stone-800 flex flex-col items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-[#B85422] border-t-transparent animate-spin mb-3" />
        <p className="text-sm font-medium text-stone-600">Loading review report...</p>
      </div>
    );
  }

  if (isAuthorized === false || !shop) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-stone-900 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 text-stone-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-semibold text-stone-900 mb-2">
            Access Restricted
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed mb-5">
            This report requires a valid business access token. Please use the private report URL provided in the administrator panel.
          </p>
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-600 text-left">
            <span className="font-semibold text-stone-800 block mb-1">
              Expected URL format:
            </span>
            <code className="text-[#B85422] break-all">
              /report/{slug || "<slug>"}?token=&lt;secret_token&gt;
            </code>
          </div>
        </div>
      </div>
    );
  }

  const isConnected = Boolean(shop.googleConnected);
  const isFirstSyncRunning =
    isConnected && (!shop.googleLastSyncedAt || shop.googleSyncStatus === "syncing");
  const isSyncFailed = Boolean(
    shop.googleSyncStatus === "failed" || shop.googleLastError || syncError
  );
  const timeZoneName = shop.timezone || "Asia/Kolkata";

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#181715] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* HEADER */}
        <header className="bg-white border border-stone-200 rounded-2xl p-6 mb-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              {shop.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={shop.logoUrl}
                  alt={shop.name}
                  className="w-14 h-14 rounded-xl object-cover border border-stone-200 flex-shrink-0"
                />
              ) : (
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-semibold text-xl flex-shrink-0"
                  style={{ backgroundColor: shop.brandColor || "#B85422" }}
                >
                  {shop.logoLetter || shop.name.charAt(0)}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">
                    {shop.name}
                  </h1>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-600">
                    Google Review Report
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  {shop.location} · Timezone: {timeZoneName}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-2">
              <div className="flex items-center gap-2">
                {isConnected ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-emerald-50 border border-emerald-200 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Google Connected</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-amber-50 border border-amber-200 text-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Not Connected</span>
                  </span>
                )}

                {isConnected && (
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    disabled={syncing}
                    className="bg-white hover:bg-stone-50 border border-stone-200 text-stone-800 text-xs font-medium px-3.5 py-1.5 rounded-md inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#B85422] ${
                        syncing ? "animate-spin" : ""
                      }`}
                    />
                    <span>{syncing ? "Syncing..." : "Sync Now"}</span>
                  </button>
                )}
              </div>

              {isConnected && shop.googleLastSyncedAt && (
                <p className="text-xs text-stone-500">
                  Last synced: {formatInTimezone(shop.googleLastSyncedAt, timeZoneName)}
                </p>
              )}
            </div>
          </div>
        </header>

        {/* JUST CONNECTED NOTICE */}
        {justConnected && !connectError && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6 flex items-center gap-3 text-emerald-900 text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
            <span>
              Google Business Profile connected. Review metrics and entries have been updated.
            </span>
          </div>
        )}

        {/* OAUTH OR CONNECTION ERROR ALERT */}
        {connectError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-red-900 text-sm"
          >
            <AlertTriangle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Google connection error</p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-800">{connectError}</p>
            </div>
          </div>
        )}

        {/* STATE 1: NOT CONNECTED */}
        {!isConnected && (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center shadow-sm mb-8">
            <h2 className="text-lg font-semibold text-stone-900 mb-2">
              Connect Google Business Profile
            </h2>
            <p className="text-sm text-stone-600 max-w-lg mx-auto leading-relaxed mb-6">
              Authorize your store&apos;s Google Business account to import verified Google review counts, rating trends, and customer comments into this report.
            </p>

            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={connecting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#B85422] hover:bg-[#9E461B] text-white font-semibold text-sm transition-colors disabled:opacity-50"
            >
              <span>{connecting ? "Redirecting to Google..." : "Connect Google"}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>

            <p className="mt-6 pt-5 border-t border-stone-100 text-xs text-stone-500 max-w-md mx-auto">
              Access is scoped exclusively to {shop.name}. Review statistics remain hidden until Google authorization is completed.
            </p>
          </div>
        )}

        {/* STATE 2: FIRST SYNC RUNNING */}
        {isConnected && isFirstSyncRunning && (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center shadow-sm mb-8">
            <div className="w-8 h-8 rounded-full border-2 border-[#B85422] border-t-transparent animate-spin mx-auto mb-3" />
            <h2 className="text-base font-semibold text-stone-900 mb-1">
              Initial Google Review Sync in Progress
            </h2>
            <p className="text-xs text-stone-600 max-w-md mx-auto">
              Retrieving posted reviews for {shop.name}. This usually completes within 30 seconds.
            </p>
          </div>
        )}

        {/* SYNC FAILED BANNER */}
        {isConnected && isSyncFailed && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-red-900">
                  Google Sync Notice
                </h3>
                <p className="text-xs text-red-800 mt-0.5">
                  {syncError ||
                    shop.googleLastError ||
                    "Unable to synchronize reviews from Google Business Profile."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={syncing}
                className="text-xs font-medium bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 px-3.5 py-1.5 rounded-lg"
              >
                {syncing ? "Retrying..." : "Retry Sync"}
              </button>
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={connecting}
                className="text-xs font-medium bg-[#B85422] hover:bg-[#9E461B] text-white px-3.5 py-1.5 rounded-lg"
              >
                Reconnect Google
              </button>
            </div>
          </div>
        )}

        {/* METRICS & REVIEWS */}
        {isConnected && !isFirstSyncRunning && (
          <>
            {/* COMPARISON STAT CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {[
                {
                  title: "Daily Reviews",
                  subtitle: "Today vs yesterday",
                  stat: metrics.daily,
                  priorLabel: "yesterday",
                },
                {
                  title: "Weekly Reviews",
                  subtitle: "Last 7 days vs prior 7 days",
                  stat: metrics.weekly,
                  priorLabel: "prior 7 days",
                },
                {
                  title: "Monthly Reviews",
                  subtitle: "Last 30 days vs prior 30 days",
                  stat: metrics.monthly,
                  priorLabel: "prior 30 days",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      {card.title}
                    </span>
                    <span className="text-[11px] text-stone-400">{card.subtitle}</span>
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-semibold tabular-nums text-stone-900">
                      {card.stat.currentCount}
                    </span>
                    <span className="text-xs text-stone-500">
                      vs {card.stat.previousCount} {card.priorLabel}
                    </span>
                  </div>
                  <div className="text-xs font-medium">
                    {card.stat.diff > 0 ? (
                      <span className="text-emerald-700 inline-flex items-center gap-0.5">
                        <ArrowUpRight className="w-3.5 h-3.5" />+{card.stat.diff} (
                        {card.stat.percentageChange}%)
                      </span>
                    ) : card.stat.diff < 0 ? (
                      <span className="text-red-700 inline-flex items-center gap-0.5">
                        <ArrowDownRight className="w-3.5 h-3.5" />
                        {card.stat.diff} ({card.stat.percentageChange}%)
                      </span>
                    ) : (
                      <span className="text-stone-500 inline-flex items-center gap-1">
                        <Minus className="w-3.5 h-3.5" />
                        No change vs {card.priorLabel}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* AVERAGE RATING SUMMARY */}
            <div className="bg-white border border-stone-200 rounded-xl p-6 mb-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    Google Average Rating
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-4xl font-semibold tabular-nums text-stone-900">
                      {metrics.ratingMetrics.averageRating > 0
                        ? metrics.ratingMetrics.averageRating.toFixed(1)
                        : "0.0"}
                    </span>
                    <div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= Math.round(metrics.ratingMetrics.averageRating)
                                ? "fill-[#B85422] text-[#B85422]"
                                : "text-stone-300"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Based on {metrics.ratingMetrics.totalCount} verified reviews in selected period
                      </p>
                    </div>
                  </div>
                </div>

                {metrics.ratingMetrics.previousAverageRating !== null && (
                  <div className="bg-stone-50 border border-stone-200 rounded-lg px-4 py-2.5 text-xs">
                    <span className="text-stone-500 block text-[11px] font-medium uppercase tracking-wider">
                      Rating Trend
                    </span>
                    <div className="mt-0.5 font-semibold text-stone-800">
                      {metrics.ratingMetrics.ratingDiff !== null &&
                      metrics.ratingMetrics.ratingDiff > 0 ? (
                        <span className="text-emerald-700">
                          +{metrics.ratingMetrics.ratingDiff.toFixed(1)} stars vs prior period
                        </span>
                      ) : metrics.ratingMetrics.ratingDiff !== null &&
                        metrics.ratingMetrics.ratingDiff < 0 ? (
                        <span className="text-red-700">
                          {metrics.ratingMetrics.ratingDiff.toFixed(1)} stars vs prior period
                        </span>
                      ) : (
                        <span className="text-stone-600">Stable vs prior period</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-5 gap-2 mt-5 pt-4 border-t border-stone-100">
                {[5, 4, 3, 2, 1].map((s) => {
                  const count = metrics.ratingMetrics.starCounts[s] || 0;
                  const pct =
                    metrics.ratingMetrics.totalCount > 0
                      ? Math.round((count / metrics.ratingMetrics.totalCount) * 100)
                      : 0;
                  return (
                    <div
                      key={s}
                      className="bg-stone-50 rounded-lg p-2.5 border border-stone-200 text-center"
                    >
                      <div className="flex items-center justify-center gap-1 text-xs font-semibold text-stone-700">
                        <span>{s}</span>
                        <Star className="w-3 h-3 fill-[#B85422] text-[#B85422]" />
                      </div>
                      <p className="text-sm font-semibold tabular-nums text-stone-900 mt-1">
                        {count}
                      </p>
                      <p className="text-[11px] text-stone-500">{pct}%</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FILTERS BAR */}
            <div className="bg-white border border-stone-200 rounded-xl p-4 mb-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 bg-stone-100 p-1 rounded-lg text-xs font-medium">
                {(
                  [
                    { id: "today", label: "Today" },
                    { id: "7d", label: "Last 7 Days" },
                    { id: "30d", label: "Last 30 Days" },
                    { id: "custom", label: "Custom" },
                  ] as { id: DateRangeFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDateFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md transition-colors ${
                      dateFilter === tab.id
                        ? "bg-[#181715] text-white"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="star-filter" className="text-xs text-stone-600 font-medium">
                  Rating:
                </label>
                <select
                  id="star-filter"
                  value={starFilter}
                  onChange={(e) => setStarFilter(e.target.value as StarRatingFilter)}
                  className="bg-white border border-stone-200 text-stone-800 text-xs font-medium rounded-lg px-3 py-1.5 outline-none focus:border-[#B85422]"
                >
                  <option value="all">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>
              </div>

              {dateFilter === "custom" && (
                <div className="w-full flex items-center gap-2 pt-2 border-t border-stone-100 text-xs">
                  <span className="text-stone-600">From:</span>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="bg-white border border-stone-200 text-stone-800 rounded-md px-2.5 py-1 text-xs outline-none focus:border-[#B85422]"
                  />
                  <span className="text-stone-600">To:</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="bg-white border border-stone-200 text-stone-800 rounded-md px-2.5 py-1 text-xs outline-none focus:border-[#B85422]"
                  />
                </div>
              )}
            </div>

            {/* FULL REVIEW LIST */}
            <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm mb-8">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                <h3 className="text-base font-semibold text-stone-900 flex items-center gap-2">
                  <span>Posted Google Reviews</span>
                  <span className="text-xs bg-stone-100 border border-stone-200 text-stone-600 px-2 py-0.5 rounded-md font-medium">
                    {metrics.filteredReviews.length}
                  </span>
                </h3>
                <span className="text-xs text-stone-500">Newest first</span>
              </div>

              {metrics.filteredReviews.length === 0 ? (
                <div className="py-10 text-center text-stone-500">
                  <p className="text-sm font-medium text-stone-700 mb-1">
                    0 reviews in this period
                  </p>
                  <p className="text-xs">
                    No Google reviews were recorded during the selected timeframe.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {metrics.filteredReviews.map((r) => (
                    <div
                      key={r.id || r.googleReviewId}
                      className="bg-stone-50/70 border border-stone-200 rounded-xl p-4"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          {r.authorPhotoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={r.authorPhotoUrl}
                              alt={r.authorName}
                              className="w-8 h-8 rounded-full object-cover border border-stone-200"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-stone-200 text-stone-700 font-semibold text-xs flex items-center justify-center">
                              {r.authorName.charAt(0).toUpperCase() || "G"}
                            </div>
                          )}
                          <div>
                            <h4 className="text-xs font-semibold text-stone-900">
                              {r.authorName}
                            </h4>
                            <span className="text-[11px] text-stone-500">
                              {formatInTimezone(r.postedAt, timeZoneName)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= r.stars
                                  ? "fill-[#B85422] text-[#B85422]"
                                  : "text-stone-300"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-wrap">
                        {r.text || (
                          <span className="italic text-stone-500">
                            (Star rating submitted without written comment)
                          </span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <footer className="pt-4 pb-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500 border-t border-stone-200">
          <p>Google Business Profile Integration · Reviewzy</p>
          <p>Kaizenora</p>
        </footer>
      </div>
    </div>
  );
}

export default function RestaurantReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center text-sm text-stone-600">
          Loading report...
        </div>
      }
    >
      <ReportPageInner />
    </Suspense>
  );
}
