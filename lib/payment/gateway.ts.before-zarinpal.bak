import "server-only";

import { BitPayGateway } from "@/lib/payment/providers/bitpay";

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
  readonly code: string;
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

export function getPaymentGateway(): PaymentGateway {
  const provider = process.env.PAYMENT_GATEWAY?.trim().toLowerCase();

  if (!provider || provider === "disabled") {
    throw new PaymentGatewayUnavailableError();
  }

  if (provider === "bitpay") {
    return new BitPayGateway();
  }

  if (provider === "zarinpal") {
    throw new PaymentGatewayUnavailableError(
      "زرین‌پال هنوز فعال و پیکربندی نشده است؛ در حال حاضر از بیت‌پی استفاده کنید.",
    );
  }

  throw new PaymentGatewayUnavailableError(
    `درگاه پرداخت با نام ${provider} پشتیبانی نمی‌شود.`,
  );
}
