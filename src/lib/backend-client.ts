"use client";

import { assetUrl } from "./assets";
import {
  appendAuditLog,
  BackendError,
  buildPublicView,
  createInitialBackendSnapshot,
  createSessionForUser,
  isDemoAuthEnabled,
  opAdminUpdateUser,
  opDeleteAuliya,
  opDeleteBarsi,
  opDeleteUrs,
  opDemoSwitchRole,
  opLogBarsiGift,
  opLoginUser,
  opLogoutSession,
  opRegisterUser,
  opRestoreSnapshot,
  opReviewSubmission,
  opSaveGamificationConfig,
  opSaveModules,
  opSavePlatformSettings,
  opSaveZakatConfig,
  opToggleBarsiPara,
  opUpdateUserProfile,
  opUpsertAuliya,
  opUpsertBarsi,
  opUpsertUrs,
  resolveSessionUser,
  sanitizeSnapshotForExport,
  verifyAuditChain,
} from "./backend-core";
import {
  AuditChainReport,
  BackendDatabaseSnapshot,
  BarsiIsalGiftLog,
  BarsiRecord,
  GamificationConfig,
  hasPermission,
  ManagedAuliyaRecord,
  ModuleConfigRecord,
  PlatformSettings,
  PublicBackendView,
  UrsEventRecord,
  UserProgressSnapshot,
  UserRole,
  ZakatBackendConfig,
} from "./backend-types";
import { isSupabaseConfigured, supabaseBackend } from "./supabase-rest";

const LOCAL_DB_KEY = "auliya_modular_backend_db_v2";
const SESSION_TOKEN_KEY = "auliya_auth_session_token_v1";

type TransportMode = "unknown" | "server-api" | "local-engine";
let detectedTransport: TransportMode = "unknown";
let cachedLocalDb: BackendDatabaseSnapshot | null = null;

export function getStoredSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) localStorage.setItem(SESSION_TOKEN_KEY, token);
    else localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function getLocalDb(): Promise<BackendDatabaseSnapshot> {
  if (cachedLocalDb) return cachedLocalDb;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BackendDatabaseSnapshot;
        if (parsed && parsed.schemaVersion >= 2 && Array.isArray(parsed.users)) {
          cachedLocalDb = parsed;
          return parsed;
        }
      }
    } catch {
      // fall through to seed
    }
  }
  const initial = await createInitialBackendSnapshot();
  cachedLocalDb = initial;
  saveLocalDb(initial);
  return initial;
}

function saveLocalDb(db: BackendDatabaseSnapshot): void {
  cachedLocalDb = db;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T | null> {
  if (isSupabaseConfigured()) return null;
  if (detectedTransport === "local-engine") return null;

  const token = getStoredSessionToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(assetUrl(endpoint), {
      ...options,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      detectedTransport = "local-engine";
      return null;
    }

    if (res.status === 404 && endpoint === "/api/backend/state") {
      detectedTransport = "local-engine";
      return null;
    }

    detectedTransport = "server-api";
    const json = await res.json();
    if (!res.ok) {
      throw new BackendError(json?.error || `Request failed (${res.status})`, res.status);
    }
    return json as T;
  } catch (err) {
    if (err instanceof BackendError) throw err;
    detectedTransport = "local-engine";
    return null;
  }
}

export const backendClient = {
  async fetchState(): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      try {
        return await supabaseBackend.fetchState();
      } catch {
        // Fall through gracefully if Supabase is temporarily unreachable
      }
    }
    const remote = await apiRequest<PublicBackendView>("/api/backend/state");
    if (remote) return remote;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    return buildPublicView(db, actor, "local-engine");
  },

  async register(payload: {
    name: string;
    email: string;
    password: string;
    city?: string;
    requestedRole?: "member" | "creator";
    guestProgress?: UserProgressSnapshot;
  }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.register(payload);
    }
    const remote = await apiRequest<{ token: string; state: PublicBackendView }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ action: "register", ...payload }),
    });
    if (remote) {
      setStoredSessionToken(remote.token);
      return remote.state;
    }

    const db = await getLocalDb();
    const { token } = await opRegisterUser(db, payload);
    saveLocalDb(db);
    setStoredSessionToken(token);
    const actor = resolveSessionUser(db, token);
    return buildPublicView(db, actor, "local-engine");
  },

  async login(payload: { email: string; password: string }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.login(payload);
    }
    const remote = await apiRequest<{ token: string; state: PublicBackendView }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ action: "login", ...payload }),
    });
    if (remote) {
      setStoredSessionToken(remote.token);
      return remote.state;
    }

    const db = await getLocalDb();
    const { token } = await opLoginUser(db, payload);
    saveLocalDb(db);
    setStoredSessionToken(token);
    const actor = resolveSessionUser(db, token);
    return buildPublicView(db, actor, "local-engine");
  },

  async demoSwitchRole(role: UserRole): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      throw new BackendError(
        "Demo role switching is disabled when connected to Supabase. Sign in with a real account.",
        403
      );
    }
    if (!isDemoAuthEnabled()) {
      throw new BackendError(
        "One-click demo role switching is disabled in production. Please sign in with credentials.",
        403
      );
    }
    const remote = await apiRequest<{ token: string; state: PublicBackendView }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ action: "demo-switch", role }),
    });
    if (remote) {
      setStoredSessionToken(remote.token);
      return remote.state;
    }

    const db = await getLocalDb();
    const { token } = await opDemoSwitchRole(db, role);
    saveLocalDb(db);
    setStoredSessionToken(token);
    const actor = resolveSessionUser(db, token);
    return buildPublicView(db, actor, "local-engine");
  },

  async logout(): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.logout();
    }
    const token = getStoredSessionToken();
    await apiRequest<{ ok: boolean }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => null);

    setStoredSessionToken(null);
    if (detectedTransport === "server-api") {
      return this.fetchState();
    }
    const db = await getLocalDb();
    await opLogoutSession(db, token);
    saveLocalDb(db);
    return buildPublicView(db, null, "local-engine");
  },

  async updateMyProfile(patch: {
    name?: string;
    title?: string;
    city?: string;
    xpDelta?: number;
    progress?: UserProgressSnapshot;
  }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.updateMyProfile(patch);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ action: "update-profile", ...patch }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    if (actor) {
      await opUpdateUserProfile(db, actor, patch);
      saveLocalDb(db);
    }
    return buildPublicView(db, actor, "local-engine");
  },

  async adminUpdateUser(payload: {
    targetUserId: string;
    role?: UserRole;
    status?: "active" | "suspended";
    title?: string;
  }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.adminUpdateUser(payload);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/users", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opAdminUpdateUser(db, actor, payload);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async upsertAuliya(
    input: Partial<ManagedAuliyaRecord> & { name: string; urduName: string; city: string; country: string }
  ): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.upsertAuliya(input);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/auliya", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opUpsertAuliya(db, actor, input);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async deleteAuliya(id: string): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.deleteAuliya(id);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>(
      `/api/auliya?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opDeleteAuliya(db, actor, id);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async upsertUrs(
    input: Partial<UrsEventRecord> & { title: string; month: number; day: number }
  ): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.upsertUrs(input);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/urs", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opUpsertUrs(db, actor, input);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async deleteUrs(id: string): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.deleteUrs(id);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>(
      `/api/urs?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opDeleteUrs(db, actor, id);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async reviewSubmission(payload: {
    targetType: "auliya" | "urs";
    id: string;
    decision: "approve" | "request_changes";
    reviewNotes?: string;
  }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.reviewSubmission(payload);
    }
    const endpoint = payload.targetType === "auliya" ? "/api/auliya" : "/api/urs";
    const remote = await apiRequest<{ state: PublicBackendView }>(endpoint, {
      method: "PATCH",
      body: JSON.stringify({
        id: payload.id,
        decision: payload.decision,
        reviewNotes: payload.reviewNotes,
      }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opReviewSubmission(db, actor, payload);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async upsertBarsi(
    input: Partial<BarsiRecord> & { personName: string; hijriMonth: number; hijriDay: number }
  ): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.upsertBarsi(input);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/barsi", {
      method: "POST",
      body: JSON.stringify({ action: "upsert", ...input }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opUpsertBarsi(db, actor, input, true);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async logBarsiGift(payload: {
    barsiId: string;
    donorName?: string;
    giftType: BarsiIsalGiftLog["giftType"];
    count?: number;
  }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.logBarsiGift(payload);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/barsi", {
      method: "POST",
      body: JSON.stringify({ action: "gift", ...payload }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opLogBarsiGift(db, actor, payload, true);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async toggleBarsiPara(payload: {
    barsiId: string;
    paraNumber: number;
    readerName?: string;
    action?: "claim" | "unclaim" | "reset-cycle";
  }): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.toggleBarsiPara(payload);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/barsi", {
      method: "POST",
      body: JSON.stringify({
        action: "toggle-para",
        barsiId: payload.barsiId,
        paraNumber: payload.paraNumber,
        readerName: payload.readerName,
        paraAction: payload.action,
      }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opToggleBarsiPara(db, actor, payload, true);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async deleteBarsi(id: string): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.deleteBarsi(id);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>(
      `/api/barsi?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opDeleteBarsi(db, actor, id, true);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async saveModules(modules: ModuleConfigRecord[]): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.saveConfigKey("modules", modules);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/modules", {
      method: "PUT",
      body: JSON.stringify({ target: "modules", modules }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opSaveModules(db, actor, modules);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async saveZakatConfig(zakatConfig: ZakatBackendConfig): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.saveConfigKey("zakat", zakatConfig);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/modules", {
      method: "PUT",
      body: JSON.stringify({ target: "zakat", zakatConfig }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opSaveZakatConfig(db, actor, zakatConfig);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async saveGamificationConfig(gamificationConfig: GamificationConfig): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      return supabaseBackend.saveConfigKey("gamification", gamificationConfig);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/modules", {
      method: "PUT",
      body: JSON.stringify({ target: "gamification", gamificationConfig }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opSaveGamificationConfig(db, actor, gamificationConfig);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async savePlatformSettings(settings: Partial<PlatformSettings>): Promise<PublicBackendView> {
    if (isSupabaseConfigured()) {
      const curr = await supabaseBackend.fetchState();
      return supabaseBackend.saveConfigKey("settings", {
        ...curr.platformSettings,
        ...settings,
        updatedAt: new Date().toISOString(),
      });
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/modules", {
      method: "PUT",
      body: JSON.stringify({ target: "settings", settings }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    await opSavePlatformSettings(db, actor, settings);
    saveLocalDb(db);
    return buildPublicView(db, actor, "local-engine");
  },

  async verifyAuditChain(): Promise<AuditChainReport> {
    if (isSupabaseConfigured()) {
      const view = await supabaseBackend.fetchState();
      return verifyAuditChain(view.auditLogs);
    }
    const remote = await apiRequest<{ report: AuditChainReport }>(
      "/api/backend/state?verifyAudit=1"
    );
    if (remote?.report) return remote.report;

    const db = await getLocalDb();
    return verifyAuditChain(db.auditLogs);
  },

  async verifyQuizAnswer(payload: {
    questionId: string;
    selectedIdx: number;
    selectedOptionText: string;
  }): Promise<{
    correct: boolean;
    correctIdx: number;
    xpAwarded: number;
    proofExplanation: string;
    proofLink: string;
  } | null> {
    return apiRequest<{
      correct: boolean;
      correctIdx: number;
      xpAwarded: number;
      proofExplanation: string;
      proofLink: string;
    }>("/api/quiz/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    }).catch(() => null);
  },

  async exportSnapshotJson(): Promise<string> {
    const remote = await apiRequest<{ snapshot: unknown }>(
      "/api/backend/state?export=1"
    );
    if (remote?.snapshot) {
      return JSON.stringify(remote.snapshot, null, 2);
    }
    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    if (!actor || !hasPermission(actor.role, "db:snapshot")) {
      throw new BackendError("Super Admin permission (db:snapshot) required.", 403);
    }
    return JSON.stringify(sanitizeSnapshotForExport(db), null, 2);
  },

  async restoreSnapshotJson(rawJson: string): Promise<PublicBackendView> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new BackendError("Invalid JSON file. Please select a valid snapshot JSON.", 400);
    }
    const remote = await apiRequest<{ state: PublicBackendView }>("/api/backend/state", {
      method: "PUT",
      body: JSON.stringify({ action: "restore", snapshot: parsed }),
    });
    if (remote) return remote.state;

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    const restored = await opRestoreSnapshot(actor, parsed);
    saveLocalDb(restored);
    return buildPublicView(restored, actor, "local-engine");
  },

  async resetDatabaseToDefaults(): Promise<PublicBackendView> {
    const remote = await apiRequest<{ token?: string | null; state: PublicBackendView }>(
      "/api/backend/state",
      {
        method: "PUT",
        body: JSON.stringify({ action: "reset" }),
      }
    );
    if (remote) {
      if (remote.token) setStoredSessionToken(remote.token);
      return remote.state;
    }

    const db = await getLocalDb();
    const actor = resolveSessionUser(db, getStoredSessionToken());
    if (!actor || !hasPermission(actor.role, "db:snapshot")) {
      throw new BackendError("Super Admin permission (db:snapshot) required.", 403);
    }
    const fresh = await createInitialBackendSnapshot();
    await appendAuditLog(fresh, actor, "DATABASE_RESET_TO_DEFAULTS", "Super Admin reset");
    const adminUser =
      fresh.users.find((u) => u.id === actor.id && u.status === "active") ||
      fresh.users.find((u) => u.role === "super_admin" && u.status === "active");
    const session = adminUser ? createSessionForUser(fresh, adminUser) : null;
    if (session) setStoredSessionToken(session.token);
    saveLocalDb(fresh);
    const nextActor = session ? resolveSessionUser(fresh, session.token) : null;
    return buildPublicView(fresh, nextActor, "local-engine");
  },
};
