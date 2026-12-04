import type { Metadata, Viewport } from "next";
import {
  Inter,
  Poppins,
  Amiri,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Gulzar,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import { assetUrl } from "@/lib/assets";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-arabic",
  display: "swap",
});

const gulzar = Gulzar({
  subsets: ["arabic"],
  weight: ["400"],
  variable: "--font-gulzar",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Auliya Calendar & Sunni Companion",
  description:
    "Complete 604-page Quran Mushaf with Kanzul Iman translation, Hanafi prayer times, Qibla compass, Tasbih counter, Auliya Allah Urs calendar, and Sunni Fiqh companion.",
  manifest: assetUrl("/manifest.json"),
  applicationName: "Auliya Calendar",
  appleWebApp: { capable: true, title: "Auliya Calendar", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#040C23",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Pre-hydration script eliminates dark/light theme & RTL/LTR flash before React mounts. */
const PRE_HYDRATION_THEME_SCRIPT = `(function(){try{var raw=localStorage.getItem('auliya_companion_state_v2');if(!raw)return;var s=JSON.parse(raw);var light={ 'alabaster-lavender':1,'parchment-noor':1,'ottoman-ivory':1,'light':1 };var t=typeof s.theme==='string'?s.theme:'indigo-night';if(t==='light')t='alabaster-lavender';if(t==='dark')t='indigo-night';var h=document.documentElement;h.setAttribute('data-theme',t);if(light[t]){h.classList.remove('dark');}else{h.classList.add('dark');}var rtl={ur:1,ar:1,fa:1};if(typeof s.lang==='string'){h.setAttribute('dir',rtl[s.lang]?'rtl':'ltr');h.setAttribute('lang',s.lang==='ro_ur'?'ur-Latn':s.lang);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      data-theme="indigo-night"
      className={`dark ${poppins.variable} ${inter.variable} ${amiri.variable} ${notoArabic.variable} ${gulzar.variable} ${devanagari.variable} ${bengali.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
