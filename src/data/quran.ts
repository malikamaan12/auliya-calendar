export interface QuranAyah {
  id: string;
  surahNum: number;
  surahName: string;
  surahArabic: string;
  ayahNum: number;
  arabicIndoPak: string;
  arabicUthmani: string;
  transliteration: string;
  kanzulImanUrdu: string;
  kanzulImanEnglish: string;
  kanzulImanRomanUrdu: string;
  kanzulImanHindi: string;
  khazainUlIrfanNote: string;
  hanafiSajda: boolean;
  shafiiOnlySajdaNote?: string;
  audioUrl: string;
  sha256: string;
}

export const QURAN_AYAHS: QuranAyah[] = [
  {
    id: "1:1",
    surahNum: 1,
    surahName: "Al-Fatihah",
    surahArabic: "الفاتحة",
    ayahNum: 1,
    arabicIndoPak: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ",
    arabicUthmani: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    transliteration: "Bismillāhir-Raḥmānir-Raḥīm",
    kanzulImanUrdu: "اللہ کے نام سے شروع جو بہت مہربان رحمت والا",
    kanzulImanEnglish: "Allah — beginning with the name of — the Most Gracious, the Most Merciful.",
    kanzulImanRomanUrdu: "Allah ke naam se shuru jo bahut meharban rehmat wala.",
    kanzulImanHindi: "अल्लाह के नाम से शुरू जो बहुत मेहरबान रहमत वाला।",
    khazainUlIrfanNote: "Khazain-ul-Irfan: Every blessed act begins with Allah's Greatest Name (Ism-e-Zat) and attributes of all-encompassing Mercy.",
    hanafiSajda: false,
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001001.mp3",
    sha256: "b9fa76d606130840d3b8a151278725d0dd87a2170ac019701c6fe0cbec383917",
  },
  {
    id: "1:2",
    surahNum: 1,
    surahName: "Al-Fatihah",
    surahArabic: "الفاتحة",
    ayahNum: 2,
    arabicIndoPak: "اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ",
    arabicUthmani: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ",
    transliteration: "Al-ḥamdu lillāhi Rabbil-‘ālamīn",
    kanzulImanUrdu: "سب خوبیاں اللہ کو جو مالک سارے جہان والوں کا",
    kanzulImanEnglish: "All praise is due to Allah, the Lord of the entire creation.",
    kanzulImanRomanUrdu: "Sab khoobiyan Allah ko jo Malik saare jahan walon ka.",
    kanzulImanHindi: "सब ख़ूबियाँ अल्लाह को जो मालिक सारे जहान वालों का।",
    khazainUlIrfanNote: "Khazain-ul-Irfan: All true praise belongs exclusively to Allah, Sustainer of all worlds—physical and spiritual.",
    hanafiSajda: false,
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001002.mp3",
    sha256: "e40269da3acbb6992788126ca68a684cbd8b26805802a2be72e4d803b219a9d1",
  },
  {
    id: "18:28",
    surahNum: 18,
    surahName: "Al-Kahf (Friday Sunnah)",
    surahArabic: "الكهف",
    ayahNum: 28,
    arabicIndoPak: "وَاصْبِرْ نَفْسَكَ مَعَ الَّذِيْنَ يَدْعُوْنَ رَبَّهُمْ بِالْغَدٰوةِ وَالْعَشِيِّ يُرِيْدُوْنَ وَجْهَهٗ وَلَا تَعْدُ عَيْنٰكَ عَنْهُمْ ۚ تُرِيْدُ زِيْنَةَ الْحَيٰوةِ الدُّنْيَا ۚ وَلَا تُطِعْ مَنْ اَغْفَلْنَا قَلْبَهٗ عَنْ ذِكْرِنَا وَاتَّبَعَ هَوٰىهُ وَكَانَ اَمْرُهٗ فُرُطًا",
    arabicUthmani: "وَٱصْبِرْ نَفْسَكَ مَعَ ٱلَّذِينَ يَدْعُونَ رَبَّهُم بِٱلْغَدَوٰةِ وَٱلْعَشِىِّ يُرِيدُونَ وَجْهَهُۥ ۖ وَلَا تَعْدُ عَيْنَاكَ عَنْهُمْ تُرِيدُ زِينَةَ ٱلْحَيَوٰةِ ٱلدُّنْيَا ۖ وَلَا تُطِعْ مَنْ أَغْفَلْنَا قَلْبَهُۥ عَن ذِكْرِنَا وَٱتَّبَعَ هَوَىٰهُ وَكَانَ أَمْرُهُۥ فُرُطًۭا",
    transliteration: "Waṣbir nafsaka ma‘allaḏīna yad‘ūna Rabbahum bil-ġadāti wal-‘ašiyyi yurīdūna wajhahū wa lā ta‘du ‘aynāka ‘anhum turīdu zīnatal-ḥayātid-dunyā wa lā tuṭi‘ man aġfalnā qalbahū ‘an ḏikrinā wattaba‘a hawāhu wa kāna amruhū furuṭā",
    kanzulImanUrdu: "اور اپنی جان ان سے مانوس رکھو جو صبح و شام اپنے رب کو پکارتے ہیں اس کی رضا چاہتے ہیں اور تمہاری آنکھیں انہیں چھوڑ کر اور پر نہ پڑیں کیا تم دنیا کی زندگانی کا سنگھار چاہو گے، اور اس کا کہا نہ مانو جس کا دل ہم نے اپنی یاد سے غافل کردیا اور وہ اپنی خواہش کے پیچھے چلا اور اس کا کام حد سے گزر گیا",
    kanzulImanEnglish: "And restrain yourself along with those who pray to their Lord morning and evening, seeking His pleasure; and may not your sight fall on anything besides them; would you desire the adornment of the life of this world? And do not follow him whose heart We have made neglectful of Our remembrance – the one who has followed his own desires and his matter has crossed the limits.",
    kanzulImanRomanUrdu: "Aur apni jaan un se manoos rakho jo subah o shaam apne Rab ko pukarte hain Us ki raza chahte hain aur tumhari aankhein unhein chhod kar aur par na padein, kya tum duniya ki zindagani ka singhaar chahoge, aur us ka kaha na mano jis ka dil Hum ne apni yaad se ghafil kar diya aur woh apni khwahish ke peeche chala aur us ka kaam hadd se guzar gaya.",
    kanzulImanHindi: "और अपनी जान उनसे मानूस रखो जो सुबह व शाम अपने रब को पुकारते हैं उसकी रज़ा चाहते हैं और तुम्हारी आँखें उन्हें छोड़कर और पर न पड़ें, क्या तुम दुनिया की ज़िंदगानी का सिंगार चाहोगे, और उसका कहा न मानो जिसका दिल हमने अपनी याद से ग़ाफ़िल कर दिया और वह अपनी ख़्वाहिश के पीछे चला और उसका काम हद से गुज़र गया।",
    khazainUlIrfanNote: "Khazain-ul-Irfan: Direct Quranic proof for keeping the company of the pious (Suhbat-e-Salihin & Auliya Allah) and avoiding the heedless.",
    hanafiSajda: false,
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/018028.mp3",
    sha256: "e868558e8dcd5656c324d344f12dd34fb9325775d90dfa9f1624cd869b3a37d2",
  },
  {
    id: "67:1",
    surahNum: 67,
    surahName: "Al-Mulk (Nightly Sunnah)",
    surahArabic: "الملك",
    ayahNum: 1,
    arabicIndoPak: "تَبٰرَكَ الَّذِيْ بِيَدِهِ الْمُلْكُ وَهُوَ عَلٰى كُلِّ شَيْءٍ قَدِيْرٌ",
    arabicUthmani: "تَبَـٰرَكَ ٱلَّذِى بِيَدِهِ ٱلْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ",
    transliteration: "Tabārakallaḏī biyadihil-mulku wa Huwa ‘alā kulli šay’in Qadīr",
    kanzulImanUrdu: "بڑی برکت والا ہے وہ جس کے دستِ قدرت میں ساری بادشاہی ہے اور وہ ہر چیز پر قادر ہے",
    kanzulImanEnglish: "Most Blessed is He in Whose control is the entire Sovereignty, and He is Able to do all things.",
    kanzulImanRomanUrdu: "Badi barkat wala hai Woh jis ke dast-e-qudrat mein saari badshahi hai aur Woh har cheez par Qadir hai.",
    kanzulImanHindi: "बड़ी बरकत वाला है वह जिसके दस्त-ए-क़ुदरत में सारी बादशाही है और वह हर चीज़ पर क़ादिर है।",
    khazainUlIrfanNote: "Khazain-ul-Irfan: Reciting Surah Al-Mulk nightly protects from the punishment of the grave (Tirmidhi).",
    hanafiSajda: false,
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/067001.mp3",
    sha256: "c885edcb2603153c5c9b48f53fce15c957741116ece8bf36deda897d0e9456f5",
  },
  {
    id: "84:21",
    surahNum: 84,
    surahName: "Al-Inshiqaq",
    surahArabic: "الانشقاق",
    ayahNum: 21,
    arabicIndoPak: "وَاِذَا قُرِئَ عَلَيْهِمُ الْقُرْاٰنُ لَا يَسْجُدُوْنَ ۩",
    arabicUthmani: "وَإِذَا قُرِئَ عَلَيْهِمُ ٱلْقُرْءَانُ لَا يَسْجُدُونَ ۩",
    transliteration: "Wa iḏā quri’a ‘alayhimul-Qur’ānu lā yasjudūn",
    kanzulImanUrdu: "اور جب ان کے سامنے قرآن پڑھا جائے سجدہ نہیں کرتے",
    kanzulImanEnglish: "And when the Quran is recited to them, they do not fall in prostration.",
    kanzulImanRomanUrdu: "Aur jab un ke samne Quran padha jaye sajda nahi karte.",
    kanzulImanHindi: "और जब उनके सामने क़ुरआन पढ़ा जाए सजदा नहीं करते।",
    khazainUlIrfanNote: "Hanafi Fiqh (Bahar-e-Shariat): Sajda-e-Tilawat is Wajib here (#13 of the 14 Hanafi Sajdas).",
    hanafiSajda: true,
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/084021.mp3",
    sha256: "3ec66641c0f6cb0471ef79bd1d9584b65c29f75529276cd4a7494a0cebc3f804",
  },
  {
    id: "96:19",
    surahNum: 96,
    surahName: "Al-Alaq",
    surahArabic: "العلق",
    ayahNum: 19,
    arabicIndoPak: "كَلَّا لَا تُطِعْهُ وَاسْجُدْ وَاقْتَرِبْ ۩",
    arabicUthmani: "كَلَّا لَا تُطِعْهُ وَٱسْجُدْ وَٱقْتَرِب ۩",
    transliteration: "Kallā lā tuṭi‘hu wasjud waqtarib",
    kanzulImanUrdu: "ہرگز اس کا کہا نہ مانو اور سجدہ کرو اور ہم سے قریب ہو",
    kanzulImanEnglish: "Never obey him; and prostrate yourself, and come close to Us!",
    kanzulImanRomanUrdu: "Hargiz us ka kaha na mano aur sajda karo aur Hum se qareeb ho.",
    kanzulImanHindi: "हरगिज़ उसका कहा न मानो और सजदा करो और हमसे क़रीब हो।",
    khazainUlIrfanNote: "Hanafi Fiqh: The 14th and final Wajib Sajda-e-Tilawat in the Holy Quran.",
    hanafiSajda: true,
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/096019.mp3",
    sha256: "c4425d19e4f63b65aaede256c8bde67a13e5f7c43e07d4c3c2daebd6741a468b",
  },
  {
    id: "22:77",
    surahNum: 22,
    surahName: "Al-Hajj",
    surahArabic: "الحج",
    ayahNum: 77,
    arabicIndoPak: "يٰٓاَيُّهَا الَّذِيْنَ اٰمَنُوا ارْكَعُوْا وَاسْجُدُوْا وَاعْبُدُوْا رَبَّكُمْ وَافْعَلُوا الْخَيْرَ لَعَلَّكُمْ تُفْلِحُوْنَ",
    arabicUthmani: "يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱرْكَعُوا۟ وَٱسْجُدُوا۟ وَٱعْبُدُوا۟ رَبَّكُمْ وَٱفْعَلُوا۟ ٱلْخَيْرَ لَعَلَّكُمْ تُفْلِحُونَ",
    transliteration: "Yā ayyuhallaḏīna āmanurka‘ū wasjudū wa‘budū Rabbakum waf‘alul-khayra la‘allakum tufliḥūn",
    kanzulImanUrdu: "اے ایمان والو! رکوع اور سجدہ کرو اور اپنے رب کی بندگی کرو اور بھلے کام کرو اس امید پر کہ تمہیں چھٹکارا ہو",
    kanzulImanEnglish: "O People who Believe, bow and prostrate yourselves, and worship your Lord, and do good deeds in the hope of attaining salvation.",
    kanzulImanRomanUrdu: "Aye Iman walo! Ruku aur sajda karo aur apne Rab ki bandagi karo aur bhale kaam karo is umeed par ke tumhein chhutkara ho.",
    kanzulImanHindi: "ऐ ईमान वालो! रुकू और सजदा करो और अपने रब की बंदगी करो और भले काम करो इस उम्मीद पर कि तुम्हें छुटकारा हो।",
    khazainUlIrfanNote: "Note: In Hanafi Madhhab, the 2nd Sajda of Surah Al-Hajj (22:77) is NOT a Sajda-e-Tilawat (only 22:18 is Wajib). Some Shafi'i Mushafs mark 22:77.",
    hanafiSajda: false,
    shafiiOnlySajdaNote: "Excluded from the 14 Hanafi Sajdas (Shafi'i-only marker; Hanafi Sajda in Al-Hajj is at 22:18).",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/022077.mp3",
    sha256: "750e51ba6aa4e680e679dc3ce40c756f5e2af6c7ec91532ab1bd4e2adc6f1013",
  },
];

export const HANAFI_14_SAJDAS = [
  "7:206 (Al-A'raf)",
  "13:15 (Ar-Ra'd)",
  "16:50 (An-Nahl)",
  "17:109 (Al-Isra)",
  "19:58 (Maryam)",
  "22:18 (Al-Hajj — 1st only)",
  "25:60 (Al-Furqan)",
  "27:26 (An-Naml)",
  "32:15 (As-Sajdah)",
  "38:24 (Sad)",
  "41:38 (Fussilat)",
  "53:62 (An-Najm)",
  "84:21 (Al-Inshiqaq)",
  "96:19 (Al-Alaq)",
];

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: "Meccan" | "Medinan";
  startPage: number;
  juz: number;
}

export interface JuzMeta {
  juz: number;
  arabicTitle: string;
  startPage: number;
  surahNum: number;
  ayahNum: number;
  surahName: string;
}

export interface HanafiSajdaItem {
  ref: string;
  surahNum: number;
  ayahNum: number;
  page: number;
  label: string;
}

export const HANAFI_SAJDA_ITEMS: HanafiSajdaItem[] = [
  { ref: "7:206", surahNum: 7, ayahNum: 206, page: 176, label: "7:206 (Al-A'raf)" },
  { ref: "13:15", surahNum: 13, ayahNum: 15, page: 251, label: "13:15 (Ar-Ra'd)" },
  { ref: "16:50", surahNum: 16, ayahNum: 50, page: 272, label: "16:50 (An-Nahl)" },
  { ref: "17:109", surahNum: 17, ayahNum: 109, page: 293, label: "17:109 (Al-Isra)" },
  { ref: "19:58", surahNum: 19, ayahNum: 58, page: 309, label: "19:58 (Maryam)" },
  { ref: "22:18", surahNum: 22, ayahNum: 18, page: 334, label: "22:18 (Al-Hajj — 1st only)" },
  { ref: "25:60", surahNum: 25, ayahNum: 60, page: 365, label: "25:60 (Al-Furqan)" },
  { ref: "27:26", surahNum: 27, ayahNum: 26, page: 379, label: "27:26 (An-Naml)" },
  { ref: "32:15", surahNum: 32, ayahNum: 15, page: 416, label: "32:15 (As-Sajdah)" },
  { ref: "38:24", surahNum: 38, ayahNum: 24, page: 454, label: "38:24 (Sad)" },
  { ref: "41:38", surahNum: 41, ayahNum: 38, page: 480, label: "41:38 (Fussilat)" },
  { ref: "53:62", surahNum: 53, ayahNum: 62, page: 528, label: "53:62 (An-Najm)" },
  { ref: "84:21", surahNum: 84, ayahNum: 21, page: 589, label: "84:21 (Al-Inshiqaq)" },
  { ref: "96:19", surahNum: 96, ayahNum: 19, page: 597, label: "96:19 (Al-Alaq)" },
];

export const HANAFI_SAJDA_REFS = new Set(HANAFI_SAJDA_ITEMS.map((s) => s.ref));

export interface QuranReciter {
  id: string;
  name: string;
  style: string;
}

export const QURAN_RECITERS: QuranReciter[] = [
  { id: "Alafasy_128kbps", name: "Mishary Rashid Alafasy", style: "Murattal" },
  { id: "Husary_128kbps", name: "Mahmoud Khalil Al-Husary", style: "Murattal" },
  { id: "Abdurrahmaan_As-Sudais_192kbps", name: "Abdurrahman As-Sudais", style: "Haramain" },
  { id: "Minshawy_Murattal_128kbps", name: "Muhammad Siddiq Al-Minshawi", style: "Murattal" },
];

export function getEveryAyahUrl(
  surahNum: number,
  ayahNum: number,
  reciterId = "Alafasy_128kbps"
): string {
  const safeReciter = QURAN_RECITERS.some((r) => r.id === reciterId)
    ? reciterId
    : "Alafasy_128kbps";
  const s = String(surahNum).padStart(3, "0");
  const a = String(ayahNum).padStart(3, "0");
  return `https://everyayah.com/data/${safeReciter}/${s}${a}.mp3`;
}

export function toArabicIndicDigits(num: number): string {
  const digits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return String(num)
    .split("")
    .map((c) => digits[Number(c)] ?? c)
    .join("");
}

export const JUZ_LIST: JuzMeta[] = [
  {
    "juz": 1,
    "arabicTitle": "الم",
    "startPage": 1,
    "surahNum": 1,
    "ayahNum": 1,
    "surahName": "Al-Faatiha"
  },
  {
    "juz": 2,
    "arabicTitle": "سيقول",
    "startPage": 22,
    "surahNum": 2,
    "ayahNum": 142,
    "surahName": "Al-Baqara"
  },
  {
    "juz": 3,
    "arabicTitle": "تلك الرسل",
    "startPage": 42,
    "surahNum": 2,
    "ayahNum": 253,
    "surahName": "Al-Baqara"
  },
  {
    "juz": 4,
    "arabicTitle": "لن تنالوا",
    "startPage": 62,
    "surahNum": 3,
    "ayahNum": 93,
    "surahName": "Aal-i-Imraan"
  },
  {
    "juz": 5,
    "arabicTitle": "والمحصنات",
    "startPage": 82,
    "surahNum": 4,
    "ayahNum": 24,
    "surahName": "An-Nisaa"
  },
  {
    "juz": 6,
    "arabicTitle": "لا يحب الله",
    "startPage": 102,
    "surahNum": 4,
    "ayahNum": 148,
    "surahName": "An-Nisaa"
  },
  {
    "juz": 7,
    "arabicTitle": "وإذا سمعوا",
    "startPage": 121,
    "surahNum": 5,
    "ayahNum": 82,
    "surahName": "Al-Maaida"
  },
  {
    "juz": 8,
    "arabicTitle": "ولو أننا",
    "startPage": 142,
    "surahNum": 6,
    "ayahNum": 111,
    "surahName": "Al-An'aam"
  },
  {
    "juz": 9,
    "arabicTitle": "قال الملأ",
    "startPage": 162,
    "surahNum": 7,
    "ayahNum": 88,
    "surahName": "Al-A'raaf"
  },
  {
    "juz": 10,
    "arabicTitle": "واعلموا",
    "startPage": 182,
    "surahNum": 8,
    "ayahNum": 41,
    "surahName": "Al-Anfaal"
  },
  {
    "juz": 11,
    "arabicTitle": "يعتذرون",
    "startPage": 201,
    "surahNum": 9,
    "ayahNum": 93,
    "surahName": "At-Tawba"
  },
  {
    "juz": 12,
    "arabicTitle": "وما من دابة",
    "startPage": 222,
    "surahNum": 11,
    "ayahNum": 6,
    "surahName": "Hud"
  },
  {
    "juz": 13,
    "arabicTitle": "وما أبرئ",
    "startPage": 242,
    "surahNum": 12,
    "ayahNum": 53,
    "surahName": "Yusuf"
  },
  {
    "juz": 14,
    "arabicTitle": "ربما",
    "startPage": 262,
    "surahNum": 15,
    "ayahNum": 1,
    "surahName": "Al-Hijr"
  },
  {
    "juz": 15,
    "arabicTitle": "سبحان الذي",
    "startPage": 282,
    "surahNum": 17,
    "ayahNum": 1,
    "surahName": "Al-Israa"
  },
  {
    "juz": 16,
    "arabicTitle": "قال ألم",
    "startPage": 302,
    "surahNum": 18,
    "ayahNum": 75,
    "surahName": "Al-Kahf"
  },
  {
    "juz": 17,
    "arabicTitle": "اقترب للناس",
    "startPage": 322,
    "surahNum": 21,
    "ayahNum": 1,
    "surahName": "Al-Anbiyaa"
  },
  {
    "juz": 18,
    "arabicTitle": "قد أفلح",
    "startPage": 342,
    "surahNum": 23,
    "ayahNum": 1,
    "surahName": "Al-Muminoon"
  },
  {
    "juz": 19,
    "arabicTitle": "وقال الذين",
    "startPage": 362,
    "surahNum": 25,
    "ayahNum": 21,
    "surahName": "Al-Furqaan"
  },
  {
    "juz": 20,
    "arabicTitle": "أمن خلق",
    "startPage": 382,
    "surahNum": 27,
    "ayahNum": 56,
    "surahName": "An-Naml"
  },
  {
    "juz": 21,
    "arabicTitle": "اتل ما أوحي",
    "startPage": 402,
    "surahNum": 29,
    "ayahNum": 46,
    "surahName": "Al-Ankaboot"
  },
  {
    "juz": 22,
    "arabicTitle": "ومن يقنت",
    "startPage": 422,
    "surahNum": 33,
    "ayahNum": 31,
    "surahName": "Al-Ahzaab"
  },
  {
    "juz": 23,
    "arabicTitle": "ومالي",
    "startPage": 442,
    "surahNum": 36,
    "ayahNum": 28,
    "surahName": "Yaseen"
  },
  {
    "juz": 24,
    "arabicTitle": "فمن أظلم",
    "startPage": 462,
    "surahNum": 39,
    "ayahNum": 32,
    "surahName": "Az-Zumar"
  },
  {
    "juz": 25,
    "arabicTitle": "إليه يرد",
    "startPage": 482,
    "surahNum": 41,
    "ayahNum": 47,
    "surahName": "Fussilat"
  },
  {
    "juz": 26,
    "arabicTitle": "حم",
    "startPage": 502,
    "surahNum": 46,
    "ayahNum": 1,
    "surahName": "Al-Ahqaf"
  },
  {
    "juz": 27,
    "arabicTitle": "قال فما خطبكم",
    "startPage": 522,
    "surahNum": 51,
    "ayahNum": 31,
    "surahName": "Adh-Dhaariyat"
  },
  {
    "juz": 28,
    "arabicTitle": "قد سمع الله",
    "startPage": 542,
    "surahNum": 58,
    "ayahNum": 1,
    "surahName": "Al-Mujaadila"
  },
  {
    "juz": 29,
    "arabicTitle": "تبارك الذي",
    "startPage": 562,
    "surahNum": 67,
    "ayahNum": 1,
    "surahName": "Al-Mulk"
  },
  {
    "juz": 30,
    "arabicTitle": "عم يتساءلون",
    "startPage": 582,
    "surahNum": 78,
    "ayahNum": 1,
    "surahName": "An-Naba"
  }
];

export const SURAH_LIST: SurahMeta[] = [
  {
    "number": 1,
    "name": "سُورَةُ ٱلْفَاتِحَةِ",
    "englishName": "Al-Faatiha",
    "englishNameTranslation": "The Opening",
    "numberOfAyahs": 7,
    "revelationType": "Meccan",
    "startPage": 1,
    "juz": 1
  },
  {
    "number": 2,
    "name": "سُورَةُ البَقَرَةِ",
    "englishName": "Al-Baqara",
    "englishNameTranslation": "The Cow",
    "numberOfAyahs": 286,
    "revelationType": "Medinan",
    "startPage": 2,
    "juz": 1
  },
  {
    "number": 3,
    "name": "سُورَةُ آلِ عِمۡرَانَ",
    "englishName": "Aal-i-Imraan",
    "englishNameTranslation": "The Family of Imraan",
    "numberOfAyahs": 200,
    "revelationType": "Medinan",
    "startPage": 50,
    "juz": 3
  },
  {
    "number": 4,
    "name": "سُورَةُ النِّسَاءِ",
    "englishName": "An-Nisaa",
    "englishNameTranslation": "The Women",
    "numberOfAyahs": 176,
    "revelationType": "Medinan",
    "startPage": 77,
    "juz": 4
  },
  {
    "number": 5,
    "name": "سُورَةُ المَائـِدَةِ",
    "englishName": "Al-Maaida",
    "englishNameTranslation": "The Table",
    "numberOfAyahs": 120,
    "revelationType": "Medinan",
    "startPage": 106,
    "juz": 6
  },
  {
    "number": 6,
    "name": "سُورَةُ الأَنۡعَامِ",
    "englishName": "Al-An'aam",
    "englishNameTranslation": "The Cattle",
    "numberOfAyahs": 165,
    "revelationType": "Meccan",
    "startPage": 128,
    "juz": 7
  },
  {
    "number": 7,
    "name": "سُورَةُ الأَعۡرَافِ",
    "englishName": "Al-A'raaf",
    "englishNameTranslation": "The Heights",
    "numberOfAyahs": 206,
    "revelationType": "Meccan",
    "startPage": 151,
    "juz": 8
  },
  {
    "number": 8,
    "name": "سُورَةُ الأَنفَالِ",
    "englishName": "Al-Anfaal",
    "englishNameTranslation": "The Spoils of War",
    "numberOfAyahs": 75,
    "revelationType": "Medinan",
    "startPage": 177,
    "juz": 9
  },
  {
    "number": 9,
    "name": "سُورَةُ التَّوۡبَةِ",
    "englishName": "At-Tawba",
    "englishNameTranslation": "The Repentance",
    "numberOfAyahs": 129,
    "revelationType": "Medinan",
    "startPage": 187,
    "juz": 10
  },
  {
    "number": 10,
    "name": "سُورَةُ يُونُسَ",
    "englishName": "Yunus",
    "englishNameTranslation": "Jonas",
    "numberOfAyahs": 109,
    "revelationType": "Meccan",
    "startPage": 208,
    "juz": 11
  },
  {
    "number": 11,
    "name": "سُورَةُ هُودٍ",
    "englishName": "Hud",
    "englishNameTranslation": "Hud",
    "numberOfAyahs": 123,
    "revelationType": "Meccan",
    "startPage": 221,
    "juz": 11
  },
  {
    "number": 12,
    "name": "سُورَةُ يُوسُفَ",
    "englishName": "Yusuf",
    "englishNameTranslation": "Joseph",
    "numberOfAyahs": 111,
    "revelationType": "Meccan",
    "startPage": 235,
    "juz": 12
  },
  {
    "number": 13,
    "name": "سُورَةُ الرَّعۡدِ",
    "englishName": "Ar-Ra'd",
    "englishNameTranslation": "The Thunder",
    "numberOfAyahs": 43,
    "revelationType": "Medinan",
    "startPage": 249,
    "juz": 13
  },
  {
    "number": 14,
    "name": "سُورَةُ إِبۡرَاهِيمَ",
    "englishName": "Ibrahim",
    "englishNameTranslation": "Abraham",
    "numberOfAyahs": 52,
    "revelationType": "Meccan",
    "startPage": 255,
    "juz": 13
  },
  {
    "number": 15,
    "name": "سُورَةُ الحِجۡرِ",
    "englishName": "Al-Hijr",
    "englishNameTranslation": "The Rock",
    "numberOfAyahs": 99,
    "revelationType": "Meccan",
    "startPage": 262,
    "juz": 14
  },
  {
    "number": 16,
    "name": "سُورَةُ النَّحۡلِ",
    "englishName": "An-Nahl",
    "englishNameTranslation": "The Bee",
    "numberOfAyahs": 128,
    "revelationType": "Meccan",
    "startPage": 267,
    "juz": 14
  },
  {
    "number": 17,
    "name": "سُورَةُ الإِسۡرَاءِ",
    "englishName": "Al-Israa",
    "englishNameTranslation": "The Night Journey",
    "numberOfAyahs": 111,
    "revelationType": "Meccan",
    "startPage": 282,
    "juz": 15
  },
  {
    "number": 18,
    "name": "سُورَةُ الكَهۡفِ",
    "englishName": "Al-Kahf",
    "englishNameTranslation": "The Cave",
    "numberOfAyahs": 110,
    "revelationType": "Meccan",
    "startPage": 293,
    "juz": 15
  },
  {
    "number": 19,
    "name": "سُورَةُ مَرۡيَمَ",
    "englishName": "Maryam",
    "englishNameTranslation": "Mary",
    "numberOfAyahs": 98,
    "revelationType": "Meccan",
    "startPage": 305,
    "juz": 16
  },
  {
    "number": 20,
    "name": "سُورَةُ طه",
    "englishName": "Taa-Haa",
    "englishNameTranslation": "Taa-Haa",
    "numberOfAyahs": 135,
    "revelationType": "Meccan",
    "startPage": 312,
    "juz": 16
  },
  {
    "number": 21,
    "name": "سُورَةُ الأَنبِيَاءِ",
    "englishName": "Al-Anbiyaa",
    "englishNameTranslation": "The Prophets",
    "numberOfAyahs": 112,
    "revelationType": "Meccan",
    "startPage": 322,
    "juz": 17
  },
  {
    "number": 22,
    "name": "سُورَةُ الحَجِّ",
    "englishName": "Al-Hajj",
    "englishNameTranslation": "The Pilgrimage",
    "numberOfAyahs": 78,
    "revelationType": "Medinan",
    "startPage": 332,
    "juz": 17
  },
  {
    "number": 23,
    "name": "سُورَةُ المُؤۡمِنُونَ",
    "englishName": "Al-Muminoon",
    "englishNameTranslation": "The Believers",
    "numberOfAyahs": 118,
    "revelationType": "Meccan",
    "startPage": 342,
    "juz": 18
  },
  {
    "number": 24,
    "name": "سُورَةُ النُّورِ",
    "englishName": "An-Noor",
    "englishNameTranslation": "The Light",
    "numberOfAyahs": 64,
    "revelationType": "Medinan",
    "startPage": 350,
    "juz": 18
  },
  {
    "number": 25,
    "name": "سُورَةُ الفُرۡقَانِ",
    "englishName": "Al-Furqaan",
    "englishNameTranslation": "The Criterion",
    "numberOfAyahs": 77,
    "revelationType": "Meccan",
    "startPage": 359,
    "juz": 18
  },
  {
    "number": 26,
    "name": "سُورَةُ الشُّعَرَاءِ",
    "englishName": "Ash-Shu'araa",
    "englishNameTranslation": "The Poets",
    "numberOfAyahs": 227,
    "revelationType": "Meccan",
    "startPage": 367,
    "juz": 19
  },
  {
    "number": 27,
    "name": "سُورَةُ النَّمۡلِ",
    "englishName": "An-Naml",
    "englishNameTranslation": "The Ant",
    "numberOfAyahs": 93,
    "revelationType": "Meccan",
    "startPage": 377,
    "juz": 19
  },
  {
    "number": 28,
    "name": "سُورَةُ القَصَصِ",
    "englishName": "Al-Qasas",
    "englishNameTranslation": "The Stories",
    "numberOfAyahs": 88,
    "revelationType": "Meccan",
    "startPage": 385,
    "juz": 20
  },
  {
    "number": 29,
    "name": "سُورَةُ العَنكَبُوتِ",
    "englishName": "Al-Ankaboot",
    "englishNameTranslation": "The Spider",
    "numberOfAyahs": 69,
    "revelationType": "Meccan",
    "startPage": 396,
    "juz": 20
  },
  {
    "number": 30,
    "name": "سُورَةُ الرُّومِ",
    "englishName": "Ar-Room",
    "englishNameTranslation": "The Romans",
    "numberOfAyahs": 60,
    "revelationType": "Meccan",
    "startPage": 404,
    "juz": 21
  },
  {
    "number": 31,
    "name": "سُورَةُ لُقۡمَانَ",
    "englishName": "Luqman",
    "englishNameTranslation": "Luqman",
    "numberOfAyahs": 34,
    "revelationType": "Meccan",
    "startPage": 411,
    "juz": 21
  },
  {
    "number": 32,
    "name": "سُورَةُ السَّجۡدَةِ",
    "englishName": "As-Sajda",
    "englishNameTranslation": "The Prostration",
    "numberOfAyahs": 30,
    "revelationType": "Meccan",
    "startPage": 415,
    "juz": 21
  },
  {
    "number": 33,
    "name": "سُورَةُ الأَحۡزَابِ",
    "englishName": "Al-Ahzaab",
    "englishNameTranslation": "The Clans",
    "numberOfAyahs": 73,
    "revelationType": "Medinan",
    "startPage": 418,
    "juz": 21
  },
  {
    "number": 34,
    "name": "سُورَةُ سَبَإٍ",
    "englishName": "Saba",
    "englishNameTranslation": "Sheba",
    "numberOfAyahs": 54,
    "revelationType": "Meccan",
    "startPage": 428,
    "juz": 22
  },
  {
    "number": 35,
    "name": "سُورَةُ فَاطِرٍ",
    "englishName": "Faatir",
    "englishNameTranslation": "The Originator",
    "numberOfAyahs": 45,
    "revelationType": "Meccan",
    "startPage": 434,
    "juz": 22
  },
  {
    "number": 36,
    "name": "سُورَةُ يسٓ",
    "englishName": "Yaseen",
    "englishNameTranslation": "Yaseen",
    "numberOfAyahs": 83,
    "revelationType": "Meccan",
    "startPage": 440,
    "juz": 22
  },
  {
    "number": 37,
    "name": "سُورَةُ الصَّافَّاتِ",
    "englishName": "As-Saaffaat",
    "englishNameTranslation": "Those drawn up in Ranks",
    "numberOfAyahs": 182,
    "revelationType": "Meccan",
    "startPage": 446,
    "juz": 23
  },
  {
    "number": 38,
    "name": "سُورَةُ صٓ",
    "englishName": "Saad",
    "englishNameTranslation": "The letter Saad",
    "numberOfAyahs": 88,
    "revelationType": "Meccan",
    "startPage": 453,
    "juz": 23
  },
  {
    "number": 39,
    "name": "سُورَةُ الزُّمَرِ",
    "englishName": "Az-Zumar",
    "englishNameTranslation": "The Groups",
    "numberOfAyahs": 75,
    "revelationType": "Meccan",
    "startPage": 458,
    "juz": 23
  },
  {
    "number": 40,
    "name": "سُورَةُ غَافِرٍ",
    "englishName": "Ghafir",
    "englishNameTranslation": "The Forgiver",
    "numberOfAyahs": 85,
    "revelationType": "Meccan",
    "startPage": 467,
    "juz": 24
  },
  {
    "number": 41,
    "name": "سُورَةُ فُصِّلَتۡ",
    "englishName": "Fussilat",
    "englishNameTranslation": "Explained in detail",
    "numberOfAyahs": 54,
    "revelationType": "Meccan",
    "startPage": 477,
    "juz": 24
  },
  {
    "number": 42,
    "name": "سُورَةُ الشُّورَىٰ",
    "englishName": "Ash-Shura",
    "englishNameTranslation": "Consultation",
    "numberOfAyahs": 53,
    "revelationType": "Meccan",
    "startPage": 483,
    "juz": 25
  },
  {
    "number": 43,
    "name": "سُورَةُ الزُّخۡرُفِ",
    "englishName": "Az-Zukhruf",
    "englishNameTranslation": "Ornaments of gold",
    "numberOfAyahs": 89,
    "revelationType": "Meccan",
    "startPage": 489,
    "juz": 25
  },
  {
    "number": 44,
    "name": "سُورَةُ الدُّخَانِ",
    "englishName": "Ad-Dukhaan",
    "englishNameTranslation": "The Smoke",
    "numberOfAyahs": 59,
    "revelationType": "Meccan",
    "startPage": 496,
    "juz": 25
  },
  {
    "number": 45,
    "name": "سُورَةُ الجَاثِيَةِ",
    "englishName": "Al-Jaathiya",
    "englishNameTranslation": "Crouching",
    "numberOfAyahs": 37,
    "revelationType": "Meccan",
    "startPage": 499,
    "juz": 25
  },
  {
    "number": 46,
    "name": "سُورَةُ الأَحۡقَافِ",
    "englishName": "Al-Ahqaf",
    "englishNameTranslation": "The Dunes",
    "numberOfAyahs": 35,
    "revelationType": "Meccan",
    "startPage": 502,
    "juz": 26
  },
  {
    "number": 47,
    "name": "سُورَةُ مُحَمَّدٍ",
    "englishName": "Muhammad",
    "englishNameTranslation": "Muhammad",
    "numberOfAyahs": 38,
    "revelationType": "Medinan",
    "startPage": 507,
    "juz": 26
  },
  {
    "number": 48,
    "name": "سُورَةُ الفَتۡحِ",
    "englishName": "Al-Fath",
    "englishNameTranslation": "The Victory",
    "numberOfAyahs": 29,
    "revelationType": "Medinan",
    "startPage": 511,
    "juz": 26
  },
  {
    "number": 49,
    "name": "سُورَةُ الحُجُرَاتِ",
    "englishName": "Al-Hujuraat",
    "englishNameTranslation": "The Inner Apartments",
    "numberOfAyahs": 18,
    "revelationType": "Medinan",
    "startPage": 515,
    "juz": 26
  },
  {
    "number": 50,
    "name": "سُورَةُ قٓ",
    "englishName": "Qaaf",
    "englishNameTranslation": "The letter Qaaf",
    "numberOfAyahs": 45,
    "revelationType": "Meccan",
    "startPage": 518,
    "juz": 26
  },
  {
    "number": 51,
    "name": "سُورَةُ الذَّارِيَاتِ",
    "englishName": "Adh-Dhaariyat",
    "englishNameTranslation": "The Winnowing Winds",
    "numberOfAyahs": 60,
    "revelationType": "Meccan",
    "startPage": 520,
    "juz": 26
  },
  {
    "number": 52,
    "name": "سُورَةُ الطُّورِ",
    "englishName": "At-Tur",
    "englishNameTranslation": "The Mount",
    "numberOfAyahs": 49,
    "revelationType": "Meccan",
    "startPage": 523,
    "juz": 27
  },
  {
    "number": 53,
    "name": "سُورَةُ النَّجۡمِ",
    "englishName": "An-Najm",
    "englishNameTranslation": "The Star",
    "numberOfAyahs": 62,
    "revelationType": "Meccan",
    "startPage": 526,
    "juz": 27
  },
  {
    "number": 54,
    "name": "سُورَةُ القَمَرِ",
    "englishName": "Al-Qamar",
    "englishNameTranslation": "The Moon",
    "numberOfAyahs": 55,
    "revelationType": "Meccan",
    "startPage": 528,
    "juz": 27
  },
  {
    "number": 55,
    "name": "سُورَةُ الرَّحۡمَٰن",
    "englishName": "Ar-Rahmaan",
    "englishNameTranslation": "The Beneficent",
    "numberOfAyahs": 78,
    "revelationType": "Medinan",
    "startPage": 531,
    "juz": 27
  },
  {
    "number": 56,
    "name": "سُورَةُ الوَاقِعَةِ",
    "englishName": "Al-Waaqia",
    "englishNameTranslation": "The Inevitable",
    "numberOfAyahs": 96,
    "revelationType": "Meccan",
    "startPage": 534,
    "juz": 27
  },
  {
    "number": 57,
    "name": "سُورَةُ الحَدِيدِ",
    "englishName": "Al-Hadid",
    "englishNameTranslation": "The Iron",
    "numberOfAyahs": 29,
    "revelationType": "Medinan",
    "startPage": 537,
    "juz": 27
  },
  {
    "number": 58,
    "name": "سُورَةُ المُجَادلَةِ",
    "englishName": "Al-Mujaadila",
    "englishNameTranslation": "The Pleading Woman",
    "numberOfAyahs": 22,
    "revelationType": "Medinan",
    "startPage": 542,
    "juz": 28
  },
  {
    "number": 59,
    "name": "سُورَةُ الحَشۡرِ",
    "englishName": "Al-Hashr",
    "englishNameTranslation": "The Exile",
    "numberOfAyahs": 24,
    "revelationType": "Medinan",
    "startPage": 545,
    "juz": 28
  },
  {
    "number": 60,
    "name": "سُورَةُ المُمۡتَحنَةِ",
    "englishName": "Al-Mumtahana",
    "englishNameTranslation": "She that is to be examined",
    "numberOfAyahs": 13,
    "revelationType": "Medinan",
    "startPage": 549,
    "juz": 28
  },
  {
    "number": 61,
    "name": "سُورَةُ الصَّفِّ",
    "englishName": "As-Saff",
    "englishNameTranslation": "The Ranks",
    "numberOfAyahs": 14,
    "revelationType": "Medinan",
    "startPage": 551,
    "juz": 28
  },
  {
    "number": 62,
    "name": "سُورَةُ الجُمُعَةِ",
    "englishName": "Al-Jumu'a",
    "englishNameTranslation": "Friday",
    "numberOfAyahs": 11,
    "revelationType": "Medinan",
    "startPage": 553,
    "juz": 28
  },
  {
    "number": 63,
    "name": "سُورَةُ المُنَافِقُونَ",
    "englishName": "Al-Munaafiqoon",
    "englishNameTranslation": "The Hypocrites",
    "numberOfAyahs": 11,
    "revelationType": "Medinan",
    "startPage": 554,
    "juz": 28
  },
  {
    "number": 64,
    "name": "سُورَةُ التَّغَابُنِ",
    "englishName": "At-Taghaabun",
    "englishNameTranslation": "Mutual Disillusion",
    "numberOfAyahs": 18,
    "revelationType": "Medinan",
    "startPage": 556,
    "juz": 28
  },
  {
    "number": 65,
    "name": "سُورَةُ الطَّلَاقِ",
    "englishName": "At-Talaaq",
    "englishNameTranslation": "Divorce",
    "numberOfAyahs": 12,
    "revelationType": "Medinan",
    "startPage": 558,
    "juz": 28
  },
  {
    "number": 66,
    "name": "سُورَةُ التَّحۡرِيمِ",
    "englishName": "At-Tahrim",
    "englishNameTranslation": "The Prohibition",
    "numberOfAyahs": 12,
    "revelationType": "Medinan",
    "startPage": 560,
    "juz": 28
  },
  {
    "number": 67,
    "name": "سُورَةُ المُلۡكِ",
    "englishName": "Al-Mulk",
    "englishNameTranslation": "The Sovereignty",
    "numberOfAyahs": 30,
    "revelationType": "Meccan",
    "startPage": 562,
    "juz": 29
  },
  {
    "number": 68,
    "name": "سُورَةُ القَلَمِ",
    "englishName": "Al-Qalam",
    "englishNameTranslation": "The Pen",
    "numberOfAyahs": 52,
    "revelationType": "Meccan",
    "startPage": 564,
    "juz": 29
  },
  {
    "number": 69,
    "name": "سُورَةُ الحَاقَّةِ",
    "englishName": "Al-Haaqqa",
    "englishNameTranslation": "The Reality",
    "numberOfAyahs": 52,
    "revelationType": "Meccan",
    "startPage": 566,
    "juz": 29
  },
  {
    "number": 70,
    "name": "سُورَةُ المَعَارِجِ",
    "englishName": "Al-Ma'aarij",
    "englishNameTranslation": "The Ascending Stairways",
    "numberOfAyahs": 44,
    "revelationType": "Meccan",
    "startPage": 568,
    "juz": 29
  },
  {
    "number": 71,
    "name": "سُورَةُ نُوحٍ",
    "englishName": "Nooh",
    "englishNameTranslation": "Noah",
    "numberOfAyahs": 28,
    "revelationType": "Meccan",
    "startPage": 570,
    "juz": 29
  },
  {
    "number": 72,
    "name": "سُورَةُ الجِنِّ",
    "englishName": "Al-Jinn",
    "englishNameTranslation": "The Jinn",
    "numberOfAyahs": 28,
    "revelationType": "Meccan",
    "startPage": 572,
    "juz": 29
  },
  {
    "number": 73,
    "name": "سُورَةُ المُزَّمِّلِ",
    "englishName": "Al-Muzzammil",
    "englishNameTranslation": "The Enshrouded One",
    "numberOfAyahs": 20,
    "revelationType": "Meccan",
    "startPage": 574,
    "juz": 29
  },
  {
    "number": 74,
    "name": "سُورَةُ المُدَّثِّرِ",
    "englishName": "Al-Muddaththir",
    "englishNameTranslation": "The Cloaked One",
    "numberOfAyahs": 56,
    "revelationType": "Meccan",
    "startPage": 575,
    "juz": 29
  },
  {
    "number": 75,
    "name": "سُورَةُ القِيَامَةِ",
    "englishName": "Al-Qiyaama",
    "englishNameTranslation": "The Resurrection",
    "numberOfAyahs": 40,
    "revelationType": "Meccan",
    "startPage": 577,
    "juz": 29
  },
  {
    "number": 76,
    "name": "سُورَةُ الإِنسَانِ",
    "englishName": "Al-Insaan",
    "englishNameTranslation": "Man",
    "numberOfAyahs": 31,
    "revelationType": "Medinan",
    "startPage": 578,
    "juz": 29
  },
  {
    "number": 77,
    "name": "سُورَةُ المُرۡسَلَاتِ",
    "englishName": "Al-Mursalaat",
    "englishNameTranslation": "The Emissaries",
    "numberOfAyahs": 50,
    "revelationType": "Meccan",
    "startPage": 580,
    "juz": 29
  },
  {
    "number": 78,
    "name": "سُورَةُ النَّبَإِ",
    "englishName": "An-Naba",
    "englishNameTranslation": "The Announcement",
    "numberOfAyahs": 40,
    "revelationType": "Meccan",
    "startPage": 582,
    "juz": 30
  },
  {
    "number": 79,
    "name": "سُورَةُ النَّازِعَاتِ",
    "englishName": "An-Naazi'aat",
    "englishNameTranslation": "Those who drag forth",
    "numberOfAyahs": 46,
    "revelationType": "Meccan",
    "startPage": 583,
    "juz": 30
  },
  {
    "number": 80,
    "name": "سُورَةُ عَبَسَ",
    "englishName": "Abasa",
    "englishNameTranslation": "He frowned",
    "numberOfAyahs": 42,
    "revelationType": "Meccan",
    "startPage": 585,
    "juz": 30
  },
  {
    "number": 81,
    "name": "سُورَةُ التَّكۡوِيرِ",
    "englishName": "At-Takwir",
    "englishNameTranslation": "The Overthrowing",
    "numberOfAyahs": 29,
    "revelationType": "Meccan",
    "startPage": 586,
    "juz": 30
  },
  {
    "number": 82,
    "name": "سُورَةُ الانفِطَارِ",
    "englishName": "Al-Infitaar",
    "englishNameTranslation": "The Cleaving",
    "numberOfAyahs": 19,
    "revelationType": "Meccan",
    "startPage": 587,
    "juz": 30
  },
  {
    "number": 83,
    "name": "سُورَةُ المُطَفِّفِينَ",
    "englishName": "Al-Mutaffifin",
    "englishNameTranslation": "Defrauding",
    "numberOfAyahs": 36,
    "revelationType": "Meccan",
    "startPage": 587,
    "juz": 30
  },
  {
    "number": 84,
    "name": "سُورَةُ الانشِقَاقِ",
    "englishName": "Al-Inshiqaaq",
    "englishNameTranslation": "The Splitting Open",
    "numberOfAyahs": 25,
    "revelationType": "Meccan",
    "startPage": 589,
    "juz": 30
  },
  {
    "number": 85,
    "name": "سُورَةُ البُرُوجِ",
    "englishName": "Al-Burooj",
    "englishNameTranslation": "The Constellations",
    "numberOfAyahs": 22,
    "revelationType": "Meccan",
    "startPage": 590,
    "juz": 30
  },
  {
    "number": 86,
    "name": "سُورَةُ الطَّارِقِ",
    "englishName": "At-Taariq",
    "englishNameTranslation": "The Morning Star",
    "numberOfAyahs": 17,
    "revelationType": "Meccan",
    "startPage": 591,
    "juz": 30
  },
  {
    "number": 87,
    "name": "سُورَةُ الأَعۡلَىٰ",
    "englishName": "Al-A'laa",
    "englishNameTranslation": "The Most High",
    "numberOfAyahs": 19,
    "revelationType": "Meccan",
    "startPage": 591,
    "juz": 30
  },
  {
    "number": 88,
    "name": "سُورَةُ الغَاشِيَةِ",
    "englishName": "Al-Ghaashiya",
    "englishNameTranslation": "The Overwhelming",
    "numberOfAyahs": 26,
    "revelationType": "Meccan",
    "startPage": 592,
    "juz": 30
  },
  {
    "number": 89,
    "name": "سُورَةُ الفَجۡرِ",
    "englishName": "Al-Fajr",
    "englishNameTranslation": "The Dawn",
    "numberOfAyahs": 30,
    "revelationType": "Meccan",
    "startPage": 593,
    "juz": 30
  },
  {
    "number": 90,
    "name": "سُورَةُ البَلَدِ",
    "englishName": "Al-Balad",
    "englishNameTranslation": "The City",
    "numberOfAyahs": 20,
    "revelationType": "Meccan",
    "startPage": 594,
    "juz": 30
  },
  {
    "number": 91,
    "name": "سُورَةُ الشَّمۡسِ",
    "englishName": "Ash-Shams",
    "englishNameTranslation": "The Sun",
    "numberOfAyahs": 15,
    "revelationType": "Meccan",
    "startPage": 595,
    "juz": 30
  },
  {
    "number": 92,
    "name": "سُورَةُ اللَّيۡلِ",
    "englishName": "Al-Lail",
    "englishNameTranslation": "The Night",
    "numberOfAyahs": 21,
    "revelationType": "Meccan",
    "startPage": 595,
    "juz": 30
  },
  {
    "number": 93,
    "name": "سُورَةُ الضُّحَىٰ",
    "englishName": "Ad-Dhuhaa",
    "englishNameTranslation": "The Morning Hours",
    "numberOfAyahs": 11,
    "revelationType": "Meccan",
    "startPage": 596,
    "juz": 30
  },
  {
    "number": 94,
    "name": "سُورَةُ الشَّرۡحِ",
    "englishName": "Ash-Sharh",
    "englishNameTranslation": "The Consolation",
    "numberOfAyahs": 8,
    "revelationType": "Meccan",
    "startPage": 596,
    "juz": 30
  },
  {
    "number": 95,
    "name": "سُورَةُ التِّينِ",
    "englishName": "At-Tin",
    "englishNameTranslation": "The Fig",
    "numberOfAyahs": 8,
    "revelationType": "Meccan",
    "startPage": 597,
    "juz": 30
  },
  {
    "number": 96,
    "name": "سُورَةُ العَلَقِ",
    "englishName": "Al-Alaq",
    "englishNameTranslation": "The Clot",
    "numberOfAyahs": 19,
    "revelationType": "Meccan",
    "startPage": 597,
    "juz": 30
  },
  {
    "number": 97,
    "name": "سُورَةُ القَدۡرِ",
    "englishName": "Al-Qadr",
    "englishNameTranslation": "The Power, Fate",
    "numberOfAyahs": 5,
    "revelationType": "Meccan",
    "startPage": 598,
    "juz": 30
  },
  {
    "number": 98,
    "name": "سُورَةُ البَيِّنَةِ",
    "englishName": "Al-Bayyina",
    "englishNameTranslation": "The Evidence",
    "numberOfAyahs": 8,
    "revelationType": "Medinan",
    "startPage": 598,
    "juz": 30
  },
  {
    "number": 99,
    "name": "سُورَةُ الزَّلۡزَلَةِ",
    "englishName": "Az-Zalzala",
    "englishNameTranslation": "The Earthquake",
    "numberOfAyahs": 8,
    "revelationType": "Medinan",
    "startPage": 599,
    "juz": 30
  },
  {
    "number": 100,
    "name": "سُورَةُ العَادِيَاتِ",
    "englishName": "Al-Aadiyaat",
    "englishNameTranslation": "The Chargers",
    "numberOfAyahs": 11,
    "revelationType": "Meccan",
    "startPage": 599,
    "juz": 30
  },
  {
    "number": 101,
    "name": "سُورَةُ القَارِعَةِ",
    "englishName": "Al-Qaari'a",
    "englishNameTranslation": "The Calamity",
    "numberOfAyahs": 11,
    "revelationType": "Meccan",
    "startPage": 600,
    "juz": 30
  },
  {
    "number": 102,
    "name": "سُورَةُ التَّكَاثُرِ",
    "englishName": "At-Takaathur",
    "englishNameTranslation": "Competition",
    "numberOfAyahs": 8,
    "revelationType": "Meccan",
    "startPage": 600,
    "juz": 30
  },
  {
    "number": 103,
    "name": "سُورَةُ العَصۡرِ",
    "englishName": "Al-Asr",
    "englishNameTranslation": "The Declining Day, Epoch",
    "numberOfAyahs": 3,
    "revelationType": "Meccan",
    "startPage": 601,
    "juz": 30
  },
  {
    "number": 104,
    "name": "سُورَةُ الهُمَزَةِ",
    "englishName": "Al-Humaza",
    "englishNameTranslation": "The Traducer",
    "numberOfAyahs": 9,
    "revelationType": "Meccan",
    "startPage": 601,
    "juz": 30
  },
  {
    "number": 105,
    "name": "سُورَةُ الفِيلِ",
    "englishName": "Al-Fil",
    "englishNameTranslation": "The Elephant",
    "numberOfAyahs": 5,
    "revelationType": "Meccan",
    "startPage": 601,
    "juz": 30
  },
  {
    "number": 106,
    "name": "سُورَةُ قُرَيۡشٍ",
    "englishName": "Quraish",
    "englishNameTranslation": "Quraysh",
    "numberOfAyahs": 4,
    "revelationType": "Meccan",
    "startPage": 602,
    "juz": 30
  },
  {
    "number": 107,
    "name": "سُورَةُ المَاعُونِ",
    "englishName": "Al-Maa'un",
    "englishNameTranslation": "Almsgiving",
    "numberOfAyahs": 7,
    "revelationType": "Meccan",
    "startPage": 602,
    "juz": 30
  },
  {
    "number": 108,
    "name": "سُورَةُ الكَوۡثَرِ",
    "englishName": "Al-Kawthar",
    "englishNameTranslation": "Abundance",
    "numberOfAyahs": 3,
    "revelationType": "Meccan",
    "startPage": 602,
    "juz": 30
  },
  {
    "number": 109,
    "name": "سُورَةُ الكَافِرُونَ",
    "englishName": "Al-Kaafiroon",
    "englishNameTranslation": "The Disbelievers",
    "numberOfAyahs": 6,
    "revelationType": "Meccan",
    "startPage": 603,
    "juz": 30
  },
  {
    "number": 110,
    "name": "سُورَةُ النَّصۡرِ",
    "englishName": "An-Nasr",
    "englishNameTranslation": "Divine Support",
    "numberOfAyahs": 3,
    "revelationType": "Medinan",
    "startPage": 603,
    "juz": 30
  },
  {
    "number": 111,
    "name": "سُورَةُ المَسَدِ",
    "englishName": "Al-Masad",
    "englishNameTranslation": "The Palm Fibre",
    "numberOfAyahs": 5,
    "revelationType": "Meccan",
    "startPage": 603,
    "juz": 30
  },
  {
    "number": 112,
    "name": "سُورَةُ الإِخۡلَاصِ",
    "englishName": "Al-Ikhlaas",
    "englishNameTranslation": "Sincerity",
    "numberOfAyahs": 4,
    "revelationType": "Meccan",
    "startPage": 604,
    "juz": 30
  },
  {
    "number": 113,
    "name": "سُورَةُ الفَلَقِ",
    "englishName": "Al-Falaq",
    "englishNameTranslation": "The Dawn",
    "numberOfAyahs": 5,
    "revelationType": "Meccan",
    "startPage": 604,
    "juz": 30
  },
  {
    "number": 114,
    "name": "سُورَةُ النَّاسِ",
    "englishName": "An-Naas",
    "englishNameTranslation": "Mankind",
    "numberOfAyahs": 6,
    "revelationType": "Meccan",
    "startPage": 604,
    "juz": 30
  }
];
