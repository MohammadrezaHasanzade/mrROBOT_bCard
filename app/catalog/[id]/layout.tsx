import { Metadata } from "next";
import "../../globals.css"
export const metadata: Metadata = {
  title: {
    default: "mrROBOT | محصولات",
    template: "%s",
  },
  description:
    "خرید محصولات مستر ربات مانند کارت ویزیت دیجیتال هوشمند و سفارش طراحی سایت و ایجنت هوش مصنوعی برای اتوماسیون سسازی فعالیت ها و استندهای تبلیغاتی دیواری و رومیزی",
  keywords: [
    "کارت ویزیت هوشمند دیجیتال",
    "کارت ویزیت",
    "کدنویسی",
    "طراحی",
    "سایت",
    "ایجنت",
    "هوش مصنوعی",
    "طراحی سایت",
    "ساخت استند",
    "کیو آر کد",
    "ان اف سی",
    "استند کیو آر کد",
    "qr code",
    "nfc",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ],
  applicationName: process.env.NEXT_PUBLIC_APP_NAME,
  appleWebApp: {
    capable: true,
    title: "mrROBOT | محصولات",
    statusBarStyle: "default",
  },
  authors: [
    {
      name: "mr_ROBOT",
      url: "https://mrrobot-bcard.vercel.app",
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

export default function Layout({ children }: LayoutProps<"/catalog/[id]">) {
  return (
    <main className="flex w-full flex-col overflow-hidden relative">
      <section
        className="mb-14 min-w-0 flex-1 scroll-smooth"
      >
        {children}
      </section>
    </main>
  );
}
