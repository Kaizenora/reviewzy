import { Shop, GoogleReview } from "@/types/shop";
import { isGoogleSyncEnabled, getGoogleOAuthCredentials } from "./google-config";
import {
  getShopBySlug,
  updateBusinessGoogleSync,
  saveGoogleReviews,
  getGoogleReviews,
} from "./supabase";
import { scrapePublicGoogleReviews } from "./google-scraper";

function parseGoogleStarRating(starRating: string | number): number {
  if (typeof starRating === "number") return Math.min(5, Math.max(1, starRating));
  switch (starRating?.toUpperCase()) {
    case "FIVE":
      return 5;
    case "FOUR":
      return 4;
    case "THREE":
      return 3;
    case "TWO":
      return 2;
    case "ONE":
      return 1;
    default:
      return 5;
  }
}

/**
 * Refresh Google OAuth access token if expired
 */
async function refreshGoogleAccessToken(shop: Shop): Promise<string | null> {
  if (!shop.googleRefreshToken) return shop.googleAccessToken || null;

  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  if (!clientId || !clientSecret) return shop.googleAccessToken || null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: shop.googleRefreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("Token refresh error from Google:", errText);
      return null;
    }

    const data = await res.json();
    const newAccessToken = data.access_token;
    const expiresIn = Number(data.expires_in || 3600);
    const newExpiry = new Date(Date.now() + expiresIn * 1000).toISOString();

    await updateBusinessGoogleSync(shop.slug, {
      googleAccessToken: newAccessToken,
      googleTokenExpiry: newExpiry,
    });

    return newAccessToken;
  } catch (err) {
    console.error("Failed to refresh Google token:", err);
    return null;
  }
}

/**
 * Discover Google Business Profile Account & Location IDs for an authenticated user
 */
export async function discoverGoogleBusinessLocation(
  accessToken: string,
  shop: Pick<Shop, "name" | "placeId">
): Promise<{ accountId?: string; locationId?: string; error?: string }> {
  try {
    const accountsRes = await fetch(
      "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!accountsRes.ok) {
      const errBody = await accountsRes.text();
      return {
        error: `Google Account Management API returned ${accountsRes.status}: ${errBody}`,
      };
    }

    const accountsData = await accountsRes.json();
    const accounts: Array<{ name?: string; accountName?: string }> =
      accountsData.accounts || [];

    if (accounts.length === 0) {
      return { error: "No Google Business Profile accounts found for this Google login." };
    }

    let fallbackAccount: string | undefined;
    let fallbackLocation: string | undefined;

    for (const acc of accounts) {
      if (!acc.name) continue;
      const locRes = await fetch(
        `https://mybusinessbusinessinformation.googleapis.com/v1/${acc.name}/locations?readMask=name,title,metadata`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (!locRes.ok) continue;
      const locData = await locRes.json();
      const locations: Array<{
        name?: string;
        title?: string;
        metadata?: { placeId?: string };
      }> = locData.locations || [];

      for (const loc of locations) {
        if (!loc.name) continue;
        if (!fallbackAccount) {
          fallbackAccount = acc.name;
          fallbackLocation = loc.name;
        }
        // Match by exact Google Place ID if available
        if (shop.placeId && loc.metadata?.placeId === shop.placeId) {
          return { accountId: acc.name, locationId: loc.name };
        }
        // Match by business title
        if (
          loc.title &&
          loc.title.toLowerCase().includes(shop.name.toLowerCase().slice(0, 8))
        ) {
          return { accountId: acc.name, locationId: loc.name };
        }
      }
    }

    if (fallbackAccount && fallbackLocation) {
      return { accountId: fallbackAccount, locationId: fallbackLocation };
    }

    return {
      error: "Connected Google account does not manage any verified Business Profile locations.",
    };
  } catch (err: any) {
    return { error: err?.message || "Failed to query Google Business locations." };
  }
}

export interface SyncResult {
  success: boolean;
  syncedCount: number;
  lastSyncedAt?: string;
  error?: string;
  isApiFlagEnabled: boolean;
}

/**
 * Sync Google reviews for a specific business
 */
export async function syncBusinessGoogleReviews(slug: string): Promise<SyncResult> {
  const shop = await getShopBySlug(slug);
  if (!shop) {
    return {
      success: false,
      syncedCount: 0,
      error: `Business '${slug}' not found.`,
      isApiFlagEnabled: isGoogleSyncEnabled(),
    };
  }

  if (!shop.googleConnected) {
    return {
      success: false,
      syncedCount: 0,
      error: "Google Business Profile is not connected for this business.",
      isApiFlagEnabled: isGoogleSyncEnabled(),
    };
  }

  await updateBusinessGoogleSync(slug, {
    googleSyncStatus: "syncing",
    googleLastError: null,
  });

  const apiEnabled = isGoogleSyncEnabled();
  let oauthSyncError: string | null = null;

  // 1. Try live Google Business Profile API whenever OAuth token is present (unless explicitly disabled)
  if (shop.googleAccessToken && process.env.GOOGLE_BUSINESS_API_ENABLED !== "false") {
    try {
      let accessToken = shop.googleAccessToken;

      if (
        shop.googleTokenExpiry &&
        new Date(shop.googleTokenExpiry).getTime() <= Date.now() + 60000
      ) {
        accessToken = (await refreshGoogleAccessToken(shop)) || accessToken;
      }

      if (!accessToken) {
        throw new Error("Google access token expired. Please reconnect Google.");
      }

      let accountId = shop.googleAccountId;
      let locationId = shop.googleLocationId;

      if (!accountId || !locationId) {
        const discovered = await discoverGoogleBusinessLocation(accessToken, shop);
        if (discovered.accountId && discovered.locationId) {
          accountId = discovered.accountId;
          locationId = discovered.locationId;
          await updateBusinessGoogleSync(slug, {
            googleAccountId: accountId,
            googleLocationId: locationId,
          });
        } else if (discovered.error) {
          throw new Error(discovered.error);
        }
      }

      if (!accountId || !locationId) {
        throw new Error("Could not resolve Google Business location ID.");
      }

      // Normalize resource path: v4 expects accounts/{accountId}/locations/{locationId}/reviews
      const normalizedLocation = locationId.startsWith("accounts/")
        ? locationId
        : `${accountId}/${locationId}`;

      const collected: GoogleReview[] = [];
      let pageToken: string | undefined;

      do {
        const url = new URL(
          `https://mybusiness.googleapis.com/v4/${normalizedLocation}/reviews`
        );
        url.searchParams.set("pageSize", "50");
        if (pageToken) url.searchParams.set("pageToken", pageToken);

        const res = await fetch(url.toString(), {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) {
          const errBody = await res.text();
          throw new Error(`Google Reviews API returned ${res.status}: ${errBody}`);
        }

        const data = await res.json();
        const rawReviews = (data.reviews as Array<Record<string, any>>) || [];

        for (const r of rawReviews) {
          collected.push({
            id: `rev_${r.reviewId || Date.now()}`,
            businessId: shop.id,
            businessSlug: shop.slug,
            googleReviewId: String(r.reviewId || `${Date.now()}_${Math.random()}`),
            stars: parseGoogleStarRating(r.starRating),
            text: String(r.comment || ""),
            authorName: String(r.reviewer?.displayName || "Google User"),
            authorPhotoUrl: r.reviewer?.profilePhotoUrl
              ? String(r.reviewer.profilePhotoUrl)
              : undefined,
            postedAt: String(r.createTime || new Date().toISOString()),
            createdAt: new Date().toISOString(),
          });
        }

        pageToken = data.nextPageToken;
      } while (pageToken && collected.length < 500);

      if (collected.length > 0) {
        await saveGoogleReviews(collected);
      }

      const syncedAt = new Date().toISOString();
      await updateBusinessGoogleSync(slug, {
        googleLastSyncedAt: syncedAt,
        googleSyncStatus: "success",
        googleLastError: null,
      });

      return {
        success: true,
        syncedCount: collected.length,
        lastSyncedAt: syncedAt,
        isApiFlagEnabled: true,
      };
    } catch (err: any) {
      oauthSyncError = err?.message || "Failed to fetch reviews from Google Business API.";
      console.warn("Google Business API sync notice for", slug, oauthSyncError);
    }
  }

  // 2. Fallback to public Google Maps Scraper (Outscraper / SerpApi) if configured
  const scraperKey = process.env.OUTSCRAPER_API_KEY || process.env.SERPAPI_API_KEY;
  if (scraperKey) {
    const scraperRes = await scrapePublicGoogleReviews(shop);
    if (scraperRes.success && scraperRes.reviews.length > 0) {
      await saveGoogleReviews(scraperRes.reviews);
      const syncedAt = new Date().toISOString();
      await updateBusinessGoogleSync(slug, {
        googleLastSyncedAt: syncedAt,
        googleSyncStatus: "success",
        googleLastError: null,
      });
      return {
        success: true,
        syncedCount: scraperRes.reviews.length,
        lastSyncedAt: syncedAt,
        isApiFlagEnabled: apiEnabled,
      };
    } else if (scraperRes.error) {
      oauthSyncError = oauthSyncError || scraperRes.error;
    }
  }

  // 3. Surface real error clearly if live OAuth sync failed and no fallback succeeded
  if (oauthSyncError) {
    await updateBusinessGoogleSync(slug, {
      googleSyncStatus: "failed",
      googleLastError: oauthSyncError,
    });
    return {
      success: false,
      syncedCount: 0,
      error: oauthSyncError,
      isApiFlagEnabled: apiEnabled,
    };
  }

  const existingReviews = await getGoogleReviews(slug);
  const syncedAt = new Date().toISOString();
  await updateBusinessGoogleSync(slug, {
    googleLastSyncedAt: syncedAt,
    googleSyncStatus: "success",
    googleLastError: null,
  });

  return {
    success: true,
    syncedCount: existingReviews.length,
    lastSyncedAt: syncedAt,
    isApiFlagEnabled: apiEnabled,
  };
}
