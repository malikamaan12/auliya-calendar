import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import {
  BackendError,
  createInitialBackendSnapshot,
  resolveSessionUser,
} from "./backend-core";
import { BackendDatabaseSnapshot, UserAccount } from "./backend-types";

const DB_DIR = process.env.BACKEND_DB_DIR || path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "auliya-backend-db.json");
export const SESSION_COOKIE_NAME = "auliya_session";

let memoryCache: BackendDatabaseSnapshot | null = null;
let writeLock: Promise<void> = Promise.resolve();

// Sliding-window in-memory rate limiter for sensitive endpoints (auth, quiz verify)
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  req: Request,
  bucketPrefix: string,
  maxRequests: number,
  windowMs: number
): void {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const key = `${bucketPrefix}:${ip}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);
  if (recent.length >= maxRequests) {
    throw new BackendError("Too many requests. Please wait a few minutes and try again.", 429);
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (v.length === 0 || v[v.length - 1] <= cutoff) rateBuckets.delete(k);
    }
  }
}

export async function loadServerDatabase(): Promise<BackendDatabaseSnapshot> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as BackendDatabaseSnapshot;
    if (parsed && parsed.schemaVersion >= 2 && Array.isArray(parsed.users)) {
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // Initialize fresh database on first boot
  }
  const initial = await createInitialBackendSnapshot();
  memoryCache = initial;
  await persistServerDatabase(initial);
  return initial;
}

export async function persistServerDatabase(db: BackendDatabaseSnapshot): Promise<void> {
  memoryCache = db;
  writeLock = writeLock.then(async () => {
    try {
      await fs.mkdir(DB_DIR, { recursive: true });
      const tmpFile = `${DB_FILE}.tmp.${process.pid}.${Date.now()}`;
      await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf8");
      await fs.rename(tmpFile, DB_FILE);
    } catch {
      // In read-only serverless fs environments, memoryCache still serves the instance
    }
  });
  await writeLock;
}

function extractSessionCookie(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const name = part.slice(0, idx).trim();
    if (name === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim()) || null;
    }
  }
  return null;
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.get("authorization") || req.headers.get("Authorization");
  if (auth) {
    if (auth.toLowerCase().startsWith("bearer ")) {
      const tok = auth.slice(7).trim();
      if (tok) return tok;
    } else if (auth.trim()) {
      return auth.trim();
    }
  }
  return extractSessionCookie(req);
}

export function attachSessionCookie(res: NextResponse, token: string | null): NextResponse {
  const isProd = process.env.NODE_ENV === "production";
  if (token) {
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
  } else {
    res.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 0,
    });
  }
  return res;
}

export async function getRequestContext(req: Request): Promise<{
  db: BackendDatabaseSnapshot;
  token: string | null;
  actor: UserAccount | null;
}> {
  const db = await loadServerDatabase();
  const token = extractBearerToken(req);
  const actor = resolveSessionUser(db, token);
  return { db, token, actor };
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof BackendError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const message = err instanceof Error ? err.message : "Unexpected backend error";
  return NextResponse.json({ error: message }, { status: 500 });
}
