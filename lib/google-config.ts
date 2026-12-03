/**
 * Configuration and helpers for Google Business Profile API & OAuth
 */

export function isGoogleSyncEnabled(): boolean {
  return process.env.GOOGLE_BUSINESS_API_ENABLED === "true";
}

export function getGoogleOAuthCredentials(origin?: string) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  const configuredRedirect = (process.env.GOOGLE_REDIRECT_URI || "").trim();

  const redirectUri =
    configuredRedirect ||
    (origin
      ? `${origin.replace(/\/$/, "")}/api/google/callback`
      : "https://reviewzy.vercel.app/api/google/callback");

  const missing: string[] = [];
  if (!clientId) missing.push("GOOGLE_CLIENT_ID");
  if (!clientSecret) missing.push("GOOGLE_CLIENT_SECRET");

  return {
    clientId,
    clientSecret,
    redirectUri,
    isConfigured: missing.length === 0,
    missing,
  };
}

export function buildGoogleAuthUrl(
  slug: string,
  token: string,
  origin?: string
): {
  ok: boolean;
  authUrl?: string;
  redirectUri: string;
  error?: string;
  missing?: string[];
} {
  const { clientId, redirectUri, isConfigured, missing } =
    getGoogleOAuthCredentials(origin);

  if (!isConfigured) {
    return {
      ok: false,
      redirectUri,
      missing,
      error: `Google OAuth is not configured on this server (missing ${missing.join(", ")}). Add these environment variables in Vercel / .env.local and register ${redirectUri} as an Authorized Redirect URI in Google Cloud Console.`,
    };
  }

  const statePayload = Buffer.from(
    JSON.stringify({ slug, token, redirectUri, ts: Date.now() }),
    "utf8"
  ).toString("base64url");

  const scope = "https://www.googleapis.com/auth/business.manage";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: statePayload,
  });

  return {
    ok: true,
    redirectUri,
    authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  };
}
