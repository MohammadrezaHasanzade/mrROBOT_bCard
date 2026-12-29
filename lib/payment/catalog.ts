import "server-only";

export interface PaymentCatalogProduct {
  title: string;
  priceRial: number;
  enabled: boolean;
  shippingRequired: boolean;
}

// قیمت‌ها باید فقط در سرور و بر اساس قیمت نهایی فروش تنظیم شوند.
// تا زمان ثبت قیمت واقعی، هیچ‌کدام از پلن‌ها قابل خرید نیستند.
export const PAYMENT_CATALOG: Record<string, PaymentCatalogProduct> = {
  "bcard-base": {
    title: "کارت بیزینس دیجیتال - پایه",
    priceRial: 59_000_000,
    enabled: true,
    shippingRequired: false,
  },
  "bcard-special": {
    title: "کارت بیزینس دیجیتال - ویژه",
    priceRial: 109_000_000,
    enabled: true,
    shippingRequired: false,
  },
  "bcard-pro": {
    title: "کارت بیزینس دیجیتال - حرفه‌ای",
    priceRial: 149_000_000,
    enabled: true,
    shippingRequired: false,
  },
  "logo-design": {
    title: "طراحی اختصاصی لوگو تجاری",
    priceRial: 29_000_000,
    enabled: true,
    shippingRequired: false,
  },
  "ecommerce-website": {
    title: "طراحی وب‌سایت فروشگاهی",
    priceRial: 150_000_000,
    enabled: true,
    shippingRequired: false,
  },

  "lead-agent": {
    title: "ایجنت هوش مصنوعی جذب مشتری",
    priceRial: 159_000_000,
    enabled: true,
    shippingRequired: false,
  },

  "desk-stand": {
    title: "استند رومیزی QR Code و NFC",
    priceRial: 39_000_000,
    enabled: true,
    shippingRequired: true,
  },

  "wall-stand": {
    title: "استند دیواری QR Code و NFC",
    priceRial: 39_000_000,
    enabled: true,
    shippingRequired: true,
  },

  "nfc-keytag":{
    title: "تگ جا سویچی NFC",
    priceRial: 900_000,
    enabled: false,
    shippingRequired: true,
  }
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

export function isShippingRequiredProduct(productId: string) {
  return PAYMENT_CATALOG[productId]?.shippingRequired === true;
}
