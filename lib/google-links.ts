import { Shop } from "@/types/shop";

export type GoogleLinkValidationResult = {
  valid: boolean;
  normalizedUrl?: string;
  placeId?: string;
  format?: "writereview" | "gpage" | "placeid";
  error?: string;
};

const BARE_PLACE_ID_RE = /^(ChIJ[A-Za-z0-9_-]{15,}|Gh[A-Za-z0-9_-]{15,}|Ei[A-Za-z0-9_-]{15,})$/;
const WRITE_REVIEW_URL_RE = /^https?:\/\/search\.google\.com\/local\/writereview\/?\?(.+)$/i;
const G_PAGE_REVIEW_URL_RE = /^https?:\/\/g\.page\/r\/([A-Za-z0-9_-]{5,})\/review\/?(\?.*)?$/i;

/**
 * Validates and normalizes an admin-supplied Google Place ID or direct review link.
 * Only accepts:
 *  - A Google Place ID (e.g. ChIJ...)
 *  - https://search.google.com/local/writereview?placeid=<PLACE_ID>
 *  - https://g.page/r/<CODE>/review
 * Rejects plain Google Maps, Google Business Profile, and maps.app.goo.gl short links.
 */
export function validateGoogleReviewInput(rawInput: string): GoogleLinkValidationResult {
  const input = (rawInput || "").trim();
  if (!input) {
    return {
      valid: false,
      error:
        "Please enter a Place ID (ChIJ...) or a direct Google review URL (search.google.com/local/writereview?placeid=... or g.page/r/.../review).",
    };
  }

  // 1. Bare Place ID
  if (BARE_PLACE_ID_RE.test(input)) {
    return {
      valid: true,
      placeId: input,
      normalizedUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(input)}`,
      format: "placeid",
    };
  }

  // 2. search.google.com/local/writereview?placeid=...
  const writeMatch = input.match(WRITE_REVIEW_URL_RE);
  if (writeMatch) {
    try {
      const url = new URL(input);
      const placeId = (url.searchParams.get("placeid") || "").trim();
      if (!placeId || placeId.length < 10 || !/^[A-Za-z0-9_-]+$/.test(placeId)) {
        return {
          valid: false,
          error: "The writereview URL must include a valid ?placeid=<PLACE_ID> parameter.",
        };
      }
      return {
        valid: true,
        placeId,
        normalizedUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
        format: "writereview",
      };
    } catch {
      return {
        valid: false,
        error: "Invalid writereview URL format.",
      };
    }
  }

  // 3. g.page/r/<CODE>/review
  const gPageMatch = input.match(G_PAGE_REVIEW_URL_RE);
  if (gPageMatch && gPageMatch[1]) {
    const code = gPageMatch[1];
    return {
      valid: true,
      normalizedUrl: `https://g.page/r/${code}/review`,
      format: "gpage",
    };
  }

  // Specific helpful rejection messages for disallowed formats
  const lower = input.toLowerCase();
  if (lower.includes("maps.app.goo.gl") || lower.includes("goo.gl/maps")) {
    return {
      valid: false,
      error:
        "Shortened maps.app.goo.gl links open the Maps overview instead of the review dialog. Enter a Place ID (ChIJ...), https://search.google.com/local/writereview?placeid=..., or https://g.page/r/<CODE>/review.",
    };
  }

  if (lower.includes("google.com/maps") || lower.includes("business.google.com")) {
    return {
      valid: false,
      error:
        "Plain Google Maps or Business Profile links are not allowed. Use https://search.google.com/local/writereview?placeid=<PLACE_ID>, https://g.page/r/<CODE>/review, or paste the Place ID (ChIJ...).",
    };
  }

  return {
    valid: false,
    error:
      "Must be a Place ID (ChIJ...), https://search.google.com/local/writereview?placeid=<PLACE_ID>, or https://g.page/r/<CODE>/review.",
  };
}

/**
 * Checks whether a stored URL is already one of the two direct review dialog formats.
 */
export function isDirectGoogleReviewUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return WRITE_REVIEW_URL_RE.test(trimmed) || G_PAGE_REVIEW_URL_RE.test(trimmed);
}

/**
 * Extracts a Google Place ID from a Place ID string or URL if present.
 */
export function extractPlaceId(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (BARE_PLACE_ID_RE.test(trimmed)) return trimmed;

  const queryMatch = trimmed.match(/[?&](?:placeid|place_id)=([A-Za-z0-9_-]{15,})/i);
  if (queryMatch?.[1]) return queryMatch[1];

  const mapsDataMatch = trimmed.match(/!1s(ChIJ[A-Za-z0-9_-]{15,})/);
  if (mapsDataMatch?.[1]) return mapsDataMatch[1];

  return null;
}

/**
 * Builds the customer destination URL when "Copy & open Google" is tapped.
 * - Uses shop.placeId if present -> https://search.google.com/local/writereview?placeid=<PLACE_ID>
 * - Else uses g.page/r/<CODE>/review or search.google.com/local/writereview?placeid=... if stored
 * - Else extracts Place ID from stored URL if embedded
 * - Else (for an existing live shop without a Place ID yet) keeps its stored googleReviewUrl untouched
 */
export function resolveGoogleReviewDestination(
  shop: Pick<Shop, "slug" | "name" | "location" | "googleReviewUrl" | "placeId">
): string {
  const explicitPlaceId = shop.placeId?.trim();
  if (explicitPlaceId && /^[A-Za-z0-9_-]{10,}$/.test(explicitPlaceId)) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(explicitPlaceId)}`;
  }

  const storedUrl = shop.googleReviewUrl?.trim() || "";
  if (isDirectGoogleReviewUrl(storedUrl)) {
    const parsed = validateGoogleReviewInput(storedUrl);
    if (parsed.valid && parsed.normalizedUrl) {
      return parsed.normalizedUrl;
    }
    return storedUrl;
  }

  const embeddedPlaceId = extractPlaceId(storedUrl);
  if (embeddedPlaceId) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(embeddedPlaceId)}`;
  }

  // Legacy shop (such as an existing live shop without a Place ID yet):
  // keep its current stored URL behaviour until a Place ID or direct review link is added.
  if (storedUrl) {
    return storedUrl;
  }

  return "";
}
