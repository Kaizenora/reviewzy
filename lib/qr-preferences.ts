export type QrCardMode = "classic" | "dark" | "light";
export type LuxuryCardTheme = "dark" | "light";

const QR_PREFS_KEY = "reviewzy_qr_card_prefs";

/**
 * Legacy shops keep their original QR stand by default unless the admin
 * explicitly picks the new Dark or Light gold-frame card for that shop.
 */
export const LEGACY_CLASSIC_SLUGS = new Set([
  "chandukaka-jewels",
  "xyz",
  "cafe-mokka",
  "urban-salon",
  "apex-dental",
  "sharma-sweets",
]);

export function getDefaultQrCardMode(slug: string): QrCardMode {
  return LEGACY_CLASSIC_SLUGS.has(slug.trim().toLowerCase()) ? "classic" : "dark";
}

export function getSavedQrCardMode(slug: string): QrCardMode {
  const key = slug.trim().toLowerCase();
  if (typeof window === "undefined") return getDefaultQrCardMode(key);
  try {
    const raw = localStorage.getItem(QR_PREFS_KEY);
    if (!raw) return getDefaultQrCardMode(key);
    const parsed = JSON.parse(raw) as Record<string, QrCardMode>;
    const val = parsed[key];
    if (val === "classic" || val === "dark" || val === "light") {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultQrCardMode(key);
}

export function saveQrCardMode(slug: string, mode: QrCardMode): void {
  if (typeof window === "undefined") return;
  const key = slug.trim().toLowerCase();
  try {
    const raw = localStorage.getItem(QR_PREFS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, QrCardMode>) : {};
    parsed[key] = mode;
    localStorage.setItem(QR_PREFS_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}
