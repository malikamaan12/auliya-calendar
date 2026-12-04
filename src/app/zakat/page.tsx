"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Copy,
  Download,
  Droplets,
  Eye,
  FileText,
  Globe,
  HeartHandshake,
  History,
  Info,
  KeyRound,
  Landmark,
  Lock,
  Minus,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  Wheat,
  XCircle,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { HIJRI_MONTHS, hijriDaysUntil } from "@/lib/hijri";
import { formatLocalizedHijriMonth, LangCode, t, tp } from "@/lib/i18n";
import {
  decryptZakatPayload,
  encryptZakatPayload,
  isPassphraseProtectedBlob,
  sha256Hex,
} from "@/lib/crypto-integrity";
import type { ZakatCurrencyConfig } from "@/lib/backend-types";

/* -------------------------------------------------------------------------- */
/* Types & Constants                                                          */
/* -------------------------------------------------------------------------- */

type StudioTab = "calculator" | "ledger" | "fitrah" | "ushr";
type WeightUnit = "grams" | "tola" | "oz";
type CalendarBasis = "lunar" | "solar";
type GoldKarat = "24K" | "22K" | "21K" | "18K" | "14K" | "10K";
type SharesValuationMode = "trading_100" | "longterm_30";
type FitrahCommodityId = "wheat" | "barley" | "dates" | "raisins";
type IrrigationMode = "natural_10" | "mixed_7_5" | "irrigated_5";
type MasarifFilter = "all" | "eligible" | "ineligible" | "special";

type DisbursementCategory =
  | "Fuqara & Masakin"
  | "Madrasa Tamlik Scholarship"
  | "Orphan Tamlik Support"
  | "Indigent Debt Relief"
  | "Medical Aid";

interface GoldVaultItem {
  id: string;
  label: string;
  weight: number; // Stored in active WeightUnit; auto-converted when unit changes
  karat: GoldKarat;
}

interface DisbursementEntry {
  id: string;
  recipient: string;
  category: DisbursementCategory;
  date: string;
  amount: number;
  tamlikConfirmed: boolean;
  isZakatDischarge?: boolean;
  currencyCode?: string;
  currencySymbol?: string;
}

interface RateOverrideEntry {
  goldPerGram24K?: number;
  silverPerGram?: number;
  source?: "manual" | "live-fx";
  fxRate?: number;
  syncedAt?: string;
}

interface EncryptedZakatSnapshot {
  id: string;
  createdAt: string;
  hijriDateFormatted: string;
  hawlLabel: string;
  currencyCode: string;
  currencySymbol: string;
  weightUnit: WeightUnit;
  calendarBasis: CalendarBasis;
  goldRatePerGram: number;
  silverRatePerGram: number;
  grossAssets: number;
  totalLiabilities: number;
  netZakatableWealth: number;
  activeNisabType: "gold" | "silver";
  activeNisabValue: number;
  isSahibNisab: boolean;
  zakatRatePercent: number;
  zakatDue: number;
  totalPaid: number;
  remainingDue: number;
  sha256Digest: string;
  cipherPreview: string;
  stateSnapshot: {
    goldItems: GoldVaultItem[];
    silver999: number;
    silver925: number;
    cashInHand: number;
    bankAccounts: number;
    foreignCurrency: number;
    tradeInventory: number;
    halalSharesValue: number;
    sharesMode: SharesValuationMode;
    receivablesStrong: number;
    retirementAccessible: number;
    immediateDebts: number;
    supplierPayables: number;
    unpaidMahr: number;
    dueBillsTaxes: number;
    unpaidPriorZakat: number;
    disbursements: DisbursementEntry[];
  };
}

interface EncryptedVaultEnvelope {
  snapshots: EncryptedZakatSnapshot[];
  activeDisbursements: DisbursementEntry[];
}

const VAULT_STORAGE_KEY = "auliya_encrypted_zakat_v2";

const UNIT_META: Record<WeightUnit, { label: string; shortLabel: string; gramsFactor: number }> = {
  grams: { label: "Grams", shortLabel: "g", gramsFactor: 1 },
  tola: { label: "Tola (11.664g)", shortLabel: "tola", gramsFactor: 11.664 },
  oz: { label: "Troy Oz (31.1035g)", shortLabel: "oz t", gramsFactor: 31.1035 },
};

const KARAT_FACTORS: Record<GoldKarat, number> = {
  "24K": 24 / 24,
  "22K": 22 / 24,
  "21K": 21 / 24,
  "18K": 18 / 24,
  "14K": 14 / 24,
  "10K": 10 / 24,
};

const GOLD_KARATS: GoldKarat[] = ["24K", "22K", "21K", "18K", "14K", "10K"];

const DISBURSEMENT_CATEGORIES: DisbursementCategory[] = [
  "Fuqara & Masakin",
  "Madrasa Tamlik Scholarship",
  "Orphan Tamlik Support",
  "Indigent Debt Relief",
  "Medical Aid",
];

interface MasarifRuleCard {
  id: string;
  title: string;
  arabicTerm: string;
  status: "eligible" | "ineligible" | "special";
  badgeText: string;
  summary: string;
  fiqhDetail: string;
  keywords: string;
}

const HANAFI_MASARIF_RULES: MasarifRuleCard[] = [
  {
    id: "tamlik-core",
    title: "Unconditional Ownership Transfer (Tamlik)",
    arabicTerm: "تمليك الفقير",
    status: "special",
    badgeText: "Pillar Condition (Rukn)",
    summary:
      "In the Hanafi Madhhab, Zakat is only discharged when an eligible poor Muslim is made the unconditional personal owner (Malik) of the wealth.",
    fiqhDetail:
      "Feeding people at a general gathering (Ibahah) or paying directly for services/construction without transferring ownership to a qualifying individual does not discharge Zakat (Al-Hidayah, Bahar-e-Shariat).",
    keywords: "tamlik ownership condition rukn meals ibahah",
  },
  {
    id: "sadat-honor",
    title: "Sadat / Banu Hashim (Ahl al-Bayt ﷺ)",
    arabicTerm: "إكرام السادات وبني هاشم",
    status: "special",
    badgeText: "Sacred Honor — Give Hadiya, Never Zakat",
    summary:
      "Sayyids and members of Banu Hashim (descendants of Hashim: families of Ali, Aqil, Ja'far, Abbas, and Harith رضي الله عنهم) CANNOT be given Zakat, Fitrah, Fidyah, or Kaffarah.",
    fiqhDetail:
      "Out of supreme reverence for the Prophetic household ﷺ, obligatory charity (which cleanses wealth's impurities) is forbidden for Ahl al-Bayt. Believers must honor and support needy Sadat generously from pure personal wealth as unconditional Hadiya (gifts) and Khidmat.",
    keywords: "sadat syed sayyid ahlul bayt ahl al bayt banu hashim hadiya prophet family",
  },
  {
    id: "poor-relatives",
    title: "Poor Siblings, Nephews, Nieces, Aunts & Uncles",
    arabicTerm: "ذوو الأرحام المحتاجون",
    status: "eligible",
    badgeText: "Valid • Double Reward (2x Ajr)",
    summary:
      "Giving Zakat to non-lineal relatives who are below the Silver Nisab carries a double reward: one for Zakat and one for Silat ar-Rahim (upholding kinship).",
    fiqhDetail:
      "Brothers, sisters, nephews, nieces, paternal/maternal uncles, aunts, cousins, in-laws, and step-relatives are top-priority recipients in Hanafi Fiqh when they are Sahib-e-Hajat (below Nisab) and non-Hashimi.",
    keywords: "brother sister sibling uncle aunt nephew niece cousin in-laws relative double reward kinship",
  },
  {
    id: "fuqara-masakin",
    title: "Fuqara & Masakin (Indigent & Needy Muslims)",
    arabicTerm: "الفقراء والمساكين",
    status: "eligible",
    badgeText: "Primary Eligible Masrif",
    summary:
      "A Faqir possesses something minimal but less than the Hanafi Nisab above basic necessities (Hajat-e-Asliyyah); a Miskin possesses nothing at all.",
    fiqhDetail:
      "Basic necessities (one's home, essential clothing, tools of trade, household furniture, and basic transport) do NOT prevent someone from receiving Zakat, provided their surplus assets do not reach the Silver Nisab.",
    keywords: "faqir fuqara miskin masakin poor needy indigent nisab",
  },
  {
    id: "ascendants-descendants",
    title: "Ascendants, Descendants & Spouse",
    arabicTerm: "الأصول والفروع والزوجية",
    status: "ineligible",
    badgeText: "Not Permissible for Zakat",
    summary:
      "You CANNOT give Zakat or Fitrah to your parents, grandparents, children, grandchildren, or spouse (husband to wife OR wife to husband in Hanafi Fiqh).",
    fiqhDetail:
      "Because benefits of wealth are shared between direct lineage (Usul/Furu') and spouses in the Hanafi school (Imam Abu Hanifa, Fatawa Alamgiri), Tamlik is incomplete. Support them generously via Nafaqah and voluntary Hadiya.",
    keywords: "father mother parents grandfather grandmother son daughter children grandchildren wife husband spouse",
  },
  {
    id: "madrasa-orphans",
    title: "Madrasa Talib-e-Ilm & Poor Orphans",
    arabicTerm: "طلبة العلم الشرعي والأيتام",
    status: "eligible",
    badgeText: "Valid via Direct / Wakil Tamlik",
    summary:
      "Adult poor students of Sacred Islamic Knowledge and indigent orphans (who do not own Nisab) are highly virtuous Zakat recipients when Tamlik is observed.",
    fiqhDetail:
      "Madrasas and orphanages must act strictly as an authorized representative (Wakil) to hand Zakat into the personal ownership of eligible poor students/orphans first, rather than spending Zakat directly on staff salaries or buildings.",
    keywords: "madrasa student talib ilm scholar orphan yatim scholarship",
  },
  {
    id: "gharimin-traveler",
    title: "Debt-Burdened (Al-Gharimin) & Stranded Traveler",
    arabicTerm: "الغارمون وابن السبيل",
    status: "eligible",
    badgeText: "Valid Masrif",
    summary:
      "A Muslim crushed by lawful personal debts whose net wealth after debt falls below Nisab, or a traveler stranded away from accessible home wealth.",
    fiqhDetail:
      "Handing Zakat directly to the indebted person (or paying their creditor with the debtor's explicit authorization/Wakalah) validly discharges Zakat. Do not simply forgive an existing loan you gave someone and count it as Zakat — in Hanafi Fiqh, forgiving a debt does not count as Zakat!",
    keywords: "debt debtor loan gharimin traveler musafir ibn sabil medical bills",
  },
  {
    id: "masjid-public-works",
    title: "Masjid Construction, Shrouds & Public Works",
    arabicTerm: "بناء المساجد والمصالح العامة",
    status: "ineligible",
    badgeText: "Use Sadaqah Jariyah / Lillah Only",
    summary:
      "Zakat CANNOT be spent directly on building Masjids, Dargahs, hospitals, digging wells, printing books for waqf, or shrouding (Kafan) a deceased person.",
    fiqhDetail:
      "None of these transfer ownership (Tamlik) to a living indigent Muslim. Fund Masjids, shrines, and community welfare abundantly from Lillah and Sadaqah Jariyah funds.",
    keywords: "masjid mosque construction building hospital well road kafan funeral deceased waqf",
  },
];

/* -------------------------------------------------------------------------- */
/* Pure Helper Functions                                                      */
/* -------------------------------------------------------------------------- */

function parseStudioTab(raw: string | null): StudioTab {
  if (raw === "ledger" || raw === "fitrah" || raw === "ushr" || raw === "calculator") {
    return raw;
  }
  return "calculator";
}

function formatMoney(val: number, symbol: string, decimals = 2): string {
  const safe = Number.isFinite(val) ? val : 0;
  return `${symbol}${safe.toLocaleString(undefined, {
    minimumFractionDigits: safe % 1 === 0 ? 0 : Math.min(2, decimals),
    maximumFractionDigits: decimals,
  })}`;
}

function tl(lang: LangCode, key: string, fallback: string): string {
  const val = t(lang, key);
  if (lang !== "en" && val === t("en", key)) {
    return fallback;
  }
  return val;
}

interface ZakatUiCopy {
  subtitle: string;
  tabCalc: string;
  tabHawl: string;
  tabFitrah: string;
  tabUshr: string;
  netZakatableWealth: string;
  zakatDue: string;
  silverNisab: string;
  goldNisab: string;
  aboveNisab: string;
  belowNisab: string;
  remainingToPay: string;
  paidSoFar: string;
  grossAssets: string;
  goldHeading: string;
  goldDesc: string;
  addGoldRow: string;
  silverHeading: string;
  silverDesc: string;
  silver999Label: string;
  silver925Label: string;
  cashHeading: string;
  cashDesc: string;
  cashInHand: string;
  bankAccounts: string;
  foreignCurrency: string;
  businessHeading: string;
  businessDesc: string;
  tradeInventory: string;
  halalShares: string;
  activeTrading100: string;
  longTerm30: string;
  receivablesHeading: string;
  receivablesDesc: string;
  receivablesStrong: string;
  retirementAccessible: string;
  liabilitiesHeading: string;
  liabilitiesDesc: string;
  immediateDebts: string;
  supplierPayables: string;
  unpaidMahr: string;
  dueBillsTaxes: string;
  unpaidPriorZakat: string;
  currency: string;
  weightUnit: string;
  grams: string;
  tola: string;
  troyOz: string;
  yearBasis: string;
  lunar: string;
  solar: string;
  updateRates: string;
  updatingRates: string;
  resetRate: string;
  saveSnapshot: string;
  encryptedNote: string;
  recordPayment: string;
  portfolioBreakdown: string;
  nisabGaugeHeading: string;
  hawlHeading: string;
  disbursementHeading: string;
  encryptedVaultHeading: string;
  copySummary: string;
  downloadReport: string;
  recipientLabel: string;
  categoryLabel: string;
  dateLabel: string;
  amountLabel: string;
  fitrahHeading: string;
  adultsLabel: string;
  minorsLabel: string;
  newbornsLabel: string;
  commodityStandard: string;
  markFitrahPaid: string;
  fidyahHeading: string;
  missedFastsLabel: string;
  kaffarahHeading: string;
  brokenOath: string;
  brokenFast: string;
  ushrHeading: string;
  byMarketValue: string;
  byHarvestWeight: string;
  irrigationSource: string;
  rainNatural: string;
  paidIrrigation: string;
  masarifHeading: string;
  allRules: string;
  canReceive: string;
  cannotReceive: string;
  sadatTamlik: string;
}

const ZAKAT_UI: Record<LangCode, ZakatUiCopy> = {
  en: {
    subtitle:
      "Calculate Zakat on the Hanafi 52.5-tola silver standard alongside Fitrah, Fidyah, and Ushr",
    tabCalc: "Calculator",
    tabHawl: "Hawl & Ledger",
    tabFitrah: "Fitrah & Fidyah",
    tabUshr: "Ushr & Rulings",
    netZakatableWealth: "Net Zakatable Wealth",
    zakatDue: "Zakat Due",
    silverNisab: "Silver Nisab",
    goldNisab: "Gold Nisab",
    aboveNisab: "Above Nisab",
    belowNisab: "Below Nisab",
    remainingToPay: "Remaining to Pay",
    paidSoFar: "Paid So Far",
    grossAssets: "Gross Assets",
    goldHeading: "Gold Jewelry & Bullion",
    goldDesc:
      "In the Hanafi school, personal gold jewelry (even worn daily) and bullion are zakatable by pure metal content.",
    addGoldRow: "Add Gold Holding",
    silverHeading: "Silver",
    silverDesc:
      "Separate 999 fine bullion/coins (100%) and 925 sterling ornaments/silverware (92.5% purity).",
    silver999Label: "Fine Silver 999",
    silver925Label: "Sterling Silver 925",
    cashHeading: "Cash & Bank Balances",
    cashDesc:
      "Enter balances held on your Hawl valuation day (excluding bank interest, which is given away without intention of reward).",
    cashInHand: "Cash in Hand / Safe",
    bankAccounts: "Bank Accounts — Savings & Current",
    foreignCurrency: "Foreign Currency Equivalent",
    businessHeading: "Business Inventory & Shares",
    businessDesc: "Goods held for resale (Mal-e-Tijarah) and halal equity investments.",
    tradeInventory: "Business Inventory / Mal-e-Tijarah",
    halalShares: "Halal Shares & Equity Funds",
    activeTrading100: "Active Trading (100%)",
    longTerm30: "Long-Term Proxy (30%)",
    receivablesHeading: "Receivables",
    receivablesDesc: "Recoverable loans owed to you (Dayn Qawi) and accessible retirement funds.",
    receivablesStrong: "Recoverable Receivables (Dayn Qawi)",
    retirementAccessible: "Accessible Retirement / PF Savings",
    liabilitiesHeading: "Immediate Debts & Liabilities",
    liabilitiesDesc:
      "Deduct immediate debts due now, supplier payables, demanded Mahr, due bills, and unpaid prior Zakat.",
    immediateDebts: "Immediate Debts Due",
    supplierPayables: "Supplier / Trade Payables",
    unpaidMahr: "Unpaid Demanded Mahr",
    dueBillsTaxes: "Due Bills, Rent & Taxes",
    unpaidPriorZakat: "Unpaid Prior Years' Zakat",
    currency: "Currency",
    weightUnit: "Weight Unit",
    grams: "Grams",
    tola: "Tola",
    troyOz: "Troy Oz",
    yearBasis: "Year Basis",
    lunar: "Lunar",
    solar: "Solar",
    updateRates: "Update Live Rates",
    updatingRates: "Updating Rates…",
    resetRate: "Reset Rate",
    saveSnapshot: "Save Encrypted Snapshot",
    encryptedNote: "Encrypted locally on this device",
    recordPayment: "Record Payment",
    portfolioBreakdown: "Zakatable Asset Breakdown",
    nisabGaugeHeading: "Hanafi Nisab Threshold",
    hawlHeading: "Hijri Hawl Anniversary & Countdown",
    disbursementHeading: "Payment & Disbursement Ledger",
    encryptedVaultHeading: "Saved Encrypted Assessments",
    copySummary: "Copy Summary",
    downloadReport: "Download Report",
    recipientLabel: "Recipient / Wakil Name",
    categoryLabel: "Masarif Category",
    dateLabel: "Date",
    amountLabel: "Amount",
    fitrahHeading: "Sadaqat-ul-Fitr (Fitrah)",
    adultsLabel: "Self & Adults",
    minorsLabel: "Minor Children",
    newbornsLabel: "Newborns",
    commodityStandard: "Prophetic Commodity Standard",
    markFitrahPaid: "Record Fitrah Paid",
    fidyahHeading: "Fidyah (Shaykh Fani Only)",
    missedFastsLabel: "Missed Fasts Count",
    kaffarahHeading: "Hanafi Kaffarah Benchmarks",
    brokenOath: "Broken Oath (Kaffarah-e-Yamin)",
    brokenFast: "Deliberately Broken Ramadan Fast",
    ushrHeading: "Hanafi Ushr Calculator",
    byMarketValue: "By Market Value",
    byHarvestWeight: "By Harvest Weight (kg)",
    irrigationSource: "Primary Irrigation Source",
    rainNatural: "Rain / River / Natural Spring",
    paidIrrigation: "Tube-Well / Paid Irrigation",
    masarifHeading: "Hanafi Recipient Guide (Masarif & Tamlik)",
    allRules: "All Rules",
    canReceive: "Can Receive",
    cannotReceive: "Cannot Receive",
    sadatTamlik: "Sadat & Tamlik",
  },
  ur: {
    subtitle: "ساڑھے باون تولہ چاندی کے حنفی نصاب کے مطابق زکوٰۃ، فطرہ، فدیہ اور عشر کا حساب",
    tabCalc: "زکوٰۃ کیلکولیٹر",
    tabHawl: "سال و ادائیگی",
    tabFitrah: "فطرہ و فدیہ",
    tabUshr: "عشر و مصارف",
    netZakatableWealth: "قابلِ زکوٰۃ خالص مال",
    zakatDue: "واجب الادا زکوٰۃ",
    silverNisab: "چاندی کا نصاب",
    goldNisab: "سونے کا نصاب",
    aboveNisab: "صاحبِ نصاب",
    belowNisab: "نصاب سے کم",
    remainingToPay: "باقی واجب الادا",
    paidSoFar: "ادا شدہ زکوٰۃ",
    grossAssets: "مجموعی اموال",
    goldHeading: "سونے کے زیورات اور ڈلیاں",
    goldDesc: "فقہِ حنفی میں ذاتی استعمال کے سونے کے زیورات اور بسکٹ خالص وزن کے اعتبار سے قابلِ زکوٰۃ ہیں۔",
    addGoldRow: "سونے کی مد شامل کریں",
    silverHeading: "چاندی",
    silverDesc: "خالص چاندی ۹۹۹ (۱۰۰٪) اور ۹۲۵ چاندی کے زیورات و برتن الگ درج کریں۔",
    silver999Label: "خالص چاندی 999",
    silver925Label: "اسٹرلنگ چاندی 925",
    cashHeading: "نقد رقم اور بینک بیلنس",
    cashDesc: "زکوٰۃ کی تاریخ پر موجود نقدی، سیونگ/کرنٹ اکاؤنٹ اور غیر ملکی کرنسی درج کریں۔",
    cashInHand: "نقد رقم (گھر / تجوری)",
    bankAccounts: "بینک اکاؤنٹس (بچت و کرنٹ)",
    foreignCurrency: "غیر ملکی کرنسی کی مالیت",
    businessHeading: "مالِ تجارت اور حصص (شیئرز)",
    businessDesc: "فروخت کے لیے رکھا گیا تجارتی سامان اور حلال شیئرز کی مالیت۔",
    tradeInventory: "مالِ تجارت / کاروباری اسٹاک",
    halalShares: "حلال شیئرز اور میوچل فنڈز",
    activeTrading100: "تجارتی شیئرز (100%)",
    longTerm30: "طویل مدتی سرمایہ (30%)",
    receivablesHeading: "واجب الوصول قرضے",
    receivablesDesc: "مضبوط قرضے جو واپس ملنے کی امید ہو (دَینِ قوی) اور قابلِ حصول فنڈز۔",
    receivablesStrong: "واجب الوصول قرضے (دَینِ قوی)",
    retirementAccessible: "قابلِ حصول پراویڈنٹ / ریٹائرمنٹ فنڈ",
    liabilitiesHeading: "فوری واجب الادا قرض اور ذمہ داریاں",
    liabilitiesDesc: "فوری واجب الادا قرض، تجارتی ادائیگیاں، عند المطالبہ مہر، بل اور سابقہ زکوٰۃ منہا کریں۔",
    immediateDebts: "فوری واجب الادا قرض",
    supplierPayables: "تجارتی و سپلائر ادائیگیاں",
    unpaidMahr: "واجب الادا مہر",
    dueBillsTaxes: "واجب الادا بل، کرایہ اور ٹیکس",
    unpaidPriorZakat: "سابقہ سالوں کی باقی زکوٰۃ",
    currency: "کرنسی",
    weightUnit: "وزن کی اکائی",
    grams: "گرام",
    tola: "تولہ",
    troyOz: "اونس",
    yearBasis: "سال کی بنیاد",
    lunar: "قمری",
    solar: "شمسی",
    updateRates: "تازہ ریٹس حاصل کریں",
    updatingRates: "اپ ڈیٹ جاری…",
    resetRate: "ریٹ بحال کریں",
    saveSnapshot: "محفوظ ریکارڈ ثبت کریں",
    encryptedNote: "آپ کے آلے پر خفیہ طور پر محفوظ",
    recordPayment: "ادائیگی درج کریں",
    portfolioBreakdown: "قابلِ زکوٰۃ اموال کی تفصیل",
    nisabGaugeHeading: "حنفی معیارِ نصاب",
    hawlHeading: "ہجری سال (حول) اور مدت",
    disbursementHeading: "ادائیگیِ زکوٰۃ کا کھاتہ",
    encryptedVaultHeading: "محفوظ سالانہ حسابات",
    copySummary: "خلاصہ نقل کریں",
    downloadReport: "رپورٹ ڈاؤن لوڈ",
    recipientLabel: "مستحق / وکیل کا نام",
    categoryLabel: "مصرف کی قسم",
    dateLabel: "تاریخ",
    amountLabel: "رقم",
    fitrahHeading: "صدقۂ فطر (فطرانہ)",
    adultsLabel: "خود اور بالغ افراد",
    minorsLabel: "نابالغ بچے",
    newbornsLabel: "نومولود (فجرِ عید سے قبل)",
    commodityStandard: "مسنون اجناس کا معیار",
    markFitrahPaid: "ادائیگیِ فطرہ درج کریں",
    fidyahHeading: "فدیۂ صوم (صرف شیخِ فانی کے لیے)",
    missedFastsLabel: "فوت شدہ روزوں کی تعداد",
    kaffarahHeading: "حنفی کفارہ معیار",
    brokenOath: "قسم کا کفارہ (کفارۂ یمین)",
    brokenFast: "رمضان کا روزہ قصداً توڑنے کا کفارہ",
    ushrHeading: "حنفی عشر کیلکولیٹر",
    byMarketValue: "بازاری قیمت کے مطابق",
    byHarvestWeight: "پیداوار کے وزن (کلو) سے",
    irrigationSource: "آبپاشی کا ذریعہ",
    rainNatural: "بارانی / نہری / قدرتی پانی",
    paidIrrigation: "ٹیوب ویل / قیمتاً آبپاشی",
    masarifHeading: "مصارفِ زکوٰۃ اور شرطِ تملیک",
    allRules: "تمام مسائل",
    canReceive: "مستحقین",
    cannotReceive: "غیر مستحق",
    sadatTamlik: "سادات و تملیک",
  },
  ar: {
    subtitle: "حساب الزكاة وفق نصاب الفضة الحنفي مع صدقة الفطر والفدية والعشر",
    tabCalc: "حاسبة الزكاة",
    tabHawl: "الحول والسجل",
    tabFitrah: "الفطرة والفدية",
    tabUshr: "العشر والمصارف",
    netZakatableWealth: "صافي المال الزكوي",
    zakatDue: "الزكاة الواجبة",
    silverNisab: "نصاب الفضة",
    goldNisab: "نصاب الذهب",
    aboveNisab: "بلَغ النصاب",
    belowNisab: "دون النصاب",
    remainingToPay: "المتبقي للأداء",
    paidSoFar: "المؤدى حتى الآن",
    grossAssets: "إجمالي الأصول",
    goldHeading: "حلي الذهب والسبائك",
    goldDesc: "في المذهب الحنفي تجب الزكاة في حلي الذهب والسبائك بحسب وزن الذهب الخالص.",
    addGoldRow: "إضافة بند ذهب",
    silverHeading: "الفضة",
    silverDesc: "افصل بين الفضة الخالصة 999 (100%) والفضة الاسترلينية 925 (92.5%).",
    silver999Label: "فضة خالصة 999",
    silver925Label: "فضة استرلينية 925",
    cashHeading: "النقد والأرصدة البنكية",
    cashDesc: "أدخل النقد والأرصدة البنكية والعملات الأجنبية يوم تمام الحول.",
    cashInHand: "النقد في اليد / الخزنة",
    bankAccounts: "الحسابات البنكية (جاري وادخار)",
    foreignCurrency: "ما يعادل العملات الأجنبية",
    businessHeading: "عروض التجارة والأسهم",
    businessDesc: "البضائع المعدة للبيع (عروض التجارة) والأسهم النقية.",
    tradeInventory: "عروض التجارة والمخزون",
    halalShares: "الأسهم والصناديق الشرعية",
    activeTrading100: "مضاربة وتجارة (100%)",
    longTerm30: "استثمار طويل الأجل (30%)",
    receivablesHeading: "الديون المرجوة التحصيل",
    receivablesDesc: "الديون القوية لدى الغير ومدخرات التقاعد المتاحة.",
    receivablesStrong: "ديون مرجوة الأداء (دين قوي)",
    retirementAccessible: "مدخرات التقاعد المتاحة",
    liabilitiesHeading: "الديون والالتزامات الحالة",
    liabilitiesDesc: "تُخصم الديون الحالة وذمم الموردين والمهر المطالب به والفواتير وزكاة الأعوام السابقة.",
    immediateDebts: "الديون الحالة المستحقة",
    supplierPayables: "مستحقات الموردين والتجار",
    unpaidMahr: "المهر الحال المطالب به",
    dueBillsTaxes: "الفواتير والإيجار والضرائب المستحقة",
    unpaidPriorZakat: "زكاة سنوات سابقة غير مؤداة",
    currency: "العملة",
    weightUnit: "وحدة الوزن",
    grams: "غرام",
    tola: "تولة",
    troyOz: "أونصة",
    yearBasis: "أساس الحول",
    lunar: "قمري",
    solar: "شمسي",
    updateRates: "تحديث الأسعار الحية",
    updatingRates: "جارٍ التحديث…",
    resetRate: "إعادة الضبط",
    saveSnapshot: "حفظ نسخة مشفرة",
    encryptedNote: "مشفر محلياً على جهازك",
    recordPayment: "تسجيل دفعة",
    portfolioBreakdown: "تفصيل الأصول الزكوية",
    nisabGaugeHeading: "مؤشر النصاب الحنفي",
    hawlHeading: "ذكرى الحول الهجري والعد التنازلي",
    disbursementHeading: "سجل دفعات الزكاة",
    encryptedVaultHeading: "التقديرات المحفوظة",
    copySummary: "نسخ الملخص",
    downloadReport: "تنزيل التقرير",
    recipientLabel: "اسم المستحق / الوكيل",
    categoryLabel: "المصرف",
    dateLabel: "التاريخ",
    amountLabel: "المبلغ",
    fitrahHeading: "صدقة الفطر",
    adultsLabel: "النفس والبالغون",
    minorsLabel: "الأولاد الصغار",
    newbornsLabel: "المولود قبل فجر العيد",
    commodityStandard: "المعيار النبوي للأصناف",
    markFitrahPaid: "تسجيل أداء الفطرة",
    fidyahHeading: "فدية الصيام (للشيخ الفاني فقط)",
    missedFastsLabel: "عدد الأيام الفائتة",
    kaffarahHeading: "مقادير الكفارات الحنفية",
    brokenOath: "كفارة اليمين",
    brokenFast: "كفارة إفساد صوم رمضان عمداً",
    ushrHeading: "حاسبة العشر الزراعي",
    byMarketValue: "حسب القيمة السوقية",
    byHarvestWeight: "حسب وزن المحصول (كغ)",
    irrigationSource: "طريقة السقي",
    rainNatural: "مطر / نهر / سقي طبيعي",
    paidIrrigation: "آبار / سقي بالآلة والكلفة",
    masarifHeading: "دليل مصارف الزكاة وشرط التمليك",
    allRules: "الكل",
    canReceive: "يجوز صرفها لهم",
    cannotReceive: "لا يجوز صرفها لهم",
    sadatTamlik: "آل البيت والتمليك",
  },
  ro_ur: {
    subtitle:
      "Hanafi 52.5 tola chandi nisab ke mutabiq Zakat, Fitrah, Fidyah aur Ushr ka hisab",
    tabCalc: "Zakat Calculator",
    tabHawl: "Hawl aur Khata",
    tabFitrah: "Fitrah aur Fidyah",
    tabUshr: "Ushr aur Masarif",
    netZakatableWealth: "Qabil-e-Zakat Khalis Maal",
    zakatDue: "Wajib Zakat",
    silverNisab: "Chandi Nisab",
    goldNisab: "Sona Nisab",
    aboveNisab: "Sahib-e-Nisab",
    belowNisab: "Nisab se Kam",
    remainingToPay: "Baqi Adaigi",
    paidSoFar: "Ada Shuda",
    grossAssets: "Kul Maal",
    goldHeading: "Sone ke Zewarat aur Bullion",
    goldDesc:
      "Fiqh-e-Hanafi mein rozmarra pehne jane wale sone ke zewarat aur bullion khalis wazan par qabil-e-zakat hain.",
    addGoldRow: "Sone ki Mad Shamil Karein",
    silverHeading: "Chandi (Silver)",
    silverDesc: "999 khalis chandi aur 925 chandi ke zewarat/bartan alag darj karein.",
    silver999Label: "Khalis Chandi 999",
    silver925Label: "Sterling Chandi 925",
    cashHeading: "Naqad Raqam aur Bank Balance",
    cashDesc: "Hawl ki tareekh par maujood naqdi, bank balance aur foreign currency darj karein.",
    cashInHand: "Naqad Raqam (Ghar / Safe)",
    bankAccounts: "Bank Accounts (Savings / Current)",
    foreignCurrency: "Foreign Currency Maliyat",
    businessHeading: "Maal-e-Tijarat aur Halal Shares",
    businessDesc: "Farokht ke liye rakha gaya stock aur halal shares ki maliyat.",
    tradeInventory: "Maal-e-Tijarat / Business Stock",
    halalShares: "Halal Shares aur Equity Funds",
    activeTrading100: "Active Trading (100%)",
    longTerm30: "Long-Term Holding (30%)",
    receivablesHeading: "Wajib-ul-Wusool Qarze (Receivables)",
    receivablesDesc: "Mazboot qarze jo wapas milne ki umeed ho aur accessible PF bachat.",
    receivablesStrong: "Qabil-e-Wusool Qarze (Dayn Qawi)",
    retirementAccessible: "Accessible PF / Retirement Bachat",
    liabilitiesHeading: "Fauri Qarze aur Zimmedariyan",
    liabilitiesDesc:
      "Fauri wajib-ul-ada qarz, tijarati adaigiyan, mutalba shuda Mahr, bill aur pichli Zakat minha karein.",
    immediateDebts: "Fauri Wajib-ul-Ada Qarz",
    supplierPayables: "Supplier / Tijarati Adaigiyan",
    unpaidMahr: "Wajib-ul-Ada Mahr",
    dueBillsTaxes: "Wajib-ul-Ada Bills, Kiraya aur Tax",
    unpaidPriorZakat: "Pichle Saalon ki Baqi Zakat",
    currency: "Currency",
    weightUnit: "Wazan ki Ikai",
    grams: "Grams",
    tola: "Tola",
    troyOz: "Troy Oz",
    yearBasis: "Saal ki Bunyad",
    lunar: "Qamari",
    solar: "Shamsi",
    updateRates: "Live Rates Update Karein",
    updatingRates: "Update Jari…",
    resetRate: "Rate Reset",
    saveSnapshot: "Encrypted Snapshot Mahfooz Karein",
    encryptedNote: "Aap ke device par mahfooz taur par encrypted",
    recordPayment: "Adaigi Darj Karein",
    portfolioBreakdown: "Maal ki Tafseel",
    nisabGaugeHeading: "Hanafi Nisab Paimana",
    hawlHeading: "Hijri Hawl Tareekh aur Countdown",
    disbursementHeading: "Zakat Adaigi Khata",
    encryptedVaultHeading: "Mahfooz Salana Hisab",
    copySummary: "Khulasa Copy Karein",
    downloadReport: "Report Download",
    recipientLabel: "Mustahiq / Wakil ka Naam",
    categoryLabel: "Masarif Qism",
    dateLabel: "Tareekh",
    amountLabel: "Raqam",
    fitrahHeading: "Sadaqat-ul-Fitr (Fitrah)",
    adultsLabel: "Khud aur Baligh Afrad",
    minorsLabel: "Nabaligh Bachay",
    newbornsLabel: "Newborn (Eid Fajr se pehle)",
    commodityStandard: "Masnoon Ajnas ka Mayar",
    markFitrahPaid: "Fitrah Adaigi Darj Karein",
    fidyahHeading: "Fidyah (Sirf Shaykh-e-Fani)",
    missedFastsLabel: "Chhoote Hue Rozay",
    kaffarahHeading: "Hanafi Kaffarah Mayar",
    brokenOath: "Qasam Todne ka Kaffarah",
    brokenFast: "Qasdan Roza Todne ka Kaffarah",
    ushrHeading: "Hanafi Ushr Calculator",
    byMarketValue: "Bazar Qeemat se",
    byHarvestWeight: "Fasal ke Wazan (kg) se",
    irrigationSource: "Abpashi ka Zariya",
    rainNatural: "Barish / Nahar / Qudrati Pani",
    paidIrrigation: "Tube-Well / Qeematan Pani",
    masarifHeading: "Hanafi Masarif aur Shart-e-Tamlik",
    allRules: "Tamam",
    canReceive: "Mustahiq",
    cannotReceive: "Ghair Mustahiq",
    sadatTamlik: "Sadat aur Tamlik",
  },
  hi: {
    subtitle: "हनफ़ी 52.5 तोला चाँदी निसाब के अनुसार ज़कात, फ़ितरा, फ़िदया और उश्र की गणना",
    tabCalc: "कैलकुलेटर",
    tabHawl: "हौल व खाता",
    tabFitrah: "फ़ितरा व फ़िदया",
    tabUshr: "उश्र व मसाइल",
    netZakatableWealth: "शुद्ध ज़कात योग्य धन",
    zakatDue: "देय ज़कात",
    silverNisab: "चाँदी निसाब",
    goldNisab: "सोना निसाब",
    aboveNisab: "निसाब से ऊपर",
    belowNisab: "निसाब से कम",
    remainingToPay: "शेष देय राशि",
    paidSoFar: "अब तक अदा किया",
    grossAssets: "कुल संपत्ति",
    goldHeading: "सोने के आभूषण और बुलियन",
    goldDesc: "हनफ़ी फ़िक़्ह में व्यक्तिगत सोने के ज़ेवर और सिक्के शुद्ध धातु वज़न के अनुसार ज़कात योग्य हैं।",
    addGoldRow: "सोने की मद जोड़ें",
    silverHeading: "चाँदी",
    silverDesc: "999 शुद्ध चाँदी (100%) और 925 स्टर्लिंग चाँदी (92.5%) अलग दर्ज करें।",
    silver999Label: "शुद्ध चाँदी 999",
    silver925Label: "स्टर्लिंग चाँदी 925",
    cashHeading: "नक़द और बैंक बैलेंस",
    cashDesc: "हौल के दिन उपलब्ध नक़द राशि, बचत/चालू बैंक खाते और विदेशी मुद्रा दर्ज करें।",
    cashInHand: "हाथ / तिजोरी में नक़द",
    bankAccounts: "बैंक खाते (बचत व चालू)",
    foreignCurrency: "विदेशी मुद्रा मूल्य",
    businessHeading: "व्यापारिक माल और हलाल शेयर",
    businessDesc: "बिक्री के लिए रखा गया स्टॉक (माले-तिजारत) और हलाल शेयर निवेश।",
    tradeInventory: "व्यापारिक स्टॉक (माले-तिजारत)",
    halalShares: "हलाल शेयर और म्यूचुअल फंड",
    activeTrading100: "सक्रिय ट्रेडिंग (100%)",
    longTerm30: "दीर्घकालिक निवेश (30%)",
    receivablesHeading: "प्राप्य ऋण (रिकवरेबल)",
    receivablesDesc: "वापस मिलने योग्य ऋण (दैन क़वी) और सुलभ रिटायरमेंट बचत।",
    receivablesStrong: "मज़बूत प्राप्य ऋण (दैन क़वी)",
    retirementAccessible: "सुलभ पीएफ़ / रिटायरमेंट बचत",
    liabilitiesHeading: "तत्काल ऋण और देनदारियाँ",
    liabilitiesDesc: "तत्काल देय ऋण, व्यापारिक बकाया, मांगी गई महर, बिल और पिछली बकाया ज़कात घटाएँ।",
    immediateDebts: "तत्काल देय ऋण",
    supplierPayables: "व्यापारिक / सप्लायर बकाया",
    unpaidMahr: "देय महर",
    dueBillsTaxes: "देय बिल, किराया व टैक्स",
    unpaidPriorZakat: "पिछले वर्षों की बकाया ज़कात",
    currency: "मुद्रा",
    weightUnit: "वज़न इकाई",
    grams: "ग्राम",
    tola: "तोला",
    troyOz: "ट्रॉय औंस",
    yearBasis: "वर्ष आधार",
    lunar: "चंद्र",
    solar: "सौर",
    updateRates: "लाइव दरें अपडेट करें",
    updatingRates: "अपडेट हो रहा…",
    resetRate: "दर रीसेट करें",
    saveSnapshot: "एन्क्रिप्टेड स्नैपशॉट सहेजें",
    encryptedNote: "इस डिवाइस पर निजी रूप से एन्क्रिप्टेड",
    recordPayment: "भुगतान दर्ज करें",
    portfolioBreakdown: "संपत्ति विवरण",
    nisabGaugeHeading: "हनफ़ी निसाब पैमाना",
    hawlHeading: "हिजरी हौल वर्षगांठ",
    disbursementHeading: "ज़कात भुगतान खाता",
    encryptedVaultHeading: "सहेजे गए वार्षिक हिसाब",
    copySummary: "सारांश कॉपी करें",
    downloadReport: "रिपोर्ट डाउनलोड",
    recipientLabel: "पात्र / वकील का नाम",
    categoryLabel: "मसरफ़ श्रेणी",
    dateLabel: "तारीख़",
    amountLabel: "राशि",
    fitrahHeading: "सदक़ा-ए-फ़ित्र (फ़ितरा)",
    adultsLabel: "स्वयं व वयस्क",
    minorsLabel: "नाबालिग बच्चे",
    newbornsLabel: "नवजात (ईद फ़ज्र से पूर्व)",
    commodityStandard: "सुन्नत अनाज मानक",
    markFitrahPaid: "फ़ितरा अदायगी दर्ज करें",
    fidyahHeading: "फ़िदया (केवल शैख़ फ़ानी)",
    missedFastsLabel: "छूटे हुए रोज़े",
    kaffarahHeading: "हनफ़ी कफ़्फ़ारा मानक",
    brokenOath: "टूटी क़सम का कफ़्फ़ारा",
    brokenFast: "जानबूझकर तोड़े रमज़ान रोज़े का कफ़्फ़ारा",
    ushrHeading: "हनफ़ी उश्र कैलकुलेटर",
    byMarketValue: "बाज़ार मूल्य से",
    byHarvestWeight: "फ़सल वज़न (किग्रा) से",
    irrigationSource: "सिंचाई का स्रोत",
    rainNatural: "वर्षा / नदी / प्राकृतिक जल",
    paidIrrigation: "ट्यूबवेल / सशुल्क सिंचाई",
    masarifHeading: "हनफ़ी मसारिफ़ और तमलीक नियम",
    allRules: "सभी नियम",
    canReceive: "पात्र",
    cannotReceive: "अपात्र",
    sadatTamlik: "सादात व तमलीक",
  },
  tr: {
    subtitle: "Hanefî gümüş nisabı ölçüsüne göre Zekât, Fitre, Fidye ve Öşür hesaplaması",
    tabCalc: "Hesaplayıcı",
    tabHawl: "Havelân ve Defter",
    tabFitrah: "Fitre ve Fidye",
    tabUshr: "Öşür ve Masraflar",
    netZakatableWealth: "Net Zekâta Tabi Mal",
    zakatDue: "Ödenecek Zekât",
    silverNisab: "Gümüş Nisabı",
    goldNisab: "Altın Nisabı",
    aboveNisab: "Nisap Üstü",
    belowNisab: "Nisap Altı",
    remainingToPay: "Kalan Ödeme",
    paidSoFar: "Ödenen Tutar",
    grossAssets: "Brüt Varlıklar",
    goldHeading: "Altın Ziynet ve Külçe",
    goldDesc: "Hanefî mezhebinde kişisel altın takılar ve külçeler saf altın ağırlığına göre zekâta tabidir.",
    addGoldRow: "Altın Kalemi Ekle",
    silverHeading: "Gümüş",
    silverDesc: "999 saf gümüş ile 925 ayar gümüş eşya ve takıları ayrı giriniz.",
    silver999Label: "Saf Gümüş 999",
    silver925Label: "925 Ayar Gümüş",
    cashHeading: "Nakit ve Banka Bakiyeleri",
    cashDesc: "Havelân (zekât günü) eldeki nakit, banka hesapları ve döviz varlıklarını giriniz.",
    cashInHand: "Eldeki / Kasadaki Nakit",
    bankAccounts: "Banka Hesapları (Vadesiz / Katılım)",
    foreignCurrency: "Döviz Karşılığı",
    businessHeading: "Ticaret Malları ve Hisseler",
    businessDesc: "Satış amaçlı ticari stoklar ve helal hisse yatırımları.",
    tradeInventory: "Ticaret Malı / Stok",
    halalShares: "Helal Hisseler ve Fonlar",
    activeTrading100: "Kısa Vadeli Al-Sat (%100)",
    longTerm30: "Uzun Vadeli Yatırım (%30)",
    receivablesHeading: "Alacaklar",
    receivablesDesc: "Tahsil edilmesi kuvvetli alacaklar (deyn-i kavî) ve erişilebilir emeklilik birikimi.",
    receivablesStrong: "Kuvvetli Alacaklar (Deyn-i Kavî)",
    retirementAccessible: "Erişilebilir Emeklilik Birikimi",
    liabilitiesHeading: "Muaccel Borçlar ve Yükümlülükler",
    liabilitiesDesc: "Vadesi gelmiş borçları, ticari borçları, talep edilen mehri, faturaları ve geçmiş zekâtı düşünüz.",
    immediateDebts: "Vadesi Gelmiş Borçlar",
    supplierPayables: "Tedarikçi / Ticari Borçlar",
    unpaidMahr: "Ödenmemiş Muaccel Mehir",
    dueBillsTaxes: "Ödenecek Fatura, Kira ve Vergiler",
    unpaidPriorZakat: "Geçmiş Yılların Zekât Borcu",
    currency: "Para Birimi",
    weightUnit: "Ağırlık Birimi",
    grams: "Gram",
    tola: "Tola",
    troyOz: "Ons",
    yearBasis: "Yıl Esası",
    lunar: "Kamerî",
    solar: "Şemsî",
    updateRates: "Canlı Kurları Güncelle",
    updatingRates: "Güncelleniyor…",
    resetRate: "Kuru Sıfırla",
    saveSnapshot: "Şifreli Kayıt Oluştur",
    encryptedNote: "Bu cihazda yerel olarak şifrelenir",
    recordPayment: "Ödeme Kaydet",
    portfolioBreakdown: "Zekât Varlık Dağılımı",
    nisabGaugeHeading: "Hanefî Nisap Göstergesi",
    hawlHeading: "Hicrî Havelân Yıl Dönümü",
    disbursementHeading: "Zekât Ödeme Defteri",
    encryptedVaultHeading: "Kayıtlı Hesaplamalar",
    copySummary: "Özeti Kopyala",
    downloadReport: "Raporu İndir",
    recipientLabel: "Alıcı / Vekil Adı",
    categoryLabel: "Sarf Yeri",
    dateLabel: "Tarih",
    amountLabel: "Tutar",
    fitrahHeading: "Sadaka-i Fıtır (Fitre)",
    adultsLabel: "Kendisi ve Yetişkinler",
    minorsLabel: "Küçük Çocuklar",
    newbornsLabel: "Yeni Doğanlar",
    commodityStandard: "Sünnet Gıda Ölçüsü",
    markFitrahPaid: "Fitre Ödendi İşaretle",
    fidyahHeading: "Oruç Fidyesi (Yalnızca Şeyh-i Fânî)",
    missedFastsLabel: "Tutulamayan Oruç Sayısı",
    kaffarahHeading: "Hanefî Kefaret Ölçüleri",
    brokenOath: "Yemin Kefareti",
    brokenFast: "Ramazan Orucunu Kasten Bozma Kefareti",
    ushrHeading: "Hanefî Öşür Hesaplayıcı",
    byMarketValue: "Piyasa Değerine Göre",
    byHarvestWeight: "Mahsul Ağırlığına Göre (kg)",
    irrigationSource: "Sulama Kaynağı",
    rainNatural: "Yağmur / Nehir / Doğal Su",
    paidIrrigation: "Kuyu / Masraflı Sulama",
    masarifHeading: "Zekât Kimlere Verilir? (Temlik Rehberi)",
    allRules: "Tümü",
    canReceive: "Verilebilir",
    cannotReceive: "Verilemez",
    sadatTamlik: "Ehl-i Beyt ve Temlik",
  },
  bn: {
    subtitle: "হানাফি ৫২.৫ তোলা রৌপ্য নিসাব অনুযায়ী যাকাত, ফিতরা, ফিদইয়া ও উশর হিসাব",
    tabCalc: "ক্যালকুলেটর",
    tabHawl: "বর্ষ ও খাতা",
    tabFitrah: "ফিতরা ও ফিদইয়া",
    tabUshr: "উশর ও মাসারিফ",
    netZakatableWealth: "নিট যাকাতযোগ্য সম্পদ",
    zakatDue: "প্রদেয় যাকাত",
    silverNisab: "রৌপ্য নিসাব",
    goldNisab: "স্বর্ণ নিসাব",
    aboveNisab: "সাহিবে নিসাব",
    belowNisab: "নিসাবের নিচে",
    remainingToPay: "অবশিষ্ট প্রদেয়",
    paidSoFar: "পরিশোধিত",
    grossAssets: "মোট সম্পদ",
    goldHeading: "স্বর্ণালংকার ও বুলিয়ন",
    goldDesc: "হানাফি মাযহাবে ব্যবহৃত স্বর্ণালংকার ও স্বর্ণমুদ্রা বিশুদ্ধ স্বর্ণের ওজনে যাকাতযোগ্য।",
    addGoldRow: "স্বর্ণ যোগ করুন",
    silverHeading: "রৌপ্য (চাঁদি)",
    silverDesc: "৯৯৯ বিশুদ্ধ রৌপ্য এবং ৯২৫ রুপার গহনা/পাত্র আলাদাভাবে লিখুন।",
    silver999Label: "বিশুদ্ধ রৌপ্য 999",
    silver925Label: "স্টার্লিং রৌপ্য 925",
    cashHeading: "নগদ অর্থ ও ব্যাংক ব্যালেন্স",
    cashDesc: "যাকাত বর্ষপূর্ণের দিনে হাতে থাকা নগদ অর্থ, ব্যাংক জমা ও বৈদেশিক মুদ্রা লিখুন।",
    cashInHand: "হাতে / লকারে নগদ",
    bankAccounts: "ব্যাংক হিসাব (সঞ্চয় ও চলতি)",
    foreignCurrency: "বৈদেশিক মুদ্রার সমমূল্য",
    businessHeading: "ব্যবসায়িক পণ্য ও হালাল শেয়ার",
    businessDesc: "বিক্রয়ের উদ্দেশ্যে রক্ষিত পণ্য (মালে তিজারত) ও হালাল শেয়ার বিনিয়োগ।",
    tradeInventory: "ব্যবসায়িক মজুদ পণ্য",
    halalShares: "হালাল শেয়ার ও ফান্ড",
    activeTrading100: "সক্রিয় ট্রেডিং (100%)",
    longTerm30: "দীর্ঘমেয়াদি বিনিয়োগ (30%)",
    receivablesHeading: "প্রাপ্য ঋণ (রিসিভেবলস)",
    receivablesDesc: "ফেরত পাওয়ার নিশ্চিত ঋণ (দাইনে ক্বওয়ী) ও উত্তোলনযোগ্য প্রভিডেন্ট ফান্ড।",
    receivablesStrong: "আদায়যোগ্য প্রাপ্য ঋণ",
    retirementAccessible: "উত্তোলনযোগ্য রিটায়ারমেন্ট তহবিল",
    liabilitiesHeading: "তাৎক্ষণিক ঋণ ও দায়সমূহ",
    liabilitiesDesc: "তাৎক্ষণিক পরিশোধযোগ্য ঋণ, ব্যবসায়িক বকেয়া, দাবিকৃত মোহর, বিল ও পূর্বের বকেয়া যাকাত বাদ দিন।",
    immediateDebts: "তাৎক্ষণিক পরিশোধযোগ্য ঋণ",
    supplierPayables: "সরবরাহকারী / ব্যবসায়িক বকেয়া",
    unpaidMahr: "অপরিশোধিত মোহর",
    dueBillsTaxes: "বকেয়া বিল, ভাড়া ও কর",
    unpaidPriorZakat: "বিগত বছরের বকেয়া যাকাত",
    currency: "মুদ্রা",
    weightUnit: "ওজনের একক",
    grams: "গ্রাম",
    tola: "তোলা",
    troyOz: "ট্রয় আউন্স",
    yearBasis: "বর্ষের ভিত্তি",
    lunar: "চন্দ্রবর্ষ",
    solar: "সৌরবর্ষ",
    updateRates: "লাইভ দর হালনাগাদ",
    updatingRates: "হালনাগাদ হচ্ছে…",
    resetRate: "দর রিসেট",
    saveSnapshot: "এনক্রিপ্টেড স্ন্যাপশট সংরক্ষণ",
    encryptedNote: "এই ডিভাইসে গোপনীয়ভাবে এনক্রিপ্টেড",
    recordPayment: "পরিশোধ লিখুন",
    portfolioBreakdown: "সম্পদের বিবরণ",
    nisabGaugeHeading: "হানাফি নিসাব মানদণ্ড",
    hawlHeading: "হিজরি বর্ষপূর্তি ও গণনা",
    disbursementHeading: "যাকাত প্রদানের খাতা",
    encryptedVaultHeading: "সংরক্ষিত বার্ষিক হিসাব",
    copySummary: "সারাংশ কপি",
    downloadReport: "রিপোর্ট ডাউনলোড",
    recipientLabel: "গ্রহীতা / প্রতিনিধির নাম",
    categoryLabel: "মাসারিফ বিভাগ",
    dateLabel: "তারিখ",
    amountLabel: "পরিমাণ",
    fitrahHeading: "সদকাতুল ফিতর (ফিতরা)",
    adultsLabel: "নিজ ও প্রাপ্তবয়স্ক",
    minorsLabel: "নাবালক সন্তান",
    newbornsLabel: "নবজাতক (ঈদের ফজরের পূর্বে)",
    commodityStandard: "সুন্নাহ শস্য মানদণ্ড",
    markFitrahPaid: "ফিতরা আদায় নথিভুক্ত করুন",
    fidyahHeading: "ফিদইয়া (কেবল শাইখে ফানির জন্য)",
    missedFastsLabel: "ছুটে যাওয়া রোজার সংখ্যা",
    kaffarahHeading: "হানাফি কাফফারা মানদণ্ড",
    brokenOath: "শপথ ভঙ্গের কাফফারা",
    brokenFast: "ইচ্ছাকৃত রমজানের রোজা ভঙ্গের কাফফারা",
    ushrHeading: "হানাফি উশর ক্যালকুলেটর",
    byMarketValue: "বাজারমূল্য অনুসারে",
    byHarvestWeight: "ফসলের ওজন (কেজি) অনুসারে",
    irrigationSource: "সেচের মাধ্যম",
    rainNatural: "বৃষ্টি / নদী / প্রাকৃতিক পানি",
    paidIrrigation: "টিউবওয়েল / ব্যয়সাপেক্ষ সেচ",
    masarifHeading: "হানাফি মাসারিফ ও তামলিক নির্দেশিকা",
    allRules: "সব বিধান",
    canReceive: "গ্রহণযোগ্য",
    cannotReceive: "অগ্রহণযোগ্য",
    sadatTamlik: "সাদাত ও তামলিক",
  },
  fa: {
    subtitle: "محاسبه زکات بر اساس نصاب نقره حنفی به همراه فطریه، فدیه و عشر",
    tabCalc: "ماشین‌حساب زکات",
    tabHawl: "حول و دفتر پرداخت",
    tabFitrah: "فطریه و فدیه",
    tabUshr: "عشر و مصارف",
    netZakatableWealth: "خالص دارایی مشمول زکات",
    zakatDue: "زکات واجب",
    silverNisab: "نصاب نقره",
    goldNisab: "نصاب طلا",
    aboveNisab: "صاحب نصاب",
    belowNisab: "کمتر از نصاب",
    remainingToPay: "مانده قابل پرداخت",
    paidSoFar: "پرداخت‌شده تا کنون",
    grossAssets: "کل دارایی‌ها",
    goldHeading: "زیورآلات طلا و شمش",
    goldDesc: "در فقه حنفی زیورآلات شخصی طلا و شمش به میزان طلای خالص مشمول زکات است.",
    addGoldRow: "افزودن ردیف طلا",
    silverHeading: "نقره",
    silverDesc: "نقره خالص ۹۹۹ (۱۰۰٪) و ظروف و زیورآلات نقره ۹۲۵ را جداگانه وارد کنید.",
    silver999Label: "نقره خالص 999",
    silver925Label: "نقره استرلینگ 925",
    cashHeading: "وجه نقد و موجودی بانکی",
    cashDesc: "وجه نقد، حساب‌های بانکی و ارز خارجی موجود در روز سررسید سال قمری را وارد کنید.",
    cashInHand: "وجه نقد در دست / گاوصندوق",
    bankAccounts: "حساب‌های بانکی (پس‌انداز و جاری)",
    foreignCurrency: "معادل ارز خارجی",
    businessHeading: "موجودی کالا و سهام حلال",
    businessDesc: "کالای آماده فروش (مال‌التجاره) و سهام شرعی.",
    tradeInventory: "کالای تجاری / موجودی انبار",
    halalShares: "سهام و صندوق‌های حلال",
    activeTrading100: "معاملات کوتاه‌مدت (100%)",
    longTerm30: "سرمایه‌گذاری بلندمدت (30%)",
    receivablesHeading: "مطالبات قابل وصول",
    receivablesDesc: "طلب‌های مطمئن (دَین قوی) و پس‌انداز بازنشستگی قابل برداشت.",
    receivablesStrong: "مطالبات مطمئن (دین قوی)",
    retirementAccessible: "پس‌انداز بازنشستگی در دسترس",
    liabilitiesHeading: "بدهی‌ها و تعهدات فوری",
    liabilitiesDesc: "بدهی‌های سررسیدشده، بدهی تجاری، مهریه مطالبه‌شده، قبوض و زکات معوقه را کسر کنید.",
    immediateDebts: "بدهی‌های فوری سررسیدشده",
    supplierPayables: "بدهی به تأمین‌کنندگان",
    unpaidMahr: "مهریه مطالبه‌شده پرداخت‌نشده",
    dueBillsTaxes: "قبوض، اجاره و مالیات سررسیدشده",
    unpaidPriorZakat: "زکات سال‌های گذشته",
    currency: "ارز",
    weightUnit: "واحد وزن",
    grams: "گرم",
    tola: "توله",
    troyOz: "اونس",
    yearBasis: "مبنای سال",
    lunar: "قمری",
    solar: "شمسی",
    updateRates: "به‌روزرسانی نرخ روز",
    updatingRates: "در حال دریافت…",
    resetRate: "بازنشانی نرخ",
    saveSnapshot: "ذخیره نسخه رمزنگاری‌شده",
    encryptedNote: "رمزنگاری محلی روی دستگاه شما",
    recordPayment: "ثبت پرداخت",
    portfolioBreakdown: "تفکیک دارایی‌های زکوی",
    nisabGaugeHeading: "سنجش نصاب حنفی",
    hawlHeading: "سالگرد حول قمری و شمارش معکوس",
    disbursementHeading: "دفتر پرداخت‌های زکات",
    encryptedVaultHeading: "محاسبات ذخیره‌شده",
    copySummary: "کپی خلاصه",
    downloadReport: "دانلود گزارش",
    recipientLabel: "نام مستحق / وکیل",
    categoryLabel: "نوع مصرف",
    dateLabel: "تاریخ",
    amountLabel: "مبلغ",
    fitrahHeading: "زکات فطره (فطریه)",
    adultsLabel: "خود و بزرگسالان",
    minorsLabel: "فرزندان نابالغ",
    newbornsLabel: "نوزادان (پیش از فجر عید)",
    commodityStandard: "معیار اجناس مسنون",
    markFitrahPaid: "ثبت پرداخت فطریه",
    fidyahHeading: "فدیه روزه (ویژه شیخ فانی)",
    missedFastsLabel: "تعداد روزه‌های فوت‌شده",
    kaffarahHeading: "مقادیر کفاره در فقه حنفی",
    brokenOath: "کفاره شکستن سوگند",
    brokenFast: "کفاره افطار عمدی روزه رمضان",
    ushrHeading: "ماشین‌حساب عشر کشاورزی",
    byMarketValue: "بر اساس ارزش روز",
    byHarvestWeight: "بر اساس وزن محصول (کیلوگرم)",
    irrigationSource: "روش آبیاری",
    rainNatural: "باران / رودخانه / آب طبیعی",
    paidIrrigation: "چاه عمیق / آبیاری با هزینه",
    masarifHeading: "راهنمای مصارف زکات و شرط تملیک",
    allRules: "همه احکام",
    canReceive: "مستحق",
    cannotReceive: "غیر مستحق",
    sadatTamlik: "سادات و تملیک",
  },
  id: {
    subtitle: "Hitung Zakat sesuai nisab perak Hanafi beserta Fitrah, Fidyah, dan Usyur",
    tabCalc: "Kalkulator",
    tabHawl: "Haul & Buku Kas",
    tabFitrah: "Fitrah & Fidyah",
    tabUshr: "Usyur & Mustahik",
    netZakatableWealth: "Harta Bersih Wajib Zakat",
    zakatDue: "Zakat Wajib",
    silverNisab: "Nisab Perak",
    goldNisab: "Nisab Emas",
    aboveNisab: "Mencapai Nisab",
    belowNisab: "Di Bawah Nisab",
    remainingToPay: "Sisa Belum Dibayar",
    paidSoFar: "Sudah Ditunaikan",
    grossAssets: "Total Harta Kotor",
    goldHeading: "Perhiasan Emas & Logam Mulia",
    goldDesc: "Dalam mazhab Hanafi, perhiasan emas pribadi dan emas batangan wajib dizakati sesuai berat emas murni.",
    addGoldRow: "Tambah Item Emas",
    silverHeading: "Perak",
    silverDesc: "Pisahkan perak murni 999 (100%) dan perak sterling 925 (92,5%).",
    silver999Label: "Perak Murni 999",
    silver925Label: "Perak Sterling 925",
    cashHeading: "Uang Tunai & Saldo Bank",
    cashDesc: "Masukkan uang tunai, tabungan/giro bank, dan valuta asing pada tanggal jatuh tempo Haul.",
    cashInHand: "Uang Tunai di Tangan / Brankas",
    bankAccounts: "Rekening Bank — Tabungan & Giro",
    foreignCurrency: "Setara Mata Uang Asing",
    businessHeading: "Persediaan Dagang & Saham Halal",
    businessDesc: "Barang dagangan (Mal-e-Tijarah) dan investasi saham syariah.",
    tradeInventory: "Persediaan Dagang (Mal-e-Tijarah)",
    halalShares: "Saham & Reksa Dana Syariah",
    activeTrading100: "Trading Aktif (100%)",
    longTerm30: "Investasi Jangka Panjang (30%)",
    receivablesHeading: "Piutang",
    receivablesDesc: "Piutang lancar yang diharapkan kembali (Dayn Qawi) dan dana pensiun cair.",
    receivablesStrong: "Piutang Lancar (Dayn Qawi)",
    retirementAccessible: "Tabungan Pensiun yang Dapat Dicairkan",
    liabilitiesHeading: "Utang Jatuh Tempo & Kewajiban",
    liabilitiesDesc: "Kurangi utang jatuh tempo, utang dagang, mahar yang dituntut, tagihan, dan zakat tahun lalu.",
    immediateDebts: "Utang Jatuh Tempo Saat Ini",
    supplierPayables: "Utang Dagang / Pemasok",
    unpaidMahr: "Mahar Terutang",
    dueBillsTaxes: "Tagihan, Sewa & Pajak Jatuh Tempo",
    unpaidPriorZakat: "Tunggakan Zakat Tahun Sebelumnya",
    currency: "Mata Uang",
    weightUnit: "Satuan Berat",
    grams: "Gram",
    tola: "Tola",
    troyOz: "Troy Oz",
    yearBasis: "Basis Tahun",
    lunar: "Qamariyah",
    solar: "Syamsiyah",
    updateRates: "Perbarui Kurs",
    updatingRates: "Memperbarui…",
    resetRate: "Atur Ulang",
    saveSnapshot: "Simpan Catatan Terenkripsi",
    encryptedNote: "Dienkripsi secara lokal di perangkat ini",
    recordPayment: "Catat Pembayaran",
    portfolioBreakdown: "Rincian Harta Zakat",
    nisabGaugeHeading: "Ambang Nisab Hanafi",
    hawlHeading: "Tanggal Haul Hijriah & Hitung Mundur",
    disbursementHeading: "Buku Penyaluran Zakat",
    encryptedVaultHeading: "Riwayat Perhitungan Tersimpan",
    copySummary: "Salin Ringkasan",
    downloadReport: "Unduh Laporan",
    recipientLabel: "Nama Mustahik / Wakil",
    categoryLabel: "Kategori Mustahik",
    dateLabel: "Tanggal",
    amountLabel: "Jumlah",
    fitrahHeading: "Zakat Fitrah (Sadaqat-ul-Fitr)",
    adultsLabel: "Diri Sendiri & Dewasa",
    minorsLabel: "Anak Belum Baligh",
    newbornsLabel: "Bayi Baru Lahir",
    commodityStandard: "Standar Bahan Pokok Sunnah",
    markFitrahPaid: "Catat Fitrah Lunas",
    fidyahHeading: "Fidyah Puasa (Khusus Syaikh Fani)",
    missedFastsLabel: "Jumlah Puasa Tertinggal",
    kaffarahHeading: "Standar Kaffarah Hanafi",
    brokenOath: "Kaffarah Sumpah (Yamin)",
    brokenFast: "Kaffarah Membatalkan Puasa Ramadan",
    ushrHeading: "Kalkulator Usyur Pertanian",
    byMarketValue: "Berdasarkan Nilai Pasar",
    byHarvestWeight: "Berdasarkan Berat Panen (kg)",
    irrigationSource: "Sumber Pengairan",
    rainNatural: "Air Hujan / Sungai / Alami",
    paidIrrigation: "Pompa / Irigasi Berbayar",
    masarifHeading: "Panduan Mustahik & Syarat Tamlik",
    allRules: "Semua",
    canReceive: "Berhak Menerima",
    cannotReceive: "Tidak Berhak",
    sadatTamlik: "Ahlul Bait & Tamlik",
  },
  fr: {
    subtitle: "Calculez la Zakat selon le Nisab d'argent hanafite ainsi que la Fitrah, la Fidyah et l'Oushr",
    tabCalc: "Calculateur",
    tabHawl: "Hawl & Registre",
    tabFitrah: "Fitrah & Fidyah",
    tabUshr: "Oushr & Règles",
    netZakatableWealth: "Patrimoine Net Zakatable",
    zakatDue: "Zakat Due",
    silverNisab: "Nisab d'Argent",
    goldNisab: "Nisab d'Or",
    aboveNisab: "Au-dessus du Nisab",
    belowNisab: "Sous le Nisab",
    remainingToPay: "Reste à Verser",
    paidSoFar: "Déjà Versé",
    grossAssets: "Actifs Bruts",
    goldHeading: "Bijoux en Or & Lingots",
    goldDesc: "Dans l'école hanafite, les bijoux personnels en or et lingots sont soumis à la Zakat selon leur poids d'or pur.",
    addGoldRow: "Ajouter une Ligne d'Or",
    silverHeading: "Argent",
    silverDesc: "Séparez l'argent fin 999 (100 %) et l'argenterie/bijoux sterling 925 (92,5 %).",
    silver999Label: "Argent Fin 999",
    silver925Label: "Argent Sterling 925",
    cashHeading: "Espèces & Comptes Bancaires",
    cashDesc: "Soldes détenus au jour anniversaire du Hawl (hors intérêts bancaires illicites).",
    cashInHand: "Espèces en Main / Coffre",
    bankAccounts: "Comptes Bancaires — Épargne & Courant",
    foreignCurrency: "Équivalent Devises Étrangères",
    businessHeading: "Stocks Commerciaux & Actions",
    businessDesc: "Marchandises destinées à la revente (Mal-e-Tijarah) et actions licites.",
    tradeInventory: "Stock Commercial (Mal-e-Tijarah)",
    halalShares: "Actions & Fonds Islamiques",
    activeTrading100: "Trading Actif (100 %)",
    longTerm30: "Détention Long Terme (30 %)",
    receivablesHeading: "Créances Recouvrables",
    receivablesDesc: "Prêts solides recouvrables (Dayn Qawi) et épargne retraite disponible.",
    receivablesStrong: "Créances Solides (Dayn Qawi)",
    retirementAccessible: "Épargne Retraite Accessible",
    liabilitiesHeading: "Dettes Exigibles & Passifs",
    liabilitiesDesc: "Déduisez les dettes exigibles, dettes fournisseurs, Mahr réclamé, factures dues et Zakat antérieure.",
    immediateDebts: "Dettes Immédiatement Exigibles",
    supplierPayables: "Dettes Fournisseurs",
    unpaidMahr: "Mahr Exigible Non Versé",
    dueBillsTaxes: "Factures, Loyer & Impôts Dus",
    unpaidPriorZakat: "Zakat des Années Précédentes",
    currency: "Devise",
    weightUnit: "Unité de Poids",
    grams: "Grammes",
    tola: "Tola",
    troyOz: "Once Troy",
    yearBasis: "Base Annuelle",
    lunar: "Lunaire",
    solar: "Solaire",
    updateRates: "Actualiser les Cours",
    updatingRates: "Actualisation…",
    resetRate: "Réinitialiser",
    saveSnapshot: "Enregistrer un Relevé Chiffré",
    encryptedNote: "Chiffré localement sur cet appareil",
    recordPayment: "Enregistrer un Versement",
    portfolioBreakdown: "Répartition des Actifs",
    nisabGaugeHeading: "Seuil du Nisab Hanafite",
    hawlHeading: "Anniversaire du Hawl Hégirien",
    disbursementHeading: "Registre des Versements",
    encryptedVaultHeading: "Relevés Enregistrés",
    copySummary: "Copier le Résumé",
    downloadReport: "Télécharger le Rapport",
    recipientLabel: "Bénéficiaire / Mandataire",
    categoryLabel: "Catégorie",
    dateLabel: "Date",
    amountLabel: "Montant",
    fitrahHeading: "Sadaqat-ul-Fitr (Fitrah)",
    adultsLabel: "Soi-même & Adultes",
    minorsLabel: "Enfants Mineurs",
    newbornsLabel: "Nouveau-nés",
    commodityStandard: "Denrée Prophétique de Référence",
    markFitrahPaid: "Marquer la Fitrah Versée",
    fidyahHeading: "Fidyah (Shaykh Fani Uniquement)",
    missedFastsLabel: "Jours de Jeûne Manqués",
    kaffarahHeading: "Repères Hanafites de Kaffarah",
    brokenOath: "Serment Rompu (Kaffarah-e-Yamin)",
    brokenFast: "Jeûne du Ramadan Rompu Volontairement",
    ushrHeading: "Calculateur d'Oushr Agricole",
    byMarketValue: "Par Valeur Marchande",
    byHarvestWeight: "Par Poids de Récolte (kg)",
    irrigationSource: "Mode d'Irrigation",
    rainNatural: "Pluie / Rivière / Source Naturelle",
    paidIrrigation: "Forage / Irrigation Coûteuse",
    masarifHeading: "Guide des Bénéficiaires (Masarif & Tamlik)",
    allRules: "Tout",
    canReceive: "Éligibles",
    cannotReceive: "Non Éligibles",
    sadatTamlik: "Ahl al-Bayt & Tamlik",
  },
};

/* -------------------------------------------------------------------------- */
/* Inner Studio Component                                                     */
/* -------------------------------------------------------------------------- */

function ZakatStudioInner() {
  const searchParams = useSearchParams();
  const {
    lang,
    now,
    hijri,
    hawlHijriMonth,
    hawlHijriDay,
    setHawlDate,
    backend,
    awardXp,
  } = useApp();

  const ui = ZAKAT_UI[lang] || ZAKAT_UI.en;
  const zakatConfig = backend.zakatConfig;
  const xpZakatReward = backend.gamificationConfig.xpRewards.zakatLogged || 60;

  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;

  // Navigation Tab
  const [activeTab, setActiveTab] = useState<StudioTab>(() =>
    parseStudioTab(searchParams.get("tab"))
  );

  // Global Benchmark Controls
  const [currencyCode, setCurrencyCode] = useState<string>("USD");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("grams");
  const [calendarBasis, setCalendarBasis] = useState<CalendarBasis>("lunar");
  const [rateOverrides, setRateOverrides] = useState<Record<string, RateOverrideEntry>>({});
  const [spotLoading, setSpotLoading] = useState(false);
  const [spotMessage, setSpotMessage] = useState<{ tone: "emerald" | "gold"; text: string } | null>(
    null
  );

  // Tab 1: Itemized Gold Vault (clean zero defaults — user can load a sample portfolio with 1 click)
  const [goldItems, setGoldItems] = useState<GoldVaultItem[]>([]);

  // Tab 1: Silver Vault (stored in active weightUnit)
  const [silver999, setSilver999] = useState<number>(0);
  const [silver925, setSilver925] = useState<number>(0);

  // Tab 1: Liquid & Investment Assets
  const [cashInHand, setCashInHand] = useState<number>(0);
  const [bankAccounts, setBankAccounts] = useState<number>(0);
  const [foreignCurrency, setForeignCurrency] = useState<number>(0);
  const [tradeInventory, setTradeInventory] = useState<number>(0);
  const [halalSharesValue, setHalalSharesValue] = useState<number>(0);
  const [sharesMode, setSharesMode] = useState<SharesValuationMode>("longterm_30");
  const [receivablesStrong, setReceivablesStrong] = useState<number>(0);
  const [retirementAccessible, setRetirementAccessible] = useState<number>(0);

  // Tab 1: Deductible Hanafi Liabilities
  const [immediateDebts, setImmediateDebts] = useState<number>(0);
  const [supplierPayables, setSupplierPayables] = useState<number>(0);
  const [unpaidMahr, setUnpaidMahr] = useState<number>(0);
  const [dueBillsTaxes, setDueBillsTaxes] = useState<number>(0);
  const [unpaidPriorZakat, setUnpaidPriorZakat] = useState<number>(0);

  // Interactive Donut Slice Highlight
  const [activeDonutId, setActiveDonutId] = useState<string | null>(null);

  // Tab 2: Disbursement Ledger & Encrypted Vault History
  const [disbursements, setDisbursements] = useState<DisbursementEntry[]>([]);
  const [payRecipient, setPayRecipient] = useState("");
  const [payCategory, setPayCategory] = useState<DisbursementCategory>("Fuqara & Masakin");
  const [payDate, setPayDate] = useState<string>("");
  const [payAmount, setPayAmount] = useState<string>("");
  const [payTamlik, setPayTamlik] = useState<boolean>(true);

  const [vaultSnapshots, setVaultSnapshots] = useState<EncryptedZakatSnapshot[]>([]);
  const [vaultHydrated, setVaultHydrated] = useState(false);
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [vaultLocked, setVaultLocked] = useState(false);
  const [vaultUnlockError, setVaultUnlockError] = useState<string | null>(null);
  const [vaultProtectedByPassphrase, setVaultProtectedByPassphrase] = useState(false);
  const [expandedSnapshotId, setExpandedSnapshotId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  // Tab 3: Fitrah, Fidyah & Kaffarah
  const [familyAdults, setFamilyAdults] = useState<number>(2);
  const [familyMinors, setFamilyMinors] = useState<number>(2);
  const [familyNewborns, setFamilyNewborns] = useState<number>(0);
  const [fitrahCommodity, setFitrahCommodity] = useState<FitrahCommodityId>("wheat");
  const [fitrahPriceOverrides, setFitrahPriceOverrides] = useState<
    Record<string, Partial<Record<FitrahCommodityId, number>>>
  >({});
  const [fidyahMissedFasts, setFidyahMissedFasts] = useState<number>(30);
  const [shaykhFaniAcknowledged, setShaykhFaniAcknowledged] = useState<boolean>(false);

  // Tab 4: Ushr & Masarif Checker
  const [ushrInputMode, setUshrInputMode] = useState<"value" | "quantity">("value");
  const [ushrHarvestValue, setUshrHarvestValue] = useState<number>(0);
  const [ushrHarvestKg, setUshrHarvestKg] = useState<number>(0);
  const [ushrPricePerKg, setUshrPricePerKg] = useState<number>(0);
  const [ushrIrrigation, setUshrIrrigation] = useState<IrrigationMode>("natural_10");
  const [masarifSearch, setMasarifSearch] = useState<string>("");
  const [masarifFilter, setMasarifFilter] = useState<MasarifFilter>("all");

  const timersRef = useRef<number[]>([]);
  const xpClaimedSessionRef = useRef<Set<string>>(new Set());

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((tId) => tId !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Show temporary banner helper
  const flashBanner = useCallback(
    (msg: string) => {
      setStatusBanner(msg);
      scheduleTimeout(() => {
        setStatusBanner((curr) => (curr === msg ? null : curr));
      }, 4200);
    },
    [scheduleTimeout]
  );

  // Hydrate AES-256-GCM Encrypted Vault from localStorage (`auliya_encrypted_zakat_v2`)
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      try {
        const raw = localStorage.getItem(VAULT_STORAGE_KEY);
        if (raw) {
          if (isPassphraseProtectedBlob(raw)) {
            if (!cancelled) {
              setVaultLocked(true);
              setVaultProtectedByPassphrase(true);
            }
          } else {
            const decrypted = await decryptZakatPayload<
              EncryptedVaultEnvelope | EncryptedZakatSnapshot[]
            >(raw);
            if (!cancelled && decrypted) {
              if (Array.isArray(decrypted)) {
                setVaultSnapshots(decrypted);
              } else if (Array.isArray(decrypted.snapshots)) {
                setVaultSnapshots(decrypted.snapshots);
                if (Array.isArray(decrypted.activeDisbursements)) {
                  setDisbursements(decrypted.activeDisbursements);
                }
              }
            }
          }
        }
      } catch {
        // Ignore corrupted or unavailable WebCrypto storage
      } finally {
        if (!cancelled) {
          setVaultHydrated(true);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setVaultUnlockError(null);
    const pass = vaultPassphrase.trim();
    if (!pass) {
      setVaultUnlockError("Enter your vault passphrase to decrypt saved assessments.");
      return;
    }
    try {
      const raw = localStorage.getItem(VAULT_STORAGE_KEY);
      if (!raw) {
        setVaultLocked(false);
        return;
      }
      const decrypted = await decryptZakatPayload<
        EncryptedVaultEnvelope | EncryptedZakatSnapshot[]
      >(raw, pass);
      if (!decrypted) {
        setVaultUnlockError("Incorrect passphrase or corrupted vault data.");
        return;
      }
      if (Array.isArray(decrypted)) {
        setVaultSnapshots(decrypted);
      } else if (Array.isArray(decrypted.snapshots)) {
        setVaultSnapshots(decrypted.snapshots);
        if (Array.isArray(decrypted.activeDisbursements)) {
          setDisbursements(decrypted.activeDisbursements);
        }
      }
      setVaultLocked(false);
      setVaultProtectedByPassphrase(true);
      flashBanner("Passphrase-protected Zakat Vault unlocked.");
    } catch {
      setVaultUnlockError("Incorrect passphrase or corrupted vault data.");
    }
  };

  // Persist envelope helper (PBKDF2-SHA256 + AES-256-GCM when passphrase set, else device-local)
  const persistEncryptedEnvelope = useCallback(
    async (
      nextSnapshots: EncryptedZakatSnapshot[],
      nextDisbursements: DisbursementEntry[]
    ): Promise<string> => {
      const envelope: EncryptedVaultEnvelope = {
        snapshots: nextSnapshots,
        activeDisbursements: nextDisbursements,
      };
      const pass = vaultPassphrase.trim() || undefined;
      const blob = await encryptZakatPayload(envelope, pass);
      setVaultProtectedByPassphrase(Boolean(pass));
      try {
        localStorage.setItem(VAULT_STORAGE_KEY, blob);
      } catch {
        // ignore storage quota errors
      }
      return blob;
    },
    [vaultPassphrase]
  );

  // Active Currency Resolution from backend.zakatConfig
  const activeCurrency: ZakatCurrencyConfig = useMemo(() => {
    const list = zakatConfig.currencies;
    return (
      list.find((c) => c.code === currencyCode) ||
      list[0] || {
        code: "USD",
        name: "US Dollar",
        symbol: "$",
        goldPerGram24K: 86.5,
        silverPerGram: 1.08,
        fitrahWheatPerKg: 2.6,
        fitrahDatesPerKg: 9.5,
        fitrahRaisinsPerKg: 8.2,
        fitrahBarleyPerKg: 3.1,
      }
    );
  }, [zakatConfig.currencies, currencyCode]);

  const activeOverride = rateOverrides[activeCurrency.code];
  const effectiveGoldPerGram = activeOverride?.goldPerGram24K ?? activeCurrency.goldPerGram24K;
  const effectiveSilverPerGram = activeOverride?.silverPerGram ?? activeCurrency.silverPerGram;

  const unitMeta = UNIT_META[weightUnit];
  const displayedGoldPerUnit = Number(
    (effectiveGoldPerGram * unitMeta.gramsFactor).toFixed(effectiveGoldPerGram >= 50 ? 2 : 3)
  );
  const displayedSilverPerUnit = Number(
    (effectiveSilverPerGram * unitMeta.gramsFactor).toFixed(effectiveSilverPerGram >= 50 ? 2 : 3)
  );

  const handleLoadSamplePortfolio = () => {
    const invFactor = 1 / UNIT_META[weightUnit].gramsFactor;
    const toUnit = (g: number) => Number((g * invFactor).toFixed(3));
    setGoldItems([
      { id: "sample-g-1", label: "Personal Jewelry & Ornaments", weight: toUnit(25), karat: "22K" },
      { id: "sample-g-2", label: "Gold Coins / Bullion", weight: toUnit(10), karat: "24K" },
    ]);
    setSilver999(toUnit(80));
    setSilver925(toUnit(40));
    setCashInHand(650);
    setBankAccounts(3200);
    setForeignCurrency(0);
    setTradeInventory(1500);
    setHalalSharesValue(2000);
    setSharesMode("longterm_30");
    setReceivablesStrong(400);
    setRetirementAccessible(0);
    setImmediateDebts(300);
    setSupplierPayables(0);
    setUnpaidMahr(0);
    setDueBillsTaxes(180);
    setUnpaidPriorZakat(0);
    flashBanner("Loaded sample portfolio — edit or clear to enter your own balances.");
  };

  const handleClearAllBalances = () => {
    setGoldItems([]);
    setSilver999(0);
    setSilver925(0);
    setCashInHand(0);
    setBankAccounts(0);
    setForeignCurrency(0);
    setTradeInventory(0);
    setHalalSharesValue(0);
    setReceivablesStrong(0);
    setRetirementAccessible(0);
    setImmediateDebts(0);
    setSupplierPayables(0);
    setUnpaidMahr(0);
    setDueBillsTaxes(0);
    setUnpaidPriorZakat(0);
    flashBanner("Cleared all asset and liability balances to 0.");
  };

  // Convert vault weights cleanly when user switches Grams <-> Tola <-> Troy Oz
  const handleWeightUnitChange = useCallback(
    (nextUnit: WeightUnit) => {
      if (nextUnit === weightUnit) return;
      const ratio = UNIT_META[weightUnit].gramsFactor / UNIT_META[nextUnit].gramsFactor;
      const scaleWeight = (w: number) => (w === 0 ? 0 : Number((w * ratio).toFixed(4)));
      setGoldItems((prev) => prev.map((it) => ({ ...it, weight: scaleWeight(it.weight) })));
      setSilver999((prev) => scaleWeight(prev));
      setSilver925((prev) => scaleWeight(prev));
      setWeightUnit(nextUnit);
    },
    [weightUnit]
  );

  const handleManualGoldRateChange = (valInUnit: number) => {
    const safe = Math.max(0, Number.isFinite(valInUnit) ? valInUnit : 0);
    const perGram = safe / unitMeta.gramsFactor;
    setRateOverrides((prev) => ({
      ...prev,
      [activeCurrency.code]: {
        ...prev[activeCurrency.code],
        goldPerGram24K: Number(perGram.toFixed(6)),
        source: "manual",
      },
    }));
  };

  const handleManualSilverRateChange = (valInUnit: number) => {
    const safe = Math.max(0, Number.isFinite(valInUnit) ? valInUnit : 0);
    const perGram = safe / unitMeta.gramsFactor;
    setRateOverrides((prev) => ({
      ...prev,
      [activeCurrency.code]: {
        ...prev[activeCurrency.code],
        silverPerGram: Number(perGram.toFixed(6)),
        source: "manual",
      },
    }));
  };

  const handleResetBenchmark = () => {
    setRateOverrides((prev) => {
      const copy = { ...prev };
      delete copy[activeCurrency.code];
      return copy;
    });
    setSpotMessage(null);
  };

  // Live FX Currency Exchange Sync (`https://open.er-api.com/v6/latest/USD`)
  // Note: Converts reference USD bullion benchmarks via live FX; users should confirm local bullion spot manually.
  const handleFetchLiveSpot = async () => {
    setSpotLoading(true);
    setSpotMessage(null);
    const usdRef =
      zakatConfig.currencies.find((c) => c.code === "USD") || zakatConfig.currencies[0];

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6500);
      const res = await fetch("https://open.er-api.com/v6/latest/USD", {
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timeout);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
      };

      if (!json?.rates || typeof json.rates !== "object") {
        throw new Error("Invalid FX payload");
      }

      const syncedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const nextMap: Record<string, RateOverrideEntry> = {};

      for (const curr of zakatConfig.currencies) {
        const fx = curr.code === "USD" ? 1 : json.rates[curr.code];
        if (typeof fx === "number" && fx > 0 && usdRef) {
          const g = Number(
            (usdRef.goldPerGram24K * fx).toFixed(curr.goldPerGram24K >= 100 ? 2 : 3)
          );
          const s = Number(
            (usdRef.silverPerGram * fx).toFixed(curr.silverPerGram >= 20 ? 2 : 3)
          );
          nextMap[curr.code] = {
            goldPerGram24K: g,
            silverPerGram: s,
            source: "live-fx",
            fxRate: fx,
            syncedAt,
          };
        }
      }

      setRateOverrides((prev) => ({ ...prev, ...nextMap }));
      const currApplied = nextMap[activeCurrency.code];
      if (currApplied) {
        setSpotMessage({
          tone: "gold",
          text:
            activeCurrency.code === "USD"
              ? `FX currency exchange rates synced — confirm today's local Gold & Silver bullion rates manually (reference: ${activeCurrency.symbol}${currApplied.goldPerGram24K}/g Gold • ${activeCurrency.symbol}${currApplied.silverPerGram}/g Silver).`
              : `FX currency exchange rates synced (1 USD = ${currApplied.fxRate?.toFixed(2)} ${activeCurrency.code}) — confirm today's local Gold & Silver bullion rates manually.`,
        });
      } else {
        setSpotMessage({
          tone: "gold",
          text: `FX currency exchange rates synced — confirm today's local Gold & Silver bullion rates manually for ${activeCurrency.code}.`,
        });
      }
    } catch {
      // Graceful fallback to backend.zakatConfig rates
      setRateOverrides((prev) => {
        const copy = { ...prev };
        delete copy[activeCurrency.code];
        return copy;
      });
      setSpotMessage({
        tone: "gold",
        text: `Live FX feed unavailable — using reference rates (${activeCurrency.symbol}${activeCurrency.goldPerGram24K}/g Gold • ${activeCurrency.symbol}${activeCurrency.silverPerGram}/g Silver). Confirm your local bullion rate manually.`,
      });
    } finally {
      setSpotLoading(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Core Hanafi Zakat Telemetry Calculation (Bahar-e-Shariat Part 5)         */
  /* ------------------------------------------------------------------------ */

  const calc = useMemo(() => {
    const gFactor = UNIT_META[weightUnit].gramsFactor;

    // Hanafi Alloy Predominance (Ghalabah — Bahar-e-Shariat Part 5):
    // When gold is > 50% of an alloy (> 12K, i.e., 14K/18K/21K/22K/24K), gold predominates
    // and 100% of the gross alloy weight counts as gold for Hanafi Nisab and Zakat.
    // Alloys <= 50% (e.g. 10K) are counted proportionally by pure gold content.
    const itemizedGold = goldItems.map((item) => {
      const grossGrams = Math.max(0, item.weight) * gFactor;
      const factor = KARAT_FACTORS[item.karat] ?? 1;
      const isPredominant = factor > 0.5;
      const pure24KGrams = grossGrams * factor;
      const hanafiZakatableGrams = isPredominant ? grossGrams : pure24KGrams;
      const value = hanafiZakatableGrams * effectiveGoldPerGram;
      return {
        ...item,
        grossGrams,
        pure24KGrams,
        hanafiZakatableGrams,
        isPredominant,
        value,
      };
    });

    const totalGoldGrossGrams = itemizedGold.reduce((acc, i) => acc + i.grossGrams, 0);
    const totalPureGoldGrams = itemizedGold.reduce((acc, i) => acc + i.pure24KGrams, 0);
    const totalHanafiGoldGrams = itemizedGold.reduce((acc, i) => acc + i.hanafiZakatableGrams, 0);
    const goldValue = itemizedGold.reduce((acc, i) => acc + i.value, 0);

    // Silver Ghalabah: both 999 (99.9%) and 925 sterling (92.5%) are > 50% silver,
    // so 100% of gross alloy weight counts as silver under Hanafi Fiqh.
    const silver999Grams = Math.max(0, silver999) * gFactor;
    const silver925Grams = Math.max(0, silver925) * gFactor;
    const pureSilverGrams = silver999Grams + silver925Grams * 0.925;
    const hanafiSilverGrams = silver999Grams + silver925Grams;
    const silverValue = hanafiSilverGrams * effectiveSilverPerGram;

    const cashTotal =
      Math.max(0, cashInHand) + Math.max(0, bankAccounts) + Math.max(0, foreignCurrency);

    const effectiveSharesValue =
      Math.max(0, halalSharesValue) * (sharesMode === "trading_100" ? 1 : 0.3);
    const businessTotal = Math.max(0, tradeInventory) + effectiveSharesValue;

    const receivablesTotal =
      Math.max(0, receivablesStrong) + Math.max(0, retirementAccessible);

    const grossAssets =
      goldValue + silverValue + cashTotal + businessTotal + receivablesTotal;

    const totalLiabilities =
      Math.max(0, immediateDebts) +
      Math.max(0, supplierPayables) +
      Math.max(0, unpaidMahr) +
      Math.max(0, dueBillsTaxes) +
      Math.max(0, unpaidPriorZakat);

    const netZakatableWealth = Math.max(0, grossAssets - totalLiabilities);

    // Dynamic Nisab thresholds from backend.zakatConfig
    const silverNisabValue = zakatConfig.silverNisabGrams * effectiveSilverPerGram;
    const goldNisabValue = zakatConfig.goldNisabGrams * effectiveGoldPerGram;

    // Hanafi Dhamm & Anfa' lil-Fuqara Rule:
    // Gold Nisab applies ONLY if the person owns gold alone with zero silver, cash, trade goods, or receivables.
    const nonGoldAssetsSum = silverValue + cashTotal + businessTotal + receivablesTotal;
    const onlyPureGold = totalHanafiGoldGrams > 0 && nonGoldAssetsSum === 0;

    const activeNisabType: "gold" | "silver" = onlyPureGold ? "gold" : "silver";
    const activeNisabValue = onlyPureGold ? goldNisabValue : silverNisabValue;

    const isSahibNisab = activeNisabValue > 0 && netZakatableWealth >= activeNisabValue;
    const nisabProgressPct =
      activeNisabValue > 0 ? Math.min(100, (netZakatableWealth / activeNisabValue) * 100) : 0;

    const zakatRatePercent =
      calendarBasis === "lunar"
        ? zakatConfig.lunarRatePercent
        : zakatConfig.solarRatePercent;

    const zakatDue = isSahibNisab ? netZakatableWealth * (zakatRatePercent / 100) : 0;

    // Only disbursements in the active currency with unconditional Tamlik confirmed discharge Fard Zakat
    const totalPaid = disbursements.reduce((acc, d) => {
      const sameCurrency = !d.currencyCode || d.currencyCode === activeCurrency.code;
      const isValidZakat = d.tamlikConfirmed && d.isZakatDischarge !== false;
      return sameCurrency && isValidZakat ? acc + d.amount : acc;
    }, 0);
    const voluntarySadaqahTotal = disbursements.reduce((acc, d) => {
      const sameCurrency = !d.currencyCode || d.currencyCode === activeCurrency.code;
      const isValidZakat = d.tamlikConfirmed && d.isZakatDischarge !== false;
      return sameCurrency && !isValidZakat ? acc + d.amount : acc;
    }, 0);

    const remainingDue = Math.max(0, zakatDue - totalPaid);
    const surplusSadaqah = Math.max(0, totalPaid - zakatDue);
    const paidProgressPct =
      zakatDue > 0 ? Math.min(100, (totalPaid / zakatDue) * 100) : totalPaid > 0 ? 100 : 0;

    return {
      itemizedGold,
      totalGoldGrossGrams,
      totalPureGoldGrams,
      totalHanafiGoldGrams,
      goldValue,
      silver999Grams,
      silver925Grams,
      pureSilverGrams,
      hanafiSilverGrams,
      silverValue,
      cashTotal,
      effectiveSharesValue,
      businessTotal,
      receivablesTotal,
      grossAssets,
      totalLiabilities,
      netZakatableWealth,
      silverNisabValue,
      goldNisabValue,
      onlyPureGold,
      activeNisabType,
      activeNisabValue,
      isSahibNisab,
      nisabProgressPct,
      zakatRatePercent,
      zakatDue,
      totalPaid,
      voluntarySadaqahTotal,
      remainingDue,
      surplusSadaqah,
      paidProgressPct,
    };
  }, [
    weightUnit,
    goldItems,
    effectiveGoldPerGram,
    silver999,
    silver925,
    effectiveSilverPerGram,
    cashInHand,
    bankAccounts,
    foreignCurrency,
    halalSharesValue,
    sharesMode,
    tradeInventory,
    receivablesStrong,
    retirementAccessible,
    immediateDebts,
    supplierPayables,
    unpaidMahr,
    dueBillsTaxes,
    unpaidPriorZakat,
    zakatConfig.silverNisabGrams,
    zakatConfig.goldNisabGrams,
    zakatConfig.lunarRatePercent,
    zakatConfig.solarRatePercent,
    calendarBasis,
    disbursements,
    activeCurrency.code,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Donut Chart Segments                                                     */
  /* ------------------------------------------------------------------------ */

  const donutSegments = useMemo(() => {
    const raw = [
      { id: "gold", label: ui.goldHeading, value: calc.goldValue, color: "#F59E0B" },
      { id: "silver", label: ui.silverHeading, value: calc.silverValue, color: "#94A3B8" },
      { id: "cash", label: ui.cashHeading, value: calc.cashTotal, color: "#10B981" },
      { id: "business", label: ui.businessHeading, value: calc.businessTotal, color: "#A855F7" },
      { id: "receivables", label: ui.receivablesHeading, value: calc.receivablesTotal, color: "#38BDF8" },
    ];
    const total = calc.grossAssets;
    const circumference = 2 * Math.PI * 60;
    let cumulative = 0;

    return raw.map((seg) => {
      const pct = total > 0 ? (seg.value / total) * 100 : 0;
      const dash = total > 0 ? (seg.value / total) * circumference : 0;
      const offset = -cumulative * circumference;
      if (total > 0) cumulative += seg.value / total;
      return {
        ...seg,
        pct,
        dash,
        offset,
        circumference,
      };
    });
  }, [
    ui.goldHeading,
    ui.silverHeading,
    ui.cashHeading,
    ui.businessHeading,
    ui.receivablesHeading,
    calc.goldValue,
    calc.silverValue,
    calc.cashTotal,
    calc.businessTotal,
    calc.receivablesTotal,
    calc.grossAssets,
  ]);

  const focusedDonutSeg = donutSegments.find((s) => s.id === activeDonutId) || null;

  /* ------------------------------------------------------------------------ */
  /* Hijri Hawl Countdown Telemetry (Unified 354-day lunar calculation)       */
  /* ------------------------------------------------------------------------ */

  const hawlTelemetry = useMemo(() => {
    const isToday = hijri.month === hawlHijriMonth && hijri.day === hawlHijriDay;
    const daysRemaining = isToday
      ? 0
      : hijriDaysUntil(hijri.month, hijri.day, hawlHijriMonth, hawlHijriDay);
    const targetPassedThisYear =
      hawlHijriMonth < hijri.month ||
      (hawlHijriMonth === hijri.month && hawlHijriDay < hijri.day);
    const nextHijriYear = targetPassedThisYear ? hijri.year + 1 : hijri.year;
    const cycleCompletedPct = Math.min(
      100,
      Math.max(0, Math.round(((354 - daysRemaining) / 354) * 100))
    );
    const baseMs = Date.parse(`${todayIso}T12:00:00Z`);
    const approxGregorian = new Date(baseMs + daysRemaining * 86400000).toLocaleDateString(
      "en-US",
      { month: "short", day: "numeric", year: "numeric" }
    );
    const monthDisplay = formatLocalizedHijriMonth(
      lang,
      hawlHijriMonth,
      HIJRI_MONTHS[(hawlHijriMonth - 1 + 12) % 12] || "Ramadan"
    );

    return {
      isToday,
      daysRemaining,
      nextHijriYear,
      cycleCompletedPct,
      approxGregorian,
      monthDisplay,
      hawlFormatted: `${hawlHijriDay} ${HIJRI_MONTHS[(hawlHijriMonth - 1 + 12) % 12]} ${nextHijriYear} AH`,
    };
  }, [todayIso, hijri.month, hijri.day, hijri.year, hawlHijriMonth, hawlHijriDay, lang]);

  /* ------------------------------------------------------------------------ */
  /* Fitrah, Fidyah & Ushr Calculations                                       */
  /* ------------------------------------------------------------------------ */

  const fitrahCommodities = useMemo(() => {
    const ov = fitrahPriceOverrides[activeCurrency.code] || {};
    return [
      {
        id: "wheat" as const,
        title: "Wheat / Atta (Nisf Sa')",
        arabic: "نصف صاع حنطة",
        kg: zakatConfig.fitrahWheatKg,
        defaultPrice: activeCurrency.fitrahWheatPerKg,
        pricePerKg: ov.wheat ?? activeCurrency.fitrahWheatPerKg,
        note: "Standard Hanafi baseline (~2 kg precaution per Fatawa Razawiyyah)",
      },
      {
        id: "barley" as const,
        title: "Barley / Jau (1 Sa')",
        arabic: "صاع شعير",
        kg: zakatConfig.fitrahOtherKg,
        defaultPrice: activeCurrency.fitrahBarleyPerKg,
        pricePerKg: ov.barley ?? activeCurrency.fitrahBarleyPerKg,
        note: "Full Prophetic Sa' weight",
      },
      {
        id: "dates" as const,
        title: "Dates / Khajoor (1 Sa')",
        arabic: "صاع تمر",
        kg: zakatConfig.fitrahOtherKg,
        defaultPrice: activeCurrency.fitrahDatesPerKg,
        pricePerKg: ov.dates ?? activeCurrency.fitrahDatesPerKg,
        note: "Higher Anfa' lil-Fuqara merit for affluent households",
      },
      {
        id: "raisins" as const,
        title: "Raisins / Kishmish (1 Sa')",
        arabic: "صاع زبيب",
        kg: zakatConfig.fitrahOtherKg,
        defaultPrice: activeCurrency.fitrahRaisinsPerKg,
        pricePerKg: ov.raisins ?? activeCurrency.fitrahRaisinsPerKg,
        note: "Full Sa' Sunnah commodity",
      },
    ];
  }, [
    fitrahPriceOverrides,
    activeCurrency,
    zakatConfig.fitrahWheatKg,
    zakatConfig.fitrahOtherKg,
  ]);

  const selectedCommodity =
    fitrahCommodities.find((c) => c.id === fitrahCommodity) || fitrahCommodities[0];

  const totalFamilyMembers =
    Math.max(0, familyAdults) + Math.max(0, familyMinors) + Math.max(0, familyNewborns);
  const perPersonFitrah = selectedCommodity.kg * selectedCommodity.pricePerKg;
  const totalFamilyFitrah = perPersonFitrah * totalFamilyMembers;
  const totalFidyahDue = shaykhFaniAcknowledged
    ? Math.max(0, fidyahMissedFasts) * perPersonFitrah
    : 0;
  const kaffarahFast60Value = 60 * perPersonFitrah;
  const kaffarahOath10Value = 10 * perPersonFitrah;

  const ushrCalc = useMemo(() => {
    const grossValue =
      ushrInputMode === "value"
        ? Math.max(0, ushrHarvestValue)
        : Math.max(0, ushrHarvestKg) * Math.max(0, ushrPricePerKg);
    const ratePct =
      ushrIrrigation === "natural_10"
        ? 10
        : ushrIrrigation === "mixed_7_5"
        ? 7.5
        : 5;
    const dueValue = grossValue * (ratePct / 100);
    const dueKg =
      ushrInputMode === "quantity" ? Math.max(0, ushrHarvestKg) * (ratePct / 100) : null;
    return { grossValue, ratePct, dueValue, dueKg };
  }, [ushrInputMode, ushrHarvestValue, ushrHarvestKg, ushrPricePerKg, ushrIrrigation]);

  const filteredMasarif = useMemo(() => {
    const q = masarifSearch.trim().toLowerCase();
    return HANAFI_MASARIF_RULES.filter((card) => {
      if (masarifFilter !== "all" && card.status !== masarifFilter) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.summary.toLowerCase().includes(q) ||
        card.fiqhDetail.toLowerCase().includes(q) ||
        card.keywords.toLowerCase().includes(q)
      );
    });
  }, [masarifSearch, masarifFilter]);

  /* ------------------------------------------------------------------------ */
  /* Vault Actions, Disbursement Logging & Report Export                      */
  /* ------------------------------------------------------------------------ */

  const addGoldRow = (
    presetLabel = "Gold Item",
    presetKarat: GoldKarat = "22K",
    presetGrams = 10
  ) => {
    const convertedWeight = Number(
      (presetGrams / UNIT_META[weightUnit].gramsFactor).toFixed(3)
    );
    setGoldItems((prev) => [
      ...prev,
      {
        id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label: presetLabel,
        weight: convertedWeight,
        karat: presetKarat,
      },
    ]);
  };

  const updateGoldRow = (id: string, patch: Partial<GoldVaultItem>) => {
    setGoldItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeGoldRow = (id: string) => {
    setGoldItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleSaveEncryptedSnapshot = async () => {
    if (vaultLocked) {
      flashBanner("Unlock your passphrase-protected vault first before saving new snapshots.");
      return;
    }
    const corePayload = {
      hijri: hijri.formatted,
      currency: activeCurrency.code,
      net: calc.netZakatableWealth,
      due: calc.zakatDue,
      paid: calc.totalPaid,
      ts: Date.now(),
    };
    const digest = (await sha256Hex(JSON.stringify(corePayload))).slice(0, 16);
    const hasPass = Boolean(vaultPassphrase.trim());

    const newSnapshot: EncryptedZakatSnapshot = {
      id: `zk_snap_${Date.now()}`,
      createdAt: new Date().toISOString(),
      hijriDateFormatted: hijri.formatted,
      hawlLabel: `${hawlHijriDay} ${HIJRI_MONTHS[(hawlHijriMonth - 1 + 12) % 12]}`,
      currencyCode: activeCurrency.code,
      currencySymbol: activeCurrency.symbol,
      weightUnit,
      calendarBasis,
      goldRatePerGram: effectiveGoldPerGram,
      silverRatePerGram: effectiveSilverPerGram,
      grossAssets: calc.grossAssets,
      totalLiabilities: calc.totalLiabilities,
      netZakatableWealth: calc.netZakatableWealth,
      activeNisabType: calc.activeNisabType,
      activeNisabValue: calc.activeNisabValue,
      isSahibNisab: calc.isSahibNisab,
      zakatRatePercent: calc.zakatRatePercent,
      zakatDue: calc.zakatDue,
      totalPaid: calc.totalPaid,
      remainingDue: calc.remainingDue,
      sha256Digest: digest,
      cipherPreview: hasPass ? "PBKDF2+AES-256-GCM" : "device-local",
      stateSnapshot: {
        goldItems,
        silver999,
        silver925,
        cashInHand,
        bankAccounts,
        foreignCurrency,
        tradeInventory,
        halalSharesValue,
        sharesMode,
        receivablesStrong,
        retirementAccessible,
        immediateDebts,
        supplierPayables,
        unpaidMahr,
        dueBillsTaxes,
        unpaidPriorZakat,
        disbursements,
      },
    };

    const nextList = [newSnapshot, ...vaultSnapshots].slice(0, 20);
    await persistEncryptedEnvelope(nextList, disbursements);
    setVaultSnapshots(nextList);

    if (!xpClaimedSessionRef.current.has("zakat-snapshot")) {
      xpClaimedSessionRef.current.add("zakat-snapshot");
      awardXp(xpZakatReward, "Zakat Assessment Saved");
    }
    flashBanner(
      hasPass
        ? "Saved with PBKDF2-SHA256 + AES-256-GCM passphrase encryption on this device."
        : "Saved locally on this device (set a Vault Passphrase for password-based AES-256-GCM encryption)."
    );
  };

  const handleRestoreSnapshot = (snap: EncryptedZakatSnapshot) => {
    setCurrencyCode(snap.currencyCode);
    setWeightUnit(snap.weightUnit);
    setCalendarBasis(snap.calendarBasis);
    setRateOverrides((prev) => ({
      ...prev,
      [snap.currencyCode]: {
        goldPerGram24K: snap.goldRatePerGram,
        silverPerGram: snap.silverRatePerGram,
        source: "manual",
      },
    }));
    const s = snap.stateSnapshot;
    setGoldItems(s.goldItems);
    setSilver999(s.silver999);
    setSilver925(s.silver925);
    setCashInHand(s.cashInHand);
    setBankAccounts(s.bankAccounts);
    setForeignCurrency(s.foreignCurrency);
    setTradeInventory(s.tradeInventory);
    setHalalSharesValue(s.halalSharesValue);
    setSharesMode(s.sharesMode);
    setReceivablesStrong(s.receivablesStrong);
    setRetirementAccessible(s.retirementAccessible);
    setImmediateDebts(s.immediateDebts);
    setSupplierPayables(s.supplierPayables);
    setUnpaidMahr(s.unpaidMahr);
    setDueBillsTaxes(s.dueBillsTaxes);
    setUnpaidPriorZakat(s.unpaidPriorZakat);
    setDisbursements(s.disbursements);
    setActiveTab("calculator");
    flashBanner(`Restored ${snap.hijriDateFormatted} assessment into live Zakat Studio.`);
  };

  const handleDeleteSnapshot = async (id: string) => {
    const nextList = vaultSnapshots.filter((s) => s.id !== id);
    setVaultSnapshots(nextList);
    await persistEncryptedEnvelope(nextList, disbursements);
  };

  const handleLogDisbursement = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;

    const entry: DisbursementEntry = {
      id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      recipient: payRecipient.trim() || payCategory,
      category: payCategory,
      date: payDate || todayIso,
      amount: amt,
      tamlikConfirmed: payTamlik,
      isZakatDischarge: payTamlik,
      currencyCode: activeCurrency.code,
      currencySymbol: activeCurrency.symbol,
    };

    const nextDisb = [entry, ...disbursements];
    setDisbursements(nextDisb);
    setPayAmount("");
    setPayRecipient("");
    await persistEncryptedEnvelope(vaultSnapshots, nextDisb);
    if (!xpClaimedSessionRef.current.has("zakat-disbursed")) {
      xpClaimedSessionRef.current.add("zakat-disbursed");
      awardXp(
        Math.max(25, Math.round(xpZakatReward * 0.65)),
        "Zakat Disbursement Recorded"
      );
    }
    if (payTamlik) {
      flashBanner(
        `Recorded ${formatMoney(amt, activeCurrency.symbol)} Tamlik Zakat disbursement to ${entry.recipient}.`
      );
    } else {
      flashBanner(
        `Logged ${formatMoney(amt, activeCurrency.symbol)} as voluntary Sadaqah/Lillah (Tamlik unconfirmed — does NOT reduce Fard Zakat remaining balance).`
      );
    }
  };

  const handleDeleteDisbursement = async (id: string) => {
    const nextDisb = disbursements.filter((d) => d.id !== id);
    setDisbursements(nextDisb);
    await persistEncryptedEnvelope(vaultSnapshots, nextDisb);
  };

  const buildSummaryReportText = useCallback((): string => {
    const sym = activeCurrency.symbol;
    const lines = [
      "============================================================",
      "AULIYA SANCTUARY — HANAFI ZAKAT & CHARITY ASSESSMENT REPORT",
      "============================================================",
      `Generated Date : ${todayIso} (${hijri.formatted})`,
      `Hawl Date      : ${hawlHijriDay} ${HIJRI_MONTHS[(hawlHijriMonth - 1 + 12) % 12]}`,
      `Currency       : ${activeCurrency.code} (${activeCurrency.name})`,
      `Calendar Basis : ${
        calendarBasis === "lunar"
          ? `Hijri Lunar Year (${zakatConfig.lunarRatePercent}%)`
          : `Solar Year Equivalent (${zakatConfig.solarRatePercent}%)`
      }`,
      `Metal Rates    : Gold ${sym}${effectiveGoldPerGram.toFixed(2)}/g | Silver ${sym}${effectiveSilverPerGram.toFixed(2)}/g`,
      "------------------------------------------------------------",
      "1. ZAKATABLE ASSETS (HANAFI FIQH — GHALABAH PREDOMINANCE)",
      `   • Gold Vault (${calc.totalHanafiGoldGrams.toFixed(2)}g Hanafi / ${calc.totalPureGoldGrams.toFixed(2)}g pure) : ${formatMoney(calc.goldValue, sym)}`,
      `   • Silver Vault (${calc.hanafiSilverGrams.toFixed(2)}g Hanafi / ${calc.pureSilverGrams.toFixed(2)}g pure): ${formatMoney(calc.silverValue, sym)}`,
      `   • Cash, Bank & Foreign Currency         : ${formatMoney(calc.cashTotal, sym)}`,
      `   • Trade Goods & Halal Shares            : ${formatMoney(calc.businessTotal, sym)}`,
      `   • Strong Receivables & Accessible PF    : ${formatMoney(calc.receivablesTotal, sym)}`,
      `   GROSS ZAKATABLE ASSETS                  : ${formatMoney(calc.grossAssets, sym)}`,
      "------------------------------------------------------------",
      "2. DEDUCTIBLE IMMEDIATE LIABILITIES",
      `   • Total Due Debts, Payables, Mahr, Bills: -${formatMoney(calc.totalLiabilities, sym)}`,
      "------------------------------------------------------------",
      "3. NISAB & ZAKAT OBLIGATION",
      `   • Active Nisab Rule : ${
        calc.onlyPureGold
          ? `Gold Nisab (${zakatConfig.goldNisabGrams}g — Gold Only)`
          : `Silver Nisab (${zakatConfig.silverNisabGrams}g — Hanafi Dhamm / Anfa' lil-Fuqara)`
      }`,
      `   • Nisab Threshold   : ${formatMoney(calc.activeNisabValue, sym)}`,
      `   • Net Wealth        : ${formatMoney(calc.netZakatableWealth, sym)}`,
      `   • Status            : ${calc.isSahibNisab ? "SAHIB-UN-NISAB (Zakat Wajib)" : "Below Nisab (Exempt)"}`,
      `   • Total Zakat Due   : ${formatMoney(calc.zakatDue, sym)}`,
      `   • Tamlik Disbursed  : ${formatMoney(calc.totalPaid, sym)}`,
      `   • Remaining Balance : ${formatMoney(calc.remainingDue, sym)}`,
      "------------------------------------------------------------",
      `4. DISBURSEMENT LEDGER (${disbursements.length} entries)`,
      ...(disbursements.length === 0
        ? ["   (No installments logged yet)"]
        : disbursements.map(
            (d, idx) =>
              `   ${idx + 1}. [${d.date}] ${d.recipient} (${d.category}) — ${formatMoney(d.amount, d.currencySymbol || sym)} ${d.currencyCode || activeCurrency.code}${
                d.tamlikConfirmed && d.isZakatDischarge !== false
                  ? " [Tamlik Zakat Confirmed]"
                  : " [Voluntary Sadaqah — Non-Zakat]"
              }`
          )),
      "============================================================",
      "Note: Hanafi Ghalabah (Bahar-e-Shariat Part 5): alloys >50% gold (>12K) or silver count at 100% gross weight.",
      "Note: Zakat & Fitrah require unconditional Tamlik to eligible non-Hashimi poor Muslims.",
      "Sadat (Ahl al-Bayt ﷺ) are honored with unconditional Hadiya, never Zakat.",
    ];
    return lines.join("\n");
  }, [
    todayIso,
    activeCurrency,
    hijri.formatted,
    hawlHijriDay,
    hawlHijriMonth,
    calendarBasis,
    zakatConfig.lunarRatePercent,
    zakatConfig.solarRatePercent,
    zakatConfig.goldNisabGrams,
    zakatConfig.silverNisabGrams,
    effectiveGoldPerGram,
    effectiveSilverPerGram,
    calc,
    disbursements,
  ]);

  const handleCopyReport = async () => {
    const report = buildSummaryReportText();
    try {
      await navigator.clipboard.writeText(report);
      setCopiedReport(true);
      scheduleTimeout(() => setCopiedReport(false), 2600);
      flashBanner("Copied formatted Hanafi Zakat Summary Report to clipboard.");
    } catch {
      flashBanner("Clipboard unavailable in this browser context — use Download Report instead.");
    }
  };

  const handleDownloadReport = () => {
    const report = buildSummaryReportText();
    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hanafi-zakat-summary-${todayIso}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flashBanner("Downloaded Zakat Summary Report (.txt).");
  };

  const handlePrintReport = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const sym = activeCurrency.symbol;
  const silverTolaDisplay = (zakatConfig.silverNisabGrams / 11.664).toFixed(1);
  const goldTolaDisplay = (zakatConfig.goldNisabGrams / 11.664).toFixed(1);

  const studioTabs: {
    id: StudioTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "calculator",
      label: tl(lang, "zakatTabCalc", ui.tabCalc),
      icon: Calculator,
    },
    {
      id: "ledger",
      label: tl(lang, "zakatTabHawl", ui.tabHawl),
      icon: History,
    },
    {
      id: "fitrah",
      label: tl(lang, "zakatTabFitrah", ui.tabFitrah),
      icon: Wheat,
    },
    {
      id: "ushr",
      label: tl(lang, "zakatTabUshr", ui.tabUshr),
      icon: Sprout,
    },
  ];

  return (
    <div className="space-y-3.5 sm:space-y-6 pb-8">
      {/* ------------------------------------------------------------------ */}
      {/* Calm Authoritative Wealth & Nisab Overview                         */}
      {/* ------------------------------------------------------------------ */}
      <section className="sanctuary-halo-card p-3.5 sm:p-6 space-y-3.5 sm:space-y-5 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-2.5 sm:gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="badge-pill badge-gold">
                <Scale className="w-3.5 h-3.5" />
                <span>
                  {ui.silverNisab} ({zakatConfig.silverNisabGrams}g • {silverTolaDisplay} {ui.tola})
                </span>
              </span>
              <span
                className={`badge-pill ${calc.isSahibNisab ? "badge-emerald" : ""}`}
                style={
                  calc.isSahibNisab
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                        border: "1px solid var(--border-hairline)",
                      }
                }
              >
                <span>{calc.isSahibNisab ? ui.aboveNisab : ui.belowNisab}</span>
              </span>
            </div>

            <h1
              className="text-xl sm:text-3xl font-bold tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              {t(lang, "navZakat")}
            </h1>
            <p
              className="text-xs sm:text-sm max-w-3xl leading-relaxed line-clamp-2 sm:line-clamp-none"
              style={{ color: "var(--text-secondary)" }}
            >
              {tl(lang, "zakatSubtitle", ui.subtitle)}
            </p>
          </div>

          {/* Live FX & Sample Portfolio Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleFetchLiveSpot}
              disabled={spotLoading}
              className="btn-primary px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${spotLoading ? "animate-spin" : ""}`} />
              <span>{spotLoading ? ui.updatingRates : "Sync FX Rates"}</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSamplePortfolio}
              className="px-3 py-2 sm:py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-primary)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--accent-gold)" }} />
              <span>Load Sample Portfolio</span>
            </button>

            {calc.grossAssets > 0 && (
              <button
                type="button"
                onClick={handleClearAllBalances}
                className="px-3 py-2 sm:py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            {activeOverride && (
              <button
                type="button"
                onClick={handleResetBenchmark}
                aria-label={ui.resetRate}
                className="px-3 py-2 sm:py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetRate}</span>
              </button>
            )}
          </div>
        </div>

        {/* Authoritative Wealth & Nisab Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          <div
            className="p-2.5 sm:p-3.5 rounded-xl border space-y-0.5 sm:space-y-1 tabular-nums"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            <div className="text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
              {ui.netZakatableWealth}
            </div>
            <div
              className="text-base sm:text-xl font-bold truncate"
              style={{ color: "var(--text-primary)" }}
            >
              {formatMoney(calc.netZakatableWealth, sym, 0)}
            </div>
            <div
              className="text-[11px] font-semibold truncate"
              style={{
                color: calc.isSahibNisab ? "var(--accent-primary)" : "var(--text-secondary)",
              }}
            >
              {calc.isSahibNisab ? ui.aboveNisab : ui.belowNisab}
            </div>
          </div>

          <div
            className="p-2.5 sm:p-3.5 rounded-xl border space-y-0.5 sm:space-y-1 tabular-nums"
            style={{
              borderColor: calc.isSahibNisab ? "var(--accent-primary)" : "var(--border-hairline)",
              backgroundColor: calc.isSahibNisab ? "var(--accent-soft)" : "var(--bg-elevated)",
            }}
          >
            <div className="text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
              {ui.zakatDue} ({calc.zakatRatePercent}%)
            </div>
            <div
              className="text-base sm:text-xl font-bold truncate"
              style={{ color: "var(--accent-primary)" }}
            >
              {formatMoney(calc.zakatDue, sym)}
            </div>
            <div className="text-[11px] truncate" style={{ color: "var(--text-secondary)" }}>
              {ui.remainingToPay}: {formatMoney(calc.remainingDue, sym, 0)}
            </div>
          </div>

          <div
            className="p-2.5 sm:p-3.5 rounded-xl border space-y-0.5 sm:space-y-1 tabular-nums"
            style={{
              borderColor: !calc.onlyPureGold ? "var(--accent-gold)" : "var(--border-hairline)",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            <div className="text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
              {ui.silverNisab} ({zakatConfig.silverNisabGrams}g)
            </div>
            <div
              className="text-base sm:text-xl font-bold truncate"
              style={{ color: "var(--text-primary)" }}
            >
              {formatMoney(calc.silverNisabValue, sym)}
            </div>
            <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
              {silverTolaDisplay} {ui.tola}
            </div>
          </div>

          <div
            className="p-2.5 sm:p-3.5 rounded-xl border space-y-0.5 sm:space-y-1 tabular-nums"
            style={{
              borderColor: calc.onlyPureGold ? "var(--accent-gold)" : "var(--border-hairline)",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            <div className="text-[11px] font-medium truncate" style={{ color: "var(--text-muted)" }}>
              {ui.goldNisab} ({zakatConfig.goldNisabGrams}g)
            </div>
            <div
              className="text-base sm:text-xl font-bold truncate"
              style={{ color: "var(--text-primary)" }}
            >
              {formatMoney(calc.goldNisabValue, sym)}
            </div>
            <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
              {goldTolaDisplay} {ui.tola}
            </div>
          </div>
        </div>

        {/* Global Currency, Weight Unit, Calendar Basis & Bullion Rate Controls */}
        <div
          className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-12 gap-2.5 sm:gap-3 pt-3 sm:pt-4 border-t"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          {/* Currency Selector */}
          <div className="col-span-2 md:col-span-1 xl:col-span-3 space-y-1">
            <label
              htmlFor="zakat-currency-select"
              className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: "var(--text-muted)" }}
            >
              <Globe className="w-3.5 h-3.5" style={{ color: "var(--accent-primary)" }} />
              <span>{ui.currency}</span>
            </label>
            <select
              id="zakat-currency-select"
              value={activeCurrency.code}
              onChange={(e) => {
                setCurrencyCode(e.target.value);
                setSpotMessage(null);
              }}
              className="ui-select w-full px-3 py-2 sm:py-2.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-primary)",
              }}
            >
              {zakatConfig.currencies.map((c) => (
                <option
                  key={c.code}
                  value={c.code}
                  style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}
                >
                  {c.code} ({c.symbol.trim()}) — {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Weight Unit Switcher */}
          <div className="xl:col-span-3 space-y-1">
            <span
              className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: "var(--text-muted)" }}
            >
              <Coins className="w-3.5 h-3.5" style={{ color: "var(--accent-gold)" }} />
              <span>{ui.weightUnit}</span>
            </span>
            <div
              className="grid grid-cols-3 p-1 rounded-xl border gap-1"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              {(["grams", "tola", "oz"] as WeightUnit[]).map((u) => {
                const active = weightUnit === u;
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleWeightUnitChange(u)}
                    className="py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate"
                    style={{
                      backgroundColor: active ? "var(--accent-primary)" : "transparent",
                      color: active ? "#ffffff" : "var(--text-secondary)",
                    }}
                  >
                    {u === "grams" ? ui.grams : u === "tola" ? ui.tola : ui.troyOz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calendar Basis Switcher */}
          <div className="xl:col-span-2 space-y-1">
            <span
              className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: "var(--text-muted)" }}
            >
              <Calendar className="w-3.5 h-3.5" style={{ color: "var(--accent-primary)" }} />
              <span>{ui.yearBasis}</span>
            </span>
            <div
              className="grid grid-cols-2 p-1 rounded-xl border gap-1"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              <button
                type="button"
                onClick={() => setCalendarBasis("lunar")}
                className="py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate"
                style={{
                  backgroundColor:
                    calendarBasis === "lunar" ? "var(--accent-primary)" : "transparent",
                  color: calendarBasis === "lunar" ? "#ffffff" : "var(--text-secondary)",
                }}
                title={`${ui.lunar} (${zakatConfig.lunarRatePercent}%)`}
              >
                {ui.lunar} {zakatConfig.lunarRatePercent}%
              </button>
              <button
                type="button"
                onClick={() => setCalendarBasis("solar")}
                className="py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate"
                style={{
                  backgroundColor:
                    calendarBasis === "solar" ? "var(--accent-primary)" : "transparent",
                  color: calendarBasis === "solar" ? "#ffffff" : "var(--text-secondary)",
                }}
                title={`${ui.solar} (${zakatConfig.solarRatePercent}%)`}
              >
                {ui.solar} {zakatConfig.solarRatePercent}%
              </button>
            </div>
          </div>

          {/* Manual Jeweler Rate: 24K Gold per Active Unit */}
          <div className="xl:col-span-2 space-y-1">
            <label
              htmlFor="gold-rate-input"
              className="text-[11px] font-semibold uppercase tracking-wider flex items-center justify-between"
              style={{ color: "var(--text-muted)" }}
            >
              <span>24K / {unitMeta.shortLabel}</span>
              <span className="tabular-nums" style={{ color: "var(--accent-gold)" }}>
                {sym}
                {effectiveGoldPerGram.toFixed(2)}/g
              </span>
            </label>
            <input
              id="gold-rate-input"
              type="number"
              min={0}
              step="any"
              value={displayedGoldPerUnit}
              onChange={(e) => handleManualGoldRateChange(Number(e.target.value))}
              className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-xs font-bold tabular-nums outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          {/* Manual Jeweler Rate: Fine Silver per Active Unit */}
          <div className="xl:col-span-2 space-y-1">
            <label
              htmlFor="silver-rate-input"
              className="text-[11px] font-semibold uppercase tracking-wider flex items-center justify-between"
              style={{ color: "var(--text-muted)" }}
            >
              <span className="truncate">
                {ui.silverHeading} / {unitMeta.shortLabel}
              </span>
              <span className="tabular-nums shrink-0" style={{ color: "var(--accent-primary)" }}>
                {sym}
                {effectiveSilverPerGram.toFixed(2)}/g
              </span>
            </label>
            <input
              id="silver-rate-input"
              type="number"
              min={0}
              step="any"
              value={displayedSilverPerUnit}
              onChange={(e) => handleManualSilverRateChange(Number(e.target.value))}
              className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-xs font-bold tabular-nums outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-primary)",
              }}
            />
          </div>
        </div>

        {/* Live FX / Action Status Strip */}
        <AnimatePresence mode="wait">
          {(spotMessage || statusBanner) && (
            <motion.div
              key={statusBanner || spotMessage?.text}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2"
              style={{
                borderColor:
                  spotMessage?.tone === "gold" && !statusBanner
                    ? "var(--accent-gold)"
                    : "var(--accent-primary)",
                backgroundColor:
                  spotMessage?.tone === "gold" && !statusBanner
                    ? "var(--gold-soft)"
                    : "var(--accent-soft)",
                color: "var(--text-primary)",
              }}
            >
              <Sparkles
                className="w-4 h-4 shrink-0"
                style={{
                  color:
                    spotMessage?.tone === "gold" && !statusBanner
                      ? "var(--accent-gold)"
                      : "var(--accent-primary)",
                }}
              />
              <span>{statusBanner || spotMessage?.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Crisp Pill Tab Bar Navigation                                      */}
      {/* ------------------------------------------------------------------ */}
      <div className="overflow-x-auto no-scrollbar">
        <nav aria-label={t(lang, "navZakat")} className="pill-tab-bar min-w-max">
          {studioTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={isActive}
                onClick={() => setActiveTab(tab.id)}
                className="pill-tab-btn inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Animated Tab Viewport                                              */}
      {/* ------------------------------------------------------------------ */}
      <AnimatePresence mode="wait">
        {/* ================================================================ */}
        {/* TAB 1: ZAKAT CALCULATOR                                          */}
        {/* ================================================================ */}
        {activeTab === "calculator" && (
          <motion.div
            key="tab-calculator"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column: 6 Structured Financial Ledger Sections */}
            <div className="lg:col-span-7 space-y-5">
              {/* 1A. Gold Jewelry & Bullion */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4" style={{ color: "var(--accent-gold)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.goldHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {ui.goldDesc} (Hanafi <em>Ghalabah</em>, Bahar-e-Shariat Part 5: alloys &gt;50% gold — 14K to 24K — count at 100% gross weight; 10K counts proportionally.)
                    </p>
                  </div>
                  <div className="text-end tabular-nums">
                    <div className="text-xs font-semibold" style={{ color: "var(--accent-gold)" }}>
                      {calc.totalHanafiGoldGrams.toFixed(2)}g Hanafi ({calc.totalPureGoldGrams.toFixed(2)}g pure)
                    </div>
                    <div className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      {formatMoney(calc.goldValue, sym)}
                    </div>
                  </div>
                </div>

                {/* Quick-Add Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: "22K Jewelry (35g)", karat: "22K" as GoldKarat, grams: 35 },
                    { label: "Gold Coin (1 Tola)", karat: "24K" as GoldKarat, grams: 11.664 },
                    { label: "Bullion Bar (1 Oz)", karat: "24K" as GoldKarat, grams: 31.1035 },
                    { label: "18K Ring / Watch (12g)", karat: "18K" as GoldKarat, grams: 12 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => addGoldRow(preset.label, preset.karat, preset.grams)}
                      className="px-2.5 py-1 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <Plus className="w-3 h-3" style={{ color: "var(--accent-gold)" }} />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>

                {/* Gold Item Rows */}
                <div className="space-y-2.5">
                  {calc.itemizedGold.length === 0 ? (
                    <div
                      className="p-4 rounded-xl border text-center text-xs"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {ui.addGoldRow}
                    </div>
                  ) : (
                    calc.itemizedGold.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-elevated)",
                        }}
                      >
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            aria-label={ui.goldHeading}
                            value={item.label}
                            onChange={(e) => updateGoldRow(item.id, { label: e.target.value })}
                            placeholder={ui.goldHeading}
                            className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium bg-transparent outline-none"
                            style={{
                              borderColor: "var(--border-hairline)",
                              color: "var(--text-primary)",
                            }}
                          />
                        </div>

                        <div className="sm:col-span-3 flex items-center gap-1.5">
                          <input
                            type="number"
                            aria-label={`${ui.weightUnit} (${unitMeta.label})`}
                            min={0}
                            step="any"
                            value={item.weight}
                            onChange={(e) =>
                              updateGoldRow(item.id, {
                                weight: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold tabular-nums bg-transparent outline-none"
                            style={{
                              borderColor: "var(--border-hairline)",
                              color: "var(--text-primary)",
                            }}
                          />
                          <span
                            className="text-[11px] font-semibold shrink-0"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {unitMeta.shortLabel}
                          </span>
                        </div>

                        <div className="sm:col-span-2">
                          <select
                            aria-label="Gold karat purity"
                            value={item.karat}
                            onChange={(e) =>
                              updateGoldRow(item.id, { karat: e.target.value as GoldKarat })
                            }
                            className="ui-select w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold outline-none cursor-pointer"
                            style={{
                              borderColor: "var(--border-hairline)",
                              backgroundColor: "var(--bg-surface)",
                              color: "var(--text-primary)",
                            }}
                          >
                            {GOLD_KARATS.map((k) => (
                              <option
                                key={k}
                                value={k}
                                style={{
                                  backgroundColor: "var(--bg-surface)",
                                  color: "var(--text-primary)",
                                }}
                              >
                                {k}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                          <div className="text-end tabular-nums">
                            <div
                              className="text-[11px] font-bold"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {formatMoney(item.value, sym, 0)}
                            </div>
                            <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                              {item.hanafiZakatableGrams.toFixed(2)}g {item.isPredominant ? "gross" : "pure"}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={`${tp(lang, "Delete")} ${item.label || "gold"}`}
                            onClick={() => removeGoldRow(item.id)}
                            className="p-1.5 rounded-lg border cursor-pointer transition-opacity hover:opacity-80"
                            style={{
                              borderColor: "var(--border-hairline)",
                              color: "var(--accent-danger)",
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => addGoldRow(ui.goldHeading, "22K", 10)}
                  className="w-full py-2 rounded-xl border border-dashed text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  style={{
                    borderColor: "var(--accent-gold)",
                    color: "var(--accent-gold)",
                    backgroundColor: "var(--gold-soft)",
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{ui.addGoldRow}</span>
                </button>
              </section>

              {/* 1B. Silver */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.silverHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {ui.silverDesc} (Hanafi <em>Ghalabah</em>: both 999 and 925 sterling are &gt;50% silver, so 100% gross weight counts toward Nisab &amp; Zakat.)
                    </p>
                  </div>
                  <div className="text-end tabular-nums">
                    <div className="text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>
                      {calc.hanafiSilverGrams.toFixed(2)}g Hanafi ({calc.pureSilverGrams.toFixed(2)}g pure)
                    </div>
                    <div className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      {formatMoney(calc.silverValue, sym)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="silver-999-input"
                      className="block font-semibold"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {ui.silver999Label} ({unitMeta.shortLabel})
                    </label>
                    <input
                      id="silver-999-input"
                      type="number"
                      min={0}
                      step="any"
                      value={silver999}
                      onChange={(e) => setSilver999(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                    <div className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {calc.silver999Grams.toFixed(2)}g •{" "}
                      {formatMoney(calc.silver999Grams * effectiveSilverPerGram, sym)}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="silver-925-input"
                      className="block font-semibold"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {ui.silver925Label} ({unitMeta.shortLabel})
                    </label>
                    <input
                      id="silver-925-input"
                      type="number"
                      min={0}
                      step="any"
                      value={silver925}
                      onChange={(e) => setSilver925(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                    <div className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {(calc.silver925Grams * 0.925).toFixed(2)}g •{" "}
                      {formatMoney(calc.silver925Grams * 0.925 * effectiveSilverPerGram, sym)}
                    </div>
                  </div>
                </div>
              </section>

              {/* 1C. Cash & Bank Balances */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Landmark className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.cashHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {ui.cashDesc}
                    </p>
                  </div>
                  <div
                    className="text-sm font-bold tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {formatMoney(calc.cashTotal, sym)}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.cashInHand} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={cashInHand}
                      onChange={(e) => setCashInHand(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.bankAccounts} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={bankAccounts}
                      onChange={(e) => setBankAccounts(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.foreignCurrency} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={foreignCurrency}
                      onChange={(e) => setForeignCurrency(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* 1D. Business Inventory & Shares */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.businessHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {ui.businessDesc}
                    </p>
                  </div>
                  <div
                    className="text-sm font-bold tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {formatMoney(calc.businessTotal, sym)}
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.tradeInventory} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={tradeInventory}
                      onChange={(e) => setTradeInventory(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  {/* Halal Shares / Mutual Funds with 100% vs 30% Toggle */}
                  <div
                    className="p-3.5 rounded-xl border space-y-2.5"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        className="font-semibold flex items-center gap-1.5"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <span>
                          {ui.halalShares} ({sym})
                        </span>
                      </label>
                      <span
                        className="text-[11px] font-bold tabular-nums"
                        style={{ color: "var(--accent-primary)" }}
                      >
                        {formatMoney(calc.effectiveSharesValue, sym)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-5">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={halalSharesValue}
                          onChange={(e) =>
                            setHalalSharesValue(Math.max(0, Number(e.target.value) || 0))
                          }
                          placeholder="0"
                          className="w-full px-3 py-2 rounded-lg border font-semibold tabular-nums outline-none"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--bg-surface)",
                            color: "var(--text-primary)",
                          }}
                        />
                      </div>

                      <div className="sm:col-span-7 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSharesMode("trading_100")}
                          className="px-2.5 py-2 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all text-center"
                          style={{
                            borderColor:
                              sharesMode === "trading_100"
                                ? "var(--accent-primary)"
                                : "var(--border-hairline)",
                            backgroundColor:
                              sharesMode === "trading_100"
                                ? "var(--accent-soft)"
                                : "var(--bg-surface)",
                            color:
                              sharesMode === "trading_100"
                                ? "var(--accent-primary)"
                                : "var(--text-secondary)",
                          }}
                        >
                          {ui.activeTrading100}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSharesMode("longterm_30")}
                          className="px-2.5 py-2 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all text-center"
                          style={{
                            borderColor:
                              sharesMode === "longterm_30"
                                ? "var(--accent-primary)"
                                : "var(--border-hairline)",
                            backgroundColor:
                              sharesMode === "longterm_30"
                                ? "var(--accent-soft)"
                                : "var(--bg-surface)",
                            color:
                              sharesMode === "longterm_30"
                                ? "var(--accent-primary)"
                                : "var(--text-secondary)",
                          }}
                        >
                          {ui.longTerm30}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 1E. Receivables */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.receivablesHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {ui.receivablesDesc}
                    </p>
                  </div>
                  <div
                    className="text-sm font-bold tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {formatMoney(calc.receivablesTotal, sym)}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.receivablesStrong} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={receivablesStrong}
                      onChange={(e) =>
                        setReceivablesStrong(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.retirementAccessible} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={retirementAccessible}
                      onChange={(e) =>
                        setRetirementAccessible(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* 1F. Immediate Debts & Liabilities */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4" style={{ color: "var(--accent-danger)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.liabilitiesHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {ui.liabilitiesDesc}
                    </p>
                  </div>
                  <div
                    className="text-sm font-bold tabular-nums"
                    style={{ color: "var(--accent-danger)" }}
                  >
                    −{formatMoney(calc.totalLiabilities, sym)}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.immediateDebts} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={immediateDebts}
                      onChange={(e) => setImmediateDebts(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.supplierPayables} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={supplierPayables}
                      onChange={(e) =>
                        setSupplierPayables(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-3 py-2 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.unpaidMahr} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={unpaidMahr}
                      onChange={(e) => setUnpaidMahr(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.dueBillsTaxes} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={dueBillsTaxes}
                      onChange={(e) => setDueBillsTaxes(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.unpaidPriorZakat} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={unpaidPriorZakat}
                      onChange={(e) =>
                        setUnpaidPriorZakat(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-3 py-2 rounded-xl border font-semibold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column: Obligation Summary, Nisab Gauge & Asset Breakdown */}
            <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
              {/* Zakat Obligation Card */}
              <div className="quran-gradient-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 text-white inline-flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5" />
                    <span>{calc.isSahibNisab ? ui.aboveNisab : ui.belowNisab}</span>
                  </span>
                  <span className="text-xs font-medium text-white/85 tabular-nums">
                    {calendarBasis === "lunar"
                      ? `${ui.lunar} ${zakatConfig.lunarRatePercent}%`
                      : `${ui.solar} ${zakatConfig.solarRatePercent}%`}
                  </span>
                </div>

                <div>
                  <div className="text-xs text-white/80 font-medium">
                    {ui.zakatDue} ({calc.zakatRatePercent}%)
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-white mt-0.5">
                    {formatMoney(calc.zakatDue, sym)}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/20 text-xs tabular-nums">
                  <div>
                    <div className="text-white/75 text-[11px] truncate">
                      {ui.netZakatableWealth}
                    </div>
                    <div className="font-bold text-white truncate">
                      {formatMoney(calc.netZakatableWealth, sym, 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-white/75 text-[11px] truncate">{ui.paidSoFar}</div>
                    <div className="font-bold text-white truncate">
                      {formatMoney(calc.totalPaid, sym, 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-white/75 text-[11px] truncate">{ui.remainingToPay}</div>
                    <div className="font-bold text-white truncate">
                      {formatMoney(calc.remainingDue, sym, 0)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={handleSaveEncryptedSnapshot}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-white text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md hover:opacity-95 transition-opacity"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{ui.saveSnapshot}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("ledger")}
                      className="py-2.5 px-3.5 rounded-xl bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/25 transition-colors"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>{ui.recordPayment}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-white/75">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>{ui.encryptedNote}</span>
                  </div>
                </div>
              </div>

              {/* Animated Nisab Threshold Gauge */}
              <div className="bento-card p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4" style={{ color: "var(--accent-gold)" }} />
                    <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      {ui.nisabGaugeHeading}
                    </h3>
                  </div>
                  <span
                    className={`badge-pill ${calc.isSahibNisab ? "badge-emerald" : "badge-gold"}`}
                  >
                    {calc.isSahibNisab ? ui.aboveNisab : ui.belowNisab}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span style={{ color: "var(--text-secondary)" }}>
                      <strong style={{ color: "var(--text-primary)" }}>
                        {calc.onlyPureGold
                          ? `${ui.goldNisab} (${zakatConfig.goldNisabGrams}g)`
                          : `${ui.silverNisab} (${zakatConfig.silverNisabGrams}g)`}
                      </strong>
                    </span>
                    <span className="font-bold" style={{ color: "var(--accent-primary)" }}>
                      {formatMoney(calc.activeNisabValue, sym)}
                    </span>
                  </div>

                  <div
                    className="h-3 w-full rounded-full overflow-hidden p-0.5"
                    style={{ backgroundColor: "var(--bg-muted)" }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, calc.nisabProgressPct)}%` }}
                      transition={{ type: "spring", stiffness: 120, damping: 20 }}
                      className="h-full rounded-full"
                      style={{ backgroundImage: "var(--gradient-brand)" }}
                    />
                  </div>

                  <div
                    className="flex items-center justify-between text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>
                      {ui.netZakatableWealth}: {formatMoney(calc.netZakatableWealth, sym)}
                    </span>
                    <span>
                      {calc.activeNisabValue > 0
                        ? `${((calc.netZakatableWealth / calc.activeNisabValue) * 100).toFixed(0)}%`
                        : "0%"}
                    </span>
                  </div>
                </div>

                {/* Silver vs Gold Reference Pills */}
                <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                  <div
                    className="p-2.5 rounded-xl border"
                    style={{
                      borderColor: !calc.onlyPureGold
                        ? "var(--accent-primary)"
                        : "var(--border-hairline)",
                      backgroundColor: !calc.onlyPureGold
                        ? "var(--accent-soft)"
                        : "var(--bg-elevated)",
                    }}
                  >
                    <div className="font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.silverNisab} ({zakatConfig.silverNisabGrams}g)
                    </div>
                    <div
                      className="font-bold text-xs mt-0.5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {formatMoney(calc.silverNisabValue, sym)}
                    </div>
                  </div>

                  <div
                    className="p-2.5 rounded-xl border"
                    style={{
                      borderColor: calc.onlyPureGold
                        ? "var(--accent-gold)"
                        : "var(--border-hairline)",
                      backgroundColor: calc.onlyPureGold
                        ? "var(--gold-soft)"
                        : "var(--bg-elevated)",
                    }}
                  >
                    <div className="font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.goldNisab} ({zakatConfig.goldNisabGrams}g)
                    </div>
                    <div
                      className="font-bold text-xs mt-0.5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {formatMoney(calc.goldNisabValue, sym)}
                    </div>
                  </div>
                </div>

                {/* Dhamm & Anfa' lil-Fuqara Scholarly Explanation */}
                <div
                  className="p-3 rounded-xl border text-[11px] leading-relaxed"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <strong style={{ color: "var(--accent-gold)" }}>
                    Hanafi Dhamm &amp; Anfa&apos; lil-Fuqara:{" "}
                  </strong>
                  {calc.onlyPureGold
                    ? `Because you hold pure gold alone with zero silver, cash, or trade assets, the Gold Nisab (${zakatConfig.goldNisabGrams}g) applies.`
                    : `Whenever cash, bank savings, silver, trade inventory, or receivables are held (alone or alongside gold), Hanafi Fiqh aggregates all assets under the Silver Nisab (${zakatConfig.silverNisabGrams}g) as most beneficial to the poor.`}
                </div>
              </div>

              {/* Interactive SVG Asset Breakdown Donut Chart */}
              <div className="bento-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                    {ui.portfolioBreakdown}
                  </h3>
                  <span
                    className="text-xs font-bold tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {formatMoney(calc.grossAssets, sym, 0)}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="relative w-40 h-40 shrink-0">
                    <svg viewBox="0 0 160 160" className="w-full h-full">
                      <circle
                        cx={80}
                        cy={80}
                        r={60}
                        fill="transparent"
                        stroke="var(--bg-muted)"
                        strokeWidth={16}
                      />
                      {calc.grossAssets > 0 &&
                        donutSegments.map(
                          (seg) =>
                            seg.value > 0 && (
                              <circle
                                key={seg.id}
                                cx={80}
                                cy={80}
                                r={60}
                                fill="transparent"
                                stroke={seg.color}
                                strokeWidth={activeDonutId === seg.id ? 21 : 16}
                                strokeDasharray={`${seg.dash} ${seg.circumference}`}
                                strokeDashoffset={seg.offset}
                                transform="rotate(-90 80 80)"
                                className="transition-all duration-300 cursor-pointer"
                                onMouseEnter={() => setActiveDonutId(seg.id)}
                                onMouseLeave={() => setActiveDonutId(null)}
                                onClick={() =>
                                  setActiveDonutId((curr) => (curr === seg.id ? null : seg.id))
                                }
                              />
                            )
                        )}
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wider truncate max-w-full"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {focusedDonutSeg ? focusedDonutSeg.label : ui.grossAssets}
                      </span>
                      <span
                        className="text-xs font-extrabold tabular-nums truncate max-w-full"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {focusedDonutSeg
                          ? formatMoney(focusedDonutSeg.value, sym, 0)
                          : formatMoney(calc.grossAssets, sym, 0)}
                      </span>
                      {focusedDonutSeg && (
                        <span
                          className="text-[10px] font-bold tabular-nums"
                          style={{ color: focusedDonutSeg.color }}
                        >
                          {focusedDonutSeg.pct.toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Interactive Legend */}
                  <div className="flex-1 w-full space-y-1.5 text-xs">
                    {donutSegments.map((seg) => {
                      const highlighted = activeDonutId === seg.id;
                      return (
                        <button
                          key={seg.id}
                          type="button"
                          onMouseEnter={() => setActiveDonutId(seg.id)}
                          onMouseLeave={() => setActiveDonutId(null)}
                          onClick={() =>
                            setActiveDonutId((curr) => (curr === seg.id ? null : seg.id))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors"
                          style={{
                            backgroundColor: highlighted ? "var(--bg-elevated)" : "transparent",
                          }}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            <span
                              className="font-medium truncate"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {seg.label}
                            </span>
                          </span>
                          <span
                            className="tabular-nums font-semibold shrink-0"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {formatMoney(seg.value, sym, 0)}{" "}
                            <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                              ({seg.pct.toFixed(0)}%)
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </aside>
          </motion.div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: HAWL & PAYMENT LEDGER                                     */}
        {/* ================================================================ */}
        {activeTab === "ledger" && (
          <motion.div
            key="tab-ledger"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column: Hijri Hawl Countdown + Installment Disbursement Logger */}
            <div className="lg:col-span-7 space-y-5">
              {/* Hijri Hawl Anniversary Card */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" style={{ color: "var(--accent-gold)" }} />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.hawlHeading}
                      </h2>
                    </div>
                    <p
                      className="text-xs mt-1 leading-relaxed"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {tp(lang, "Today")}:{" "}
                      <strong style={{ color: "var(--text-primary)" }}>{hijri.formatted}</strong>.
                      In Hanafi Fiqh, your Hawl begins on the lunar date your wealth first reached
                      Nisab and completes 354 days later.
                    </p>
                  </div>

                  <div
                    className="px-3.5 py-2 rounded-xl border text-end tabular-nums"
                    style={{
                      borderColor: hawlTelemetry.isToday
                        ? "var(--accent-gold)"
                        : "var(--border-hairline)",
                      backgroundColor: hawlTelemetry.isToday
                        ? "var(--gold-soft)"
                        : "var(--bg-elevated)",
                    }}
                  >
                    <div
                      className="text-[10px] font-semibold uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {hawlTelemetry.isToday ? tp(lang, "Today") : ui.lunar}
                    </div>
                    <div
                      className="text-xl font-extrabold"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      {hawlTelemetry.daysRemaining} {tp(lang, "days")}
                    </div>
                    <div className="text-[10px]" style={{ color: "var(--text-secondary)" }}>
                      ~{hawlTelemetry.approxGregorian}
                    </div>
                  </div>
                </div>

                {/* Hawl Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
                  <div className="sm:col-span-3 space-y-1">
                    <label
                      htmlFor="hawl-day-input"
                      className="block font-semibold"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Hijri {ui.dateLabel} (1–30)
                    </label>
                    <input
                      id="hawl-day-input"
                      type="number"
                      min={1}
                      max={30}
                      value={hawlHijriDay}
                      onChange={(e) =>
                        setHawlDate(
                          hawlHijriMonth,
                          Math.max(1, Math.min(30, Number(e.target.value) || 1))
                        )
                      }
                      className="w-full px-3 py-2.5 rounded-xl border font-bold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="sm:col-span-5 space-y-1">
                    <label
                      htmlFor="hawl-month-select"
                      className="block font-semibold"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {hawlTelemetry.monthDisplay}
                    </label>
                    <select
                      id="hawl-month-select"
                      value={hawlHijriMonth}
                      onChange={(e) => setHawlDate(Number(e.target.value), hawlHijriDay)}
                      className="ui-select w-full px-3 py-2.5 rounded-xl border font-semibold outline-none cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {HIJRI_MONTHS.map((m, idx) => (
                        <option
                          key={m}
                          value={idx + 1}
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            color: "var(--text-primary)",
                          }}
                        >
                          {idx + 1}. {formatLocalizedHijriMonth(lang, idx + 1, m)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHawlDate(9, 1)}
                      className="flex-1 px-2.5 py-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      1 {formatLocalizedHijriMonth(lang, 9, "Ramadan")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHawlDate(hijri.month, hijri.day)}
                      className="flex-1 px-2.5 py-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {tp(lang, "Today")}
                    </button>
                  </div>
                </div>

                {/* Lunar Cycle Progress Bar */}
                <div className="space-y-1">
                  <div
                    className="flex justify-between text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>354d {ui.lunar} Hawl</span>
                    <span>{hawlTelemetry.cycleCompletedPct}%</span>
                  </div>
                  <div
                    className="h-2.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-muted)" }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${hawlTelemetry.cycleCompletedPct}%` }}
                      className="h-full rounded-full"
                      style={{ backgroundImage: "var(--gradient-brand)" }}
                    />
                  </div>
                </div>
              </section>

              {/* Installment Disbursement Logger */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <HeartHandshake
                        className="w-4 h-4"
                        style={{ color: "var(--accent-primary)" }}
                      />
                      <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                        {ui.disbursementHeading}
                      </h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      Pay Zakat in lump sum or advance/installment payments across your Hawl year.
                    </p>
                  </div>

                  {/* Export / Copy / Print PDF Report Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {copiedReport ? (
                        <Check
                          className="w-3.5 h-3.5"
                          style={{ color: "var(--accent-primary)" }}
                        />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedReport ? tp(lang, "Copied!") : ui.copySummary}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadReport}
                      className="px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{ui.downloadReport}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintReport}
                      className="px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print / PDF</span>
                    </button>
                  </div>
                </div>

                {/* Fulfillment Progress Bar */}
                <div
                  className="p-4 rounded-xl border space-y-2"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-elevated)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span style={{ color: "var(--text-secondary)" }}>
                      {ui.paidSoFar}:{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        {formatMoney(calc.totalPaid, sym)}
                      </strong>{" "}
                      / {formatMoney(calc.zakatDue, sym)}
                      {calc.voluntarySadaqahTotal > 0 && (
                        <span className="ms-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          (+{formatMoney(calc.voluntarySadaqahTotal, sym)} Voluntary Sadaqah)
                        </span>
                      )}
                    </span>
                    <span className="font-bold" style={{ color: "var(--accent-primary)" }}>
                      {calc.remainingDue > 0
                        ? `${ui.remainingToPay}: ${formatMoney(calc.remainingDue, sym)}`
                        : calc.surplusSadaqah > 0
                        ? `100% (+${formatMoney(calc.surplusSadaqah, sym)} Sadaqah)`
                        : calc.zakatDue > 0
                        ? "100%"
                        : "0%"}
                    </span>
                  </div>

                  <div
                    className="h-3 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-muted)" }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${calc.paidProgressPct}%` }}
                      className="h-full rounded-full"
                      style={{ backgroundImage: "var(--gradient-brand)" }}
                    />
                  </div>
                </div>

                {/* Log New Installment Form */}
                <form
                  onSubmit={handleLogDisbursement}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs"
                >
                  <div className="sm:col-span-4 space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.recipientLabel}
                    </label>
                    <input
                      type="text"
                      value={payRecipient}
                      onChange={(e) => setPayRecipient(e.target.value)}
                      placeholder="e.g., Sister Amina / Jamia Scholarship"
                      className="w-full px-3 py-2.5 rounded-xl border outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.categoryLabel}
                    </label>
                    <select
                      value={payCategory}
                      onChange={(e) => setPayCategory(e.target.value as DisbursementCategory)}
                      className="ui-select w-full px-3 py-2.5 rounded-xl border font-semibold outline-none cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {DISBURSEMENT_CATEGORIES.map((cat) => (
                        <option
                          key={cat}
                          value={cat}
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            color: "var(--text-primary)",
                          }}
                        >
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.dateLabel}
                    </label>
                    <input
                      type="date"
                      value={payDate || todayIso}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full px-2.5 py-2.5 rounded-xl border tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block font-semibold" style={{ color: "var(--text-secondary)" }}>
                      {ui.amountLabel} ({sym})
                    </label>
                    <input
                      type="number"
                      min={0.01}
                      step="any"
                      required
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 rounded-xl border font-bold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="sm:col-span-12 space-y-2 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={payTamlik}
                          onChange={(e) => setPayTamlik(e.target.checked)}
                          className="rounded accent-purple-600"
                        />
                        <span style={{ color: "var(--text-secondary)" }}>
                          Unconditional <strong>Tamlik</strong> (non-Hashimi eligible recipient)
                          verified
                        </span>
                      </label>

                      <button
                        type="submit"
                        className="btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{payTamlik ? ui.recordPayment : "Log as Voluntary Sadaqah"}</span>
                      </button>
                    </div>

                    {!payTamlik && (
                      <div
                        className="p-2.5 rounded-xl border text-[11px] flex items-center gap-2"
                        style={{
                          borderColor: "var(--accent-gold)",
                          backgroundColor: "var(--gold-soft)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <AlertTriangle
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: "var(--accent-gold)" }}
                        />
                        <span>
                          In Hanafi Fiqh, payments without unconditional <strong>Tamlik</strong>{" "}
                          cannot discharge Fard Zakat. This entry will be logged as voluntary
                          Sadaqah/Lillah and will not reduce your remaining Zakat due.
                        </span>
                      </div>
                    )}
                  </div>
                </form>

                {/* Disbursements List */}
                <div className="space-y-2 pt-2">
                  {disbursements.length === 0 ? (
                    <div
                      className="p-5 rounded-xl border text-center text-xs"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-muted)",
                      }}
                    >
                      No Zakat installments recorded yet. Record each Tamlik payment above to track
                      your remaining Hawl balance.
                    </div>
                  ) : (
                    disbursements.map((entry) => {
                      const entrySym = entry.currencySymbol || sym;
                      const entryCode = entry.currencyCode || activeCurrency.code;
                      const isZakat = entry.tamlikConfirmed && entry.isZakatDischarge !== false;
                      return (
                        <div
                          key={entry.id}
                          className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--bg-elevated)",
                          }}
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="text-xs font-bold"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {entry.recipient}
                              </span>
                              <span
                                className="badge-pill"
                                style={{
                                  backgroundColor: "var(--accent-soft)",
                                  color: "var(--accent-primary)",
                                }}
                              >
                                {entry.category}
                              </span>
                              {isZakat ? (
                                <span className="badge-pill badge-emerald">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Tamlik Zakat</span>
                                </span>
                              ) : (
                                <span className="badge-pill badge-gold">
                                  <span>Voluntary Sadaqah</span>
                                </span>
                              )}
                            </div>
                            <div
                              className="text-[11px] tabular-nums"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {entry.date} · {entryCode}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className="text-sm font-extrabold tabular-nums"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {formatMoney(entry.amount, entrySym)}
                            </span>
                            <button
                              type="button"
                              aria-label={`${tp(lang, "Delete")} ${entry.recipient}`}
                              onClick={() => handleDeleteDisbursement(entry.id)}
                              className="p-1.5 rounded-lg border cursor-pointer hover:opacity-80"
                              style={{
                                borderColor: "var(--border-hairline)",
                                color: "var(--accent-danger)",
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* Right Column: Saved Encrypted Assessments */}
            <aside className="lg:col-span-5 space-y-4">
              <div className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                    <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                      {ui.encryptedVaultHeading}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={vaultLocked}
                    onClick={handleSaveEncryptedSnapshot}
                    className="btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Lock className="w-3 h-3" />
                    <span>{ui.saveSnapshot}</span>
                  </button>
                </div>

                {/* Optional PBKDF2-SHA256 + AES-256-GCM Vault Passphrase Control */}
                <div
                  className="p-3 rounded-xl border space-y-2 text-xs"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-elevated)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="zakat-vault-passphrase"
                      className="font-semibold inline-flex items-center gap-1.5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <KeyRound className="w-3.5 h-3.5" style={{ color: "var(--accent-gold)" }} />
                      <span>Vault Passphrase (Optional)</span>
                    </label>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          vaultProtectedByPassphrase || vaultPassphrase.trim()
                            ? "var(--accent-soft)"
                            : "var(--bg-muted)",
                        color:
                          vaultProtectedByPassphrase || vaultPassphrase.trim()
                            ? "var(--accent-primary)"
                            : "var(--text-muted)",
                      }}
                    >
                      {vaultProtectedByPassphrase || vaultPassphrase.trim()
                        ? "PBKDF2 + AES-256-GCM"
                        : "Device-Local Storage"}
                    </span>
                  </div>
                  <input
                    id="zakat-vault-passphrase"
                    type="password"
                    autoComplete="off"
                    value={vaultPassphrase}
                    onChange={(e) => {
                      setVaultPassphrase(e.target.value);
                      setVaultUnlockError(null);
                    }}
                    placeholder={
                      vaultLocked
                        ? "Enter passphrase to unlock vault…"
                        : "Set a passphrase to encrypt with PBKDF2-SHA256 + AES-256-GCM"
                    }
                    className="w-full px-3 py-2 rounded-lg border text-xs outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                    {vaultProtectedByPassphrase || vaultPassphrase.trim()
                      ? "Protected with PBKDF2-SHA256 (150k rounds) + AES-256-GCM. Passphrase is never stored on disk."
                      : "Stored locally in this browser without a password. Add a passphrase above for true password-encrypted local storage."}
                  </p>
                </div>

                {!vaultHydrated ? (
                  <div className="p-4 text-xs text-center" style={{ color: "var(--text-muted)" }}>
                    {tp(lang, "Loading…")}
                  </div>
                ) : vaultLocked ? (
                  <form
                    onSubmit={handleUnlockVault}
                    className="p-5 rounded-xl border text-center space-y-3"
                    style={{
                      borderColor: "var(--accent-gold)",
                      backgroundColor: "var(--gold-soft)",
                    }}
                  >
                    <Lock className="w-7 h-7 mx-auto" style={{ color: "var(--accent-gold)" }} />
                    <div className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                      Passphrase-Encrypted Vault Locked
                    </div>
                    <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                      Enter your passphrase above and unlock to view or restore saved assessments.
                    </p>
                    {vaultUnlockError && (
                      <p className="text-[11px] font-semibold text-rose-500">{vaultUnlockError}</p>
                    )}
                    <button
                      type="submit"
                      className="btn-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Unlock Vault
                    </button>
                  </form>
                ) : vaultSnapshots.length === 0 ? (
                  <div
                    className="p-5 rounded-xl border text-center space-y-2"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                    }}
                  >
                    <ShieldCheck
                      className="w-7 h-7 mx-auto"
                      style={{ color: "var(--accent-primary)" }}
                    />
                    <div
                      className="text-xs font-semibold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {ui.encryptedVaultHeading}
                    </div>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {ui.saveSnapshot} — {ui.encryptedNote}.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {vaultSnapshots.map((snap) => {
                      const isOpen = expandedSnapshotId === snap.id;
                      return (
                        <div
                          key={snap.id}
                          className="p-4 rounded-xl border space-y-3"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--bg-elevated)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div
                                className="text-xs font-bold"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {snap.hijriDateFormatted} • Hawl {snap.hawlLabel}
                              </div>
                              <div
                                className="text-[11px] tabular-nums"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {new Date(snap.createdAt).toLocaleString()} • {snap.currencyCode}
                              </div>
                            </div>
                            <span
                              className={`badge-pill ${
                                snap.isSahibNisab ? "badge-emerald" : "badge-gold"
                              }`}
                            >
                              {snap.isSahibNisab ? ui.aboveNisab : ui.belowNisab}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                            <div>
                              <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                                {ui.netZakatableWealth}
                              </div>
                              <div className="font-bold" style={{ color: "var(--text-primary)" }}>
                                {formatMoney(snap.netZakatableWealth, snap.currencySymbol, 0)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                                {ui.zakatDue}
                              </div>
                              <div
                                className="font-bold"
                                style={{ color: "var(--accent-primary)" }}
                              >
                                {formatMoney(snap.zakatDue, snap.currencySymbol)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                                {ui.paidSoFar}
                              </div>
                              <div className="font-bold" style={{ color: "var(--text-primary)" }}>
                                {formatMoney(snap.totalPaid, snap.currencySymbol, 0)}
                              </div>
                            </div>
                          </div>

                          {isOpen && (
                            <div
                              className="pt-2.5 border-t space-y-1.5 text-[11px] tabular-nums"
                              style={{
                                borderColor: "var(--border-hairline)",
                                color: "var(--text-secondary)",
                              }}
                            >
                              <div>
                                {ui.grossAssets}:{" "}
                                {formatMoney(snap.grossAssets, snap.currencySymbol)} |{" "}
                                {ui.liabilitiesHeading}: −
                                {formatMoney(snap.totalLiabilities, snap.currencySymbol)}
                              </div>
                              <div>
                                {snap.calendarBasis === "lunar" ? ui.lunar : ui.solar} (
                                {snap.zakatRatePercent}%) •{" "}
                                {snap.activeNisabType === "gold" ? ui.goldNisab : ui.silverNisab}
                              </div>
                              <div
                                className="truncate font-mono text-[10px]"
                                style={{ color: "var(--text-muted)" }}
                              >
                                SHA-256: {snap.sha256Digest}
                              </div>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleRestoreSnapshot(snap)}
                                className="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                style={{
                                  borderColor: "var(--accent-primary)",
                                  backgroundColor: "var(--accent-soft)",
                                  color: "var(--accent-primary)",
                                }}
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{tp(lang, "Reset")}</span>
                              </button>
                              <button
                                type="button"
                                aria-label="Toggle snapshot details"
                                onClick={() =>
                                  setExpandedSnapshotId((curr) =>
                                    curr === snap.id ? null : snap.id
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                style={{
                                  borderColor: "var(--border-hairline)",
                                  backgroundColor: "var(--bg-surface)",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                <Eye className="w-3 h-3" />
                                {isOpen ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            </div>

                            <button
                              type="button"
                              aria-label={tp(lang, "Delete")}
                              onClick={() => handleDeleteSnapshot(snap.id)}
                              className="p-1.5 rounded-lg border cursor-pointer hover:opacity-80"
                              style={{
                                borderColor: "var(--border-hairline)",
                                color: "var(--accent-danger)",
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          </motion.div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: FITRAH, FIDYAH & KAFFARAH                                 */}
        {/* ================================================================ */}
        {activeTab === "fitrah" && (
          <motion.div
            key="tab-fitrah"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column: Hanafi Sadaqat-ul-Fitr Calculator */}
            <section className="lg:col-span-7 bento-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Wheat className="w-4 h-4" style={{ color: "var(--accent-gold)" }} />
                    <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                      {ui.fitrahHeading}
                    </h2>
                  </div>
                  <p
                    className="text-xs mt-1 leading-relaxed"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Wajib at <em>Subh Sadiq</em> (dawn) of 1st Shawwal (Eid-ul-Fitr) on every free
                    Muslim owning Nisab-value wealth surplus to basic necessities (no 1-year Hawl
                    required). Include yourself, minor children, and any newborn born before Fajr
                    of Eid.
                  </p>
                </div>
              </div>

              {/* Family Headcount Steppers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    id: "adults",
                    label: ui.adultsLabel,
                    sub: "Household adults",
                    value: familyAdults,
                    setter: setFamilyAdults,
                  },
                  {
                    id: "minors",
                    label: ui.minorsLabel,
                    sub: "Wajib on father",
                    value: familyMinors,
                    setter: setFamilyMinors,
                  },
                  {
                    id: "newborns",
                    label: ui.newbornsLabel,
                    sub: "Born before Eid Fajr",
                    value: familyNewborns,
                    setter: setFamilyNewborns,
                  },
                ].map((group) => (
                  <div
                    key={group.id}
                    className="p-3.5 rounded-xl border space-y-2.5"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                    }}
                  >
                    <div>
                      <div className="font-bold" style={{ color: "var(--text-primary)" }}>
                        {group.label}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {group.sub}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${group.label}`}
                        onClick={() => group.setter((v) => Math.max(0, v - 1))}
                        className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <span
                        className="text-lg font-extrabold tabular-nums"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {group.value}
                      </span>

                      <button
                        type="button"
                        aria-label={`Increase ${group.label}`}
                        onClick={() => group.setter((v) => v + 1)}
                        className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 4 Sunnah Commodities Selector */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                  {ui.commodityStandard} ({zakatConfig.fitrahWheatKg} kg /{" "}
                  {zakatConfig.fitrahOtherKg} kg)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fitrahCommodities.map((comm) => {
                    const selected = comm.id === fitrahCommodity;
                    const personCost = comm.kg * comm.pricePerKg;
                    return (
                      <button
                        key={comm.id}
                        type="button"
                        onClick={() => setFitrahCommodity(comm.id)}
                        className="p-3.5 rounded-xl border text-start space-y-1.5 cursor-pointer transition-all"
                        style={{
                          borderColor: selected
                            ? "var(--accent-primary)"
                            : "var(--border-hairline)",
                          backgroundColor: selected ? "var(--accent-soft)" : "var(--bg-elevated)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-bold"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {comm.title}
                          </span>
                          <span
                            className="font-arabic text-sm"
                            style={{ color: "var(--accent-gold)" }}
                          >
                            {comm.arabic}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span style={{ color: "var(--text-secondary)" }}>
                            {comm.kg} kg × {formatMoney(comm.pricePerKg, sym)}/kg
                          </span>
                          <span
                            className="font-extrabold"
                            style={{ color: "var(--accent-primary)" }}
                          >
                            {formatMoney(personCost, sym)} / person
                          </span>
                        </div>
                        <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                          {comm.note}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Customizable Local Per-Kg Price */}
              <div
                className="p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-3 items-center text-xs"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-elevated)",
                }}
              >
                <div className="sm:col-span-7 space-y-0.5">
                  <label
                    htmlFor="local-fitrah-price"
                    className="font-bold block"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {selectedCommodity.title} ({sym} / kg)
                  </label>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Benchmark: {formatMoney(selectedCommodity.defaultPrice, sym)}/kg. Adjust to
                    match your local grain or date market.
                  </p>
                </div>

                <div className="sm:col-span-5 flex items-center gap-2">
                  <input
                    id="local-fitrah-price"
                    type="number"
                    min={0}
                    step="any"
                    value={selectedCommodity.pricePerKg}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setFitrahPriceOverrides((prev) => ({
                        ...prev,
                        [activeCurrency.code]: {
                          ...prev[activeCurrency.code],
                          [selectedCommodity.id]: val,
                        },
                      }));
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border font-bold tabular-nums outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                    }}
                  />
                  {fitrahPriceOverrides[activeCurrency.code]?.[selectedCommodity.id] !==
                    undefined && (
                    <button
                      type="button"
                      aria-label={ui.resetRate}
                      onClick={() =>
                        setFitrahPriceOverrides((prev) => {
                          const nextCurr = { ...prev[activeCurrency.code] };
                          delete nextCurr[selectedCommodity.id];
                          return { ...prev, [activeCurrency.code]: nextCurr };
                        })
                      }
                      className="p-2 rounded-xl border cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Total Family Fitrah Result Card */}
              <div className="quran-gradient-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-white/85 flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    <span>
                      {totalFamilyMembers} • {formatMoney(perPersonFitrah, sym)} (
                      {(selectedCommodity.kg * totalFamilyMembers).toFixed(2)} kg)
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold tabular-nums text-white">
                    {formatMoney(totalFamilyFitrah, sym)}
                  </div>
                  <div className="text-[11px] text-white/80">
                    Best discharged before Eid-ul-Fitr Salah so indigent families rejoice on Eid.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!xpClaimedSessionRef.current.has("fitrah-paid")) {
                      xpClaimedSessionRef.current.add("fitrah-paid");
                      awardXp(40, "Sadaqat-ul-Fitr Discharged");
                    }
                    flashBanner(
                      `Alhamdulillah! Logged ${formatMoney(totalFamilyFitrah, sym)} Sadaqat-ul-Fitr for ${totalFamilyMembers} family member(s).`
                    );
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-md"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span>{ui.markFitrahPaid}</span>
                </button>
              </div>
            </section>

            {/* Right Column: Hanafi Fidyah (Shaykh Fani) & Kaffarah Reference */}
            <aside className="lg:col-span-5 space-y-5">
              {/* Hanafi Fidyah Calculator */}
              <section className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" style={{ color: "var(--accent-gold)" }} />
                  <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                    {ui.fidyahHeading}
                  </h2>
                </div>

                {/* Strict Bahar-e-Shariat Annotation */}
                <div
                  className="p-3.5 rounded-xl border text-xs leading-relaxed space-y-1.5"
                  style={{
                    borderColor: "var(--accent-gold)",
                    backgroundColor: "var(--gold-soft)",
                    color: "var(--text-primary)",
                  }}
                >
                  <div
                    className="font-bold flex items-center gap-1.5"
                    style={{ color: "var(--accent-gold)" }}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Bahar-e-Shariat &amp; Al-Hidayah</span>
                  </div>
                  <p style={{ color: "var(--text-secondary)" }}>
                    In the Hanafi Madhhab, Fidyah is valid <strong>ONLY</strong> for a{" "}
                    <strong>Shaykh Fani</strong> (a chronically frail, very elderly, or terminally
                    ill Muslim who has <strong>zero medical hope of recovery</strong> even in short
                    winter days). Temporary illness, travel, pregnancy, or nursing{" "}
                    <strong>require Qaza make-up fasts</strong> — Fidyah does NOT replace them.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shaykhFaniAcknowledged}
                    onChange={(e) => setShaykhFaniAcknowledged(e.target.checked)}
                    className="mt-0.5 rounded accent-purple-600"
                  />
                  <span style={{ color: "var(--text-secondary)" }}>
                    I understand Fidyah applies strictly to a <em>Shaykh Fani</em> (and if health
                    unexpectedly returns later, Qaza fasts become obligatory again).
                  </span>
                </label>

                <div className="space-y-1.5 text-xs">
                  <label
                    htmlFor="fidyah-days-input"
                    className="font-semibold flex items-center justify-between"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <span>{ui.missedFastsLabel}</span>
                    <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>
                      1 = {formatMoney(perPersonFitrah, sym)}
                    </span>
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      id="fidyah-days-input"
                      type="number"
                      min={1}
                      max={3600}
                      disabled={!shaykhFaniAcknowledged}
                      value={fidyahMissedFasts}
                      onChange={(e) =>
                        setFidyahMissedFasts(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="flex-1 px-3 py-2.5 rounded-xl border font-bold tabular-nums outline-none disabled:opacity-50"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                    {[1, 10, 29, 30].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={!shaykhFaniAcknowledged}
                        onClick={() => setFidyahMissedFasts(preset)}
                        className="px-2.5 py-2.5 rounded-xl border font-semibold tabular-nums cursor-pointer disabled:opacity-50"
                        style={{
                          borderColor:
                            fidyahMissedFasts === preset
                              ? "var(--accent-primary)"
                              : "var(--border-hairline)",
                          backgroundColor:
                            fidyahMissedFasts === preset
                              ? "var(--accent-soft)"
                              : "var(--bg-elevated)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {preset}d
                      </button>
                    ))}
                  </div>
                </div>

                {shaykhFaniAcknowledged ? (
                  <div
                    className="p-4 rounded-xl border flex items-center justify-between"
                    style={{
                      borderColor: "var(--accent-primary)",
                      backgroundColor: "var(--bg-elevated)",
                    }}
                  >
                    <div>
                      <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {ui.fidyahHeading} ({selectedCommodity.title})
                      </div>
                      <div
                        className="text-2xl font-extrabold tabular-nums"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {formatMoney(totalFidyahDue, sym)}
                      </div>
                    </div>
                    <Clock className="w-6 h-6" style={{ color: "var(--accent-primary)" }} />
                  </div>
                ) : (
                  <div
                    className="p-4 rounded-xl border text-xs leading-relaxed"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-muted)",
                    }}
                  >
                    Confirm the <strong>Shaykh-e-Fani</strong> ruling above to unlock the Fidyah
                    calculation. If recovery is expected, Qaza make-up fasts are Fard instead.
                  </div>
                )}
              </section>

              {/* Kaffarah Reference Card */}
              <section className="bento-card p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                  <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                    {ui.kaffarahHeading}
                  </h3>
                </div>

                <div
                  className="p-3.5 rounded-xl border space-y-1"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-elevated)",
                  }}
                >
                  <div
                    className="flex items-center justify-between font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span>{ui.brokenOath}</span>
                    <span className="tabular-nums" style={{ color: "var(--accent-primary)" }}>
                      {formatMoney(kaffarahOath10Value, sym)}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                    Feed or clothe <strong>10 Masakin</strong> (10 × Fitrah equivalent). Only if
                    financially unable, fast <strong>3 consecutive days</strong>.
                  </p>
                </div>

                <div
                  className="p-3.5 rounded-xl border space-y-1"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-elevated)",
                  }}
                >
                  <div
                    className="flex items-center justify-between font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span>{ui.brokenFast}</span>
                    <span className="tabular-nums" style={{ color: "var(--accent-gold)" }}>
                      {formatMoney(kaffarahFast60Value, sym)}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                    Primary obligation is <strong>60 consecutive fasts</strong> (+ 1 Qaza). Feeding{" "}
                    <strong>60 Masakin</strong> (60 × Fitrah) is valid ONLY if permanently unable to
                    fast 60 consecutive days; consult a Sunni Mufti for specific rulings.
                  </p>
                </div>
              </section>
            </aside>
          </motion.div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: USHR & MASARIF GUIDE                                      */}
        {/* ================================================================ */}
        {activeTab === "ushr" && (
          <motion.div
            key="tab-ushr"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column: Hanafi Ushr Agricultural Tithe Calculator */}
            <section className="lg:col-span-5 bento-card p-5 sm:p-6 space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <Sprout className="w-4 h-4" style={{ color: "var(--accent-primary)" }} />
                  <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                    {ui.ushrHeading}
                  </h2>
                </div>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  <em>&ldquo;Give its due on the day of its harvest&rdquo;</em> (Surah Al-An&apos;am
                  6:141). Under Imam Abu Hanifa&apos;s ruling, Ushr has{" "}
                  <strong>no Nisab minimum</strong> and <strong>no 1-year Hawl wait</strong> — it is
                  due on every harvest of Ushri land.
                </p>
              </div>

              {/* Value vs Quantity Input Mode */}
              <div
                className="grid grid-cols-2 p-1 rounded-xl border gap-1 text-xs"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-elevated)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setUshrInputMode("value")}
                  className="py-2 rounded-lg font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      ushrInputMode === "value" ? "var(--accent-primary)" : "transparent",
                    color: ushrInputMode === "value" ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  {ui.byMarketValue} ({sym})
                </button>
                <button
                  type="button"
                  onClick={() => setUshrInputMode("quantity")}
                  className="py-2 rounded-lg font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      ushrInputMode === "quantity" ? "var(--accent-primary)" : "transparent",
                    color: ushrInputMode === "quantity" ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  {ui.byHarvestWeight}
                </button>
              </div>

              {ushrInputMode === "value" ? (
                <div className="space-y-1.5 text-xs">
                  <label
                    htmlFor="ushr-value-input"
                    className="block font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {ui.byMarketValue} ({sym})
                  </label>
                  <input
                    id="ushr-value-input"
                    type="number"
                    min={0}
                    step="any"
                    value={ushrHarvestValue}
                    onChange={(e) =>
                      setUshrHarvestValue(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border font-bold tabular-nums outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <label
                      className="block font-semibold"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {ui.byHarvestWeight}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={ushrHarvestKg}
                      onChange={(e) =>
                        setUshrHarvestKg(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border font-bold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      className="block font-semibold"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {ui.amountLabel} ({sym}/kg)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={ushrPricePerKg}
                      onChange={(e) =>
                        setUshrPricePerKg(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border font-bold tabular-nums outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Irrigation Method Toggle (10%, 7.5% Mixed, 5%) */}
              <div className="space-y-2">
                <div
                  className="text-xs font-bold flex items-center gap-1.5"
                  style={{ color: "var(--text-primary)" }}
                >
                  <Droplets className="w-3.5 h-3.5" style={{ color: "var(--accent-primary)" }} />
                  <span>{ui.irrigationSource}</span>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setUshrIrrigation("natural_10")}
                    className="w-full p-3.5 rounded-xl border text-start cursor-pointer transition-all"
                    style={{
                      borderColor:
                        ushrIrrigation === "natural_10"
                          ? "var(--accent-primary)"
                          : "var(--border-hairline)",
                      backgroundColor:
                        ushrIrrigation === "natural_10"
                          ? "var(--accent-soft)"
                          : "var(--bg-elevated)",
                    }}
                  >
                    <div
                      className="flex items-center justify-between text-xs font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span>{ui.rainNatural}</span>
                      <span style={{ color: "var(--accent-primary)" }}>10% (1/10)</span>
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      Watered predominantly by rainfall, natural streams, or unpaid floodwater.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUshrIrrigation("mixed_7_5")}
                    className="w-full p-3.5 rounded-xl border text-start cursor-pointer transition-all"
                    style={{
                      borderColor:
                        ushrIrrigation === "mixed_7_5"
                          ? "var(--accent-primary)"
                          : "var(--border-hairline)",
                      backgroundColor:
                        ushrIrrigation === "mixed_7_5"
                          ? "var(--accent-soft)"
                          : "var(--bg-elevated)",
                    }}
                  >
                    <div
                      className="flex items-center justify-between text-xs font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span>Mixed Rain &amp; Artificial Irrigation (Equal)</span>
                      <span style={{ color: "var(--accent-secondary)" }}>7.5% (3/40)</span>
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      Watered roughly half by natural rain/rivers and half by paid pumps or tube-wells.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUshrIrrigation("irrigated_5")}
                    className="w-full p-3.5 rounded-xl border text-start cursor-pointer transition-all"
                    style={{
                      borderColor:
                        ushrIrrigation === "irrigated_5"
                          ? "var(--accent-primary)"
                          : "var(--border-hairline)",
                      backgroundColor:
                        ushrIrrigation === "irrigated_5"
                          ? "var(--accent-soft)"
                          : "var(--bg-elevated)",
                    }}
                  >
                    <div
                      className="flex items-center justify-between text-xs font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span>{ui.paidIrrigation}</span>
                      <span style={{ color: "var(--accent-gold)" }}>5% (1/20)</span>
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      Watered predominantly via diesel/electric pumps, water tankers, or paid canal
                      tariffs.
                    </p>
                  </button>
                </div>
              </div>

              {/* Ushr Output Card */}
              <div className="quran-gradient-card p-5 space-y-2">
                <div className="text-xs font-semibold text-white/85">
                  {ui.ushrHeading} ({ushrCalc.ratePct}%)
                </div>
                <div className="text-3xl font-extrabold tabular-nums text-white">
                  {formatMoney(ushrCalc.dueValue, sym)}
                </div>
                {ushrCalc.dueKg !== null && (
                  <div className="text-xs font-semibold text-white/90 tabular-nums">
                    {ushrCalc.dueKg.toFixed(2)} kg
                  </div>
                )}
                <div className="text-[11px] text-white/80 pt-1">
                  Note: Cultivation costs (seed, fertilizer, labor) are not deducted before
                  computing the {ushrCalc.ratePct}% gross rate in Hanafi Fiqh.
                </div>
              </div>
            </section>

            {/* Right Column: Interactive Hanafi Masarif & Tamlik Checker */}
            <section className="lg:col-span-7 bento-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4" style={{ color: "var(--accent-gold)" }} />
                    <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                      {ui.masarifHeading}
                    </h2>
                  </div>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                    Verify who CAN and CANNOT receive Zakat, Fitrah, Fidyah &amp; Ushr before
                    transferring ownership.
                  </p>
                </div>
              </div>

              {/* Search & Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="search"
                    aria-label={tp(lang, "Search")}
                    value={masarifSearch}
                    onChange={(e) => setMasarifSearch(e.target.value)}
                    placeholder={`${tp(lang, "Search")}…`}
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl border text-xs outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: ui.allRules },
                      { id: "eligible", label: ui.canReceive },
                      { id: "ineligible", label: ui.cannotReceive },
                      { id: "special", label: ui.sadatTamlik },
                    ] as { id: MasarifFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMasarifFilter(f.id)}
                      className="px-3 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-colors"
                      style={{
                        borderColor:
                          masarifFilter === f.id
                            ? "var(--accent-primary)"
                            : "var(--border-hairline)",
                        backgroundColor:
                          masarifFilter === f.id ? "var(--accent-soft)" : "var(--bg-elevated)",
                        color:
                          masarifFilter === f.id ? "var(--accent-primary)" : "var(--text-secondary)",
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Masarif Cards Grid */}
              <div className="grid grid-cols-1 gap-3">
                {filteredMasarif.length === 0 ? (
                  <div
                    className="p-6 rounded-xl border text-center text-xs"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-muted)",
                    }}
                  >
                    No Masarif rulings matched &ldquo;{masarifSearch}&rdquo;. Try searching
                    &ldquo;Sadat&rdquo;, &ldquo;sibling&rdquo;, &ldquo;spouse&rdquo;, or
                    &ldquo;masjid&rdquo;.
                  </div>
                ) : (
                  filteredMasarif.map((rule) => {
                    const StatusIcon =
                      rule.status === "eligible"
                        ? CheckCircle2
                        : rule.status === "ineligible"
                        ? XCircle
                        : Sparkles;
                    const badgeClass =
                      rule.status === "eligible"
                        ? "badge-emerald"
                        : rule.status === "ineligible"
                        ? "badge-crimson"
                        : "badge-gold";

                    return (
                      <div
                        key={rule.id}
                        className="p-4 rounded-xl border space-y-2 transition-colors"
                        style={{
                          borderColor:
                            rule.id === "sadat-honor"
                              ? "var(--accent-gold)"
                              : "var(--border-hairline)",
                          backgroundColor:
                            rule.id === "sadat-honor" ? "var(--gold-soft)" : "var(--bg-elevated)",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3
                              className="text-sm font-bold"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {rule.title}
                            </h3>
                            <span
                              className="font-arabic text-sm"
                              style={{ color: "var(--accent-gold)" }}
                            >
                              {rule.arabicTerm}
                            </span>
                          </div>
                          <span className={`badge-pill ${badgeClass}`}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            <span>{rule.badgeText}</span>
                          </span>
                        </div>

                        <p
                          className="text-xs font-medium leading-relaxed"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {rule.summary}
                        </p>
                        <p
                          className="text-[11px] leading-relaxed"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {rule.fiqhDetail}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Suspense Wrapper Export (Next.js 16 / React 19 Compliant)                  */
/* -------------------------------------------------------------------------- */

function ZakatStudioSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div
        className="h-44 rounded-2xl border"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}
      />
      <div
        className="h-14 rounded-2xl border"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className="lg:col-span-7 h-96 rounded-2xl border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}
        />
        <div
          className="lg:col-span-5 h-96 rounded-2xl border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}
        />
      </div>
    </div>
  );
}

export default function ZakatPage() {
  return (
    <Suspense fallback={<ZakatStudioSkeleton />}>
      <ZakatStudioInner />
    </Suspense>
  );
}
