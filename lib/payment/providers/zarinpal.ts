import "server-only";

import type {
  CreateGatewayPaymentInput,
  CreateGatewayPaymentResult,
  GatewayCallbackResult,
  PaymentGateway,
  VerifyGatewayPaymentInput,
  VerifyGatewayPaymentResult,
} from "@/lib/payment/gateway";

const API_BASE_URL = "https://api.zarinpal.com/pg/v4/payment";
const REQUEST_URL = `${API_BASE_URL}/request.json`;
const VERIFY_URL = `${API_BASE_URL}/verify.json`;
const PAYMENT_BASE_URL = "https://www.zarinpal.com/pg/StartPay";
const REQUEST_TIMEOUT_MS = 20_000;

interface ZarinPalApiResponse {
  data?: Record<string, unknown>;
  errors?: Record<string, unknown> | unknown[];
}

function getMerchantId(): string {
  const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();

  if (!merchantId) {
    throw new Error("ZARINPAL_MERCHANT_ID is not configured.");
  }

  return merchantId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidAuthority(value: string): boolean {
  return /^[A-Za-z0-9]{16,64}$/.test(value);
}

function toSafeInteger(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

async function postJson(
  url: string,
  payload: Record<string, unknown>,
): Promise<ZarinPalApiResponse> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const body: unknown = await response.json().catch(() => null);

  if (!isRecord(body)) {
    throw new Error(`ZarinPal returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    const errors = body.errors;
    const message = isRecord(errors) && typeof errors.message === "string"
      ? errors.message
      : `HTTP ${response.status}`;
    throw new Error(`ZarinPal API error: ${message}`);
  }

  return body as ZarinPalApiResponse;
}

export class ZarinPalGateway implements PaymentGateway {
  readonly code = "zarinpal";

  async createPayment(
    input: CreateGatewayPaymentInput,
  ): Promise<CreateGatewayPaymentResult> {
    if (!Number.isSafeInteger(input.amountRial) || input.amountRial < 10_000) {
      throw new Error("ZarinPal payment amount must be at least 10,000 IRR.");
    }

    const result = await postJson(REQUEST_URL, {
      merchant_id: getMerchantId(),
      amount: input.amountRial,
      currency: "IRR",
      callback_url: input.callbackUrl,
      description: input.description.slice(0, 250),
      metadata: {
        email: input.customerEmail || undefined,
      },
    });

    const data = result.data;
    const code = toSafeInteger(data?.code);
    const authority = typeof data?.authority === "string"
      ? data.authority.trim()
      : "";

    if (code !== 100 || !isValidAuthority(authority)) {
      const errors = result.errors;
      const errorMessage = isRecord(errors) && typeof errors.message === "string"
        ? errors.message
        : `request code ${String(code ?? "unknown")}`;
      throw new Error(`ZarinPal rejected payment request: ${errorMessage}`);
    }

    return {
      authority,
      paymentUrl: `${PAYMENT_BASE_URL}/${encodeURIComponent(authority)}`,
    };
  }

  async parseCallback(request: Request): Promise<GatewayCallbackResult> {
    const url = new URL(request.url);
    const authority = url.searchParams.get("Authority")?.trim() ?? "";
    const status = url.searchParams.get("Status")?.trim().toUpperCase() ?? "";

    return {
      authority,
      succeeded: status === "OK" && isValidAuthority(authority),
      failed: status === "NOK" && isValidAuthority(authority),
    };
  }

  async verifyPayment(
    input: VerifyGatewayPaymentInput,
  ): Promise<VerifyGatewayPaymentResult> {
    if (
      !isValidAuthority(input.authority) ||
      !Number.isSafeInteger(input.amountRial) ||
      input.amountRial < 10_000
    ) {
      return { success: false };
    }

    const result = await postJson(VERIFY_URL, {
      merchant_id: getMerchantId(),
      authority: input.authority,
      amount: input.amountRial,
      currency: "IRR",
    });

    const data = result.data;
    const code = toSafeInteger(data?.code);

    if (code !== 100 && code !== 101) {
      return { success: false };
    }

    const referenceValue = data?.ref_id;

    return {
      success: true,
      referenceId:
        typeof referenceValue === "string" || typeof referenceValue === "number"
          ? String(referenceValue)
          : undefined,
    };
  }
}
