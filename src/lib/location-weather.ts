import { CITY_PRESETS, CityPreset, normalizeTimezoneId } from "./prayer-engine";

export { normalizeTimezoneId };

export interface TimezoneOption {
  tz: string;
  region: string;
  cityLabel: string;
  utcOffsetLabel: string;
  offsetMinutes: number;
}

export interface LiveWeatherData {
  fetchedAt: number;
  temperatureC: number;
  apparentTemperatureC: number;
  tempMaxC: number;
  tempMinC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  surfacePressureHpa: number;
  cloudCoverPct: number;
  precipitationMm: number;
  weatherCode: number;
  weatherLabel: string;
  isDay: boolean;
  uvIndex: number;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
  dust: number | null;
  resolvedTimezone?: string;
}

export interface GeocodedLocation {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  lat: number;
  lng: number;
  tz: string;
  elevation?: number;
}

/** Coordinates for major IANA timezone hubs when switching timezone without GPS lock. */
const TIMEZONE_COORDINATE_MAP: Record<string, { name: string; country: string; lat: number; lng: number }> = {
  "Asia/Kolkata": { name: "Delhi", country: "India", lat: 28.6139, lng: 77.209 },
  "Asia/Calcutta": { name: "Delhi", country: "India", lat: 28.6139, lng: 77.209 },
  "Asia/Karachi": { name: "Karachi", country: "Pakistan", lat: 24.8607, lng: 67.0011 },
  "Asia/Dhaka": { name: "Dhaka", country: "Bangladesh", lat: 23.8103, lng: 90.4125 },
  "Asia/Riyadh": { name: "Makkah al-Mukarramah", country: "Saudi Arabia", lat: 21.4225, lng: 39.8262 },
  "Asia/Dubai": { name: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708 },
  "Asia/Qatar": { name: "Doha", country: "Qatar", lat: 25.2854, lng: 51.531 },
  "Asia/Kuwait": { name: "Kuwait City", country: "Kuwait", lat: 29.3759, lng: 47.9774 },
  "Asia/Bahrain": { name: "Manama", country: "Bahrain", lat: 26.2285, lng: 50.586 },
  "Asia/Muscat": { name: "Muscat", country: "Oman", lat: 23.588, lng: 58.3829 },
  "Asia/Baghdad": { name: "Baghdad", country: "Iraq", lat: 33.3152, lng: 44.3661 },
  "Asia/Tehran": { name: "Tehran", country: "Iran", lat: 35.6892, lng: 51.389 },
  "Asia/Kabul": { name: "Kabul", country: "Afghanistan", lat: 34.5553, lng: 69.2075 },
  "Asia/Tashkent": { name: "Tashkent", country: "Uzbekistan", lat: 41.2995, lng: 69.2401 },
  "Asia/Almaty": { name: "Almaty", country: "Kazakhstan", lat: 43.222, lng: 76.8512 },
  "Asia/Baku": { name: "Baku", country: "Azerbaijan", lat: 40.4093, lng: 49.8671 },
  "Asia/Amman": { name: "Amman", country: "Jordan", lat: 31.9454, lng: 35.9284 },
  "Asia/Beirut": { name: "Beirut", country: "Lebanon", lat: 33.8938, lng: 35.5018 },
  "Asia/Damascus": { name: "Damascus", country: "Syria", lat: 33.5138, lng: 36.2765 },
  "Asia/Jerusalem": { name: "Al-Quds (Jerusalem)", country: "Palestine", lat: 31.7683, lng: 35.2137 },
  "Asia/Gaza": { name: "Gaza", country: "Palestine", lat: 31.5017, lng: 34.4668 },
  "Asia/Jakarta": { name: "Jakarta", country: "Indonesia", lat: -6.2088, lng: 106.8456 },
  "Asia/Makassar": { name: "Makassar", country: "Indonesia", lat: -5.1477, lng: 119.4327 },
  "Asia/Kuala_Lumpur": { name: "Kuala Lumpur", country: "Malaysia", lat: 3.139, lng: 101.6869 },
  "Asia/Singapore": { name: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198 },
  "Asia/Brunei": { name: "Bandar Seri Begawan", country: "Brunei", lat: 4.9031, lng: 114.9398 },
  "Asia/Bangkok": { name: "Bangkok", country: "Thailand", lat: 13.7563, lng: 100.5018 },
  "Asia/Manila": { name: "Manila", country: "Philippines", lat: 14.5995, lng: 120.9842 },
  "Asia/Tokyo": { name: "Tokyo", country: "Japan", lat: 35.6762, lng: 139.6503 },
  "Asia/Seoul": { name: "Seoul", country: "South Korea", lat: 37.5665, lng: 126.978 },
  "Asia/Shanghai": { name: "Shanghai", country: "China", lat: 31.2304, lng: 121.4737 },
  "Asia/Hong_Kong": { name: "Hong Kong", country: "China", lat: 22.3193, lng: 114.1694 },
  "Asia/Colombo": { name: "Colombo", country: "Sri Lanka", lat: 6.9271, lng: 79.8612 },
  "Asia/Kathmandu": { name: "Kathmandu", country: "Nepal", lat: 27.7172, lng: 85.324 },
  "Europe/Istanbul": { name: "Istanbul", country: "Türkiye", lat: 41.0082, lng: 28.9784 },
  "Europe/London": { name: "London", country: "UK", lat: 51.5074, lng: -0.1278 },
  "Europe/Dublin": { name: "Dublin", country: "Ireland", lat: 53.3498, lng: -6.2603 },
  "Europe/Paris": { name: "Paris", country: "France", lat: 48.8566, lng: 2.3522 },
  "Europe/Berlin": { name: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  "Europe/Amsterdam": { name: "Amsterdam", country: "Netherlands", lat: 52.3676, lng: 4.9041 },
  "Europe/Brussels": { name: "Brussels", country: "Belgium", lat: 50.8503, lng: 4.3517 },
  "Europe/Madrid": { name: "Madrid", country: "Spain", lat: 40.4168, lng: -3.7038 },
  "Europe/Rome": { name: "Rome", country: "Italy", lat: 41.9028, lng: 12.4964 },
  "Europe/Zurich": { name: "Zurich", country: "Switzerland", lat: 47.3769, lng: 8.5417 },
  "Europe/Vienna": { name: "Vienna", country: "Austria", lat: 48.2082, lng: 16.3738 },
  "Europe/Stockholm": { name: "Stockholm", country: "Sweden", lat: 59.3293, lng: 18.0686 },
  "Europe/Oslo": { name: "Oslo", country: "Norway", lat: 59.9139, lng: 10.7522 },
  "Europe/Moscow": { name: "Moscow", country: "Russia", lat: 55.7558, lng: 37.6173 },
  "Europe/Sarajevo": { name: "Sarajevo", country: "Bosnia", lat: 43.8563, lng: 18.4131 },
  "Africa/Cairo": { name: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357 },
  "Africa/Casablanca": { name: "Casablanca", country: "Morocco", lat: 33.5731, lng: -7.5898 },
  "Africa/Algiers": { name: "Algiers", country: "Algeria", lat: 36.7538, lng: 3.0588 },
  "Africa/Tunis": { name: "Tunis", country: "Tunisia", lat: 36.8065, lng: 10.1815 },
  "Africa/Lagos": { name: "Lagos", country: "Nigeria", lat: 6.5244, lng: 3.3792 },
  "Africa/Nairobi": { name: "Nairobi", country: "Kenya", lat: -1.2921, lng: 36.8219 },
  "Africa/Johannesburg": { name: "Johannesburg", country: "South Africa", lat: -26.2041, lng: 28.0473 },
  "Africa/Khartoum": { name: "Khartoum", country: "Sudan", lat: 15.5007, lng: 32.5599 },
  "America/New_York": { name: "New York", country: "USA", lat: 40.7128, lng: -74.006 },
  "America/Chicago": { name: "Chicago", country: "USA", lat: 41.8781, lng: -87.6298 },
  "America/Denver": { name: "Denver", country: "USA", lat: 39.7392, lng: -104.9903 },
  "America/Los_Angeles": { name: "Los Angeles", country: "USA", lat: 34.0522, lng: -118.2437 },
  "America/Toronto": { name: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832 },
  "America/Vancouver": { name: "Vancouver", country: "Canada", lat: 49.2827, lng: -123.1207 },
  "America/Mexico_City": { name: "Mexico City", country: "Mexico", lat: 19.4326, lng: -99.1332 },
  "America/Sao_Paulo": { name: "São Paulo", country: "Brazil", lat: -23.5505, lng: -46.6333 },
  "America/Argentina/Buenos_Aires": { name: "Buenos Aires", country: "Argentina", lat: -34.6037, lng: -58.3816 },
  "Australia/Sydney": { name: "Sydney", country: "Australia", lat: -33.8688, lng: 151.2093 },
  "Australia/Melbourne": { name: "Melbourne", country: "Australia", lat: -37.8136, lng: 144.9631 },
  "Australia/Perth": { name: "Perth", country: "Australia", lat: -31.9505, lng: 115.8605 },
  "Pacific/Auckland": { name: "Auckland", country: "New Zealand", lat: -36.8485, lng: 174.7633 },
  UTC: { name: "London (UTC)", country: "Global", lat: 51.4779, lng: 0 },
};

const REGION_DEFAULT_LAT: Record<string, number> = {
  Europe: 48,
  Asia: 28,
  Africa: 5,
  America: 30,
  Australia: -28,
  Pacific: -15,
  Atlantic: 32,
  Indian: -10,
};

function fetchWithTimeout(url: string, signal?: AbortSignal, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  }
  return fetch(url, { signal: controller.signal }).finally(() => {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", onAbort);
  });
}

/** Compute UTC offset label (e.g. "UTC+05:30") and offset in minutes for any IANA timezone. */
export function getTimezoneOffsetInfo(tz: string, refDate: Date = new Date()): { label: string; minutes: number } {
  const normTz = normalizeTimezoneId(tz) || "UTC";
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: normTz,
      timeZoneName: "shortOffset",
    });
    const parts = fmt.formatToParts(refDate);
    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "GMT";
    const normalized = tzPart.replace("GMT", "UTC");
    if (normalized === "UTC") return { label: "UTC±00:00", minutes: 0 };
    const match = normalized.match(/UTC([+-])(\d{1,2})(?::(\d{2}))?/);
    if (!match) return { label: normalized, minutes: 0 };
    const sign = match[1] === "-" ? -1 : 1;
    const hrs = parseInt(match[2], 10);
    const mins = parseInt(match[3] || "0", 10);
    const label = `UTC${match[1]}${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
    return { label, minutes: sign * (hrs * 60 + mins) };
  } catch {
    return { label: "UTC", minutes: 0 };
  }
}

/** Return the complete list of all supported IANA timezones in the runtime (always including UTC & Asia/Kolkata). */
export function getAllWorldTimezones(): TimezoneOption[] {
  let rawList: string[] = [];
  try {
    if (typeof Intl !== "undefined" && "supportedValuesOf" in Intl) {
      rawList = (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    }
  } catch {
    rawList = [];
  }
  if (rawList.length === 0) {
    rawList = Object.keys(TIMEZONE_COORDINATE_MAP);
  }
  const deduped = new Set<string>();
  for (const item of rawList) {
    const norm = normalizeTimezoneId(item) || item;
    deduped.add(norm);
  }
  deduped.add("UTC");
  deduped.add("Asia/Kolkata");

  const now = new Date();
  return Array.from(deduped).map((tz) => {
    const segs = tz.split("/");
    const region = segs[0] || "Global";
    const cityLabel = (segs[segs.length - 1] || tz).replace(/_/g, " ");
    const off = getTimezoneOffsetInfo(tz, now);
    return {
      tz,
      region,
      cityLabel,
      utcOffsetLabel: off.label,
      offsetMinutes: off.minutes,
    };
  });
}

/** Resolve a CityPreset when the user selects an IANA timezone from the complete timezone selector. */
export function resolveCityForTimezone(tz: string, currentCity: CityPreset): CityPreset {
  const normTz = normalizeTimezoneId(tz) || tz;
  const mapped = TIMEZONE_COORDINATE_MAP[normTz] || TIMEZONE_COORDINATE_MAP[tz];
  if (mapped) {
    return {
      id: `tz-${normTz}`,
      name: mapped.name,
      country: mapped.country,
      lat: mapped.lat,
      lng: mapped.lng,
      tz: normTz,
    };
  }
  const preset = CITY_PRESETS.find((c) => c.tz === normTz);
  if (preset) {
    return { ...preset, tz: normTz };
  }
  // Estimate longitude from timezone offset and pick regional default latitude (never inherit unrelated prior city latitude)
  const off = getTimezoneOffsetInfo(normTz);
  const rawLng = (off.minutes / 60) * 15;
  const approxLng = Number(Math.max(-180, Math.min(180, rawLng)).toFixed(4));
  const cityLabel = (normTz.split("/").pop() || normTz).replace(/_/g, " ");
  const regionLabel = normTz.split("/")[0] || currentCity.country;
  const approxLat = REGION_DEFAULT_LAT[regionLabel] ?? 0;
  return {
    id: `tz-${normTz}`,
    name: cityLabel,
    country: regionLabel,
    lat: approxLat,
    lng: approxLng,
    tz: normTz,
  };
}

/** Reverse-geocode GPS coordinates (rounded to 3 decimals ~110m for privacy) to a real city name, country, and IANA timezone. */
export async function reverseGeocodeGps(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<CityPreset> {
  let detectedTz: string | undefined;
  try {
    detectedTz = normalizeTimezoneId(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    detectedTz = undefined;
  }

  const roundedLat = Number(lat.toFixed(3));
  const roundedLng = Number(lng.toFixed(3));
  let cityName = "GPS Location";
  let countryName = `${roundedLat.toFixed(3)}°, ${roundedLng.toFixed(3)}°`;

  try {
    const res = await fetchWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        roundedLat
      )}&longitude=${encodeURIComponent(roundedLng)}&localityLanguage=en`,
      signal,
      8000
    );
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
        informative?: { administrative?: { name?: string }[]; timeZone?: { ianaTimeId?: string }[] };
      };
      cityName = data.city || data.locality || data.principalSubdivision || cityName;
      countryName = data.countryName || countryName;
      const iana = data.informative?.timeZone?.find((t) => t.ianaTimeId)?.ianaTimeId;
      if (iana) detectedTz = normalizeTimezoneId(iana);
    }
  } catch {
    // Fallback to coordinate label if offline or aborted
  }

  return {
    id: "gps",
    name: cityName,
    country: countryName,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    tz: detectedTz,
  };
}

/** Search 200,000+ world cities/towns via Open-Meteo Geocoding API with exact coordinates & IANA timezone. */
export async function searchWorldLocations(
  query: string,
  signal?: AbortSignal
): Promise<GeocodedLocation[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const res = await fetchWithTimeout(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`,
    signal,
    8000
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: {
      id: number;
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
      timezone?: string;
      elevation?: number;
    }[];
  };
  if (!data.results) return [];
  return data.results.map((r) => ({
    id: `geo-${r.id}`,
    name: r.name,
    admin1: r.admin1,
    country: r.country || "",
    lat: Number(r.latitude.toFixed(4)),
    lng: Number(r.longitude.toFixed(4)),
    tz: normalizeTimezoneId(r.timezone) || "UTC",
    elevation: r.elevation,
  }));
}

export function describeWmoWeatherCode(code: number): string {
  switch (code) {
    case 0:
      return "Clear Sky";
    case 1:
      return "Mainly Clear";
    case 2:
      return "Partly Cloudy";
    case 3:
      return "Overcast";
    case 45:
    case 48:
      return "Foggy / Mist";
    case 51:
    case 53:
    case 55:
      return "Light Drizzle";
    case 56:
    case 57:
      return "Freezing Drizzle";
    case 61:
    case 63:
    case 65:
      return "Rain";
    case 66:
    case 67:
      return "Freezing Rain";
    case 71:
    case 73:
    case 75:
    case 77:
      return "Snowfall";
    case 80:
    case 81:
    case 82:
      return "Rain Showers";
    case 85:
    case 86:
      return "Snow Showers";
    case 95:
    case 96:
    case 99:
      return "Thunderstorm";
    default:
      return "Fair Weather";
  }
}

export function getAqiCategory(usAqi: number | null): {
  label: string;
  advisory: string;
  color: string;
  bg: string;
} {
  if (usAqi === null || Number.isNaN(usAqi)) {
    return {
      label: "Measuring…",
      advisory: "Fetching local atmospheric station telemetry.",
      color: "var(--text-muted)",
      bg: "var(--bg-muted)",
    };
  }
  if (usAqi <= 50) {
    return {
      label: "Good",
      advisory: "Clean air — ideal for walking to the Masjid and outdoor Ziyarat.",
      color: "#059669",
      bg: "rgba(52, 211, 153, 0.14)",
    };
  }
  if (usAqi <= 100) {
    return {
      label: "Moderate",
      advisory: "Air quality is acceptable for daily outdoor travel to Jamaat.",
      color: "#D97706",
      bg: "rgba(251, 191, 36, 0.14)",
    };
  }
  if (usAqi <= 150) {
    return {
      label: "Sensitive",
      advisory: "Elders and sensitive individuals should limit prolonged outdoor exertion.",
      color: "#EA580C",
      bg: "rgba(251, 146, 60, 0.16)",
    };
  }
  if (usAqi <= 200) {
    return {
      label: "Unhealthy",
      advisory: "Elevated particulate matter — consider wearing a mask outdoors.",
      color: "#DC2626",
      bg: "rgba(248, 113, 113, 0.16)",
    };
  }
  return {
    label: "Very Unhealthy",
    advisory: "High pollution alert — minimize outdoor exposure.",
    color: "#9333EA",
    bg: "rgba(192, 132, 252, 0.18)",
  };
}

/** Fetch real-time Weather AND Air Quality Index (AQI) for [lat, lng] from Open-Meteo. */
export async function fetchWeatherAndAqi(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<LiveWeatherData> {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    lat
  )}&longitude=${encodeURIComponent(
    lng
  )}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto`;

  const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${encodeURIComponent(
    lat
  )}&longitude=${encodeURIComponent(
    lng
  )}&current=us_aqi,european_aqi,pm10,pm2_5,ozone,dust,uv_index&timezone=auto`;

  const [wRes, aRes] = await Promise.all([
    fetchWithTimeout(weatherUrl, signal, 8000),
    fetchWithTimeout(aqiUrl, signal, 8000).catch(() => null),
  ]);

  if (!wRes.ok) {
    throw new Error(`Weather service HTTP ${wRes.status}`);
  }

  const wJson = (await wRes.json()) as {
    timezone?: string;
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      apparent_temperature?: number;
      is_day?: number;
      precipitation?: number;
      weather_code?: number;
      cloud_cover?: number;
      surface_pressure?: number;
      wind_speed_10m?: number;
      wind_direction_10m?: number;
    };
    daily?: {
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      uv_index_max?: number[];
    };
  };

  let aJson: {
    current?: {
      us_aqi?: number | null;
      european_aqi?: number | null;
      pm10?: number | null;
      pm2_5?: number | null;
      ozone?: number | null;
      dust?: number | null;
      uv_index?: number | null;
    };
  } | null = null;

  if (aRes && aRes.ok) {
    try {
      aJson = await aRes.json();
    } catch {
      aJson = null;
    }
  }

  const c = wJson.current || {};
  const d = wJson.daily || {};
  const ac = aJson?.current || {};
  const code = c.weather_code ?? 0;

  return {
    fetchedAt: Date.now(),
    temperatureC: c.temperature_2m ?? 0,
    apparentTemperatureC: c.apparent_temperature ?? c.temperature_2m ?? 0,
    tempMaxC: d.temperature_2m_max?.[0] ?? c.temperature_2m ?? 0,
    tempMinC: d.temperature_2m_min?.[0] ?? c.temperature_2m ?? 0,
    humidityPct: c.relative_humidity_2m ?? 0,
    windSpeedKmh: c.wind_speed_10m ?? 0,
    windDirectionDeg: c.wind_direction_10m ?? 0,
    surfacePressureHpa: c.surface_pressure ?? 1013,
    cloudCoverPct: c.cloud_cover ?? 0,
    precipitationMm: c.precipitation ?? 0,
    weatherCode: code,
    weatherLabel: describeWmoWeatherCode(code),
    isDay: (c.is_day ?? 1) === 1,
    uvIndex: ac.uv_index ?? d.uv_index_max?.[0] ?? 0,
    usAqi: typeof ac.us_aqi === "number" ? Math.round(ac.us_aqi) : null,
    europeanAqi: typeof ac.european_aqi === "number" ? Math.round(ac.european_aqi) : null,
    pm25: typeof ac.pm2_5 === "number" ? Number(ac.pm2_5.toFixed(1)) : null,
    pm10: typeof ac.pm10 === "number" ? Number(ac.pm10.toFixed(1)) : null,
    ozone: typeof ac.ozone === "number" ? Math.round(ac.ozone) : null,
    dust: typeof ac.dust === "number" ? Math.round(ac.dust) : null,
    resolvedTimezone: normalizeTimezoneId(wJson.timezone),
  };
}

/** Exact Great-Circle distance from [lat, lng] to the Holy Kaaba (21.422487° N, 39.826206° E). */
export function getKaabaDistanceKm(lat: number, lng: number): number {
  const KAABA_LAT = 21.422487;
  const KAABA_LNG = 39.826206;
  const R = 6371.0088;
  const dLat = ((KAABA_LAT - lat) * Math.PI) / 180;
  const dLon = ((KAABA_LNG - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((KAABA_LAT * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * NOAA/NCEI World Magnetic Model (WMM2025, epoch 2025.0) degree-6 Schmidt semi-normalized
 * Gauss coefficients [n, m, g_nm, h_nm, dg_nm/dt, dh_nm/dt] in nT and nT/yr.
 */
const WMM2025_COEFFS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [1, 0, -29351.8, 0.0, 12.0, 0.0],
  [1, 1, -1410.8, 4545.4, 9.7, -21.5],
  [2, 0, -2556.6, 0.0, -11.6, 0.0],
  [2, 1, 2951.1, -3133.6, -5.2, -27.7],
  [2, 2, 1649.3, -815.1, -8.0, -12.1],
  [3, 0, 1361.0, 0.0, -1.3, 0.0],
  [3, 1, -2404.1, -56.6, -4.2, 4.0],
  [3, 2, 1243.8, 237.5, 0.4, -0.3],
  [3, 3, 453.6, -549.5, -15.6, -4.1],
  [4, 0, 895.0, 0.0, -1.6, 0.0],
  [4, 1, 799.5, 278.6, -2.4, -1.1],
  [4, 2, 55.7, -133.9, -6.0, 4.1],
  [4, 3, -281.1, 212.0, 5.6, 1.6],
  [4, 4, 12.1, -375.6, -7.0, -4.4],
  [5, 0, -233.2, 0.0, 0.6, 0.0],
  [5, 1, 368.9, 45.4, 1.4, -0.5],
  [5, 2, 187.2, 220.2, 0.0, 2.2],
  [5, 3, -138.7, -122.9, 0.6, 0.4],
  [5, 4, -142.0, 43.0, 2.2, 1.7],
  [5, 5, 20.9, 106.1, 0.9, 1.9],
  [6, 0, 64.4, 0.0, -0.2, 0.0],
  [6, 1, 63.8, -18.4, -0.4, 0.3],
  [6, 2, 76.9, 16.8, 0.9, -1.6],
  [6, 3, -115.7, 48.8, 1.2, -0.4],
  [6, 4, -40.9, -59.8, -0.9, 0.9],
  [6, 5, 14.9, 10.9, 0.3, 0.7],
  [6, 6, -60.7, -72.7, 0.9, 0.9],
];

/**
 * Compute Earth's magnetic declination (degrees East of True North; negative = West)
 * using WMM2025 degree-6 Schmidt semi-normalized spherical harmonics (< 0.8° global error).
 */
export function getMagneticDeclinationDeg(lat: number, lng: number, date: Date = new Date()): number {
  const N = 6;
  const decimalYear = date.getUTCFullYear() + date.getUTCMonth() / 12 + (date.getUTCDate() - 1) / 365.25;
  const dt = Math.max(-5, Math.min(10, decimalYear - 2025.0));
  const rad = Math.PI / 180;
  // WGS84 ellipsoid geodetic -> geocentric conversion at sea level
  const a = 6378.137;
  const b = 6356.7523142;
  const re = 6371.2;
  const clampedLat = Math.max(-89.9, Math.min(89.9, lat));
  const phiG = clampedLat * rad;
  const sp = Math.sin(phiG);
  const cp = Math.cos(phiG);
  const rc = Math.sqrt(a * a * cp * cp + b * b * sp * sp);
  const pDist = (a * a / rc) * cp;
  const zDist = (b * b / rc) * sp;
  const r = Math.sqrt(pDist * pDist + zDist * zDist);
  const phiPrime = Math.atan2(zDist, pDist);
  const theta = Math.PI / 2 - phiPrime;
  const sinT = Math.max(1e-10, Math.sin(theta));
  const cosT = Math.cos(theta);
  const lam = lng * rad;

  const P = Array.from({ length: N + 1 }, () => new Float64Array(N + 1));
  const dP = Array.from({ length: N + 1 }, () => new Float64Array(N + 1));
  P[0][0] = 1;
  for (let n = 1; n <= N; n++) {
    for (let m = 0; m <= n; m++) {
      if (n === m) {
        const f = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
        P[n][n] = f * sinT * P[n - 1][n - 1];
        dP[n][n] = f * (sinT * dP[n - 1][n - 1] + cosT * P[n - 1][n - 1]);
      } else if (n === 1 && m === 0) {
        P[1][0] = cosT * P[0][0];
        dP[1][0] = cosT * dP[0][0] - sinT * P[0][0];
      } else {
        const denom = Math.sqrt(n * n - m * m);
        const c1 = (2 * n - 1) / denom;
        const c2 = n - 1 >= m ? Math.sqrt(((n - 1) * (n - 1) - m * m)) / denom : 0;
        P[n][m] = c1 * cosT * P[n - 1][m] - (n >= 2 ? c2 * P[n - 2][m] : 0);
        dP[n][m] = c1 * (cosT * dP[n - 1][m] - sinT * P[n - 1][m]) - (n >= 2 ? c2 * dP[n - 2][m] : 0);
      }
    }
  }

  let bx = 0;
  let by = 0;
  let bz = 0;
  for (const [n, m, g0, h0, dg, dh] of WMM2025_COEFFS) {
    const g = g0 + dg * dt;
    const h = h0 + dh * dt;
    const ratio = Math.pow(re / r, n + 2);
    const cm = Math.cos(m * lam);
    const sm = Math.sin(m * lam);
    bx += ratio * (g * cm + h * sm) * dP[n][m];
    by += (ratio * m * (g * sm - h * cm) * P[n][m]) / sinT;
    bz -= (n + 1) * ratio * (g * cm + h * sm) * P[n][m];
  }

  // Rotate geocentric (bx, bz) into local geodetic frame
  const psi = phiPrime - phiG;
  const X = bx * Math.cos(psi) - bz * Math.sin(psi);
  const Y = by;
  const dec = (Math.atan2(Y, X) * 180) / Math.PI;
  return Number(dec.toFixed(1));
}

/**
 * Compute real-time Solar Azimuth (0-359° from North) and Altitude (-90° to +90°)
 * for [lat, lng] at `date`, enabling Solar Qibla shadow/sun alignment when magnetometers have interference.
 */
export function getSolarPosition(lat: number, lng: number, date: Date): { azimuthDeg: number; altitudeDeg: number } {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const dayMs = 86400000;
  const jd = date.getTime() / dayMs + 2440587.5;
  const d = jd - 2451545.0;

  // Mean anomaly & ecliptic longitude of the Sun
  const g = ((357.529 + 0.98560028 * d) % 360) * rad;
  const q = (280.459 + 0.98564736 * d) % 360;
  const L = ((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;

  const sinDec = Math.sin(e) * Math.sin(L);
  const dec = Math.asin(sinDec);
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));

  // Greenwich Mean Sidereal Time
  const gmst = ((280.46061837 + 360.98564736629 * d) % 360) * rad;
  const lst = gmst + lng * rad;
  const ha = lst - ra;

  const phi = lat * rad;
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const y = -Math.sin(ha);
  const x = Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(ha);
  const az = ((Math.atan2(y, x) * deg) + 360) % 360;

  return {
    azimuthDeg: Math.round(az) % 360,
    altitudeDeg: Number((alt * deg).toFixed(1)),
  };
}
