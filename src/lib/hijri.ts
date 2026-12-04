export interface HijriDateInfo {
  day: number;
  month: number;
  monthName: string;
  year: number;
  formatted: string;
  weekday: string;
  isFriday: boolean;
  isAyyamAlBeed: boolean;
  isGyarhviSharif: boolean;
}

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  "Jumada al-Ula",
  "Jumada al-Akhirah",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qi'dah",
  "Dhu al-Hijjah",
];

/** Standard tabular lunar month lengths (odd months 30, even months 29; 354-day base year). */
const HIJRI_MONTH_LENGTHS = [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29];
const HIJRI_YEAR_DAYS = 354;

export interface IslamicEvent {
  month: number;
  day: number;
  title: string;
  subtitle: string;
  auliyaId?: string;
  type: "urs" | "sacred" | "fasting";
}

export const SACRED_EVENTS: IslamicEvent[] = [
  { month: 1, day: 10, title: "Yaum-e-Ashura", subtitle: "10 Muharram — Martyrdom of Imam Husayn (رضي الله عنه)", type: "sacred" },
  { month: 2, day: 20, title: "Urs Data Ganj Bakhsh", subtitle: "20 Safar — Syed Ali Hujwiri (Lahore)", auliyaId: "data-ganj-bakhsh", type: "urs" },
  { month: 2, day: 25, title: "Urs-e-Razavi", subtitle: "25 Safar — Ala Hazrat Imam Ahmad Raza Khan", auliyaId: "ala-hazrat", type: "urs" },
  { month: 2, day: 28, title: "Urs Mujaddid Alf Thani", subtitle: "28 Safar — Shaikh Ahmad Sirhindi", auliyaId: "mujaddid-alf-thani", type: "urs" },
  { month: 3, day: 12, title: "Eid Milad-un-Nabi ﷺ", subtitle: "12 Rabi' al-Awwal — Blessed Birth of the Prophet ﷺ", type: "sacred" },
  { month: 4, day: 11, title: "Bari Gyarhvi Sharif", subtitle: "11 Rabi' al-Thani — Urs of Ghaus-e-Azam (Baghdad)", auliyaId: "ghaus-e-azam", type: "urs" },
  { month: 4, day: 18, title: "Urs Nizamuddin Auliya", subtitle: "18 Rabi' al-Thani — Mahboob-e-Ilahi (Delhi)", auliyaId: "nizamuddin-auliya", type: "urs" },
  { month: 7, day: 6, title: "Chhati Sharif (Urs Ajmer)", subtitle: "6 Rajab — Khwaja Moinuddin Chishti (Ajmer)", auliyaId: "khwaja-moinuddin", type: "urs" },
  { month: 7, day: 27, title: "Shab-e-Mi'raj", subtitle: "27 Rajab — Night of the Heavenly Ascension", type: "sacred" },
  { month: 8, day: 15, title: "Shab-e-Barat", subtitle: "15 Sha'ban — Night of Forgiveness & Destiny", type: "sacred" },
  { month: 9, day: 27, title: "Shab-e-Qadr (27th Night)", subtitle: "27 Ramadan — Night Better Than a Thousand Months", type: "sacred" },
  { month: 11, day: 16, title: "Urs Khwaja Banda Nawaz", subtitle: "15–17 Dhu al-Qi'dah — Gulbarga Sharif", auliyaId: "banda-nawaz", type: "urs" },
];

/** Extract Gregorian (year, month, day, weekday) in `tz` safely (falls back to UTC/local). */
function getZonedGregorianCalendar(
  date: Date,
  tz?: string
): { year: number; month: number; day: number; weekday: string; isFriday: boolean } {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  try {
    const opts: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "long",
      ...(tz ? { timeZone: tz } : {}),
    };
    const parts = new Intl.DateTimeFormat("en-US", opts).formatToParts(safeDate);
    const year = parseInt(parts.find((p) => p.type === "year")?.value || "2026", 10);
    const month = parseInt(parts.find((p) => p.type === "month")?.value || "1", 10);
    const day = parseInt(parts.find((p) => p.type === "day")?.value || "1", 10);
    const weekday = parts.find((p) => p.type === "weekday")?.value || "Friday";
    return { year, month, day, weekday, isFriday: weekday === "Friday" };
  } catch {
    const weekday = safeDate.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
    return {
      year: safeDate.getUTCFullYear(),
      month: safeDate.getUTCMonth() + 1,
      day: safeDate.getUTCDate(),
      weekday,
      isFriday: weekday === "Friday",
    };
  }
}

/**
 * Convert a Gregorian instant into Hijri date using city-local calendar date,
 * optional `hilalOffset` (-2..+2 days), and `afterMaghrib` (+1 Islamic night rollover).
 * Uses UTC noon calendar arithmetic so 23h/25h DST transitions never drop or duplicate days.
 */
export function getHijriDate(
  date: Date,
  hilalOffset: number = 0,
  tz?: string,
  afterMaghrib: boolean = false
): HijriDateInfo {
  const cal = getZonedGregorianCalendar(date, tz);
  const clampedOffset = Number.isFinite(hilalOffset) ? Math.trunc(hilalOffset) : 0;
  const totalDayOffset = clampedOffset + (afterMaghrib ? 1 : 0);
  // UTC noon on the city's civil date plus exact calendar-day offset — completely immune to DST
  const civilNoonUtc = new Date(Date.UTC(cal.year, cal.month - 1, cal.day + totalDayOffset, 12, 0, 0));

  try {
    const fmt = new Intl.DateTimeFormat("en-TN-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    const parts = fmt.formatToParts(civilNoonUtc);
    const day = parseInt(parts.find((p) => p.type === "day")?.value || "0", 10);
    const month = parseInt(parts.find((p) => p.type === "month")?.value || "0", 10);
    const year = parseInt(parts.find((p) => p.type === "year")?.value || "0", 10);

    // Guard against runtimes lacking ICU islamic-umalqura data (which silently fall back to Gregorian year ~2026)
    if (!Number.isFinite(year) || year < 1300 || year > 1600 || month < 1 || month > 12 || day < 1 || day > 30) {
      throw new Error("ICU islamic-umalqura unavailable");
    }

    const monthName = HIJRI_MONTHS[(month - 1 + 12) % 12] || "Muharram";
    return {
      day,
      month,
      monthName,
      year,
      formatted: `${day} ${monthName} ${year} AH`,
      weekday: cal.weekday,
      isFriday: cal.isFriday,
      isAyyamAlBeed: day === 13 || day === 14 || day === 15,
      isGyarhviSharif: day === 11,
    };
  } catch {
    // Offline tabular Islamic calendar fallback (Kuwaiti algorithm) using exact UTC civil noon
    const jd = Math.floor(civilNoonUtc.getTime() / 86400000) + 2440588;
    const l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    const l2 = l - 10631 * n + 354;
    const j =
      Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
      Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
    const l3 =
      l2 -
      Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
      29;
    const month = Math.floor((24 * l3) / 709);
    const day = l3 - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    const monthName = HIJRI_MONTHS[(month - 1 + 12) % 12] || "Muharram";
    return {
      day,
      month,
      monthName,
      year,
      formatted: `${day} ${monthName} ${year} AH`,
      weekday: cal.weekday,
      isFriday: cal.isFriday,
      isAyyamAlBeed: day === 13 || day === 14 || day === 15,
      isGyarhviSharif: day === 11,
    };
  }
}

/**
 * Day-of-Hijri-year index (0..353) using true alternating 30/29-day lunar month lengths
 * so month 10 day 30 never collides with month 11 day 1 and month 12 day 30 never wraps to 0.
 */
function hijriDayOfYear(month: number, day: number): number {
  const m = Math.max(1, Math.min(12, Math.trunc(month)));
  const maxDay = HIJRI_MONTH_LENGTHS[m - 1] ?? 29;
  const d = Math.max(1, Math.min(maxDay, Math.trunc(day)));
  let total = 0;
  for (let i = 0; i < m - 1; i++) {
    total += HIJRI_MONTH_LENGTHS[i];
  }
  return total + (d - 1);
}

/** Accurate lunar days remaining (0..353) from `(currMonth, currDay)` until `(targetMonth, targetDay)`. */
export function hijriDaysUntil(
  currMonth: number,
  currDay: number,
  targetMonth: number,
  targetDay: number
): number {
  const currIdx = hijriDayOfYear(currMonth, currDay);
  const targetIdx = hijriDayOfYear(targetMonth, targetDay);
  return (targetIdx - currIdx + HIJRI_YEAR_DAYS) % HIJRI_YEAR_DAYS;
}

export function getEventsForHijri(
  month: number,
  day: number,
  events: IslamicEvent[] = SACRED_EVENTS
): IslamicEvent[] {
  return events.filter((ev) => ev.month === month && ev.day === day);
}

export function getUpcomingEvents(
  month: number,
  day: number,
  events: IslamicEvent[] = SACRED_EVENTS,
  limit = 4
): IslamicEvent[] {
  return events
    .slice()
    .sort((a, b) => {
      const da = hijriDaysUntil(month, day, a.month, a.day);
      const db = hijriDaysUntil(month, day, b.month, b.day);
      return da - db;
    })
    .slice(0, limit);
}
