import { GoogleReview, AccessAuditLog } from "@/types/shop";

export interface ServerBusinessRecord {
  googleConnected?: boolean;
  googleAccountId?: string;
  googleLocationId?: string;
  googleAccessToken?: string;
  googleRefreshToken?: string;
  googleTokenExpiry?: string;
  reportToken?: string;
  timezone?: string;
  googleLastSyncedAt?: string;
  googleLastError?: string | null;
  googleSyncStatus?: "idle" | "syncing" | "failed" | "success";
  placeId?: string;
  accessEnabled?: boolean;
  accessUpdatedBy?: string | null;
  accessUpdatedAt?: string | null;
}

interface ServerStoreData {
  connections: Record<string, ServerBusinessRecord>;
  reviews: Record<string, GoogleReview[]>;
  auditLogs: Record<string, AccessAuditLog[]>;
}

function getNodeModules() {
  if (typeof window !== "undefined") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const req = eval("require");
    const fs = req("fs");
    const path = req("path");
    const os = req("os");

    // In Vercel serverless, process.cwd() (/var/task) is read-only.
    // Prefer .data locally when writable, otherwise fall back to os.tmpdir().
    const isVercel = Boolean(process.env.VERCEL);
    const dataDir = isVercel
      ? path.join(os.tmpdir(), "reviewzy-data")
      : path.join(process.cwd(), ".data");
    const storeFile = path.join(dataDir, "reports-data.json");
    return { fs, path, dataDir, storeFile };
  } catch {
    return null;
  }
}

function ensureStore(): ServerStoreData {
  const nm = getNodeModules();
  if (!nm) return { connections: {}, reviews: {}, auditLogs: {} };
  try {
    if (!nm.fs.existsSync(nm.dataDir)) {
      nm.fs.mkdirSync(nm.dataDir, { recursive: true });
    }
    if (nm.fs.existsSync(nm.storeFile)) {
      const raw = nm.fs.readFileSync(nm.storeFile, "utf-8");
      const parsed = JSON.parse(raw);
      return {
        connections: parsed.connections || {},
        reviews: parsed.reviews || {},
        auditLogs: parsed.auditLogs || {},
      };
    }
  } catch (err) {
    console.error("Error reading server store:", err);
  }

  return { connections: {}, reviews: {}, auditLogs: {} };
}

function saveStore(data: ServerStoreData) {
  const nm = getNodeModules();
  if (!nm) return;
  try {
    if (!nm.fs.existsSync(nm.dataDir)) {
      nm.fs.mkdirSync(nm.dataDir, { recursive: true });
    }
    nm.fs.writeFileSync(nm.storeFile, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing server store:", err);
  }
}

export function getServerBusinessData(slug: string): ServerBusinessRecord | null {
  const store = ensureStore();
  return store.connections[slug.toLowerCase()] || null;
}

export function saveServerBusinessData(
  slug: string,
  updates: Partial<ServerBusinessRecord>
) {
  const store = ensureStore();
  const key = slug.toLowerCase();
  store.connections[key] = {
    ...(store.connections[key] || {}),
    ...updates,
  };
  saveStore(store);
}

export function getServerGoogleReviews(slug: string): GoogleReview[] {
  const store = ensureStore();
  return store.reviews[slug.toLowerCase()] || [];
}

export function saveServerGoogleReviews(slug: string, reviews: GoogleReview[]) {
  const store = ensureStore();
  const key = slug.toLowerCase();
  const existing = store.reviews[key] || [];

  const map = new Map<string, GoogleReview>();
  existing.forEach((r) => map.set(r.googleReviewId, r));
  reviews.forEach((r) => map.set(r.googleReviewId, r));

  const merged = Array.from(map.values()).sort(
    (a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
  );

  store.reviews[key] = merged;
  saveStore(store);
}

export function getServerAccessAuditLogs(slug: string): AccessAuditLog[] {
  const store = ensureStore();
  return store.auditLogs[slug.toLowerCase()] || [];
}

export function appendServerAccessAuditLog(slug: string, entry: AccessAuditLog) {
  const store = ensureStore();
  const key = slug.toLowerCase();
  const existing = store.auditLogs[key] || [];
  store.auditLogs[key] = [entry, ...existing].slice(0, 100);
  saveStore(store);
}
