import "server-only";

import { PAYMENT_CATALOG } from "@/lib/payment/catalog";
import {
  isTorobPayConfigured,
  TOROBPAY_MAX_AMOUNT_RIAL,
  TOROBPAY_MIN_AMOUNT_RIAL,
} from "@/lib/payment/torobpay";

export type TorobProduct = {
  page_unique: string;
  page_url: string;
  title: string;
  subtitle?: string;
  current_price: number;
  old_price?: number;
  availability: boolean;
  category_name: string;
  image_links: string[];
  short_desc?: string;
  spec: Record<string, string>;
  guarantee?: string;
  date_added: string;
  date_updated: string;
  installment_providers?: string[];
};

type ProductFeedMetadata = {
  categoryName: string;
  subtitle?: string;
  shortDescription: string;
  imagePaths: string[];
  spec: Record<string, string>;
};

// این تاریخ، تاریخ انتشار اولیه کاتالوگ در فید ترب است؛ در صورت داشتن تاریخ واقعی
// انتشار هر محصول، مقدار همان محصول را در metadata جداگانه ثبت کنید.
const CATALOG_PUBLISHED_AT = "2026-12-30T00:00:00+03:30";

const PRODUCT_METADATA: Record<string, ProductFeedMetadata> = {
  "bcard-base": {
    categoryName: "کارت ویزیت دیجیتال",
    subtitle: "Digital Business Card - Base",
    shortDescription: "کارت ویزیت دیجیتال پایه برای معرفی اطلاعات و راه‌های ارتباطی کسب‌وکار.",
    imagePaths: [
      "/images/gallery/bcard1/bcard-base/base-1.jpg",
      "/images/gallery/bcard1/bcard-base/base-2.jpg",
      "/images/gallery/bcard1/bcard-base/base-3.jpg",
      "/images/gallery/bcard1/bcard-base/base-4.jpg",
    ],
    spec: {
      "نوع محصول": "خدمات دیجیتال",
      "پلن": "پایه",
      "بستر ارائه": "صفحه وب اختصاصی",
    },
  },
  "bcard-special": {
    categoryName: "کارت ویزیت دیجیتال",
    subtitle: "Digital Business Card - Special",
    shortDescription: "کارت ویزیت دیجیتال ویژه برای معرفی و نمایش حرفه‌ای اطلاعات کسب‌وکار.",
    imagePaths: [
      "/images/gallery/bcard1/bcard-spesial/img1.jpg",
      "/images/gallery/bcard1/bcard-spesial/img2.jpg",
      "/images/gallery/bcard1/bcard-spesial/img3.jpg",
    ],
    spec: {
      "نوع محصول": "خدمات دیجیتال",
      "پلن": "ویژه",
      "بستر ارائه": "صفحه وب اختصاصی",
    },
  },
  "bcard-pro": {
    categoryName: "کارت ویزیت دیجیتال",
    subtitle: "Digital Business Card - Pro",
    shortDescription: "کارت ویزیت دیجیتال حرفه‌ای برای معرفی و ارائه اطلاعات کسب‌وکار.",
    imagePaths: [
      "/images/gallery/bcard1/bcard-pro/pro-1.jpg",
      "/images/gallery/bcard1/bcard-pro/pro-2.jpg",
      "/images/gallery/bcard1/bcard-pro/pro-3.jpg",
      "/images/gallery/bcard1/bcard-pro/pro-4.jpg",
      "/images/gallery/bcard1/bcard-pro/pro-5.jpg",
      "/images/gallery/bcard1/bcard-pro/pro-6.jpg",
      "/images/gallery/bcard1/bcard-pro/pro-7.jpg",
    ],
    spec: {
      "نوع محصول": "خدمات دیجیتال",
      "پلن": "حرفه‌ای",
      "بستر ارائه": "صفحه وب اختصاصی",
    },
  },
  "logo-design": {
    categoryName: "طراحی لوگو",
    subtitle: "Custom Logo Design",
    shortDescription: "خدمات طراحی اختصاصی لوگو برای هویت بصری کسب‌وکار.",
    imagePaths: [
      "/images/gallery/logo/logoTemp1.png",
      "/images/gallery/logo/logoTemp2.png",
      "/images/gallery/logo/logoTemp4.png",
      "/images/gallery/logo/logoTemp5.png",
      "/images/gallery/logo/logoTemp8.png",
      "/images/gallery/logo/logoTemp9.png",
      "/images/gallery/logo/logoTemp10.png",
      "/images/gallery/logo/logoTemp11.png",
    ],
    spec: {
      "نوع محصول": "خدمات طراحی",
      "خدمت": "طراحی اختصاصی لوگو",
      "کاربری": "هویت بصری کسب‌وکار",
    },
  },
  "ecommerce-website": {
    categoryName: "طراحی وب‌سایت",
    subtitle: "E-commerce Website Design",
    shortDescription: "خدمات طراحی و توسعه وب‌سایت فروشگاهی اختصاصی.",
    imagePaths: [
      "/images/gallery/website/web1.png",
      "/images/gallery/website/web2.png",
      "/images/gallery/website/web3.png",
    ],
    spec: {
      "نوع محصول": "خدمات نرم‌افزاری",
      "خدمت": "طراحی وب‌سایت فروشگاهی",
      "بستر توسعه": "وب",
    },
  },
  "lead-agent": {
    categoryName: "خدمات هوش مصنوعی",
    subtitle: "AI Lead Generation Agent",
    shortDescription: "خدمات طراحی و راه‌اندازی ایجنت هوش مصنوعی جذب مشتری.",
    imagePaths: [
      "/images/gallery/agent/agent1.png",
      "/images/gallery/agent/agent4.png",
    ],
    spec: {
      "نوع محصول": "خدمات نرم‌افزاری",
      "خدمت": "ایجنت هوش مصنوعی جذب مشتری",
      "فناوری": "هوش مصنوعی",
    },
  },
  "desk-stand": {
    categoryName: "استند و تجهیزات تبلیغاتی",
    subtitle: "Desktop QR and NFC Stand",
    shortDescription: "استند رومیزی دارای QR Code و NFC برای معرفی کسب‌وکار.",
    imagePaths: [
      "/images/gallery/QRStand/stand1.jpg",
      "/images/gallery/QRStand/stand4.jpeg",
      "/images/gallery/QRStand/stand5.png",
    ],
    spec: {
      "نوع محصول": "کالای فیزیکی",
      "مدل": "رومیزی",
      "روش دسترسی": "QR Code و NFC",
    },
  },
  "wall-stand": {
    categoryName: "استند و تجهیزات تبلیغاتی",
    subtitle: "Wall QR and NFC Stand",
    shortDescription: "استند دیواری دارای QR Code و NFC برای معرفی کسب‌وکار.",
    imagePaths: [
      "/images/gallery/QRStand/stand1.jpg",
      "/images/gallery/QRStand/stand3.jpeg",
      "/images/gallery/QRStand/stand6.jpeg",
      "/images/gallery/QRStand/stand7.webp",
      "/images/gallery/QRStand/stand8.webp",
    ],
    spec: {
      "نوع محصول": "کالای فیزیکی",
      "مدل": "دیواری",
      "روش دسترسی": "QR Code و NFC",
    },
  },
};

function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return new URL(configured || "https://mrrobot-bcard.vercel.app");
}

function toAbsoluteUrl(path: string, siteUrl: URL): string {
  return new URL(path, siteUrl).toString();
}

export function getTorobProducts(): TorobProduct[] {
  const siteUrl = getSiteUrl();
  const torobPayEnabled = isTorobPayConfigured();

  return Object.entries(PAYMENT_CATALOG)
    .filter(([productId, product]) => product.enabled && PRODUCT_METADATA[productId])
    .map(([productId, product]) => {
      const metadata = PRODUCT_METADATA[productId];
      const currentPrice = product.priceRial / 10;

      if (!Number.isSafeInteger(currentPrice) || currentPrice <= 0) {
        throw new Error(`Invalid Torob feed price for product: ${productId}`);
      }

      const productUrl = toAbsoluteUrl(
        `/catalog/${encodeURIComponent(productId)}`,
        siteUrl,
      );

      const item: TorobProduct = {
        page_unique: `mrrobot-${productId}`,
        page_url: productUrl,
        title: product.title,
        current_price: currentPrice,
        availability: true,
        category_name: metadata.categoryName,
        image_links: metadata.imagePaths.map((path) => toAbsoluteUrl(path, siteUrl)),
        short_desc: metadata.shortDescription,
        spec: metadata.spec,
        date_added: CATALOG_PUBLISHED_AT,
        date_updated: CATALOG_PUBLISHED_AT,
      };

      if (metadata.subtitle) item.subtitle = metadata.subtitle;

      if (
        torobPayEnabled &&
        product.priceRial >= TOROBPAY_MIN_AMOUNT_RIAL &&
        product.priceRial <= TOROBPAY_MAX_AMOUNT_RIAL
      ) {
        item.installment_providers = ["torobpay"];
      }

      return item;
    });
}
