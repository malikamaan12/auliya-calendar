# Auliya Calendar & Sunni Companion Platform

A cross-platform **Sunni (Ahl-e-Sunnat wal Jama'at / Barelvi)** and **Hanafi Madhhab** digital sanctuary built with **Next.js (App Router), TypeScript, Tailwind CSS, and Framer Motion**.

## Key Features (All 9 PRD Modules)

1. **Zero-Bounce Apple-Bento Dashboard & *Rafiq* Companion (`/`)**
   - Live Hanafi Azan & Custom Jamaat countdown, 3 Daily Completion Rings (*Salah*, *Ilm & Quran*, *Sunnah & Dhikr*), Merciful *Qaza* Streak Shield, inline Smart *Tasbih*, and Hijri *Urs* spotlight with `±2` *Hilal* adjustment.
   - Progressive Guest-to-Account sync modal (Apple, Google, Email OTP) with zero upfront login wall.
2. **Auliya Allah Encyclopedia, *Shajrah* & Interactive Panoramic *Ziyarat* (`/auliya`)**
   - Multi-script search, *Tazkirah*, *Karamat*, authored *Malfuzat* & books, interactive `@xyflow/react` *Shajrah-e-Tayyibah* lineage graph (Qadiri, Chishti, Naqshbandi, Suhrawardi, and Junaydi chains), face-free Interactive Panoramic *Ziyarat* with anchored hotspots & *Adab-e-Ziyarat*, narrated biographical storyboards, global *Mazar* coordinates, and Family *Barsi* / *Fatiha* links.
3. **Hanafi Azan & Custom Jamaat Timing Engine (`/prayer`)**
   - Offline-first `adhan` (`Madhab.Hanafi` / *Mithlayn* Asr), 2-pass DST-safe timezone solver, Relative Offset vs. Fixed Masjid Clock modes with seasonal conflict alerts, WMM2025 geomagnetic & solar Qibla compass, *Ishraq/Chasht/Dahwa-e-Kubra*, Friday 14-Rak'at *Jumu'ah* guide, and the 3 Hanafi *Makruh Tahrimi* windows.
4. **Holy Quran Suite — *Kanzul Iman* (`/quran`)**
   - 604-page Mushaf & verse-by-verse reader with *Kanzul Iman* Urdu/English translations (plus curated multi-script featured verses), live `SHA-256` corpus verification against `/data/sacred-checksums.json`, 14 Hanafi *Sajda-e-Tilawat* logger, and multi-reciter verse-synced audio with Hifz loop & sleep timer.
5. **Hadith, Sunnah & *Bahar-e-Shariat* Fiqh (`/fiqh`)**
   - Searchable *Bahar-e-Shariat* decision cards, Sihah Sittah & Hanafi Hadith collections with verified catalog checksums, 16-step *Tariqa-e-Namaz* (Brothers & Sisters), and Masnoon Sunnah playbooks.
6. **Smart *Tasbih*, Sunnah Matrix & *Qaza-e-Umri* (`/tasbih`)**
   - Tactile haptic *Tasbih* studio with per-litany session tracking, city-local reminders, Daily Sunnah Habit Matrix, and hardened *Qaza-e-Umri* ledger (with optional Hanafi Sisters' *Hayd* deduction & Undo).
7. **Hanafi Silver-First Zakat Calculator (`/zakat`)**
   - `612.36g` (`52.5 tola`) Silver & `87.48g` (`7.5 tola`) Gold Nisab with Hanafi *Dhamm* & *Ghalabah* alloy predominance (*Bahar-e-Shariat* Part 5), Tamlik-verified disbursement ledger, 354-day lunar *Hawl* tracker, Ushr (10% / 7.5% / 5%) & Fidyah calculators, print/PDF export, and optional **PBKDF2-SHA256 + AES-256-GCM** passphrase-protected local vault.
8. **15-Tier *Sahib-e-Ilm* Sunni Trivia (`/quiz`)**
   - 300-question *Millionaire*-style 15-tier ladder with Safe Checkpoints (5, 10, 15), 5 lifelines (`50:50`, `Ishara`, `Ijma' Poll`, `Tabdeeli`, `Double Dip`), Fastest Finger First, server-side answer verification in API mode, and verified Proof Cards.
9. **Sanctuary Admin CMS Studio (`/admin`)**
   - Zod-validated Auliya/Urs/Module/Zakat CMS, `Draft -> Scholarly Verification -> Published` editorial workflow, real `SHA-256` hash-chained audit ledger verification, and RBAC governance across Next.js Server API, Supabase RLS cloud mode, and local preview mode.

## Getting Started

```bash
npm install
npm run dev
```

Testing, type-checking, linting, and production build:

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

## Security & Integrity

- **Sacred Corpus Verification:** `public/data/sacred-checksums.json` publishes `SHA-256` digests verified at runtime and in automated tests (`tests/sacred-data.test.ts`).
- **Cryptographic Zakat Vault:** Optional user passphrase derives an `AES-256-GCM` key via `PBKDF2-SHA256` (`210,000` iterations, random salt & IV) in `src/lib/crypto-integrity.ts`; without a passphrase, data is labeled honestly as device-local storage.
- **Hardened Auth & RBAC:** PBKDF2-SHA256 salted password hashing, HttpOnly `SameSite=Lax` session cookies, server-side rate limiting, strict `member`-only public self-registration, sanitized snapshot exports (stripping password hashes, salts, and active sessions), and opt-in local-dev-only demo role switching (`NEXT_PUBLIC_ENABLE_DEMO_AUTH=true` strictly disabled in `NODE_ENV=production` and Supabase cloud mode).
- **Supabase RLS & Headers:** Hardened Row-Level Security policies (`supabase/migrations/001_initial_schema.sql`, `002_security_hardening.sql`), strict HTTP security headers & CSP (`next.config.ts`), and asset URL sanitization (`src/lib/assets.ts`).

## User-facing behaviour notes

- **No account required.** All daily progress (Salah log, streak, Tasbih, Qaza-e-Umri, Zakat Hawl, Barsi dates) works offline-first in the browser (`localStorage`). Optional account sync supports Next.js Server API mode or user-configured Supabase Cloud with RLS.
- **Timezones.** Prayer times, Hijri sunset rollover, daily resets, and Dhikr reminders follow the *selected city's* IANA timezone (with legacy alias normalization and 2-pass DST conversion).
- **Daily rollover.** At city-local midnight the daily counters reset. The streak increases when all 5 Fard are logged; a Qaza Shield (earned every 7 days) protects one missed day.
- **Azan / Jamaat alerts** fire an audio chime + browser notification at Azan time and before Jamaat (configurable per prayer) **while the app is open**.
- **Zakat** FX rates can sync online, while local gold/silver bullion rates should be entered manually from your local jeweler.

## Deploy

```bash
npm install && npm test && npm run build && npm run start   # Next.js Server Mode (e.g. Vercel / Node)
```

Static GitHub Pages export (client + optional Supabase Cloud mode) is automated via `.github/workflows/pages.yml` (`GITHUB_PAGES=true npm run build`).

