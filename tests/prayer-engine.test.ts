import test from "node:test";
import assert from "node:assert/strict";
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import {
  DEFAULT_PRAYER_SETTINGS,
  HANAFI_JUMUAH_RAKAT_GUIDE,
  computeHanafiSchedule,
  zonedParts,
  zonedWallTimeToDate,
} from "@/lib/prayer-engine";
import type { PrayerSettingsMap } from "@/lib/prayer-engine";

test("computeHanafiSchedule enforces Hanafi Mithlayn Asr (later than Shafi'i shadow length)", () => {
  const summerDate = new Date("2026-06-21T09:00:00Z"); // London summer
  const schedule = computeHanafiSchedule(
    51.5074,
    -0.1278,
    summerDate,
    "MuslimWorldLeague",
    DEFAULT_PRAYER_SETTINGS,
    "Europe/London"
  );
  const hanafiAsr = schedule.rows.find((r) => r.name === "asr")!.azanTime;

  const shafiParams = CalculationMethod.MuslimWorldLeague();
  shafiParams.madhab = Madhab.Shafi;
  const shafiPt = new PrayerTimes(
    new Coordinates(51.5074, -0.1278),
    new Date(2026, 5, 21),
    shafiParams
  );

  const diffMin = (hanafiAsr.getTime() - shafiPt.asr.getTime()) / 60000;
  assert.ok(
    diffMin >= 45,
    `Expected Hanafi Asr in London summer to be >= 45 min after Shafi'i Asr, got ${diffMin.toFixed(1)} min`
  );
});

test("zonedWallTimeToDate handles 2-pass Northern & Southern hemisphere DST transitions accurately", () => {
  // 2026-03-08 America/New_York spring forward (EST -05:00 -> EDT -04:00 at 02:00)
  const nyBefore = zonedWallTimeToDate(2026, 3, 8, 1, 30, "America/New_York");
  assert.equal(nyBefore.toISOString(), "2026-03-08T06:30:00.000Z");

  const nyAfter = zonedWallTimeToDate(2026, 3, 8, 3, 30, "America/New_York");
  assert.equal(nyAfter.toISOString(), "2026-03-08T07:30:00.000Z");

  const nyNoon = zonedWallTimeToDate(2026, 3, 8, 12, 30, "America/New_York");
  assert.equal(nyNoon.toISOString(), "2026-03-08T16:30:00.000Z");

  // 2026-11-01 America/New_York fall back (EDT -04:00 -> EST -05:00 at 02:00)
  const nyFallEarly = zonedWallTimeToDate(2026, 11, 1, 0, 30, "America/New_York");
  assert.equal(nyFallEarly.toISOString(), "2026-11-01T04:30:00.000Z");

  const nyFallNoon = zonedWallTimeToDate(2026, 11, 1, 12, 30, "America/New_York");
  assert.equal(nyFallNoon.toISOString(), "2026-11-01T17:30:00.000Z");

  // 2026-10-04 Australia/Sydney southern spring forward (AEST +10:00 -> AEDT +11:00 at 02:00)
  const sydSpringEarly = zonedWallTimeToDate(2026, 10, 4, 1, 30, "Australia/Sydney");
  const sydSpringEarlyParts = zonedParts(sydSpringEarly, "Australia/Sydney");
  assert.equal(sydSpringEarlyParts.hour, 1);
  assert.equal(sydSpringEarlyParts.minute, 30);

  const sydSpringNoon = zonedWallTimeToDate(2026, 10, 4, 12, 30, "Australia/Sydney");
  const sydSpringNoonParts = zonedParts(sydSpringNoon, "Australia/Sydney");
  assert.equal(sydSpringNoonParts.hour, 12);
  assert.equal(sydSpringNoonParts.minute, 30);
  assert.equal(sydSpringNoon.toISOString(), "2026-10-04T01:30:00.000Z");

  // 2026-04-05 Australia/Sydney southern fall back (AEDT +11:00 -> AEST +10:00 at 03:00)
  const sydFallNoon = zonedWallTimeToDate(2026, 4, 5, 12, 30, "Australia/Sydney");
  assert.equal(sydFallNoon.toISOString(), "2026-04-05T02:30:00.000Z");
});

test("computeHanafiSchedule identifies Duha morning waqt and Dahwa-e-Kubra midday Makruh window", () => {
  // Base midday computation for Bareilly Sharif
  const base = computeHanafiSchedule(
    28.367,
    79.4304,
    new Date("2026-05-15T06:00:00Z"),
    "Karachi",
    DEFAULT_PRAYER_SETTINGS,
    "Asia/Kolkata"
  );

  // Midpoint between Ishraq and Dahwa-e-Kubra -> must be "duha", NOT "fajr"
  const duhaMoment = new Date(
    Math.floor((base.ishraq.getTime() + base.dahwaKubra.getTime()) / 2)
  );
  const duhaSchedule = computeHanafiSchedule(
    28.367,
    79.4304,
    duhaMoment,
    "Karachi",
    DEFAULT_PRAYER_SETTINGS,
    "Asia/Kolkata"
  );
  assert.equal(duhaSchedule.currentWaqt, "duha");
  assert.equal(duhaSchedule.activeMakruh, null);

  // Midpoint between Dahwa-e-Kubra and Dhuhr -> must be inside zawal Makruh Tahrimi window
  const dhuhrTime = base.rows.find((r) => r.name === "dhuhr")!.azanTime;
  assert.ok(base.dahwaKubra.getTime() < dhuhrTime.getTime());
  const zawalMoment = new Date(
    Math.floor((base.dahwaKubra.getTime() + dhuhrTime.getTime()) / 2)
  );
  const zawalSchedule = computeHanafiSchedule(
    28.367,
    79.4304,
    zawalMoment,
    "Karachi",
    DEFAULT_PRAYER_SETTINGS,
    "Asia/Kolkata"
  );
  assert.equal(zawalSchedule.activeMakruh?.id, "zawal");
  assert.equal(zawalSchedule.currentWaqt, "makruh");
});

test("computeHanafiSchedule marks Friday Dhuhr as Jumu'ah and HANAFI_JUMUAH_RAKAT_GUIDE totals 14 Rak'at", () => {
  // 2026-06-19 is a Friday
  const fridayNoon = new Date("2026-06-19T07:00:00Z");
  const schedule = computeHanafiSchedule(
    28.367,
    79.4304,
    fridayNoon,
    "Karachi",
    DEFAULT_PRAYER_SETTINGS,
    "Asia/Kolkata"
  );
  assert.equal(schedule.isFriday, true);
  assert.equal(schedule.rows.find((r) => r.name === "dhuhr")?.label, "Jumu'ah");

  assert.equal(HANAFI_JUMUAH_RAKAT_GUIDE.totalRakaat, 14);
  const sumUnits = HANAFI_JUMUAH_RAKAT_GUIDE.units.reduce((acc, u) => acc + u.rakaat, 0);
  assert.equal(sumUnits, 14);
});

test("computeHanafiSchedule rolls over after Isha to exact tomorrow Fajr (not naive +24h)", () => {
  // High-latitude spring date where Fajr shifts by ~2-4 minutes per day
  const lateNight = new Date("2026-04-15T22:30:00Z"); // London late night after Isha
  const todaySched = computeHanafiSchedule(
    51.5074,
    -0.1278,
    lateNight,
    "MuslimWorldLeague",
    DEFAULT_PRAYER_SETTINGS,
    "Europe/London"
  );
  const tomorrowMorningSched = computeHanafiSchedule(
    51.5074,
    -0.1278,
    new Date("2026-04-16T02:00:00Z"),
    "MuslimWorldLeague",
    DEFAULT_PRAYER_SETTINGS,
    "Europe/London"
  );

  assert.equal(todaySched.nextPrayer.name, "fajr");
  const expectedTomorrowFajr = tomorrowMorningSched.rows.find((r) => r.name === "fajr")!.azanTime;
  assert.equal(
    todaySched.nextPrayer.azanTime.getTime(),
    expectedTomorrowFajr.getTime(),
    "Post-Isha nextPrayer.azanTime must match tomorrow's exact calculated Fajr"
  );
});

test("computeHanafiSchedule flags fixed Jamaat conflicts before Azan or past next Waqt", () => {
  const customSettings: PrayerSettingsMap = {
    ...DEFAULT_PRAYER_SETTINGS,
    dhuhr: {
      ...DEFAULT_PRAYER_SETTINGS.dhuhr,
      mode: "fixed",
      fixedTime: "10:00", // Well before Dhuhr Azan -> conflict!
    },
    asr: {
      ...DEFAULT_PRAYER_SETTINGS.asr,
      mode: "fixed",
      fixedTime: "21:00", // After Maghrib -> conflict!
    },
  };

  const sched = computeHanafiSchedule(
    28.367,
    79.4304,
    new Date("2026-05-15T06:00:00Z"),
    "Karachi",
    customSettings,
    "Asia/Kolkata"
  );

  assert.equal(sched.rows.find((r) => r.name === "dhuhr")?.isConflict, true);
  assert.equal(sched.rows.find((r) => r.name === "asr")?.isConflict, true);
  assert.equal(sched.rows.find((r) => r.name === "fajr")?.isConflict, false);
});
