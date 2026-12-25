import "server-only";

export interface PaymentCatalogProduct {
  title: string;
  priceRial: number;
  enabled: boolean;
}

// قیمت‌ها باید فقط در سرور و بر اساس قیمت نهایی فروش تنظیم شوند.
// تا زمان ثبت قیمت واقعی، هیچ‌کدام از پلن‌ها قابل خرید نیستند.
export const PAYMENT_CATALOG: Record<string, PaymentCatalogProduct> = {
  "bcard-base": {
    title: "کارت بیزینس دیجیتال - پایه",
    priceRial: 59_000_000,
    enabled: true,
  },
  "bcard-special": {
    title: "کارت بیزینس دیجیتال - ویژه",
    priceRial: 109_000_000,
    enabled: true,
  },
  "bcard-pro": {
    title: "کارت بیزینس دیجیتال - حرفه‌ای",
    priceRial: 149_000_000,
    enabled: true,
  },
  "logo-design": {
    title: "طراحی اختصاصی لوگو تجاری",
    priceRial: 29_000_000,
    enabled: true,
  },
  "ecommerce-website": {
    title: "طراحی وب‌سایت فروشگاهی",
    priceRial: 150_000_000,
    enabled: true,
  },

  "lead-agent": {
    title: "ایجنت هوش مصنوعی جذب مشتری",
    priceRial: 159_000_000,
    enabled: true,
  },

  "desk-stand": {
    title: "استند رومیزی QR Code و NFC",
    priceRial: 39_000_000,
    enabled: true,
  },

  "wall-stand": {
    title: "استند دیواری QR Code و NFC",
    priceRial: 39_000_000,
    enabled: true,
  },
};

export function getPurchasableProduct(productId: string) {
  const product = PAYMENT_CATALOG[productId];

  if (
    !product ||
    !product.enabled ||
    !Number.isSafeInteger(product.priceRial) ||
    product.priceRial <= 0
  ) {
    return null;
  }

  return product;
}
