import {
  Coordinates,
  CalculationMethod,
  PrayerTimes,
  Madhab,
  Qibla,
  SunnahTimes,
  CalculationParameters,
} from "adhan";

export type PrayerName = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

export type CalcMethodId =
  | "Karachi"
  | "MuslimWorldLeague"
  | "UmmAlQura"
  | "MoonsightingCommittee"
  | "NorthAmerica"
  | "Turkey";

export interface PrayerCustomConfig {
  mode: "offset" | "fixed";
  offsetMinutes: number; // e.g., +15 min after Azan
  fixedTime: string; // HH:mm 24h e.g., "13:15"
  manualAdjustMinutes: number; // ± minutes calibration
  azanAudioEnabled: boolean;
  salawatBeforeAzan: boolean;
  preJamaatAlertMinutes: 5 | 10 | 0;
}

export type PrayerSettingsMap = Record<PrayerName, PrayerCustomConfig>;

export const DEFAULT_PRAYER_SETTINGS: PrayerSettingsMap = {
  fajr: { mode: "offset", offsetMinutes: 25, fixedTime: "05:30", manualAdjustMinutes: 0, azanAudioEnabled: true, salawatBeforeAzan: true, preJamaatAlertMinutes: 10 },
  dhuhr: { mode: "offset", offsetMinutes: 15, fixedTime: "13:15", manualAdjustMinutes: 0, azanAudioEnabled: true, salawatBeforeAzan: true, preJamaatAlertMinutes: 10 },
  asr: { mode: "offset", offsetMinutes: 15, fixedTime: "16:30", manualAdjustMinutes: 0, azanAudioEnabled: true, salawatBeforeAzan: false, preJamaatAlertMinutes: 5 },
  maghrib: { mode: "offset", offsetMinutes: 5, fixedTime: "18:05", manualAdjustMinutes: 0, azanAudioEnabled: true, salawatBeforeAzan: true, preJamaatAlertMinutes: 5 },
  isha: { mode: "offset", offsetMinutes: 15, fixedTime: "20:00", manualAdjustMinutes: 0, azanAudioEnabled: true, salawatBeforeAzan: true, preJamaatAlertMinutes: 10 },
};

export interface CityPreset {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  /** IANA timezone, e.g. "Asia/Kolkata". Undefined = viewer's device timezone (GPS). */
  tz?: string;
}

export const CITY_PRESETS: CityPreset[] = [
  { id: "ajmer", name: "Ajmer Sharif", country: "India", lat: 26.4499, lng: 74.6399, tz: "Asia/Kolkata" },
  { id: "bareilly", name: "Bareilly Sharif", country: "India", lat: 28.367, lng: 79.4304, tz: "Asia/Kolkata" },
  { id: "delhi", name: "Delhi", country: "India", lat: 28.6139, lng: 77.209, tz: "Asia/Kolkata" },
  { id: "mumbai", name: "Mumbai", country: "India", lat: 19.076, lng: 72.8777, tz: "Asia/Kolkata" },
  { id: "hyderabad", name: "Hyderabad", country: "India", lat: 17.385, lng: 78.4867, tz: "Asia/Kolkata" },
  { id: "karachi", name: "Karachi", country: "Pakistan", lat: 24.8607, lng: 67.0011, tz: "Asia/Karachi" },
  { id: "lahore", name: "Lahore (Data Darbar)", country: "Pakistan", lat: 31.5763, lng: 74.3046, tz: "Asia/Karachi" },
  { id: "dhaka", name: "Dhaka", country: "Bangladesh", lat: 23.8103, lng: 90.4125, tz: "Asia/Dhaka" },
  { id: "baghdad", name: "Baghdad Sharif", country: "Iraq", lat: 33.3152, lng: 44.3661, tz: "Asia/Baghdad" },
  { id: "makkah", name: "Makkah al-Mukarramah", country: "Saudi Arabia", lat: 21.4225, lng: 39.8262, tz: "Asia/Riyadh" },
  { id: "madinah", name: "Madinah al-Munawwarah", country: "Saudi Arabia", lat: 24.4672, lng: 39.6112, tz: "Asia/Riyadh" },
  { id: "doha", name: "Doha", country: "Qatar", lat: 25.2854, lng: 51.531, tz: "Asia/Qatar" },
  { id: "dubai", name: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708, tz: "Asia/Dubai" },
  { id: "istanbul", name: "Istanbul", country: "Türkiye", lat: 41.0082, lng: 28.9784, tz: "Europe/Istanbul" },
  { id: "cairo", name: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357, tz: "Africa/Cairo" },
  { id: "london", name: "London", country: "UK", lat: 51.5074, lng: -0.1278, tz: "Europe/London" },
  { id: "birmingham", name: "Birmingham", country: "UK", lat: 52.4862, lng: -1.8904, tz: "Europe/London" },
  { id: "toronto", name: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832, tz: "America/Toronto" },
  { id: "newyork", name: "New York", country: "USA", lat: 40.7128, lng: -74.006, tz: "America/New_York" },
  { id: "chicago", name: "Chicago", country: "USA", lat: 41.8781, lng: -87.6298, tz: "America/Chicago" },
  { id: "houston", name: "Houston", country: "USA", lat: 29.7604, lng: -95.3698, tz: "America/Chicago" },
  { id: "losangeles", name: "Los Angeles", country: "USA", lat: 34.0522, lng: -118.2437, tz: "America/Los_Angeles" },
];

const TIMEZONE_ALIAS_MAP: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Rangoon": "Asia/Yangon",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "Europe/Kiev": "Europe/Kyiv",
  "US/Eastern": "America/New_York",
  "US/Central": "America/Chicago",
  "US/Mountain": "America/Denver",
  "US/Pacific": "America/Los_Angeles",
  GMT: "UTC",
  "Etc/GMT": "UTC",
  "Etc/UTC": "UTC",
};

/** Normalize legacy IANA/CLDR timezone aliases (e.g. Asia/Calcutta -> Asia/Kolkata). */
export function normalizeTimezoneId(tz?: string): string | undefined {
  if (!tz) return undefined;
  const trimmed = tz.trim();
  if (!trimmed) return undefined;
  return TIMEZONE_ALIAS_MAP[trimmed] || trimmed;
}

/** Pick the preset whose timezone matches the viewer's device, used on first launch. */
export function detectCityFromDevice(): CityPreset | null {
  try {
    const rawTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tz = normalizeTimezoneId(rawTz);
    return CITY_PRESETS.find((c) => c.tz === tz) || null;
  } catch {
    return null;
  }
}

// ---- Timezone helpers -------------------------------------------------------

let displayTimeZone: string | undefined;

/** Set the timezone used by formatTime (the selected city's timezone). */
export function setDisplayTimeZone(tz: string | undefined) {
  displayTimeZone = normalizeTimezoneId(tz);
}

/** Calendar parts (Y/M/D/h/m/s + isFriday) of an instant as seen in a timezone, safely falling back to UTC. */
export function zonedParts(d: Date, tz?: string) {
  const safeDate = !d || Number.isNaN(d.getTime()) ? new Date() : d;
  const normTz = normalizeTimezoneId(tz);
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: normTz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      weekday: "short",
      hourCycle: "h23",
    });
    const p: Record<string, number> = {};
    let weekday = "";
    for (const part of fmt.formatToParts(safeDate)) {
      if (part.type === "weekday") {
        weekday = part.value;
      } else if (part.type !== "literal") {
        p[part.type] = parseInt(part.value, 10);
      }
    }
    return {
      year: p.year,
      month: p.month,
      day: p.day,
      hour: p.hour % 24,
      minute: p.minute,
      second: p.second,
      isFriday: weekday === "Fri",
    };
  } catch {
    return {
      year: safeDate.getUTCFullYear(),
      month: safeDate.getUTCMonth() + 1,
      day: safeDate.getUTCDate(),
      hour: safeDate.getUTCHours(),
      minute: safeDate.getUTCMinutes(),
      second: safeDate.getUTCSeconds(),
      isFriday: safeDate.getUTCDay() === 5,
    };
  }
}

/**
 * The exact UTC instant for wall-clock `y-m-d h:m` in timezone `tz`.
 * Uses 2-pass convergence so spring-forward and fall-back DST transitions resolve with 0-minute error.
 */
export function zonedWallTimeToDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  tz?: string
): Date {
  const normTz = normalizeTimezoneId(tz);
  if (!normTz) return new Date(year, month - 1, day, hour, minute, 0, 0);
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const p1 = zonedParts(new Date(guess), normTz);
  const asUtc1 = Date.UTC(p1.year, p1.month - 1, p1.day, p1.hour, p1.minute);
  const t1 = guess - (asUtc1 - guess);
  const p2 = zonedParts(new Date(t1), normTz);
  const asUtc2 = Date.UTC(p2.year, p2.month - 1, p2.day, p2.hour, p2.minute);
  return new Date(t1 - (asUtc2 - guess));
}

export interface RakatUnit {
  id: string;
  rakaat: number;
  type: "Sunnah Mu'akkadah" | "Sunnah Ghayr Mu'akkadah" | "Fard" | "Wajib Witr" | "Nafl";
  timing: "Before Fard" | "Fard" | "After Fard";
  shortLabel: string;
  fiqhNote: string;
}

export const HANAFI_JUMUAH_RAKAT_GUIDE: { totalRakaat: number; summary: string; units: RakatUnit[] } = {
  totalRakaat: 14,
  summary: "4 Sunnah Mu'akkadah + 2 Fard Jumu'ah + 4 Sunnah Mu'akkadah + 2 Sunnah Mu'akkadah + 2 Nafl (14 Rak'at Total)",
  units: [
    {
      id: "jumuah-sunnah-pre-4",
      rakaat: 4,
      type: "Sunnah Mu'akkadah",
      timing: "Before Fard",
      shortLabel: "4 Sunnah Qabliyyah",
      fiqhNote: "Emphasized 4-Rak'at Sunnah Mu'akkadah performed before the Khutbah begins.",
    },
    {
      id: "jumuah-fard-2",
      rakaat: 2,
      type: "Fard",
      timing: "Fard",
      shortLabel: "2 Fard Jumu'ah (Jahri)",
      fiqhNote: "Congregational Fard preceded by two Khutbahs; recited aloud (Jahri) by the Imam.",
    },
    {
      id: "jumuah-sunnah-post-4",
      rakaat: 4,
      type: "Sunnah Mu'akkadah",
      timing: "After Fard",
      shortLabel: "4 Sunnah Ba'diyyah",
      fiqhNote: "4-Rak'at Sunnah Mu'akkadah with one Salam after Jumu'ah Fard (Sahih Muslim #881).",
    },
    {
      id: "jumuah-sunnah-post-2",
      rakaat: 2,
      type: "Sunnah Mu'akkadah",
      timing: "After Fard",
      shortLabel: "2 Sunnah (Post-Jumu'ah)",
      fiqhNote: "Additional 2 Rak'at Sunnah Mu'akkadah uniting the narrations of 4 and 2 after Jumu'ah (Bahar-e-Shariat).",
    },
    {
      id: "jumuah-nafl-post-2",
      rakaat: 2,
      type: "Nafl",
      timing: "After Fard",
      shortLabel: "2 Nafl (Waqt-e-Jumu'ah)",
      fiqhNote: "Optional 2 Rak'at Nafl completing the 14 Rak'at Friday Jumu'ah sequence.",
    },
  ],
};

export const HANAFI_RAKAT_GUIDE: Record<PrayerName, { totalRakaat: number; summary: string; units: RakatUnit[] }> = {
  fajr: {
    totalRakaat: 4,
    summary: "2 Sunnah Mu'akkadah + 2 Fard (4 Rak'at Total)",
    units: [
      {
        id: "fajr-sunnah-2",
        rakaat: 2,
        type: "Sunnah Mu'akkadah",
        timing: "Before Fard",
        shortLabel: "2 Sunnah (Pre-Fard)",
        fiqhNote: "Most emphasized Sunnah of the day—more beloved than the world and all it contains (Sahih Muslim).",
      },
      {
        id: "fajr-fard-2",
        rakaat: 2,
        type: "Fard",
        timing: "Fard",
        shortLabel: "2 Fard",
        fiqhNote: "Recited aloud (Jahri) with Masnoon Tiwal-e-Mufassal Qira'at.",
      },
    ],
  },
  dhuhr: {
    totalRakaat: 12,
    summary: "4 Sunnah Mu'akkadah + 4 Fard + 2 Sunnah Mu'akkadah + 2 Nafl (12 Rak'at Total)",
    units: [
      {
        id: "dhuhr-sunnah-pre-4",
        rakaat: 4,
        type: "Sunnah Mu'akkadah",
        timing: "Before Fard",
        shortLabel: "4 Sunnah (Pre-Fard)",
        fiqhNote: "Offered in a single 4-Rak'at unit with one Salam in Hanafi fiqh.",
      },
      {
        id: "dhuhr-fard-4",
        rakaat: 4,
        type: "Fard",
        timing: "Fard",
        shortLabel: "4 Fard",
        fiqhNote: "Silent recitation (Sirri); on Friday replaced by 2 Fard of Jumu'ah + 4 & 2 Sunnah after.",
      },
      {
        id: "dhuhr-sunnah-post-2",
        rakaat: 2,
        type: "Sunnah Mu'akkadah",
        timing: "After Fard",
        shortLabel: "2 Sunnah (Post-Fard)",
        fiqhNote: "Emphasized Sunnah immediately following the 4 Fard of Dhuhr.",
      },
      {
        id: "dhuhr-nafl-post-2",
        rakaat: 2,
        type: "Nafl",
        timing: "After Fard",
        shortLabel: "2 Nafl",
        fiqhNote: "Completes 12 Rak'at of Dhuhr; whoever prays 4 before and 4 after Dhuhr is shielded from the Fire (Tirmidhi).",
      },
    ],
  },
  asr: {
    totalRakaat: 8,
    summary: "4 Sunnah Ghayr Mu'akkadah + 4 Fard (8 Rak'at Total)",
    units: [
      {
        id: "asr-sunnah-pre-4",
        rakaat: 4,
        type: "Sunnah Ghayr Mu'akkadah",
        timing: "Before Fard",
        shortLabel: "4 Sunnah Ghayr Mu'akkadah",
        fiqhNote: "Prophetic Dua: 'May Allah have mercy on the person who prays 4 Rak'at before Asr' (Abu Dawud, Tirmidhi).",
      },
      {
        id: "asr-fard-4",
        rakaat: 4,
        type: "Fard",
        timing: "Fard",
        shortLabel: "4 Fard (Mithlayn)",
        fiqhNote: "Salat al-Wusta (Middle Prayer); no Nafl prayer is offered after Asr Fard until Maghrib.",
      },
    ],
  },
  maghrib: {
    totalRakaat: 7,
    summary: "3 Fard + 2 Sunnah Mu'akkadah + 2 Nafl (+ 6 Awwabin Nafl optional)",
    units: [
      {
        id: "maghrib-fard-3",
        rakaat: 3,
        type: "Fard",
        timing: "Fard",
        shortLabel: "3 Fard",
        fiqhNote: "Offered promptly after sunset with short Qisar-e-Mufassal Surahs.",
      },
      {
        id: "maghrib-sunnah-post-2",
        rakaat: 2,
        type: "Sunnah Mu'akkadah",
        timing: "After Fard",
        shortLabel: "2 Sunnah (Post-Fard)",
        fiqhNote: "Emphasized Sunnah after Maghrib Fard.",
      },
      {
        id: "maghrib-nafl-2",
        rakaat: 2,
        type: "Nafl",
        timing: "After Fard",
        shortLabel: "2 Nafl (+ Awwabin)",
        fiqhNote: "2 Nafl (or 6 Rak'at Salat al-Awwabin in sets of 2, carrying reward of 12 years of worship).",
      },
    ],
  },
  isha: {
    totalRakaat: 17,
    summary: "4 Sunnah Ghayr Mu'akkadah + 4 Fard + 2 Sunnah Mu'akkadah + 2 Nafl + 3 Wajib Witr + 2 Nafl (17 Rak'at)",
    units: [
      {
        id: "isha-sunnah-pre-4",
        rakaat: 4,
        type: "Sunnah Ghayr Mu'akkadah",
        timing: "Before Fard",
        shortLabel: "4 Sunnah Ghayr Mu'akkadah",
        fiqhNote: "Mustahab / Sunnah Ghayr Mu'akkadah before Isha Fard.",
      },
      {
        id: "isha-fard-4",
        rakaat: 4,
        type: "Fard",
        timing: "Fard",
        shortLabel: "4 Fard",
        fiqhNote: "Praying Isha in Jamaat carries the reward of standing half the night in prayer (Sahih Muslim).",
      },
      {
        id: "isha-sunnah-post-2",
        rakaat: 2,
        type: "Sunnah Mu'akkadah",
        timing: "After Fard",
        shortLabel: "2 Sunnah (Post-Fard)",
        fiqhNote: "Emphasized Sunnah after Isha Fard.",
      },
      {
        id: "isha-nafl-pre-witr-2",
        rakaat: 2,
        type: "Nafl",
        timing: "After Fard",
        shortLabel: "2 Nafl (Before Witr)",
        fiqhNote: "2 Rak'at Nafl before offering Salat al-Witr.",
      },
      {
        id: "isha-witr-3",
        rakaat: 3,
        type: "Wajib Witr",
        timing: "After Fard",
        shortLabel: "3 Wajib Witr (Dua-e-Qunoot)",
        fiqhNote: "Wajib in Hanafi fiqh: 3 Rak'at with one Salam and Takbir + Dua-e-Qunoot in the 3rd Rak'at before Ruku.",
      },
      {
        id: "isha-nafl-post-witr-2",
        rakaat: 2,
        type: "Nafl",
        timing: "After Fard",
        shortLabel: "2 Nafl (After Witr)",
        fiqhNote: "Seals the nightly Isha prayer sequence.",
      },
    ],
  },
};

export interface ComputedPrayerRow {
  name: PrayerName;
  label: string;
  azanTime: Date;
  jamaatTime: Date;
  config: PrayerCustomConfig;
  isConflict: boolean; // True if Jamaat is before Azan, after Waqt end, or inside a Makruh window
}

export interface MakruhWindow {
  id: "sunrise" | "zawal" | "sunset";
  label: string;
  start: Date;
  end: Date;
  description: string;
}

export interface HanafiPrayerSchedule {
  rows: ComputedPrayerRow[];
  sunrise: Date;
  ishraq: Date;
  chasht: Date;
  dahwaKubra: Date;
  sunset: Date;
  tahajjudStart: Date;
  qiblaBearing: number;
  makruhWindows: MakruhWindow[];
  activeMakruh: MakruhWindow | null;
  nextPrayer: ComputedPrayerRow;
  currentWaqt: PrayerName | "duha" | "isha_late" | "makruh";
  isFriday: boolean;
}

function getMethodParams(methodId: CalcMethodId): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case "MuslimWorldLeague":
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case "UmmAlQura":
      params = CalculationMethod.UmmAlQura();
      break;
    case "MoonsightingCommittee":
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case "NorthAmerica":
      params = CalculationMethod.NorthAmerica();
      break;
    case "Turkey":
      params = CalculationMethod.Turkey();
      break;
    case "Karachi":
    default:
      params = CalculationMethod.Karachi();
      break;
  }
  // Strictly lock to Hanafi Madhhab (Asr at Mithlayn) per PRD Section 3 Module 3
  params.madhab = Madhab.Hanafi;
  return params;
}

function addMinutes(d: Date, mins: number): Date {
  return new Date(d.getTime() + mins * 60000);
}

function parseFixedTime(
  y: number,
  mo: number,
  d: number,
  hhmm: string,
  tz?: string,
  allowPostMidnightNextDay = false
): Date {
  const [hStr, mStr] = hhmm.split(":");
  const h = Math.min(23, Math.max(0, parseInt(hStr || "12", 10) || 0));
  const m = Math.min(59, Math.max(0, parseInt(mStr || "0", 10) || 0));
  const targetDay = allowPostMidnightNextDay && h < 4 ? d + 1 : d;
  return zonedWallTimeToDate(y, mo, targetDay, h, m, tz);
}

export function computeHanafiSchedule(
  lat: number,
  lng: number,
  date: Date,
  methodId: CalcMethodId,
  settings: PrayerSettingsMap,
  tz?: string
): HanafiPrayerSchedule {
  const safeLat = Number.isFinite(lat) ? Math.max(-89.9, Math.min(89.9, lat)) : 26.4499;
  const safeLng = Number.isFinite(lng) ? Math.max(-180, Math.min(180, lng)) : 74.6399;
  const normTz = normalizeTimezoneId(tz);
  const coords = new Coordinates(safeLat, safeLng);
  const params = getMethodParams(methodId);
  // Use the calendar day as seen in the city's timezone (adhan reads local Y/M/D only)
  const cityDay = zonedParts(date, normTz);
  const pt = new PrayerTimes(coords, new Date(cityDay.year, cityDay.month - 1, cityDay.day), params);
  const tomorrowPt = new PrayerTimes(coords, new Date(cityDay.year, cityDay.month - 1, cityDay.day + 1), params);

  const labels: Record<PrayerName, string> = {
    fajr: "Fajr",
    dhuhr: cityDay.isFriday ? "Jumu'ah" : "Dhuhr",
    asr: "Asr (Hanafi Mithlayn)",
    maghrib: "Maghrib",
    isha: "Isha",
  };

  const baseTimes: Record<PrayerName, Date> = {
    fajr: pt.fajr,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };

  const rawRows: ComputedPrayerRow[] = (["fajr", "dhuhr", "asr", "maghrib", "isha"] as PrayerName[]).map(
    (name) => {
      const cfg = settings[name] ?? DEFAULT_PRAYER_SETTINGS[name];
      const manualAdj = Number.isFinite(cfg.manualAdjustMinutes) ? cfg.manualAdjustMinutes : 0;
      const offsetMins = Math.max(0, Number.isFinite(cfg.offsetMinutes) ? cfg.offsetMinutes : 0);
      const azanTime = addMinutes(baseTimes[name], manualAdj);
      let jamaatTime: Date;
      if (cfg.mode === "fixed") {
        jamaatTime = parseFixedTime(
          cityDay.year,
          cityDay.month,
          cityDay.day,
          cfg.fixedTime,
          normTz,
          name === "isha"
        );
      } else {
        jamaatTime = addMinutes(azanTime, offsetMins);
      }
      return {
        name,
        label: labels[name],
        azanTime,
        jamaatTime,
        config: { ...cfg, offsetMinutes: offsetMins, manualAdjustMinutes: manualAdj },
        isConflict: false,
      };
    }
  );

  // Hanafi Nafl & Makruh Tahrimi windows
  const sunrise = pt.sunrise;
  const sunset = pt.sunset;
  const ishraq = addMinutes(sunrise, 20);
  // Dahwa-e-Kubra (Nisf an-Nahar ash-Shar'i): midpoint between Subh Sadiq (Fajr) and Sunset
  const dahwaKubra = new Date((pt.fajr.getTime() + sunset.getTime()) / 2);
  // Optimal Chasht / Duha midpoint between Ishraq and Dahwa-e-Kubra
  const chasht = new Date(
    ishraq.getTime() + Math.max(0, dahwaKubra.getTime() - ishraq.getTime()) * 0.4
  );

  // Hanafi midday Makruh Tahrimi precautionary window: Dahwa-e-Kubra through Dhuhr entry (Bahar-e-Shariat)
  const zawalEnd = rawRows[1].azanTime;
  const zawalStart =
    dahwaKubra.getTime() < zawalEnd.getTime() ? dahwaKubra : addMinutes(zawalEnd, -8);

  const makruhWindows: MakruhWindow[] = [
    {
      id: "sunrise",
      label: "Tulu-e-Aftab (Sunrise Prohibition)",
      start: sunrise,
      end: ishraq,
      description: "Salah and Sajda-e-Tilawat are Makruh Tahrimi for 20 minutes after sunrise.",
    },
    {
      id: "zawal",
      label: "Dahwa-e-Kubra / Zawal (Midday Prohibition)",
      start: zawalStart,
      end: zawalEnd,
      description:
        "Midday precautionary prohibition from Nisf an-Nahar ash-Shar'i (Dahwa-e-Kubra) until Dhuhr enters (Bahar-e-Shariat).",
    },
    {
      id: "sunset",
      label: "Ghurub-e-Aftab (Sunset Yellowing)",
      start: addMinutes(sunset, -20),
      end: sunset,
      description: "20 minutes before sunset (only that day's Asr may be offered with Karahat).",
    },
  ];

  // Validate Jamaat conflicts against Azan start, Waqt end, and Makruh windows
  const tomorrowFajrAzan = addMinutes(
    tomorrowPt.fajr,
    Number.isFinite(rawRows[0].config.manualAdjustMinutes) ? rawRows[0].config.manualAdjustMinutes : 0
  );
  const waqtEnds: Record<PrayerName, Date> = {
    fajr: sunrise,
    dhuhr: rawRows[2].azanTime,
    asr: sunset,
    maghrib: rawRows[4].azanTime,
    isha: tomorrowFajrAzan,
  };

  const rows: ComputedPrayerRow[] = rawRows.map((row) => {
    const jMs = row.jamaatTime.getTime();
    const aMs = row.azanTime.getTime();
    const endMs = waqtEnds[row.name].getTime();
    const inMakruh = makruhWindows.some((w) => jMs >= w.start.getTime() && jMs < w.end.getTime());
    const isConflict = jMs < aMs || jMs >= endMs || inMakruh;
    return { ...row, isConflict };
  });

  const nowMs = date.getTime();
  const activeMakruh =
    makruhWindows.find((w) => nowMs >= w.start.getTime() && nowMs < w.end.getTime()) || null;

  // Compute exact tomorrow's Fajr row when all of today's Jamaats have passed
  const upcoming = rows.find((r) => r.jamaatTime.getTime() > nowMs);
  let nextPrayer: ComputedPrayerRow;
  if (upcoming) {
    nextPrayer = upcoming;
  } else {
    const fajrCfg = rows[0].config;
    const nextFajrJamaat =
      fajrCfg.mode === "fixed"
        ? parseFixedTime(cityDay.year, cityDay.month, cityDay.day + 1, fajrCfg.fixedTime, normTz)
        : addMinutes(tomorrowFajrAzan, fajrCfg.offsetMinutes);
    nextPrayer = {
      ...rows[0],
      azanTime: tomorrowFajrAzan,
      jamaatTime: nextFajrJamaat,
      isConflict: nextFajrJamaat.getTime() < tomorrowFajrAzan.getTime() || nextFajrJamaat.getTime() >= tomorrowPt.sunrise.getTime(),
    };
  }

  // Post-midnight Tahajjud belongs to the ongoing night (yesterday's Maghrib -> today's Fajr)
  let tahajjudStart: Date;
  if (nowMs < rows[0].azanTime.getTime()) {
    const yesterdayPt = new PrayerTimes(coords, new Date(cityDay.year, cityDay.month - 1, cityDay.day - 1), params);
    tahajjudStart = new SunnahTimes(yesterdayPt).lastThirdOfTheNight;
  } else {
    tahajjudStart = new SunnahTimes(pt).lastThirdOfTheNight;
  }

  let currentWaqt: PrayerName | "duha" | "isha_late" | "makruh" = "isha_late";
  if (activeMakruh) {
    currentWaqt = "makruh";
  } else if (nowMs >= rows[0].azanTime.getTime() && nowMs < sunrise.getTime()) {
    currentWaqt = "fajr";
  } else if (nowMs >= ishraq.getTime() && nowMs < zawalStart.getTime()) {
    currentWaqt = "duha";
  } else if (nowMs >= rows[1].azanTime.getTime() && nowMs < rows[2].azanTime.getTime()) {
    currentWaqt = "dhuhr";
  } else if (nowMs >= rows[2].azanTime.getTime() && nowMs < sunset.getTime()) {
    currentWaqt = "asr";
  } else if (nowMs >= rows[3].azanTime.getTime() && nowMs < rows[4].azanTime.getTime()) {
    currentWaqt = "maghrib";
  } else if (nowMs >= rows[4].azanTime.getTime()) {
    currentWaqt = "isha";
  }

  return {
    rows,
    sunrise,
    ishraq,
    chasht,
    dahwaKubra,
    sunset,
    tahajjudStart,
    qiblaBearing: Number(Qibla(coords).toFixed(1)),
    makruhWindows,
    activeMakruh,
    nextPrayer,
    currentWaqt,
    isFriday: cityDay.isFriday,
  };
}

export function formatTime(d: Date, tz?: string, locale?: string): string {
  if (!d || Number.isNaN(d.getTime())) return "—";
  const normTz = normalizeTimezoneId(tz) || displayTimeZone;
  try {
    return d.toLocaleTimeString(locale || [], {
      hour: "2-digit",
      minute: "2-digit",
      ...(normTz ? { timeZone: normTz } : {}),
    });
  } catch {
    try {
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "—";
    }
  }
}

export function formatCountdown(target: Date, now: Date): string {
  if (!target || !now || Number.isNaN(target.getTime()) || Number.isNaN(now.getTime())) {
    return "00:00:00";
  }
  const diff = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
