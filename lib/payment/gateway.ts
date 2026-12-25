import "server-only";

import { BitPayGateway } from "@/lib/payment/providers/bitpay";
import { ZarinPalGateway } from "@/lib/payment/providers/zarinpal";
import { DigipayGateway } from "./providers/digipay";

export type PaymentGatewayCode = "bitpay" | "zarinpal" | "digipay";

export interface PaymentGatewayOption {
  code: PaymentGatewayCode;
  title: string;
  description: string;
}

export interface GatewayProductItem {
  productCode: string;
  title: string;
  count: number;
  productType: number;
}

export interface CreateGatewayPaymentInput {
  paymentId: string;
  orderId: string;
  factorId: string;
  amountRial: number;
  callbackUrl: string;
  description: string;
  customerName?: string;
  customerEmail?: string | null;
  customerPhone?: string;
  items?: GatewayProductItem[];
}

export interface CreateGatewayPaymentResult {
  authority: string;
  paymentUrl: string;
}

export interface GatewayCallbackResult {
  authority: string;
  transactionId?: string;
  succeeded: boolean;
  failed?: boolean;
  amountRial?: number;
  purchaseType?: number;
  isCredit?: boolean;
  creditProvider?: string;
  repaymentOption?: number;
  rrn?: string;
}

export interface VerifyGatewayPaymentInput {
  authority: string;
  transactionId?: string;
  factorId?: string;
  amountRial: number;
  orderId: string;
  purchaseType?: number;
}

export interface VerifyGatewayPaymentResult {
  success: boolean;
  referenceId?: string;
}

export interface DeliverGatewayPaymentInput {
  trackingCode: string;
  purchaseType: number;
  invoiceNumber: string;
  products: string[];
  deliveryDate?: number;
}

export interface PaymentGateway {
  readonly code: PaymentGatewayCode;

  createPayment(
    input: CreateGatewayPaymentInput,
  ): Promise<CreateGatewayPaymentResult>;

  parseCallback(request: Request): Promise<GatewayCallbackResult>;

  verifyPayment(
    input: VerifyGatewayPaymentInput,
  ): Promise<VerifyGatewayPaymentResult>;

  deliverPurchase?(
    input: DeliverGatewayPaymentInput,
  ): Promise<void>;
}

export class PaymentGatewayUnavailableError extends Error {
  constructor(message = "درگاه پرداخت هنوز پیکربندی نشده است.") {
    super(message);
    this.name = "PaymentGatewayUnavailableError";
  }
}

export function isPaymentGatewayCode(
  value: unknown,
): value is PaymentGatewayCode {
  return (
    value === "bitpay" ||
    value === "zarinpal" ||
    value === "digipay"
  );
}

export function getAvailablePaymentGateways(): PaymentGatewayOption[] {
  const methods: PaymentGatewayOption[] = [];

  if (process.env.ZARINPAL_MERCHANT_ID?.trim()) {
    methods.push({
      code: "zarinpal",
      title: "زرین‌پال",
      description: "پرداخت آنلاین از طریق درگاه زرین‌پال",
    });
  }

  if (process.env.BITPAY_API_KEY?.trim()) {
    methods.push({
      code: "bitpay",
      title: "بیت‌پی",
      description: "پرداخت آنلاین از طریق درگاه بیت‌پی",
    });
  }

  const digipayConfigured = [
    "DIGIPAY_BASE_URL",
    "DIGIPAY_CLIENT_ID",
    "DIGIPAY_CLIENT_SECRET",
    "DIGIPAY_USERNAME",
    "DIGIPAY_PASSWORD",
  ].every((key) => process.env[key]?.trim());

  if (digipayConfigured) {
    methods.push({
      code: "digipay",
      title: "دیجی‌پی",
      description: "پرداخت اعتباری و اقساطی با دیجی‌پی",
    });
  }

  return methods;
}

export function getPaymentGateway(
  code: PaymentGatewayCode,
): PaymentGateway {
  switch (code) {
    case "bitpay":
      return new BitPayGateway();

    case "zarinpal":
      return new ZarinPalGateway();

    case "digipay":
      return new DigipayGateway();

    default:
      throw new PaymentGatewayUnavailableError(
        "درگاه پرداخت پشتیبانی نمی‌شود.",
      );
  }
}