"use client";

import React, { useEffect, useState, useMemo } from "react";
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
import { ShopMark, Stars, GoogleG, DesignedBySG } from "@/components/ui";

export default function RestaurantReportPage() {
  const params = useParams();
  const searchParams = useSearchParams();

  const slug = (params?.slug as string) || "";
  const token = searchParams.get("token") || "";
  const justConnected = searchParams.get("connected") === "true";

  const [shop, setShop] = useState<Shop | null>(null);
  const [reviews, setReviews] = useState<GoogleReview[]>([]);
  const [dataSource, setDataSource] = useState<"google_reviews" | "review_logs">("google_reviews");
  const [googleIntegrationAvailable, setGoogleIntegrationAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [connectUrl, setConnectUrl] = useState<string | null>(null);

  const [connecting, setConnecting] = useState(false);

  // Filters state
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>("30d");
  const [starFilter, setStarFilter] = useState<StarRatingFilter>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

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
        throw new Error("Failed to load report data");
      }

      const data = await res.json();
      let currentShop = data.shop;
      let currentReviews = data.reviews || [];
      const integrationReady = Boolean(data.googleIntegrationAvailable);
      setGoogleIntegrationAvailable(integrationReady);
      setDataSource(data.dataSource === "review_logs" ? "review_logs" : "google_reviews");

      // Auto-heal: If user reached with ?connected=true and integration is active, ensure sync
      if (justConnected && integrationReady && !currentShop.googleConnected) {
        try {
          const syncRes = await fetch("/api/google/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug, token, action: "connect" }),
          });
          if (syncRes.ok) {
            const refetched = await fetch(
              `/api/google/reviews?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(token)}`
            );
            if (refetched.ok) {
              const refData = await refetched.json();
              currentShop = refData.shop;
              currentReviews = refData.reviews || [];
            }
          }
        } catch {
          // ignore
        }
      }

      setShop(currentShop);
      setReviews(currentReviews);
      setIsAuthorized(true);

      // Preload connect URL only if Google OAuth/sync is actually configured
      if (integrationReady && !currentShop.googleConnected) {
        fetchConnectUrl(slug, token);
      }
    } catch (err: any) {
      console.error("Report load error:", err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchConnectUrl(shopSlug: string, shopToken: string) {
    try {
      const res = await fetch(
        `/api/google/auth-url?slug=${encodeURIComponent(shopSlug)}&token=${encodeURIComponent(
          shopToken
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        setConnectUrl(data.authUrl);
      }
    } catch {
      // Ignore
    }
  }

  async function handleConnectGoogle() {
    if (!googleIntegrationAvailable) return;
    if (connectUrl) {
      window.location.href = connectUrl;
      return;
    }
    setConnecting(true);
    try {
      const res = await fetch("/api/google/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, token, action: "connect" }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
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

      const data = await res.json();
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

  // Calculate metrics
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

  // 1. Loading screen
  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper-100 p-6">
        <div className="flex animate-fade flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-gold" />
          <p className="text-sm text-ink-500">Loading review report...</p>
        </div>
      </div>
    );
  }

  // 2. Scoped Access Denied screen (unguessable token security)
  if (isAuthorized === false || !shop) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper-100 p-5">
        <div className="card w-full max-w-md animate-rise p-7 text-center sm:p-9">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-paper-100 text-ink-600">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mb-2 font-display text-xl font-semibold text-ink">Access Restricted</h1>
          <p className="mx-auto mb-6 max-w-sm text-sm leading-relaxed text-ink-500">
            This report has scoped privacy protection. Provide the valid access token in the URL to view this shop&apos;s data.
          </p>
          <div className="panel mb-6 p-3.5 text-left text-xs">
            <span className="mb-1.5 block font-medium text-ink-700">Expected URL format</span>
            <code className="break-all font-mono text-gold-700">
              /report/{slug || "<slug>"}?token=&lt;secret_token&gt;
            </code>
          </div>
          <p className="text-xs text-ink-500">
            Copy the private report link from the admin panel to open this view.
          </p>
        </div>
      </div>
    );
  }

  const isConnected = Boolean(shop.googleConnected);
  const showActivityReport = isConnected || !googleIntegrationAvailable;
  const isFirstSyncRunning =
    isConnected &&
    googleIntegrationAvailable &&
    (!shop.googleLastSyncedAt || shop.googleSyncStatus === "syncing");
  const isSyncFailed = Boolean(
    isConnected &&
      googleIntegrationAvailable &&
      (shop.googleSyncStatus === "failed" || shop.googleLastError || syncError)
  );
  const timeZoneName = shop.timezone || "Asia/Kolkata";

  const periodCards = [
    {
      key: "daily",
      title: "Daily Reviews",
      window: "Today vs Yesterday",
      data: metrics.daily,
      prevLabel: "yesterday",
      equalLabel: "Equal to yesterday",
    },
    {
      key: "weekly",
      title: "Weekly Reviews",
      window: "Last 7d vs Prior 7d",
      data: metrics.weekly,
      prevLabel: "prior",
      equalLabel: "Equal to prior 7d",
    },
    {
      key: "monthly",
      title: "Monthly Reviews",
      window: "Last 30d vs Prior 30d",
      data: metrics.monthly,
      prevLabel: "prior",
      equalLabel: "Equal to prior 30d",
    },
  ];

  const dateTabs: [DateRangeFilter, string][] = [
    ["today", "Today"],
    ["7d", "Last 7 Days"],
    ["30d", "Last 30 Days"],
    ["custom", "Custom"],
  ];

  return (
    <div className="min-h-[100dvh] bg-paper-100">
      {/* TOP BAR */}
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-7 lg:px-8">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <ShopMark shop={shop} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-xl font-semibold tracking-[-0.02em] text-ink sm:text-[28px]">
                  {shop.name}
                </h1>
                <span className="pill pill-neutral">
                  {dataSource === "review_logs" && !isConnected
                    ? "Review Activity Report"
                    : "Google Review Report"}
                </span>
              </div>
              <p className="mt-1 truncate text-sm text-ink-500">
                {shop.location} · {timeZoneName}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              {isConnected ? (
                <span className="pill pill-ok">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Google Connected
                </span>
              ) : googleIntegrationAvailable ? (
                <span className="pill pill-warn">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Not Connected
                </span>
              ) : (
                <span className="pill pill-ok">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Reviewzy Tracking Active
                </span>
              )}

              {shop.googleReviewUrl && (
                <a
                  href={shop.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <GoogleG className="h-3.5 w-3.5" />
                  <span>Google Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-ink-500" />
                </a>
              )}

              {isConnected && googleIntegrationAvailable && (
                <button
                  onClick={handleSyncNow}
                  disabled={syncing}
                  className="btn btn-secondary btn-sm"
                  title="Fetch latest posted reviews from Google Business Profile"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                  <span>{syncing ? "Syncing..." : "Sync Now"}</span>
                </button>
              )}
            </div>

            {isConnected && shop.googleLastSyncedAt && (
              <p className="text-xs text-ink-500">
                Last synced:{" "}
                <span className="font-medium text-ink-700">
                  {formatInTimezone(shop.googleLastSyncedAt, timeZoneName)}
                </span>
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* JUST CONNECTED */}
        {justConnected && (
          <div className="mb-6 flex animate-rise items-center gap-3 rounded-2xl border border-ok-line bg-ok-bg p-4 text-sm text-ok-fg">
            <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
            <span>Google Business Profile connected. Your reviews are ready below.</span>
          </div>
        )}

        {/* STATE 1: NOT CONNECTED (shown ONLY when Google Business OAuth/sync is actually configured) */}
        {!isConnected && googleIntegrationAvailable && (
          <section className="card mb-8 animate-rise px-6 py-10 text-center sm:px-12 sm:py-14">
            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-white shadow-card">
              <GoogleG className="h-7 w-7" />
            </div>
            <h2 className="mb-2 font-display text-xl font-semibold tracking-[-0.01em] text-ink sm:text-2xl">
              Connect Google Business Profile
            </h2>
            <p className="mx-auto mb-7 max-w-lg text-sm leading-relaxed text-ink-500">
              Connect your Google account to view real Google review counts, average rating trends, and posted customer reviews.
            </p>
            <button
              onClick={handleConnectGoogle}
              disabled={connecting}
              className="btn btn-primary btn-md"
            >
              <span>{connecting ? "Connecting to Google..." : "Connect Google"}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <p className="mx-auto mt-10 flex max-w-md items-center justify-center gap-1.5 border-t border-line pt-6 text-xs text-ink-500">
              <Lock className="h-3.5 w-3.5 flex-shrink-0" />
              <span>
                Scoped to <strong className="font-semibold text-ink-700">{shop.name}</strong> only.
              </span>
            </p>
          </section>
        )}

        {/* STATE 2: FIRST SYNC RUNNING */}
        {isConnected && isFirstSyncRunning && (
          <section className="card mb-8 animate-rise px-6 py-12 text-center">
            <div className="mx-auto mb-5 h-9 w-9 animate-spin rounded-full border-2 border-line border-t-gold" />
            <h2 className="mb-1.5 font-display text-lg font-semibold text-ink">
              First Google Review Sync in Progress
            </h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-500">
              Connecting to your Google Business Profile and retrieving posted reviews.
            </p>
          </section>
        )}

        {/* SYNC FAILED */}
        {isConnected && isSyncFailed && (
          <div className="mb-6 flex animate-rise flex-col items-start justify-between gap-4 rounded-2xl border border-bad-line bg-bad-bg p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-bad-fg" />
              <div>
                <h3 className="font-sans text-sm font-semibold text-bad-fg">Google Sync Failed</h3>
                <p className="mt-0.5 text-sm text-ink-700">
                  {syncError || shop.googleLastError || "Unable to sync with Google Business Profile."}
                </p>
                <p className="mt-1 text-xs text-ink-500">
                  Last successful sync:{" "}
                  {shop.googleLastSyncedAt
                    ? formatInTimezone(shop.googleLastSyncedAt, timeZoneName)
                    : "Never"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button onClick={handleSyncNow} disabled={syncing} className="btn btn-secondary btn-sm">
                {syncing ? "Retrying..." : "Retry Sync"}
              </button>
              {connectUrl && (
                <a href={connectUrl} className="btn btn-secondary btn-sm">
                  Reconnect Google
                </a>
              )}
            </div>
          </div>
        )}

        {/* METRICS & REVIEWS */}
        {showActivityReport && !isFirstSyncRunning && (
          <>
            {/* PERIOD COMPARISON */}
            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {periodCards.map((c, i) => (
                <div
                  key={c.key}
                  className="card animate-rise p-5"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-ink-700">{c.title}</span>
                    <span className="text-right text-[11px] text-ink-500">{c.window}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="tabular font-display text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink">
                      {c.data.currentCount}
                    </span>
                    <span className="tabular text-sm text-ink-500">
                      vs {c.data.previousCount} {c.prevLabel}
                    </span>
                  </div>
                  <div className="mt-4 text-[13px] font-medium">
                    {c.data.diff > 0 ? (
                      <span className="tabular inline-flex items-center gap-1 text-ok-fg">
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                        +{c.data.diff} ({c.data.percentageChange}%)
                      </span>
                    ) : c.data.diff < 0 ? (
                      <span className="tabular inline-flex items-center gap-1 text-bad-fg">
                        <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                        {c.data.diff} ({c.data.percentageChange}%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-ink-500">
                        <Minus className="h-3.5 w-3.5" />
                        {c.equalLabel}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* AVERAGE RATING */}
            <section className="card mb-8 animate-rise p-5 [animation-delay:150ms] sm:p-6">
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div>
                  <span className="mb-2 block text-sm font-medium text-ink-700">
                    {dataSource === "review_logs" ? "Average Customer Draft Rating" : "Google Average Rating"}
                  </span>
                  <div className="flex items-center gap-4">
                    <span className="tabular font-display text-5xl font-semibold leading-none tracking-[-0.03em] text-ink">
                      {metrics.ratingMetrics.averageRating > 0
                        ? metrics.ratingMetrics.averageRating.toFixed(1)
                        : "0.0"}
                    </span>
                    <div>
                      <Stars value={Math.round(metrics.ratingMetrics.averageRating)} className="h-4 w-4" />
                      <p className="mt-1 text-xs text-ink-500">
                        Based on {metrics.ratingMetrics.totalCount}{" "}
                        {dataSource === "review_logs"
                          ? metrics.ratingMetrics.totalCount === 1
                            ? "customer draft"
                            : "customer drafts"
                          : metrics.ratingMetrics.totalCount === 1
                          ? "Google review"
                          : "Google reviews"}{" "}
                        in selected period
                      </p>
                    </div>
                  </div>
                </div>

                {metrics.ratingMetrics.previousAverageRating !== null && (
                  <div className="panel px-4 py-3">
                    <span className="block text-xs text-ink-500">Rating Trend</span>
                    <div className="mt-0.5 text-sm font-medium">
                      {metrics.ratingMetrics.ratingDiff !== null && metrics.ratingMetrics.ratingDiff > 0 ? (
                        <span className="tabular text-ok-fg">
                          +{metrics.ratingMetrics.ratingDiff.toFixed(1)} <Star className="-mt-0.5 inline h-3 w-3 fill-current" strokeWidth={1.5} /> vs prior period
                        </span>
                      ) : metrics.ratingMetrics.ratingDiff !== null && metrics.ratingMetrics.ratingDiff < 0 ? (
                        <span className="tabular text-bad-fg">
                          {metrics.ratingMetrics.ratingDiff.toFixed(1)} <Star className="-mt-0.5 inline h-3 w-3 fill-current" strokeWidth={1.5} /> vs prior period
                        </span>
                      ) : (
                        <span className="text-ink-600">Stable vs prior period</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Star breakdown */}
              <div className="mt-6 space-y-2.5 border-t border-line pt-5">
                {[5, 4, 3, 2, 1].map((s) => {
                  const count = metrics.ratingMetrics.starCounts[s] || 0;
                  const pct =
                    metrics.ratingMetrics.totalCount > 0
                      ? Math.round((count / metrics.ratingMetrics.totalCount) * 100)
                      : 0;
                  return (
                    <div key={s} className="flex items-center gap-3 text-sm">
                      <span className="tabular flex w-8 items-center gap-1 font-medium text-ink-700">
                        {s}
                        <Star className="h-3 w-3 fill-gold text-gold" strokeWidth={1.5} />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-200">
                        <div
                          className="h-full rounded-full bg-gold transition-[width] duration-200 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="tabular w-8 text-right font-medium text-ink">{count}</span>
                      <span className="tabular w-10 text-right text-xs text-ink-500">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* REVIEWS: FILTERS + LIST */}
            <section className="card mb-10 animate-rise overflow-hidden [animation-delay:200ms]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                  <span>{dataSource === "review_logs" ? "Customer Review Drafts" : "Google Reviews"}</span>
                  <span className="pill pill-neutral tabular">{metrics.filteredReviews.length}</span>
                </h3>
                <span className="text-xs text-ink-500">Showing newest first</span>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper-50 px-4 py-3.5 sm:px-6">
                <div className="w-full overflow-x-auto sm:w-auto">
                  <div className="segmented w-max" role="group" aria-label="Date range">
                    {dateTabs.map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={dateFilter === value}
                        onClick={() => setDateFilter(value)}
                        className={`segment whitespace-nowrap ${dateFilter === value ? "segment-active" : ""}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-ink-500">
                  <span>Rating:</span>
                  <select
                    value={starFilter}
                    onChange={(e) => setStarFilter(e.target.value as StarRatingFilter)}
                    className="input h-10 w-auto cursor-pointer pr-8 font-medium"
                  >
                    <option value="all">All Stars</option>
                    <option value="5">5 Stars only</option>
                    <option value="4">4 Stars only</option>
                    <option value="3">3 Stars only</option>
                    <option value="2">2 Stars only</option>
                    <option value="1">1 Star only</option>
                  </select>
                </label>

                {dateFilter === "custom" && (
                  <div className="flex w-full animate-fade flex-wrap items-center gap-2 text-sm">
                    <span className="text-ink-500">From:</span>
                    <input
                      type="date"
                      aria-label="Start date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="input h-10 w-auto"
                    />
                    <span className="text-ink-500">To:</span>
                    <input
                      type="date"
                      aria-label="End date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="input h-10 w-auto"
                    />
                  </div>
                )}
              </div>

              {/* List */}
              {metrics.filteredReviews.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-paper-100">
                    <Star className="h-5 w-5 text-ink-500" strokeWidth={1.5} />
                  </div>
                  <p className="mb-1 text-sm font-medium text-ink">0 reviews in this period</p>
                  <p className="text-sm text-ink-500">
                    No {dataSource === "review_logs" ? "customer drafts" : "Google reviews"} were recorded during the selected timeframe.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {metrics.filteredReviews.map((r) => (
                    <li
                      key={r.id || r.googleReviewId}
                      className="px-5 py-5 transition-colors duration-200 hover:bg-paper-50 sm:px-6"
                    >
                      <div className="mb-2.5 flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {r.authorPhotoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={r.authorPhotoUrl}
                              alt={r.authorName}
                              className="h-9 w-9 rounded-full border border-line object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-paper-200 text-sm font-semibold text-ink-700">
                              {r.authorName.charAt(0).toUpperCase() || "G"}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-semibold text-ink">{r.authorName}</h4>
                            <span className="text-xs text-ink-500">
                              {formatInTimezone(r.postedAt, timeZoneName)}
                            </span>
                          </div>
                        </div>
                        <Stars value={r.stars} className="h-3.5 w-3.5" />
                      </div>
                      <p className="max-w-[70ch] whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
                        {r.text || (
                          <span className="italic text-ink-500">(No written comment provided with rating)</span>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {/* FOOTER */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-line pb-2 pt-6 text-xs text-ink-500 sm:flex-row">
          <p className="text-center sm:text-left">Powered by Reviewzy</p>
          <DesignedBySG />
        </footer>
      </main>
    </div>
  );
}
