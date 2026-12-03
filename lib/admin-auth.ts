import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "reviewzy_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSession {
  username: string;
  displayName: string;
  issuedAt: number;
  expiresAt: number;
}

function getAdminConfig() {
  const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const email = (process.env.ADMIN_EMAIL || "sidharthgadhave04@gmail.com").trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || "").trim();
  const secret = (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "reviewzy-local-dev-secret-change-in-prod"
  ).trim();

  return { username, email, password, secret };
}

export function isAdminAuthConfigured(): boolean {
  return getAdminConfig().password.length > 0;
}

export function verifyAdminCredentials(identifier: string, passwordInput: string): {
  valid: boolean;
  admin?: { username: string; displayName: string };
  error?: string;
} {
  const cfg = getAdminConfig();
  if (!cfg.password) {
    return {
      valid: false,
      error: "ADMIN_PASSWORD is not configured on the server.",
    };
  }

  const normalizedId = (identifier || "").trim().toLowerCase();
  const idMatches =
    normalizedId === cfg.username || normalizedId === cfg.email;

  const providedBuf = Buffer.from(passwordInput || "", "utf8");
  const expectedBuf = Buffer.from(cfg.password, "utf8");
  const pwMatches =
    providedBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(providedBuf, expectedBuf);

  if (!idMatches || !pwMatches) {
    return { valid: false, error: "Invalid administrator credentials." };
  }

  return {
    valid: true,
    admin: {
      username: normalizedId === cfg.email ? cfg.email : cfg.username,
      displayName: process.env.ADMIN_DISPLAY_NAME || "Sidharth Gadhave (Admin)",
    },
  };
}

function signPayload(payloadBase64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadBase64)
    .digest("base64url");
}

export function createAdminSessionToken(admin: {
  username: string;
  displayName: string;
}): string {
  const { secret } = getAdminConfig();
  const now = Math.floor(Date.now() / 1000);
  const session: AdminSession = {
    username: admin.username,
    displayName: admin.displayName,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_SECONDS,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const signature = signPayload(payloadBase64, secret);
  return `${payloadBase64}.${signature}`;
}

export function verifyAdminSessionToken(token?: string | null): AdminSession | null {
  if (!token || !token.includes(".")) return null;
  const [payloadBase64, signature] = token.split(".");
  if (!payloadBase64 || !signature) return null;

  const { secret } = getAdminConfig();
  const expectedSig = signPayload(payloadBase64, secret);

  try {
    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payloadBase64, "base64url").toString("utf8")
    ) as AdminSession;

    if (!decoded.expiresAt || decoded.expiresAt < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export function getAdminSessionFromCookies(): AdminSession | null {
  try {
    const cookieStore = cookies();
    const raw = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(raw);
  } catch {
    return null;
  }
}

export function getAdminSessionFromRequest(req: NextRequest): AdminSession | null {
  const raw = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(raw);
}
