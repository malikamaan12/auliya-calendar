import { z } from "zod";

export const SafeAssetUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      if (/["'()\\\r\n<>]/.test(val)) return false;
      return val.startsWith("/images/") || /^https:\/\/[^\s]+$/i.test(val);
    },
    { message: "Image URL must be a safe /images/... path or https:// URL" }
  );

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email address is required").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  city: z.string().trim().max(60).optional(),
  requestedRole: z.enum(["member", "creator"]).optional(),
});

export const LoginSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  password: z.string().min(1, "Password is required").max(128),
});

export const ProgressSnapshotSchema = z.object({
  streakDays: z.number().int().min(0).max(50000).optional(),
  bestQuizTier: z.number().int().min(0).max(15).optional(),
  lastQuranRef: z.string().trim().max(32).optional(),
  tasbihTotalToday: z.number().int().min(0).max(1000000).optional(),
  hawlHijriMonth: z.number().int().min(1).max(12).optional(),
  hawlHijriDay: z.number().int().min(1).max(30).optional(),
  updatedAt: z.string().optional(),
});

export const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().max(60).optional(),
  city: z.string().trim().max(50).optional(),
  // Bounded per-request delta to prevent arbitrary XP escalation
  xpDelta: z.number().finite().min(0).max(150).optional(),
  progress: ProgressSnapshotSchema.optional(),
});

export const AdminUpdateUserSchema = z.object({
  targetUserId: z.string().min(1, "Target user ID is required"),
  role: z.enum(["super_admin", "editor", "creator", "member"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
  title: z.string().trim().max(60).optional(),
});

export const ReviewSubmissionSchema = z.object({
  targetType: z.enum(["auliya", "urs"]),
  id: z.string().min(1, "Record ID is required"),
  decision: z.enum(["approve", "request_changes"]),
  reviewNotes: z.string().trim().max(500).optional(),
});

export const AuliyaUpsertSchema = z
  .object({
    id: z.string().max(120).optional(),
    slug: z.string().max(120).optional(),
    name: z.string().trim().min(2, "Saint name is required").max(140),
    urduName: z.string().trim().min(1, "Urdu/Arabic name is required").max(160),
    arabicName: z.string().trim().max(160).optional(),
    city: z.string().trim().min(1, "City is required").max(80),
    country: z.string().trim().min(1, "Country is required").max(80),
    ursMonth: z.coerce.number().int().min(1).max(12).optional(),
    ursDay: z.coerce.number().int().min(1).max(30).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    shrineImage: SafeAssetUrlSchema.optional(),
    status: z.enum(["Draft", "Scholarly Verification", "Published"]).optional(),
  })
  .passthrough();

export const UrsUpsertSchema = z
  .object({
    id: z.string().max(120).optional(),
    title: z.string().trim().min(2, "Event title is required").max(160),
    month: z.coerce.number().int().min(1).max(12),
    day: z.coerce.number().int().min(1).max(30),
    type: z.enum(["urs", "sacred", "fasting"]).optional(),
    status: z.enum(["Draft", "Scholarly Verification", "Published"]).optional(),
  })
  .passthrough();

export const BarsiUpsertSchema = z
  .object({
    id: z.string().max(120).optional(),
    personName: z.string().trim().min(2, "Name is required").max(120),
    hijriMonth: z.coerce.number().int().min(1).max(12),
    hijriDay: z.coerce.number().int().min(1).max(30),
    visibility: z.enum(["private", "community"]).optional(),
  })
  .passthrough();

export const BarsiGiftSchema = z.object({
  barsiId: z.string().min(1).max(120),
  donorName: z.string().trim().max(80).optional(),
  giftType: z.enum([
    "Surah Al-Fatihah",
    "Surah Al-Ikhlas (3x)",
    "Surah Yasin",
    "Surah Al-Mulk",
    "Ayat-ul-Kursi",
    "Durood-e-Pak (100x)",
    "Khatm-e-Quran Para",
  ]),
  count: z.coerce.number().int().min(1).max(10000).optional(),
});

export const BarsiParaSchema = z.object({
  barsiId: z.string().min(1).max(120),
  paraNumber: z.coerce.number().int().min(0).max(30),
  readerName: z.string().trim().max(80).optional(),
  action: z.enum(["claim", "unclaim", "reset-cycle"]).optional(),
});

export const ModuleConfigSchema = z.object({
  id: z.string().min(1).max(40),
  href: z.string().startsWith("/").max(80),
  iconKey: z.enum([
    "BookOpen",
    "Clock",
    "Sparkles",
    "Compass",
    "Trophy",
    "Scale",
    "Calculator",
    "HeartHandshake",
    "ShieldCheck",
  ]),
  i18nTitleKey: z.string().min(1).max(60),
  customTitle: z.string().max(80),
  subtitleTemplate: z.string().max(160),
  badgeText: z.string().max(40),
  enabled: z.boolean(),
  featured: z.boolean(),
  showInBottomNav: z.boolean(),
  order: z.number().int().min(1).max(100),
  minRole: z.enum(["super_admin", "editor", "creator", "member"]).optional(),
});

export const ModulesSaveSchema = z.array(ModuleConfigSchema).min(1).max(30);

export const ZakatCurrencySchema = z.object({
  code: z.string().trim().min(2).max(6),
  name: z.string().trim().min(2).max(60),
  symbol: z.string().min(1).max(10),
  goldPerGram24K: z.number().positive(),
  silverPerGram: z.number().positive(),
  fitrahWheatPerKg: z.number().nonnegative(),
  fitrahDatesPerKg: z.number().nonnegative(),
  fitrahRaisinsPerKg: z.number().nonnegative(),
  fitrahBarleyPerKg: z.number().nonnegative(),
});

export const ZakatConfigSchema = z.object({
  silverNisabGrams: z.number().positive().max(5000),
  goldNisabGrams: z.number().positive().max(1000),
  lunarRatePercent: z.number().positive().max(100),
  solarRatePercent: z.number().positive().max(100),
  fitrahWheatKg: z.number().positive().max(20),
  fitrahOtherKg: z.number().positive().max(20),
  currencies: z.array(ZakatCurrencySchema).min(1).max(40),
  updatedAt: z.string().optional(),
});

export const GamificationConfigSchema = z.object({
  ranks: z
    .array(
      z.object({
        level: z.number().int().min(1).max(100),
        title: z.string().min(1).max(60),
        arabicTitle: z.string().max(60),
        minXp: z.number().int().min(0),
        badgeHex: z.string().regex(/^#[0-9a-fA-F]{3,8}$/),
        perk: z.string().max(120),
      })
    )
    .min(1),
  dailyQuests: z.array(
    z.object({
      id: z.string().min(1).max(60),
      title: z.string().min(1).max(120),
      subtitle: z.string().max(200),
      xpReward: z.number().int().min(0).max(5000),
      metric: z.enum([
        "salah_count",
        "tasbih_count",
        "quran_verses",
        "sunnah_count",
        "barsi_fatiha",
        "quiz_played",
      ]),
      target: z.number().int().min(1).max(10000),
      actionHref: z.string().startsWith("/").max(120),
      enabled: z.boolean(),
    })
  ),
  xpRewards: z.object({
    salahOnTime: z.number().int().min(0).max(500),
    salahJamaat: z.number().int().min(0).max(500),
    sunnahCheck: z.number().int().min(0).max(500),
    quranPage: z.number().int().min(0).max(500),
    tasbihMilestone: z.number().int().min(0).max(500),
    zakatLogged: z.number().int().min(0).max(500),
    barsiFatihaGift: z.number().int().min(0).max(500),
    curatorSubmission: z.number().int().min(0).max(500),
  }),
});

export const PlatformSettingsPatchSchema = z.object({
  platformTitle: z.string().trim().min(1).max(80).optional(),
  platformTagline: z.string().trim().max(120).optional(),
  announcementEnabled: z.boolean().optional(),
  announcementBadge: z.string().trim().max(40).optional(),
  announcementText: z.string().trim().max(300).optional(),
  announcementHref: z.string().startsWith("/").max(120).optional(),
  defaultTheme: z.string().max(40).optional(),
  defaultLang: z.string().max(10).optional(),
  allowSelfRegistration: z.boolean().optional(),
  requireScholarVerificationForPublish: z.boolean().optional(),
});

export const SnapshotRestoreSchema = z.object({
  schemaVersion: z.number().int().min(1),
  users: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        email: z.string().email(),
        role: z.enum(["super_admin", "editor", "creator", "member"]),
        status: z.enum(["active", "suspended"]),
      }).passthrough()
    )
    .min(1),
  sessions: z.array(z.any()).optional(),
  auliyaRecords: z.array(AuliyaUpsertSchema),
  ursEvents: z.array(UrsUpsertSchema),
  barsiRecords: z.array(BarsiUpsertSchema),
  modules: ModulesSaveSchema,
  zakatConfig: ZakatConfigSchema,
  gamificationConfig: GamificationConfigSchema,
  platformSettings: PlatformSettingsPatchSchema.passthrough(),
  auditLogs: z.array(z.any()),
});
