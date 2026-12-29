import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { userInfo } from "@/config/conf";
import InstallPWA from "@/components/pwa/InstallPWA";
import Navbar from "@/components/navbar/navbar";
import Image from "next/image";
import MatrixBackground from "@/components/ui/MatrixBackground/MatrixBackground";
import JsonLd from "@/components/JsonLd";
import { Analytics } from "@vercel/analytics/next";
import InternetStatus from "@/components/system/InternetStatus";
import BatteryWarning from "@/components/system/BatteryWarning";
import { GoogleAnalytics } from "@next/third-parties/google";
import { GoogleTagManager } from "@next/third-parties/google";
// import VpnProxyMonitor from "@/components/system/VpnProxyMonitor";
import TorobAttributionCapture from "@/components/torob/TorobAttributionCapture";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://mrrobot-bcard.vercel.app/";

const vazirmatn = localFont({
  src: "../public/fonts/vazirmatn/Vazirmatn-Regular.ttf",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "400",
  preload: false,
});

export const kenia = localFont({
  src: "../public/fonts/kenia/Kenia-Regular.ttf",
  variable: "--font-kenia",
  display: "swap",
  weight: "400",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: userInfo.tab_title,
    template: "%s | MR_ROBOT",
  },
  description: userInfo.description,
  keywords: `${userInfo.keywords}`,
  applicationName: process.env.NEXT_PUBLIC_APP_NAME,
  appleWebApp: {
    capable: true,
    title: `${userInfo.tab_title}`,
    statusBarStyle: "default",
  },
  authors: [
    {
      name: "mr_ROBOT",
      url: siteUrl,
    },
  ],

  creator: "mr_ROBOT",
  publisher: "MR_ROBOT",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/",
    siteName: "MR_ROBOT",
    title: "MR_ROBOT | فراتر از دنیای تکنولوژی",
    description:
      "طراحی و توسعه وب، ساخت کارت ویزیت دیجیتال، طراحی لوگو، فروش تجهیزات دیجیتال و خدمات تخصصی تعمیرات.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "MR_ROBOT - Digital & Technology Solutions",
      },
    ],
  },

  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },

  twitter: {
    card: "summary_large_image",
    title: "MR_ROBOT | Digital & Technology Solutions",
    description:
      "طراحی وب، برنامه‌نویسی، فروش تجهیزات دیجیتال و خدمات تعمیرات.",
    images: ["/og-image.jpg"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  category: "technology",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f172a" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
    const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
    const gtmAllId = process.env.NEXT_PUBLIC_GTM_ALL_ID;

  return (
    <html
      lang="fa"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={`${vazirmatn.variable} ${kenia.variable} antialiased`}
    >
      {gtmId && <GoogleTagManager gtmId={gtmId} />}
      {gtmAllId && <GoogleTagManager gtmId={gtmAllId} />}
      <body className="flex w-full min-h-screen h-screen max-h-screen flex-col select-none">
        <InstallPWA />
        <Analytics />
        <JsonLd siteUrl={siteUrl} />
	<TorobAttributionCapture />
        <main className="flex max-h-screen h-screen w-full flex-col overflow-hidden relative">
          <MatrixBackground className="absolute top-0 left-0 -z-40 brightness-75" />
          <Image
            src={userInfo.logoImg}
            alt="logo image"
            height={220}
            width={220}
            sizes="(max-width: 130px) 30vw, (max-width:50px) 30vw, 20vw"
            loading="eager"
            className=" rounded-full fixed top-10 left-1/2 -translate-x-1/2 z-50"
          />
          <section
            className="mt-30 min-h-0 min-w-0 flex-1
            overflow-x-hidden overflow-y-auto
            overscroll-y-contain scroll-smooth"
          >
            {children}
            {gaId && <GoogleAnalytics gaId={gaId} />}
          </section>
          <Navbar />
        </main>
        <InternetStatus />
        <BatteryWarning />

        {/* <VpnProxyMonitor /> */}
      </body>
    </html>
  );
}
