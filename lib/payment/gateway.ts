import "server-only";

import { BitPayGateway } from "@/lib/payment/providers/bitpay";
import { ZarinPalGateway } from "@/lib/payment/providers/zarinpal";

export type PaymentGatewayCode = "bitpay" | "zarinpal";

export interface PaymentGatewayOption {
  code: PaymentGatewayCode;
  title: string;
  description: string;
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
}

export interface VerifyGatewayPaymentInput {
  authority: string;
  transactionId?: string;
  factorId?: string;
  amountRial: number;
  orderId: string;
}

export interface VerifyGatewayPaymentResult {
  success: boolean;
  referenceId?: string;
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
}

export class PaymentGatewayUnavailableError extends Error {
  constructor(message = "درگاه پرداخت هنوز پیکربندی نشده است.") {
    super(message);
    this.name = "PaymentGatewayUnavailableError";
  }
}

export function isPaymentGatewayCode(value: unknown): value is PaymentGatewayCode {
  return value === "bitpay" || value === "zarinpal";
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

  return methods;
}

export function getPaymentGateway(code: PaymentGatewayCode): PaymentGateway {
  switch (code) {
    case "bitpay":
      return new BitPayGateway();
    case "zarinpal":
      return new ZarinPalGateway();
    default:
      throw new PaymentGatewayUnavailableError("درگاه پرداخت پشتیبانی نمی‌شود.");
  }
}
