"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getLangMeta, LangCode } from "./i18n";
import {
  getThemeMeta,
  normalizeThemeId,
  PersistedThemeInput,
  SanctuaryThemeMeta,
  ThemeId,
} from "./themes";
import {
  CalcMethodId,
  CITY_PRESETS,
  CityPreset,
  computeHanafiSchedule,
  DEFAULT_PRAYER_SETTINGS,
  detectCityFromDevice,
  HanafiPrayerSchedule,
  normalizeTimezoneId,
  PrayerName,
  PrayerSettingsMap,
  setDisplayTimeZone,
  zonedParts,
} from "./prayer-engine";
import {
  fetchWeatherAndAqi,
  LiveWeatherData,
  resolveCityForTimezone,
  reverseGeocodeGps,
} from "./location-weather";
import { getHijriDate, HijriDateInfo, IslamicEvent } from "./hijri";
import { AULIYA_DATA, AuliyaProfile } from "@/data/auliya";
import { backendClient } from "./backend-client";
import { getDefaultSeedCollections } from "./backend-core";
import {
  AuditChainReport,
  BarsiIsalGiftLog,
  BarsiRecord,
  GamificationConfig,
  ManagedAuliyaRecord,
  ModuleConfigRecord,
  PlatformSettings,
  PublicBackendView,
  PublicUserAccount,
  SpiritualRankConfig,
  UrsEventRecord,
  UserRole,
  ZakatBackendConfig,
} from "./backend-types";

export type PrayerLogStatus = "none" | "jamaat" | "ontime" | "qaza";

export interface FamilyBarsi {
  id: string;
  personName: string;
  hijriMonth: number;
  hijriDay: number;
  relation: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
}

export interface AppUser {
  name: string;
  email: string;
  role?: UserRole;
  title?: string;
  provider: "Local" | "Backend";
}

export interface XpToastNotification {
  id: string;
  xp: number;
  label: string;
}

interface PersistedState {
  theme: ThemeId;
  lang: LangCode;
  hilalOffset: number;
  city: CityPreset;
  homeTz?: string;
  calcMethod: CalcMethodId;
  prayerSettings: PrayerSettingsMap;
  salahToday: Record<PrayerName, PrayerLogStatus>;
  sunnahChecks: Record<string, boolean>;
  tasbihTotalToday: number;
  tasbihTarget: number;
  activeLitanyId: string;
  ilmPoints: number;
  quranVersesToday: number;
  lastQuranRef: string;
  sajdaQueue: string[];
  sajdaCompleted: string[];
  streakDays: number;
  qazaShieldAvailable: boolean;
  qazaUmriRemaining: Record<PrayerName | "witr", number>;
  bestQuizTier: number;
  hawlHijriMonth: number;
  hawlHijriDay: number;
  familyBarsis: FamilyBarsi[];
  customAuliya: AuliyaProfile[];
  auditLogs: AuditEntry[];
  user: AppUser | null;
  hasInteracted: boolean;
  qiblaCalibrationOffset: number;
  lastActiveDate: string;
  claimedQuestsToday: string[];
  xpClaimedKeysToday: string[];
  loggedAyahsToday: string[];
  barsiFatihaToday: number;
}

const EMPTY_SALAH: Record<PrayerName, PrayerLogStatus> = {
  fajr: "none",
  dhuhr: "none",
  asr: "none",
  maghrib: "none",
  isha: "none",
};

const EMPTY_SUNNAH: Record<string, boolean> = {
  miswak: false,
  ishraq: false,
  surah_mulk: false,
  tahajjud: false,
};

const EMPTY_QAZA: Record<PrayerName | "witr", number> = {
  fajr: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
  witr: 0,
};

const VALID_SALAH_STATUS = new Set<PrayerLogStatus>(["none", "jamaat", "ontime", "qaza"]);
const VALID_CALC_METHODS = new Set<CalcMethodId>([
  "Karachi",
  "MuslimWorldLeague",
  "UmmAlQura",
  "MoonsightingCommittee",
  "NorthAmerica",
  "Turkey",
]);

const DEFAULT_STATE: PersistedState = {
  theme: "indigo-night",
  lang: "en",
  hilalOffset: 0,
  city: CITY_PRESETS[0],
  homeTz: undefined,
  calcMethod: "Karachi",
  prayerSettings: DEFAULT_PRAYER_SETTINGS,
  salahToday: EMPTY_SALAH,
  sunnahChecks: EMPTY_SUNNAH,
  tasbihTotalToday: 0,
  tasbihTarget: 100,
  activeLitanyId: "durood-razawiyya",
  ilmPoints: 0,
  quranVersesToday: 0,
  lastQuranRef: "1:1",
  sajdaQueue: [],
  sajdaCompleted: [],
  streakDays: 0,
  qazaShieldAvailable: false,
  qazaUmriRemaining: EMPTY_QAZA,
  bestQuizTier: 0,
  hawlHijriMonth: 9,
  hawlHijriDay: 1,
  familyBarsis: [],
  customAuliya: [],
  auditLogs: [],
  user: null,
  hasInteracted: false,
  qiblaCalibrationOffset: 0,
  lastActiveDate: "",
  claimedQuestsToday: [],
  xpClaimedKeysToday: [],
  loggedAyahsToday: [],
  barsiFatihaToday: 0,
};

const INITIAL_SEEDS = getDefaultSeedCollections();

const FALLBACK_BACKEND: PublicBackendView = {
  currentUser: null,
  auliyaRecords: INITIAL_SEEDS.auliyaRecords,
  ursEvents: INITIAL_SEEDS.ursEvents,
  barsiRecords: INITIAL_SEEDS.barsiRecords.filter((b) => b.visibility === "community"),
  modules: INITIAL_SEEDS.modules,
  zakatConfig: INITIAL_SEEDS.zakatConfig,
  gamificationConfig: INITIAL_SEEDS.gamificationConfig,
  platformSettings: INITIAL_SEEDS.platformSettings,
  auditLogs: [],
  backendMode: "local-engine",
};

const STORAGE_KEY = "auliya_companion_state_v2";
const WEATHER_CACHE_KEY = "auliya_weather_cache_v2";
const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000;

interface CachedWeatherRecord {
  lat: number;
  lng: number;
  data: LiveWeatherData;
}

function dayKey(d: Date, tz?: string): string {
  const p = zonedParts(d, tz);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

function daysBetween(a: string, b: string): number {
  const pa = Date.parse(`${a}T00:00:00Z`);
  const pb = Date.parse(`${b}T00:00:00Z`);
  if (Number.isNaN(pa) || Number.isNaN(pb)) return 0;
  return Math.round((pb - pa) / 86400000);
}

function applyDailyRollover(s: PersistedState, today: string): PersistedState {
  if (!s.lastActiveDate) return { ...s, lastActiveDate: today };
  if (s.lastActiveDate === today) return s;
  const gap = daysBetween(s.lastActiveDate, today);
  // Never rewind lastActiveDate if user's clock or timezone briefly stepped backwards
  if (gap <= 0) return s;

  const allFardLogged = Object.values(s.salahToday).every((v) => v !== "none");
  let streakDays = s.streakDays;
  let qazaShieldAvailable = s.qazaShieldAvailable;
  if (allFardLogged && gap === 1) {
    streakDays += 1;
    if (streakDays > 0 && streakDays % 7 === 0) qazaShieldAvailable = true;
  } else if (streakDays > 0 && qazaShieldAvailable && gap <= 2) {
    // Only consume Qaza Shield when an active streak exists to protect
    qazaShieldAvailable = false;
  } else {
    streakDays = 0;
  }

  return {
    ...s,
    lastActiveDate: today,
    streakDays,
    qazaShieldAvailable,
    salahToday: EMPTY_SALAH,
    sunnahChecks: EMPTY_SUNNAH,
    tasbihTotalToday: 0,
    quranVersesToday: 0,
    claimedQuestsToday: [],
    xpClaimedKeysToday: [],
    loggedAyahsToday: [],
    barsiFatihaToday: 0,
  };
}

function sanitizePersistedState(
  rawParsed: unknown,
  fallbackHomeTz?: string
): PersistedState {
  if (!rawParsed || typeof rawParsed !== "object") return { ...DEFAULT_STATE, homeTz: fallbackHomeTz };
  const parsed = rawParsed as Partial<PersistedState> & { theme?: string };

  // Deep-sanitize CityPreset
  const rawCity = parsed.city;
  const safeCity: CityPreset =
    rawCity &&
    typeof rawCity === "object" &&
    typeof rawCity.name === "string" &&
    typeof rawCity.country === "string" &&
    Number.isFinite(Number(rawCity.lat)) &&
    Number.isFinite(Number(rawCity.lng))
      ? {
          id: typeof rawCity.id === "string" ? rawCity.id : "custom",
          name: rawCity.name.slice(0, 120),
          country: rawCity.country.slice(0, 120),
          lat: Math.max(-89.9, Math.min(89.9, Number(rawCity.lat))),
          lng: Math.max(-180, Math.min(180, Number(rawCity.lng))),
          tz: normalizeTimezoneId(typeof rawCity.tz === "string" ? rawCity.tz : undefined),
        }
      : DEFAULT_STATE.city;

  // Deep-sanitize PrayerSettingsMap
  const safePrayerSettings: PrayerSettingsMap = { ...DEFAULT_PRAYER_SETTINGS };
  if (parsed.prayerSettings && typeof parsed.prayerSettings === "object") {
    for (const p of ["fajr", "dhuhr", "asr", "maghrib", "isha"] as PrayerName[]) {
      const item = parsed.prayerSettings[p];
      if (item && typeof item === "object") {
        const def = DEFAULT_PRAYER_SETTINGS[p];
        safePrayerSettings[p] = {
          mode: item.mode === "fixed" ? "fixed" : "offset",
          offsetMinutes: Math.max(0, Math.min(120, Number(item.offsetMinutes) || 0)),
          fixedTime:
            typeof item.fixedTime === "string" && /^\d{2}:\d{2}$/.test(item.fixedTime)
              ? item.fixedTime
              : def.fixedTime,
          manualAdjustMinutes: Math.max(-30, Math.min(30, Number(item.manualAdjustMinutes) || 0)),
          azanAudioEnabled: typeof item.azanAudioEnabled === "boolean" ? item.azanAudioEnabled : def.azanAudioEnabled,
          salawatBeforeAzan:
            typeof item.salawatBeforeAzan === "boolean" ? item.salawatBeforeAzan : def.salawatBeforeAzan,
          preJamaatAlertMinutes:
            item.preJamaatAlertMinutes === 0 || item.preJamaatAlertMinutes === 5 || item.preJamaatAlertMinutes === 10
              ? item.preJamaatAlertMinutes
              : def.preJamaatAlertMinutes,
        };
      }
    }
  }

  // Deep-sanitize salahToday
  const safeSalah: Record<PrayerName, PrayerLogStatus> = { ...EMPTY_SALAH };
  if (parsed.salahToday && typeof parsed.salahToday === "object") {
    for (const p of ["fajr", "dhuhr", "asr", "maghrib", "isha"] as PrayerName[]) {
      const st = parsed.salahToday[p];
      if (st && VALID_SALAH_STATUS.has(st)) safeSalah[p] = st;
    }
  }

  // Deep-sanitize qazaUmriRemaining
  const safeQaza: Record<PrayerName | "witr", number> = { ...EMPTY_QAZA };
  if (parsed.qazaUmriRemaining && typeof parsed.qazaUmriRemaining === "object") {
    for (const p of ["fajr", "dhuhr", "asr", "maghrib", "isha", "witr"] as const) {
      const n = Number(parsed.qazaUmriRemaining[p]);
      safeQaza[p] = Number.isFinite(n) ? Math.max(0, Math.min(50000, Math.trunc(n))) : 0;
    }
  }

  return {
    ...DEFAULT_STATE,
    ...parsed,
    theme: normalizeThemeId(parsed.theme),
    city: safeCity,
    homeTz: normalizeTimezoneId(parsed.homeTz) || fallbackHomeTz || safeCity.tz,
    calcMethod:
      parsed.calcMethod && VALID_CALC_METHODS.has(parsed.calcMethod)
        ? parsed.calcMethod
        : DEFAULT_STATE.calcMethod,
    hilalOffset: Math.max(-2, Math.min(2, Math.trunc(Number(parsed.hilalOffset) || 0))),
    prayerSettings: safePrayerSettings,
    salahToday: safeSalah,
    sunnahChecks:
      parsed.sunnahChecks && typeof parsed.sunnahChecks === "object"
        ? { ...EMPTY_SUNNAH, ...parsed.sunnahChecks }
        : EMPTY_SUNNAH,
    qazaUmriRemaining: safeQaza,
    tasbihTotalToday: Math.max(0, Math.trunc(Number(parsed.tasbihTotalToday) || 0)),
    tasbihTarget: Math.max(1, Math.min(10000, Math.trunc(Number(parsed.tasbihTarget) || 100))),
    ilmPoints: Math.max(0, Math.trunc(Number(parsed.ilmPoints) || 0)),
    quranVersesToday: Math.max(0, Math.trunc(Number(parsed.quranVersesToday) || 0)),
    streakDays: Math.max(0, Math.trunc(Number(parsed.streakDays) || 0)),
    bestQuizTier: Math.max(0, Math.min(15, Math.trunc(Number(parsed.bestQuizTier) || 0))),
    hawlHijriMonth: Math.max(1, Math.min(12, Math.trunc(Number(parsed.hawlHijriMonth) || 9))),
    hawlHijriDay: Math.max(1, Math.min(30, Math.trunc(Number(parsed.hawlHijriDay) || 1))),
    qiblaCalibrationOffset: Math.max(-30, Math.min(30, Number(parsed.qiblaCalibrationOffset) || 0)),
    sajdaQueue: Array.isArray(parsed.sajdaQueue) ? parsed.sajdaQueue.filter((x) => typeof x === "string") : [],
    sajdaCompleted: Array.isArray(parsed.sajdaCompleted)
      ? parsed.sajdaCompleted.filter((x) => typeof x === "string")
      : [],
    familyBarsis: Array.isArray(parsed.familyBarsis) ? parsed.familyBarsis : [],
    customAuliya: Array.isArray(parsed.customAuliya) ? parsed.customAuliya : [],
    auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    claimedQuestsToday: Array.isArray(parsed.claimedQuestsToday)
      ? parsed.claimedQuestsToday.filter((x) => typeof x === "string")
      : [],
    xpClaimedKeysToday: Array.isArray(parsed.xpClaimedKeysToday)
      ? parsed.xpClaimedKeysToday.filter((x) => typeof x === "string")
      : [],
    loggedAyahsToday: Array.isArray(parsed.loggedAyahsToday)
      ? parsed.loggedAyahsToday.filter((x) => typeof x === "string")
      : [],
    barsiFatihaToday: Math.max(0, Math.trunc(Number(parsed.barsiFatihaToday) || 0)),
  };
}

// ---- Isolated 1-second Live Clock Context (prevents 1Hz full-app re-renders) ----

const LiveClockContext = createContext<Date>(new Date());

function LiveClockProvider({ children }: { children: React.ReactNode }) {
  const [tick, setTick] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setTick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return <LiveClockContext.Provider value={tick}>{children}</LiveClockContext.Provider>;
}

/** Subscribe to a 1-second live clock without re-rendering the entire AppProvider tree. */
export function useLiveClock(): Date {
  return useContext(LiveClockContext);
}

// ---- Main App Context -------------------------------------------------------

interface AppContextValue extends PersistedState {
  hydrated: boolean;
  now: Date;
  cityHour: number;
  hijri: HijriDateInfo;
  schedule: HanafiPrayerSchedule;
  allAuliya: AuliyaProfile[];
  rings: { salah: number; ilm: number; dhikr: number };
  weather: LiveWeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  gpsLoading: boolean;
  gpsError: string | null;

  // Theme & Language Studio
  themeMeta: SanctuaryThemeMeta;
  setTheme: (t: PersistedThemeInput) => void;
  toggleDarkLight: () => void;
  setLang: (l: LangCode) => void;

  // Backend, Auth, RBAC & Dynamic CMS
  backend: PublicBackendView;
  backendLoading: boolean;
  authUser: PublicUserAccount | null;
  dynamicCalendarEvents: IslamicEvent[];
  refreshBackend: () => Promise<void>;
  registerAccount: (p: {
    name: string;
    email: string;
    password: string;
    city?: string;
    requestedRole?: "member" | "creator";
  }) => Promise<void>;
  loginAccount: (p: { email: string; password: string }) => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  logoutAccount: () => Promise<void>;
  updateMyAccount: (patch: { name?: string; title?: string; city?: string }) => Promise<void>;

  cmsUpsertAuliya: (
    input: Partial<ManagedAuliyaRecord> & { name: string; urduName: string; city: string; country: string }
  ) => Promise<void>;
  cmsDeleteAuliya: (id: string) => Promise<void>;
  cmsUpsertUrs: (input: Partial<UrsEventRecord> & { title: string; month: number; day: number }) => Promise<void>;
  cmsDeleteUrs: (id: string) => Promise<void>;
  cmsReviewSubmission: (p: {
    targetType: "auliya" | "urs";
    id: string;
    decision: "approve" | "request_changes";
    reviewNotes?: string;
  }) => Promise<void>;
  cmsUpsertBarsi: (
    input: Partial<BarsiRecord> & { personName: string; hijriMonth: number; hijriDay: number }
  ) => Promise<void>;
  cmsLogBarsiGift: (p: {
    barsiId: string;
    donorName?: string;
    giftType: BarsiIsalGiftLog["giftType"];
    count?: number;
  }) => Promise<void>;
  cmsToggleBarsiPara: (p: {
    barsiId: string;
    paraNumber: number;
    readerName?: string;
    action?: "claim" | "unclaim" | "reset-cycle";
  }) => Promise<void>;
  cmsDeleteBarsi: (id: string) => Promise<void>;
  cmsSaveModules: (modules: ModuleConfigRecord[]) => Promise<void>;
  cmsSaveZakatConfig: (zakatConfig: ZakatBackendConfig) => Promise<void>;
  cmsSaveGamificationConfig: (gamificationConfig: GamificationConfig) => Promise<void>;
  cmsSavePlatformSettings: (settings: Partial<PlatformSettings>) => Promise<void>;
  cmsAdminUpdateUser: (p: {
    targetUserId: string;
    role?: UserRole;
    status?: "active" | "suspended";
    title?: string;
  }) => Promise<void>;
  cmsVerifyAuditChain: () => Promise<AuditChainReport>;
  cmsExportSnapshot: () => Promise<string>;
  cmsRestoreSnapshot: (rawJson: string) => Promise<void>;
  cmsResetDatabase: () => Promise<void>;

  // Gamification & Spiritual Rank
  totalXp: number;
  currentRank: SpiritualRankConfig;
  nextRank: SpiritualRankConfig | null;
  rankProgressPct: number;
  xpToast: XpToastNotification | null;
  awardXp: (xp: number, label: string) => void;
  claimDailyQuest: (questId: string, xp: number, title: string) => void;

  // Companion actions
  setHilalOffset: (o: number) => void;
  setCity: (c: CityPreset) => void;
  setTimezone: (tz: string, updateCoordinates?: boolean) => void;
  requestGpsLocation: () => Promise<void>;
  refreshWeather: () => Promise<void>;
  setQiblaCalibrationOffset: (deg: number) => void;
  setCalcMethod: (m: CalcMethodId) => void;
  updatePrayerSetting: (p: PrayerName, patch: Partial<PrayerSettingsMap[PrayerName]>) => void;
  logSalah: (p: PrayerName, status: PrayerLogStatus) => void;
  toggleSunnah: (id: string) => void;
  incrementTasbih: (step?: number) => void;
  resetTasbihToday: () => void;
  setActiveLitany: (id: string, target: number) => void;
  addIlmPoints: (pts: number, quizTier?: number) => void;
  logQuranAyah: (ref: string) => void;
  logSajda: (ref: string, action: "now" | "defer") => void;
  decrementQazaUmri: (p: PrayerName | "witr") => void;
  setQazaUmri: (counts: Record<PrayerName | "witr", number>) => void;
  setHawlDate: (m: number, d: number) => void;
  addFamilyBarsi: (b: Omit<FamilyBarsi, "id">) => void;
  upsertCustomAuliya: (a: AuliyaProfile, actorNote: string) => void;
  signInUser: (u: AppUser) => void;
  signOutUser: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  // Coarse 30-second clock for schedule/Hijri/rollover — 1Hz countdowns subscribe to useLiveClock()
  const [now, setNow] = useState<Date>(() => new Date());

  const [backend, setBackend] = useState<PublicBackendView>(FALLBACK_BACKEND);
  const [backendLoading, setBackendLoading] = useState(true);
  const [xpToast, setXpToast] = useState<XpToastNotification | null>(null);

  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const weatherAbortRef = useRef<AbortController | null>(null);
  const stateRef = useRef(state);
  const backendRef = useRef(backend);
  useEffect(() => {
    stateRef.current = state;
    backendRef.current = backend;
  }, [state, backend]);

  const awardXp = useCallback((xp: number, label: string) => {
    if (!Number.isFinite(xp) || xp <= 0) return;
    const rounded = Math.round(xp);
    setState((s) => ({ ...s, ilmPoints: s.ilmPoints + rounded, hasInteracted: true }));
    const toastId = `xp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setXpToast({ id: toastId, xp: rounded, label });
    backendClient
      .updateMyProfile({ xpDelta: rounded })
      .then((view) => {
        if (view.currentUser) setBackend(view);
      })
      .catch(() => null);
  }, []);

  // Auto-dismiss XP celebration toast
  useEffect(() => {
    if (!xpToast) return;
    const timer = setTimeout(() => {
      setXpToast((curr) => (curr?.id === xpToast.id ? null : curr));
    }, 3400);
    return () => clearTimeout(timer);
  }, [xpToast]);

  // Hydrate offline-first from localStorage + modular Backend Engine
  useEffect(() => {
    Promise.resolve().then(async () => {
      let deviceTz: string | undefined;
      try {
        deviceTz = normalizeTimezoneId(Intl.DateTimeFormat().resolvedOptions().timeZone);
      } catch {
        deviceTz = undefined;
      }

      let next: PersistedState = { ...DEFAULT_STATE, homeTz: deviceTz };
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          next = sanitizePersistedState(JSON.parse(raw), deviceTz);
        } else {
          const detected = detectCityFromDevice();
          if (detected) {
            next = { ...DEFAULT_STATE, city: detected, homeTz: deviceTz || detected.tz };
          } else if (deviceTz) {
            next = {
              ...DEFAULT_STATE,
              city: resolveCityForTimezone(deviceTz, DEFAULT_STATE.city),
              homeTz: deviceTz,
            };
          }
        }
        next = applyDailyRollover(next, dayKey(new Date(), next.homeTz || next.city.tz));

        const rawWeather = localStorage.getItem(WEATHER_CACHE_KEY);
        if (rawWeather) {
          const cached = JSON.parse(rawWeather) as CachedWeatherRecord;
          const fresh = cached?.data && Date.now() - cached.data.fetchedAt < WEATHER_CACHE_TTL_MS;
          const sameCity =
            cached &&
            Math.abs(cached.lat - next.city.lat) < 0.1 &&
            Math.abs(cached.lng - next.city.lng) < 0.1;
          if (fresh && sameCity) {
            setWeather(cached.data);
          }
        }
      } catch {
        next = applyDailyRollover(
          { ...DEFAULT_STATE, homeTz: deviceTz },
          dayKey(new Date(), deviceTz || DEFAULT_STATE.city.tz)
        );
      }

      setState(next);
      setNow(new Date());
      setHydrated(true);

      try {
        const view = await backendClient.fetchState();
        setBackend(view);
      } catch {
        // keep seeded fallback
      } finally {
        setBackendLoading(false);
      }
    });
  }, []);

  // Cross-tab synchronization when another tab updates localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (ev: StorageEvent) => {
      if (ev.key !== STORAGE_KEY || !ev.newValue) return;
      try {
        const synced = sanitizePersistedState(JSON.parse(ev.newValue), stateRef.current.homeTz);
        setState(synced);
      } catch {
        // ignore malformed cross-tab update
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Persist local companion state
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  // Sync display timezone side-effect safely outside render
  useEffect(() => {
    setDisplayTimeZone(state.city.tz);
  }, [state.city.tz]);

  // Fetch live Weather & AQI whenever coordinates change (aborting superseded requests)
  const loadWeatherForCoords = useCallback(async (lat: number, lng: number) => {
    if (weatherAbortRef.current) {
      weatherAbortRef.current.abort();
    }
    const controller = new AbortController();
    weatherAbortRef.current = controller;

    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await fetchWeatherAndAqi(lat, lng, controller.signal);
      if (controller.signal.aborted) return;
      setWeather(data);
      try {
        const cacheEntry: CachedWeatherRecord = { lat, lng, data };
        localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cacheEntry));
      } catch {
        // ignore quota errors
      }
      if (data.resolvedTimezone) {
        setState((prev) => {
          // Only adopt weather-resolved timezone for live GPS locations that have no manual override
          if (prev.city.id === "gps" && !prev.city.tz) {
            return {
              ...prev,
              city: { ...prev.city, tz: data.resolvedTimezone },
            };
          }
          return prev;
        });
      }
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) return;
      setWeatherError("Live weather temporarily unreachable.");
    } finally {
      if (!controller.signal.aborted) {
        setWeatherLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        loadWeatherForCoords(state.city.lat, state.city.lng);
      }
    });
    return () => {
      cancelled = true;
      if (weatherAbortRef.current) weatherAbortRef.current.abort();
    };
  }, [hydrated, state.city.lat, state.city.lng, loadWeatherForCoords]);

  const requestGpsLocation = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError("Geolocation is not supported by this browser.");
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    return new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const preset = await reverseGeocodeGps(pos.coords.latitude, pos.coords.longitude);
            setState((s) => ({ ...s, city: preset }));
          } catch {
            let tz: string | undefined;
            try {
              tz = normalizeTimezoneId(Intl.DateTimeFormat().resolvedOptions().timeZone);
            } catch {
              tz = undefined;
            }
            setState((s) => ({
              ...s,
              city: {
                id: "gps",
                name: "GPS Location",
                country: `${pos.coords.latitude.toFixed(3)}°, ${pos.coords.longitude.toFixed(3)}°`,
                lat: Number(pos.coords.latitude.toFixed(4)),
                lng: Number(pos.coords.longitude.toFixed(4)),
                tz,
              },
            }));
          } finally {
            setGpsLoading(false);
            resolve();
          }
        },
        (err) => {
          setGpsLoading(false);
          setGpsError(
            err.code === 1
              ? "Location permission denied. Allow GPS access or select your timezone/city."
              : "Could not acquire GPS signal. Please select your timezone or search your city."
          );
          resolve();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, []);

  const setTimezone = useCallback((tz: string, updateCoordinates = true) => {
    const normTz = normalizeTimezoneId(tz) || tz;
    setState((s) => {
      if (!updateCoordinates) {
        return { ...s, city: { ...s.city, tz: normTz } };
      }
      return {
        ...s,
        city: resolveCityForTimezone(normTz, s.city),
      };
    });
  }, []);

  const themeMeta = useMemo(() => getThemeMeta(state.theme), [state.theme]);

  // Apply HTML data-theme attribute, dark/light mode class, RTL/LTR dir, BCP-47 lang, and PWA theme-color
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-theme", themeMeta.id);
    if (themeMeta.mode === "dark") {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }
    const langMeta = getLangMeta(state.lang);
    html.setAttribute("dir", langMeta.dir);
    html.setAttribute("lang", state.lang === "ro_ur" ? "ur-Latn" : state.lang);

    let metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!metaTheme) {
      metaTheme = document.createElement("meta");
      metaTheme.name = "theme-color";
      document.head.appendChild(metaTheme);
    }
    metaTheme.content = themeMeta.themeColorHex;
  }, [themeMeta.id, themeMeta.mode, themeMeta.themeColorHex, state.lang]);

  // Coarse 30-second schedule/Hijri/rollover tick (anchored to user's homeTz)
  useEffect(() => {
    if (!hydrated) return;
    const syncClock = () => {
      const t = new Date();
      setNow(t);
      setState((s) => applyDailyRollover(s, dayKey(t, s.homeTz || s.city.tz)));
    };
    const timer = setInterval(syncClock, 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") syncClock();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hydrated]);

  const schedule = useMemo(
    () =>
      computeHanafiSchedule(
        state.city.lat,
        state.city.lng,
        now,
        state.calcMethod,
        state.prayerSettings,
        state.city.tz
      ),
    [state.city.lat, state.city.lng, state.city.tz, now, state.calcMethod, state.prayerSettings]
  );

  // Islamic day starts at Maghrib (sunset) in the selected city's timezone
  const isAfterMaghrib = now.getTime() >= schedule.rows[3].azanTime.getTime();
  const hijri = useMemo(
    () => getHijriDate(now, state.hilalOffset, state.city.tz, isAfterMaghrib),
    [now, state.hilalOffset, state.city.tz, isAfterMaghrib]
  );

  const cityHour = useMemo(() => zonedParts(now, state.city.tz).hour, [now, state.city.tz]);

  // Unified Auliya list driven by Backend CMS + any legacy local custom profiles
  const allAuliya = useMemo(() => {
    const map = new Map<string, AuliyaProfile>();
    for (const a of backend.auliyaRecords) {
      if (a.status === "Published") map.set(a.id, a);
    }
    for (const a of state.customAuliya) {
      map.set(a.id, a);
    }
    if (map.size === 0) {
      for (const a of AULIYA_DATA) map.set(a.id, a);
    }
    return Array.from(map.values());
  }, [backend.auliyaRecords, state.customAuliya]);

  // Unified Family Barsis bridging Backend Barsi records + legacy local array
  const unifiedFamilyBarsis = useMemo<FamilyBarsi[]>(() => {
    const fromBackend: FamilyBarsi[] = backend.barsiRecords.map((b) => ({
      id: b.id,
      personName: b.personName,
      hijriMonth: b.hijriMonth,
      hijriDay: b.hijriDay,
      relation: b.relation,
    }));
    const seen = new Set(fromBackend.map((x) => x.id));
    const merged = [...fromBackend];
    for (const b of state.familyBarsis) {
      if (!seen.has(b.id)) merged.push(b);
    }
    return merged;
  }, [backend.barsiRecords, state.familyBarsis]);

  // Dynamic Calendar Events driven by Backend Urs CMS + Family Barsis
  const dynamicCalendarEvents = useMemo<IslamicEvent[]>(() => {
    const urs: IslamicEvent[] = backend.ursEvents
      .filter((u) => u.status === "Published")
      .map((u) => ({
        month: u.month,
        day: u.day,
        title: u.title,
        subtitle: u.subtitle,
        auliyaId: u.auliyaId,
        type: u.type,
      }));
    const barsis: IslamicEvent[] = backend.barsiRecords
      .filter((b) => b.hijriMonth >= 1 && b.hijriMonth <= 12)
      .map((b) => ({
        month: b.hijriMonth,
        day: b.hijriDay,
        title: `Barsi: ${b.personName}`,
        subtitle: `${b.relation} • Gift Surah Fatiha & Isal-e-Sawab`,
        type: "urs" as const,
      }));
    return [...urs, ...barsis];
  }, [backend.ursEvents, backend.barsiRecords]);

  // Unified auditLogs bridging Backend SHA-256 logs + legacy AuditEntry shape
  const unifiedAuditLogs = useMemo<AuditEntry[]>(() => {
    const fromBackend: AuditEntry[] = backend.auditLogs.map((l) => ({
      id: l.id,
      timestamp: l.timestamp,
      actor: `${l.actorName} (${l.actorRole})`,
      action: l.action,
      target: l.target,
    }));
    return [...fromBackend, ...state.auditLogs];
  }, [backend.auditLogs, state.auditLogs]);

  // Unified User bridging Backend Auth session + Guest personalization
  const unifiedUser = useMemo<AppUser | null>(() => {
    if (backend.currentUser) {
      return {
        name: backend.currentUser.name,
        email: backend.currentUser.email,
        role: backend.currentUser.role,
        title: backend.currentUser.title,
        provider: "Backend",
      };
    }
    return state.user;
  }, [backend.currentUser, state.user]);

  // Gamification Spiritual Rank calculation
  const totalXp = useMemo(
    () => Math.max(state.ilmPoints, backend.currentUser?.xp ?? 0),
    [state.ilmPoints, backend.currentUser]
  );

  const { currentRank, nextRank, rankProgressPct } = useMemo(() => {
    const sorted = [...backend.gamificationConfig.ranks].sort((a, b) => a.minXp - b.minXp);
    let curr = sorted[0] || FALLBACK_BACKEND.gamificationConfig.ranks[0];
    let nxt: SpiritualRankConfig | null = null;
    for (let i = 0; i < sorted.length; i++) {
      if (totalXp >= sorted[i].minXp) {
        curr = sorted[i];
        nxt = sorted[i + 1] || null;
      }
    }
    if (!nxt) return { currentRank: curr, nextRank: null, rankProgressPct: 100 };
    const span = Math.max(1, nxt.minXp - curr.minXp);
    const pct = Math.min(100, Math.max(0, Math.round(((totalXp - curr.minXp) / span) * 100)));
    return { currentRank: curr, nextRank: nxt, rankProgressPct: pct };
  }, [backend.gamificationConfig.ranks, totalXp]);

  const rings = useMemo(() => {
    const prayed = Object.values(state.salahToday).filter((s) => s !== "none").length;
    const salah = Math.min(100, Math.round((prayed / 5) * 100));
    const ilm = Math.min(100, Math.round((state.quranVersesToday / 10) * 100));
    const sunnahDone = Object.values(state.sunnahChecks).filter(Boolean).length;
    // Clamp each sub-metric to 1.0 before weighting so Tasbih alone cannot fake Sunnah completion
    const tasbihRatio = Math.min(1, state.tasbihTotalToday / Math.max(1, state.tasbihTarget));
    const sunnahRatio = Math.min(1, sunnahDone / 4);
    const dhikr = Math.min(100, Math.round((tasbihRatio * 0.6 + sunnahRatio * 0.4) * 100));
    return { salah, ilm, dhikr };
  }, [state.salahToday, state.quranVersesToday, state.tasbihTotalToday, state.tasbihTarget, state.sunnahChecks]);

  const refreshBackend = useCallback(async () => {
    const view = await backendClient.fetchState();
    setBackend(view);
  }, []);

  const clearPersonalLocalState = useCallback(() => {
    setState((s) => ({
      ...s,
      user: null,
      salahToday: EMPTY_SALAH,
      sunnahChecks: EMPTY_SUNNAH,
      tasbihTotalToday: 0,
      ilmPoints: 0,
      quranVersesToday: 0,
      lastQuranRef: "1:1",
      sajdaQueue: [],
      sajdaCompleted: [],
      streakDays: 0,
      qazaShieldAvailable: false,
      qazaUmriRemaining: EMPTY_QAZA,
      bestQuizTier: 0,
      familyBarsis: [],
      auditLogs: [],
      claimedQuestsToday: [],
      xpClaimedKeysToday: [],
      loggedAyahsToday: [],
      barsiFatihaToday: 0,
      hasInteracted: false,
    }));
  }, []);

  // Stable action callbacks so AppContext.Provider value is memoized cleanly
  const setTheme = useCallback(
    (input: PersistedThemeInput) => setState((s) => ({ ...s, theme: normalizeThemeId(input) })),
    []
  );
  const toggleDarkLight = useCallback(
    () =>
      setState((s) => ({
        ...s,
        theme: getThemeMeta(s.theme).mode === "dark" ? "alabaster-lavender" : "indigo-night",
      })),
    []
  );
  const setLang = useCallback((lang: LangCode) => setState((s) => ({ ...s, lang })), []);

  const registerAccount = useCallback(
    async (p: {
      name: string;
      email: string;
      password: string;
      city?: string;
      requestedRole?: "member" | "creator";
    }) => {
      const s = stateRef.current;
      const view = await backendClient.register({
        ...p,
        guestProgress: {
          streakDays: s.streakDays,
          bestQuizTier: s.bestQuizTier,
          lastQuranRef: s.lastQuranRef,
          tasbihTotalToday: s.tasbihTotalToday,
          hawlHijriMonth: s.hawlHijriMonth,
          hawlHijriDay: s.hawlHijriDay,
        },
      });
      setBackend(view);
      awardXp(100, "Account Created — Welcome Bonus!");
    },
    [awardXp]
  );

  const loginAccount = useCallback(async (p: { email: string; password: string }) => {
    const view = await backendClient.login(p);
    setBackend(view);
    const remoteProg = view.currentUser?.progress;
    if (remoteProg) {
      setState((s) => ({
        ...s,
        streakDays: Math.max(s.streakDays, remoteProg.streakDays ?? 0),
        bestQuizTier: Math.max(s.bestQuizTier, remoteProg.bestQuizTier ?? 0),
        lastQuranRef: remoteProg.lastQuranRef || s.lastQuranRef,
        tasbihTotalToday: Math.max(s.tasbihTotalToday, remoteProg.tasbihTotalToday ?? 0),
        hawlHijriMonth: remoteProg.hawlHijriMonth ?? s.hawlHijriMonth,
        hawlHijriDay: remoteProg.hawlHijriDay ?? s.hawlHijriDay,
      }));
    }
  }, []);

  const switchDemoRole = useCallback(async (role: UserRole) => {
    const view = await backendClient.demoSwitchRole(role);
    setBackend(view);
  }, []);

  const logoutAccount = useCallback(async () => {
    const view = await backendClient.logout();
    setBackend(view);
    clearPersonalLocalState();
  }, [clearPersonalLocalState]);

  const updateMyAccount = useCallback(async (patch: { name?: string; title?: string; city?: string }) => {
    const view = await backendClient.updateMyProfile(patch);
    setBackend(view);
  }, []);

  const cmsUpsertAuliya = useCallback(
    async (
      input: Partial<ManagedAuliyaRecord> & { name: string; urduName: string; city: string; country: string }
    ) => {
      const isNew = !input.id || !backendRef.current.auliyaRecords.some((a) => a.id === input.id);
      const view = await backendClient.upsertAuliya(input);
      setBackend(view);
      if (isNew) {
        awardXp(backendRef.current.gamificationConfig.xpRewards.curatorSubmission, `Saved ${input.name}`);
      }
    },
    [awardXp]
  );

  const cmsDeleteAuliya = useCallback(async (id: string) => {
    const view = await backendClient.deleteAuliya(id);
    setBackend(view);
  }, []);

  const cmsUpsertUrs = useCallback(
    async (input: Partial<UrsEventRecord> & { title: string; month: number; day: number }) => {
      const isNew = !input.id || !backendRef.current.ursEvents.some((u) => u.id === input.id);
      const view = await backendClient.upsertUrs(input);
      setBackend(view);
      if (isNew) {
        awardXp(45, `Saved Urs: ${input.title}`);
      }
    },
    [awardXp]
  );

  const cmsDeleteUrs = useCallback(async (id: string) => {
    const view = await backendClient.deleteUrs(id);
    setBackend(view);
  }, []);

  const cmsReviewSubmission = useCallback(
    async (p: {
      targetType: "auliya" | "urs";
      id: string;
      decision: "approve" | "request_changes";
      reviewNotes?: string;
    }) => {
      const view = await backendClient.reviewSubmission(p);
      setBackend(view);
    },
    []
  );

  const cmsUpsertBarsi = useCallback(
    async (input: Partial<BarsiRecord> & { personName: string; hijriMonth: number; hijriDay: number }) => {
      const isNew = !input.id || !backendRef.current.barsiRecords.some((b) => b.id === input.id);
      const view = await backendClient.upsertBarsi(input);
      setBackend(view);
      if (isNew) {
        awardXp(30, `Saved Barsi: ${input.personName}`);
      }
    },
    [awardXp]
  );

  const cmsLogBarsiGift = useCallback(
    async (p: {
      barsiId: string;
      donorName?: string;
      giftType: BarsiIsalGiftLog["giftType"];
      count?: number;
    }) => {
      const view = await backendClient.logBarsiGift(p);
      setBackend(view);
      setState((s) => ({ ...s, barsiFatihaToday: s.barsiFatihaToday + 1 }));
      const giftKey = `barsi-gift:${p.barsiId}:${p.giftType}`;
      if (!stateRef.current.xpClaimedKeysToday.includes(giftKey)) {
        setState((s) => ({ ...s, xpClaimedKeysToday: [...s.xpClaimedKeysToday, giftKey] }));
        awardXp(backendRef.current.gamificationConfig.xpRewards.barsiFatihaGift, `Isal-e-Sawab: ${p.giftType}`);
      }
    },
    [awardXp]
  );

  const cmsToggleBarsiPara = useCallback(
    async (p: {
      barsiId: string;
      paraNumber: number;
      readerName?: string;
      action?: "claim" | "unclaim" | "reset-cycle";
    }) => {
      const view = await backendClient.toggleBarsiPara(p);
      setBackend(view);
      if (p.action !== "unclaim" && p.action !== "reset-cycle") {
        const paraKey = `barsi-para:${p.barsiId}:${p.paraNumber}`;
        if (!stateRef.current.xpClaimedKeysToday.includes(paraKey)) {
          setState((s) => ({ ...s, xpClaimedKeysToday: [...s.xpClaimedKeysToday, paraKey] }));
          awardXp(30, `Khatm-e-Quran Para ${p.paraNumber}`);
        }
      }
    },
    [awardXp]
  );

  const cmsDeleteBarsi = useCallback(async (id: string) => {
    const view = await backendClient.deleteBarsi(id);
    setBackend(view);
  }, []);

  const cmsSaveModules = useCallback(async (modules: ModuleConfigRecord[]) => {
    const view = await backendClient.saveModules(modules);
    setBackend(view);
  }, []);

  const cmsSaveZakatConfig = useCallback(async (zakatConfig: ZakatBackendConfig) => {
    const view = await backendClient.saveZakatConfig(zakatConfig);
    setBackend(view);
  }, []);

  const cmsSaveGamificationConfig = useCallback(async (gamificationConfig: GamificationConfig) => {
    const view = await backendClient.saveGamificationConfig(gamificationConfig);
    setBackend(view);
  }, []);

  const cmsSavePlatformSettings = useCallback(async (settings: Partial<PlatformSettings>) => {
    const view = await backendClient.savePlatformSettings(settings);
    setBackend(view);
  }, []);

  const cmsAdminUpdateUser = useCallback(
    async (p: {
      targetUserId: string;
      role?: UserRole;
      status?: "active" | "suspended";
      title?: string;
    }) => {
      const view = await backendClient.adminUpdateUser(p);
      setBackend(view);
    },
    []
  );

  const cmsVerifyAuditChain = useCallback(() => backendClient.verifyAuditChain(), []);
  const cmsExportSnapshot = useCallback(() => backendClient.exportSnapshotJson(), []);
  const cmsRestoreSnapshot = useCallback(async (rawJson: string) => {
    const view = await backendClient.restoreSnapshotJson(rawJson);
    setBackend(view);
  }, []);
  const cmsResetDatabase = useCallback(async () => {
    const view = await backendClient.resetDatabaseToDefaults();
    setBackend(view);
  }, []);

  const claimDailyQuest = useCallback(
    (questId: string, xp: number, title: string) => {
      if (stateRef.current.claimedQuestsToday.includes(questId)) return;
      setState((s) =>
        s.claimedQuestsToday.includes(questId)
          ? s
          : { ...s, claimedQuestsToday: [...s.claimedQuestsToday, questId] }
      );
      awardXp(xp, `Quest Complete: ${title}`);
    },
    [awardXp]
  );

  const setHilalOffset = useCallback(
    (hilalOffset: number) =>
      setState((s) => ({ ...s, hilalOffset: Math.max(-2, Math.min(2, Math.trunc(hilalOffset))) })),
    []
  );
  const setCity = useCallback((city: CityPreset) => setState((s) => ({ ...s, city })), []);
  const refreshWeather = useCallback(
    () => loadWeatherForCoords(stateRef.current.city.lat, stateRef.current.city.lng),
    [loadWeatherForCoords]
  );
  const setQiblaCalibrationOffset = useCallback(
    (deg: number) => setState((s) => ({ ...s, qiblaCalibrationOffset: Math.max(-30, Math.min(30, deg)) })),
    []
  );
  const setCalcMethod = useCallback((calcMethod: CalcMethodId) => setState((s) => ({ ...s, calcMethod })), []);
  const updatePrayerSetting = useCallback(
    (p: PrayerName, patch: Partial<PrayerSettingsMap[PrayerName]>) =>
      setState((s) => ({
        ...s,
        hasInteracted: true,
        prayerSettings: {
          ...s.prayerSettings,
          [p]: { ...s.prayerSettings[p], ...patch },
        },
      })),
    []
  );

  const logSalah = useCallback(
    (p: PrayerName, status: PrayerLogStatus) => {
      const s = stateRef.current;
      const rewards = backendRef.current.gamificationConfig.xpRewards;
      const baseKey = `salah:${p}:base`;
      const jamaatKey = `salah:${p}:jamaat`;

      setState((prev) => ({
        ...prev,
        hasInteracted: true,
        salahToday: { ...prev.salahToday, [p]: status },
      }));

      if (status !== "none") {
        if (!s.xpClaimedKeysToday.includes(baseKey)) {
          const reward = status === "jamaat" ? rewards.salahJamaat : rewards.salahOnTime;
          const newKeys = status === "jamaat" ? [baseKey, jamaatKey] : [baseKey];
          setState((prev) => ({
            ...prev,
            xpClaimedKeysToday: Array.from(new Set([...prev.xpClaimedKeysToday, ...newKeys])),
          }));
          awardXp(reward, `${p.toUpperCase()} Logged (${status})`);
        } else if (status === "jamaat" && !s.xpClaimedKeysToday.includes(jamaatKey)) {
          const bonusDelta = Math.max(0, rewards.salahJamaat - rewards.salahOnTime);
          setState((prev) => ({
            ...prev,
            xpClaimedKeysToday: Array.from(new Set([...prev.xpClaimedKeysToday, jamaatKey])),
          }));
          if (bonusDelta > 0) {
            awardXp(bonusDelta, `${p.toUpperCase()} Upgraded to Jamaat`);
          }
        }
      }
    },
    [awardXp]
  );

  const toggleSunnah = useCallback(
    (id: string) => {
      const s = stateRef.current;
      const wasDone = Boolean(s.sunnahChecks[id]);
      const sunnahKey = `sunnah:${id}`;
      setState((prev) => ({
        ...prev,
        hasInteracted: true,
        sunnahChecks: { ...prev.sunnahChecks, [id]: !prev.sunnahChecks[id] },
      }));
      if (!wasDone && !s.xpClaimedKeysToday.includes(sunnahKey)) {
        setState((prev) => ({
          ...prev,
          xpClaimedKeysToday: Array.from(new Set([...prev.xpClaimedKeysToday, sunnahKey])),
        }));
        awardXp(backendRef.current.gamificationConfig.xpRewards.sunnahCheck, "Sunnah Revived");
      }
    },
    [awardXp]
  );

  const incrementTasbih = useCallback(
    (step = 1) => {
      const safeStep = Math.max(1, Math.min(1000, Math.trunc(Number(step) || 1)));
      const s = stateRef.current;
      const prevCount = s.tasbihTotalToday;
      const nextCount = prevCount + safeStep;
      setState((prev) => ({
        ...prev,
        hasInteracted: true,
        tasbihTotalToday: prev.tasbihTotalToday + safeStep,
      }));
      const prevMilestone = Math.floor(prevCount / 33);
      const nextMilestone = Math.floor(nextCount / 33);
      if (nextMilestone > prevMilestone) {
        const milestoneKey = `tasbih:${nextMilestone}`;
        if (!s.xpClaimedKeysToday.includes(milestoneKey)) {
          setState((prev) => ({
            ...prev,
            xpClaimedKeysToday: Array.from(new Set([...prev.xpClaimedKeysToday, milestoneKey])),
          }));
          awardXp(
            backendRef.current.gamificationConfig.xpRewards.tasbihMilestone,
            `${nextMilestone * 33} Tasbihat Milestone`
          );
        }
      }
    },
    [awardXp]
  );

  const resetTasbihToday = useCallback(() => setState((s) => ({ ...s, tasbihTotalToday: 0 })), []);
  const setActiveLitany = useCallback(
    (activeLitanyId: string, tasbihTarget: number) =>
      setState((s) => ({ ...s, activeLitanyId, tasbihTarget: Math.max(1, Math.trunc(tasbihTarget) || 100) })),
    []
  );

  const addIlmPoints = useCallback((pts: number, quizTier?: number) => {
    const safePts = Number.isFinite(pts) && pts > 0 ? Math.round(pts) : 0;
    const safeTier =
      typeof quizTier === "number" && Number.isFinite(quizTier)
        ? Math.max(0, Math.min(15, Math.trunc(quizTier)))
        : undefined;
    setState((s) => ({
      ...s,
      hasInteracted: true,
      ilmPoints: s.ilmPoints + safePts,
      bestQuizTier: safeTier ? Math.max(s.bestQuizTier, safeTier) : s.bestQuizTier,
    }));
    if (safePts > 0) {
      backendClient
        .updateMyProfile({ xpDelta: safePts })
        .then((v) => {
          if (v.currentUser) setBackend(v);
        })
        .catch(() => null);
    }
  }, []);

  const logQuranAyah = useCallback((ref: string) => {
    setState((s) => {
      const alreadyLogged = s.loggedAyahsToday.includes(ref);
      return {
        ...s,
        hasInteracted: true,
        lastQuranRef: ref,
        quranVersesToday: alreadyLogged ? s.quranVersesToday : s.quranVersesToday + 1,
        loggedAyahsToday: alreadyLogged ? s.loggedAyahsToday : [...s.loggedAyahsToday, ref],
      };
    });
  }, []);

  const logSajda = useCallback((ref: string, action: "now" | "defer") => {
    setState((s) => {
      if (action === "now") {
        return {
          ...s,
          hasInteracted: true,
          sajdaCompleted: Array.from(new Set([...s.sajdaCompleted, ref])),
          sajdaQueue: s.sajdaQueue.filter((x) => x !== ref),
        };
      }
      return {
        ...s,
        hasInteracted: true,
        sajdaQueue: Array.from(new Set([...s.sajdaQueue, ref])),
      };
    });
  }, []);

  const decrementQazaUmri = useCallback(
    (p: PrayerName | "witr") =>
      setState((s) => ({
        ...s,
        hasInteracted: true,
        qazaUmriRemaining: {
          ...s.qazaUmriRemaining,
          [p]: Math.max(0, s.qazaUmriRemaining[p] - 1),
        },
      })),
    []
  );

  const setQazaUmri = useCallback(
    (counts: Record<PrayerName | "witr", number>) =>
      setState((s) => ({ ...s, hasInteracted: true, qazaUmriRemaining: { ...counts } })),
    []
  );

  const setHawlDate = useCallback(
    (hawlHijriMonth: number, hawlHijriDay: number) =>
      setState((s) => ({
        ...s,
        hawlHijriMonth: Math.max(1, Math.min(12, Math.trunc(hawlHijriMonth))),
        hawlHijriDay: Math.max(1, Math.min(30, Math.trunc(hawlHijriDay))),
      })),
    []
  );

  const addFamilyBarsi = useCallback((b: Omit<FamilyBarsi, "id">) => {
    backendClient
      .upsertBarsi({
        personName: b.personName,
        hijriMonth: b.hijriMonth,
        hijriDay: b.hijriDay,
        relation: b.relation,
        visibility: "private",
      })
      .then((view) => setBackend(view))
      .catch(() => {
        setState((s) => ({
          ...s,
          familyBarsis: [...s.familyBarsis, { ...b, id: `b-${Date.now()}` }],
        }));
      });
  }, []);

  const upsertCustomAuliya = useCallback((a: AuliyaProfile, actorNote: string) => {
    backendClient
      .upsertAuliya({ ...a, createdByName: actorNote })
      .then((view) => setBackend(view))
      .catch(() => {
        setState((s) => ({
          ...s,
          customAuliya: [...s.customAuliya.filter((x) => x.id !== a.id), a],
        }));
      });
  }, []);

  const signInUser = useCallback((user: AppUser) => setState((s) => ({ ...s, user })), []);
  const signOutUser = useCallback(() => {
    backendClient
      .logout()
      .then((v) => setBackend(v))
      .catch(() => null);
    clearPersonalLocalState();
  }, [clearPersonalLocalState]);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      familyBarsis: unifiedFamilyBarsis,
      auditLogs: unifiedAuditLogs,
      user: unifiedUser,
      hydrated,
      now,
      cityHour,
      hijri,
      schedule,
      allAuliya,
      rings,
      weather,
      weatherLoading,
      weatherError,
      gpsLoading,
      gpsError,

      themeMeta,
      setTheme,
      toggleDarkLight,
      setLang,

      backend,
      backendLoading,
      authUser: backend.currentUser,
      dynamicCalendarEvents,
      refreshBackend,
      registerAccount,
      loginAccount,
      switchDemoRole,
      logoutAccount,
      updateMyAccount,

      cmsUpsertAuliya,
      cmsDeleteAuliya,
      cmsUpsertUrs,
      cmsDeleteUrs,
      cmsReviewSubmission,
      cmsUpsertBarsi,
      cmsLogBarsiGift,
      cmsToggleBarsiPara,
      cmsDeleteBarsi,
      cmsSaveModules,
      cmsSaveZakatConfig,
      cmsSaveGamificationConfig,
      cmsSavePlatformSettings,
      cmsAdminUpdateUser,
      cmsVerifyAuditChain,
      cmsExportSnapshot,
      cmsRestoreSnapshot,
      cmsResetDatabase,

      totalXp,
      currentRank,
      nextRank,
      rankProgressPct,
      xpToast,
      awardXp,
      claimDailyQuest,

      setHilalOffset,
      setCity,
      setTimezone,
      requestGpsLocation,
      refreshWeather,
      setQiblaCalibrationOffset,
      setCalcMethod,
      updatePrayerSetting,
      logSalah,
      toggleSunnah,
      incrementTasbih,
      resetTasbihToday,
      setActiveLitany,
      addIlmPoints,
      logQuranAyah,
      logSajda,
      decrementQazaUmri,
      setQazaUmri,
      setHawlDate,
      addFamilyBarsi,
      upsertCustomAuliya,
      signInUser,
      signOutUser,
    }),
    [
      state,
      unifiedFamilyBarsis,
      unifiedAuditLogs,
      unifiedUser,
      hydrated,
      now,
      cityHour,
      hijri,
      schedule,
      allAuliya,
      rings,
      weather,
      weatherLoading,
      weatherError,
      gpsLoading,
      gpsError,
      themeMeta,
      setTheme,
      toggleDarkLight,
      setLang,
      backend,
      backendLoading,
      dynamicCalendarEvents,
      refreshBackend,
      registerAccount,
      loginAccount,
      switchDemoRole,
      logoutAccount,
      updateMyAccount,
      cmsUpsertAuliya,
      cmsDeleteAuliya,
      cmsUpsertUrs,
      cmsDeleteUrs,
      cmsReviewSubmission,
      cmsUpsertBarsi,
      cmsLogBarsiGift,
      cmsToggleBarsiPara,
      cmsDeleteBarsi,
      cmsSaveModules,
      cmsSaveZakatConfig,
      cmsSaveGamificationConfig,
      cmsSavePlatformSettings,
      cmsAdminUpdateUser,
      cmsVerifyAuditChain,
      cmsExportSnapshot,
      cmsRestoreSnapshot,
      cmsResetDatabase,
      totalXp,
      currentRank,
      nextRank,
      rankProgressPct,
      xpToast,
      awardXp,
      claimDailyQuest,
      setHilalOffset,
      setCity,
      setTimezone,
      requestGpsLocation,
      refreshWeather,
      setQiblaCalibrationOffset,
      setCalcMethod,
      updatePrayerSetting,
      logSalah,
      toggleSunnah,
      incrementTasbih,
      resetTasbihToday,
      setActiveLitany,
      addIlmPoints,
      logQuranAyah,
      logSajda,
      decrementQazaUmri,
      setQazaUmri,
      setHawlDate,
      addFamilyBarsi,
      upsertCustomAuliya,
      signInUser,
      signOutUser,
    ]
  );

  return (
    <LiveClockProvider>
      <AppContext.Provider value={value}>{children}</AppContext.Provider>
    </LiveClockProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
