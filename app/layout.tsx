import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { userInfo } from "@/config/conf";
import InstallPWA from "@/components/pwa/InstallPWA";
import Navbar from "@/components/navbar/navbar";
import Image from "next/image";
import MatrixBackground from "@/components/ui/MatrixBackground/MatrixBackground";
import { SpeedInsights } from "@vercel/speed-insights/next";

const vazirmatn = localFont({
  src: "../public/fonts/vazirmatn/Vazirmatn-Regular.ttf",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "400",
  preload: false,
});

const kenia = localFont({
  src: "../public/fonts/kenia/Kenia-Regular.ttf",
  variable: "--font-kenia",
  display: "swap",
  weight: "400",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: userInfo.tab_title,
    template: userInfo.business_name,
  },
  description: userInfo.description,
  keywords: `${userInfo.keywords}`,
  applicationName: `${userInfo.tab_title}`,
  appleWebApp: {
    capable: true,
    title: `${userInfo.tab_title}`,
    statusBarStyle: "default",
  },
  authors: [
    {
      name: "mr_ROBOT",
    },
  ],

  creator: "mr_ROBOT",

  robots: {
    index: true,
    follow: true,
  },

  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: `${userInfo.tab_title}`,
    url: process.env.NEXT_PUBLIC_SITE_URL,
    title: `${userInfo.tab_title}`,
    description: `${userInfo.description}`,
  },

  twitter: {
    card: "summary_large_image",
    title: `${userInfo.tab_title}`,
    description: `${userInfo.description}`,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // themeColor: "#ffffff",
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fa"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={`${vazirmatn.variable} ${kenia.variable} antialiased`}
    >
      <body className="flex w-full h-screen flex-col select-none">
        <InstallPWA />
        
        <main className="flex h-dvh w-full flex-col overflow-hidden relative">
          <MatrixBackground className="absolute top-0 left-0 -z-40 brightness-75" />
          <Image
            src={userInfo.logoImg}
            alt="logo image"
            height={220}
            width={220}
            sizes="(max-width: 130px) 30vw, (max-width:50px) 30vw, 20vw"
            loading="eager"
            className=" rounded-full fixed top-10 left-1/2 -translate-x-1/2"
          />
          <section
            className="mt-30 min-h-0 min-w-0 flex-1
            overflow-x-hidden overflow-y-auto
            overscroll-y-contain scroll-smooth"
          >
            {children}
            <SpeedInsights />
          </section>
          <Navbar />
        </main>
      </body>
    </html>
  );
}
