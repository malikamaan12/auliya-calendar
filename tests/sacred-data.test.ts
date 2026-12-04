import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  HANAFI_14_SAJDAS,
  HANAFI_SAJDA_ITEMS,
  QURAN_AYAHS,
  QURAN_RECITERS,
  getEveryAyahUrl,
} from "@/data/quran";
import { AULIYA_DATA } from "@/data/auliya";
import { QUIZ_BANK } from "@/data/quiz";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

function sha256File(filePath: string): string {
  const bytes = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

test("quran-complete.json has 114 surahs, 6,236 ayahs, clean Arabic/Kanzul Iman text, and verified SHA-256", () => {
  const quranPath = path.join(PUBLIC_DIR, "data", "quran-complete.json");
  const checksumPath = path.join(PUBLIC_DIR, "data", "sacred-checksums.json");

  const checksums = JSON.parse(fs.readFileSync(checksumPath, "utf8")) as {
    algorithm: string;
    files: Record<string, string>;
  };
  assert.equal(checksums.algorithm, "SHA-256");
  assert.equal(
    sha256File(quranPath),
    checksums.files["/data/quran-complete.json"],
    "quran-complete.json SHA-256 must match sacred-checksums.json"
  );

  const quranData = JSON.parse(fs.readFileSync(quranPath, "utf8")) as {
    surahs: Array<{
      n: number;
      a: Array<{ n: number; t: string; u: string; e: string }>;
    }>;
  };
  assert.equal(quranData.surahs.length, 114, "Quran must have exactly 114 surahs");

  let totalAyahs = 0;
  let bismillahStrippedCount = 0;
  const bismillahPrefixRe =
    /^[\uFEFF\s]*ب[\u064B-\u065F\u0670]*س[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s+[اٱ]لل[\u064B-\u065F\u0670]*ه[\u064B-\u065F\u0670]*\s+[اٱ]لر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*ن[\u064B-\u065F\u0670]*\s+[اٱ]لر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*[يی][\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s+/u;

  for (const s of quranData.surahs) {
    totalAyahs += s.a.length;
    if (s.n !== 1 && s.n !== 9) {
      const firstAyah = s.a[0]?.t || "";
      if (bismillahPrefixRe.test(firstAyah)) {
        bismillahStrippedCount += 1;
      }
    }
    for (const ay of s.a) {
      assert.ok(!ay.t.includes("بِّسْمِ"), `Corrupted shadda on Ba in ${s.n}:${ay.n}`);
      assert.ok(!ay.t.includes("ا لله"), `Split Lafz-e-Jalalah in ${s.n}:${ay.n}`);
      assert.ok(!/\[\d+\]/.test(ay.e), `Stray footnote marker in English ${s.n}:${ay.n}`);
      assert.ok(!/\[\d+\]/.test(ay.u), `Stray footnote marker in Urdu ${s.n}:${ay.n}`);
    }
  }

  assert.equal(totalAyahs, 6236, "Quran must have exactly 6,236 ayahs");
  assert.equal(
    bismillahStrippedCount,
    112,
    "Bismillah strip regex must cleanly match all 112 non-Fatihah/non-Tawbah surahs"
  );

  // Verify verbatim Kanzul Iman Urdu & English rendering for 84:16 and 93:7
  const surah84 = quranData.surahs.find((s) => s.n === 84);
  const ayah84_16 = surah84?.a.find((a) => a.n === 16);
  assert.ok(
    ayah84_16 &&
      /late evening/i.test(ayah84_16.e) &&
      ayah84_16.u.includes("شام کے اجالے"),
    "84:16 must preserve verbatim Kanzul Iman wording"
  );

  const surah93 = quranData.surahs.find((s) => s.n === 93);
  const ayah93_7 = surah93?.a.find((a) => a.n === 7);
  assert.ok(
    ayah93_7 &&
      /deeply engrossed in His love/i.test(ayah93_7.e) &&
      ayah93_7.u.includes("محبت میں خود رفتہ"),
    "93:7 must preserve verbatim Kanzul Iman wording"
  );
});

test("Hanafi Sajdas count is strictly 14 (excluding Shafi'i 22:77) and featured Quran ayahs are untruncated", () => {
  assert.equal(HANAFI_14_SAJDAS.length, 14);
  assert.equal(HANAFI_SAJDA_ITEMS.length, 14);
  assert.ok(
    !HANAFI_SAJDA_ITEMS.some((s) => s.ref === "22:77"),
    "22:77 is NOT a Hanafi Sajda-e-Tilawat"
  );
  assert.ok(
    HANAFI_SAJDA_ITEMS.some((s) => s.ref === "22:18"),
    "22:18 IS a Hanafi Sajda-e-Tilawat"
  );

  const ayah18_28 = QURAN_AYAHS.find((a) => a.surahNum === 18 && a.ayahNum === 28);
  assert.ok(
    ayah18_28 && ayah18_28.arabicUthmani.length > 100 && !ayah18_28.arabicUthmani.includes("..."),
    "18:28 must be complete and untruncated"
  );

  const ayah22_77 = QURAN_AYAHS.find((a) => a.surahNum === 22 && a.ayahNum === 77);
  assert.ok(
    ayah22_77 && !ayah22_77.arabicUthmani.includes("..."),
    "22:77 must be complete and untruncated"
  );

  for (const a of QURAN_AYAHS) {
    assert.match(a.sha256, /^[0-9a-f]{64}$/i, `Ayah ${a.id} must have a real 64-hex SHA-256 digest`);
  }

  assert.ok(QURAN_RECITERS.length >= 3);
  const sampleUrl = getEveryAyahUrl(1, 1, QURAN_RECITERS[0].id);
  assert.match(sampleUrl, /^https:\/\/everyayah\.com\/data\/.+\/001001\.mp3$/);
});

test("hadith-catalog.json has integer counts and verified SHA-256 checksum", () => {
  const catalogPath = path.join(PUBLIC_DIR, "data", "hadith-catalog.json");
  const checksumPath = path.join(PUBLIC_DIR, "data", "sacred-checksums.json");
  const checksums = JSON.parse(fs.readFileSync(checksumPath, "utf8")) as {
    files: Record<string, string>;
  };

  assert.equal(
    sha256File(catalogPath),
    checksums.files["/data/hadith-catalog.json"],
    "hadith-catalog.json SHA-256 must match sacred-checksums.json"
  );

  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as Record<
    string,
    { totalHadiths: number; sections: Array<{ num: number; count: number }> }
  >;
  const bookIds = Object.keys(catalog);
  assert.ok(bookIds.length >= 6);
  for (const id of bookIds) {
    const book = catalog[id];
    assert.ok(
      Number.isInteger(book.totalHadiths) && book.totalHadiths > 0,
      `Book ${id} totalHadiths must be a positive integer, got ${book.totalHadiths}`
    );
  }
});

test("Auliya corpus preserves historical Silsila attribution and valid asset paths", () => {
  const dataGanjBakhsh = AULIYA_DATA.find((a) => a.id === "data-ganj-bakhsh");
  assert.ok(dataGanjBakhsh, "Data Ganj Bakhsh must exist in AULIYA_DATA");
  assert.equal(
    dataGanjBakhsh.silsila,
    "Junaydi",
    "Data Ganj Bakhsh is historically Junaydi (predating Chishtiyya in India)"
  );

  for (const saint of AULIYA_DATA) {
    assert.ok(saint.name.trim().length > 0);
    assert.ok(saint.ursMonth >= 1 && saint.ursMonth <= 12);
    assert.ok(saint.ursDay >= 1 && saint.ursDay <= 30);
    assert.ok(
      saint.shrineImage.startsWith("/") || saint.shrineImage.startsWith("https://"),
      `Unsafe shrineImage on ${saint.id}: ${saint.shrineImage}`
    );
  }
});

test("Quiz bank contains 300 unique questions with valid answer indices and zero duplicates", () => {
  assert.equal(QUIZ_BANK.length, 300, `Expected 300 quiz questions, got ${QUIZ_BANK.length}`);
  const seenIds = new Set<string>();
  const seenStems = new Set<string>();

  for (const q of QUIZ_BANK) {
    assert.ok(!seenIds.has(q.id), `Duplicate quiz ID: ${q.id}`);
    seenIds.add(q.id);

    const normStem = q.question.trim().toLowerCase().replace(/\s+/g, " ");
    assert.ok(!seenStems.has(normStem), `Duplicate quiz question stem: ${q.id} -> ${q.question}`);
    seenStems.add(normStem);

    assert.equal(q.options.length, 4, `Quiz ${q.id} must have 4 options`);
    assert.ok(q.correctIdx >= 0 && q.correctIdx <= 3, `Quiz ${q.id} correctIdx out of bounds`);
    assert.ok(q.tier >= 1 && q.tier <= 15, `Quiz ${q.id} tier out of bounds`);
  }
});
