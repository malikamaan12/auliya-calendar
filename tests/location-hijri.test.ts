import test from "node:test";
import assert from "node:assert/strict";
import {
  getMagneticDeclinationDeg,
  getSolarPosition,
  resolveCityForTimezone,
} from "@/lib/location-weather";
import { CITY_PRESETS, normalizeTimezoneId } from "@/lib/prayer-engine";
import { getHijriDate, hijriDaysUntil } from "@/lib/hijri";

test("WMM2025 geomagnetic declination matches NOAA reference within 1.5° across 8 global cities", () => {
  const refDate = new Date("2026-06-15T12:00:00Z");
  const cases: Array<{ name: string; lat: number; lng: number; expectedDeg: number }> = [
    { name: "New York", lat: 40.7128, lng: -74.006, expectedDeg: -12.6 },
    { name: "London", lat: 51.5074, lng: -0.1278, expectedDeg: 1.1 },
    { name: "Bareilly Sharif", lat: 28.367, lng: 79.4304, expectedDeg: 1.3 },
    { name: "Makkah", lat: 21.4225, lng: 39.8262, expectedDeg: 3.9 },
    { name: "Tokyo", lat: 35.6762, lng: 139.6503, expectedDeg: -8.0 },
    { name: "Sydney", lat: -33.8688, lng: 151.2093, expectedDeg: 12.7 },
    { name: "Cape Town", lat: -33.9249, lng: 18.4241, expectedDeg: -27.2 },
    { name: "Los Angeles", lat: 34.0522, lng: -118.2437, expectedDeg: 11.2 },
  ];

  for (const c of cases) {
    const actual = getMagneticDeclinationDeg(c.lat, c.lng, refDate);
    assert.ok(
      Number.isFinite(actual),
      `${c.name}: declination should be finite, got ${actual}`
    );
    const diff = Math.abs(actual - c.expectedDeg);
    assert.ok(
      diff <= 1.5,
      `${c.name}: WMM2025 declination ${actual.toFixed(2)}° drifted by ${diff.toFixed(2)}° from NOAA reference ${c.expectedDeg}°`
    );
  }
});

test("getSolarPosition returns normalized azimuth in [0, 360) and positive noon altitude", () => {
  const noonUtc = new Date("2026-06-21T12:00:00Z");
  const london = getSolarPosition(51.5074, -0.1278, noonUtc);
  assert.ok(london.azimuthDeg >= 0 && london.azimuthDeg < 360);
  assert.ok(london.altitudeDeg > 55, `Expected high summer noon altitude in London, got ${london.altitudeDeg}`);

  const sydneyMidnight = getSolarPosition(-33.8688, 151.2093, noonUtc);
  assert.ok(sydneyMidnight.azimuthDeg >= 0 && sydneyMidnight.azimuthDeg < 360);
  assert.ok(sydneyMidnight.altitudeDeg < 0, "Expected sun below horizon at Sydney near midnight");
});

test("normalizeTimezoneId maps legacy IANA aliases to canonical IDs", () => {
  assert.equal(normalizeTimezoneId("Asia/Calcutta"), "Asia/Kolkata");
  assert.equal(normalizeTimezoneId("Asia/Saigon"), "Asia/Ho_Chi_Minh");
  assert.equal(normalizeTimezoneId("US/Eastern"), "America/New_York");
  assert.equal(normalizeTimezoneId("Etc/UTC"), "UTC");
  assert.equal(normalizeTimezoneId("  Asia/Karachi  "), "Asia/Karachi");
  assert.equal(normalizeTimezoneId(""), undefined);
});

test("resolveCityForTimezone resolves known timezones and clamps fallback longitudes within [-180, 180]", () => {
  const baseCity = CITY_PRESETS[0];
  const london = resolveCityForTimezone("Europe/London", baseCity);
  assert.equal(london.tz, "Europe/London");
  assert.ok(london.lng >= -180 && london.lng <= 180);

  const kiribati = resolveCityForTimezone("Pacific/Kiritimati", baseCity);
  assert.ok(kiribati.lng >= -180 && kiribati.lng <= 180, `Longitude out of bounds: ${kiribati.lng}`);

  const samoa = resolveCityForTimezone("Pacific/Pago_Pago", baseCity);
  assert.ok(samoa.lng >= -180 && samoa.lng <= 180, `Longitude out of bounds: ${samoa.lng}`);
});

test("getHijriDate honors timezone, Maghrib sunset rollover, and DST-safe hilalOffset", () => {
  const ref = new Date("2026-03-08T16:00:00Z"); // US Spring Forward day
  const beforeMaghrib = getHijriDate(ref, 0, "America/New_York", false);
  const afterMaghrib = getHijriDate(ref, 0, "America/New_York", true);

  assert.ok(beforeMaghrib.month >= 1 && beforeMaghrib.month <= 12);
  assert.ok(beforeMaghrib.day >= 1 && beforeMaghrib.day <= 30);
  assert.ok(beforeMaghrib.year >= 1445 && beforeMaghrib.year <= 1455);

  // Sunset rollover advances Hijri date by 1 day (wrapping month cleanly if needed)
  assert.notEqual(
    `${beforeMaghrib.month}-${beforeMaghrib.day}`,
    `${afterMaghrib.month}-${afterMaghrib.day}`,
    "afterMaghrib=true should advance Hijri date by 1 day"
  );

  // hilalOffset +1 should match afterMaghrib=true on the same civil day
  const plusOne = getHijriDate(ref, 1, "America/New_York", false);
  assert.equal(plusOne.month, afterMaghrib.month);
  assert.equal(plusOne.day, afterMaghrib.day);
  assert.equal(plusOne.year, afterMaghrib.year);

  // Timezone boundary test: 2026-06-15T01:00:00Z is June 15 in Asia/Kolkata but June 14 in America/Los_Angeles
  const boundaryUtc = new Date("2026-06-15T01:00:00Z");
  const kolkata = getHijriDate(boundaryUtc, 0, "Asia/Kolkata", false);
  const la = getHijriDate(boundaryUtc, 0, "America/Los_Angeles", false);
  assert.notEqual(
    `${kolkata.month}-${kolkata.day}`,
    `${la.month}-${la.day}`,
    "Hijri date should differ across the midnight timezone boundary"
  );
});

test("hijriDaysUntil uses 354-day lunar calendar without 30th/1st month collisions", () => {
  assert.equal(hijriDaysUntil(5, 14, 5, 14), 0);
  // Regression test: old 360-day formula caused Shawwal 30 -> Dhul Qa'dah 1 to collide
  assert.equal(hijriDaysUntil(10, 30, 11, 1), 1);
  assert.equal(hijriDaysUntil(12, 30, 1, 1), 1);
  assert.equal(hijriDaysUntil(1, 1, 1, 10), 9);

  // Wraparound from Safar 10 to Muharram 10 should be strictly less than 354 and > 300
  const wrap = hijriDaysUntil(2, 10, 1, 10);
  assert.ok(wrap > 315 && wrap <= 354, `Expected lunar wraparound ~324 days, got ${wrap}`);
});
