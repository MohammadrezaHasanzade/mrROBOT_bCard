import "server-only";

import type {
  CreateGatewayPaymentInput,
  CreateGatewayPaymentResult,
  GatewayCallbackResult,
  PaymentGateway,
  VerifyGatewayPaymentInput,
  VerifyGatewayPaymentResult,
} from "@/lib/payment/gateway";

const BITPAY_BASE_URL = "https://bitpay.ir";
const REQUEST_URL = `${BITPAY_BASE_URL}/payment/gateway-send`;
const VERIFY_URL = `${BITPAY_BASE_URL}/payment/gateway-result-second`;
const REQUEST_TIMEOUT_MS = 20_000;

function getApiKey(): string {
  const apiKey = process.env.BITPAY_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("BITPAY_API_KEY is not configured.");
  }

  return apiKey;
}

async function postForm(url: string, fields: URLSearchParams): Promise<string> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
    },
    body: fields.toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const body = await response.text();

  if (!response.ok) {
    throw new Error(`BitPay HTTP error: ${response.status}`);
  }

  return body.trim();
}

function getCallbackFields(request: Request): Promise<URLSearchParams> {
  const url = new URL(request.url);
  const fields = new URLSearchParams(url.searchParams);

  if (request.method !== "POST") {
    return Promise.resolve(fields);
  }

  return (async () => {
    const contentType =
      request.headers.get("content-type")?.toLowerCase() ?? "";

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await request.formData();
      formData.forEach((value, key) => {
        if (typeof value === "string") fields.set(key, value);
      });
    } else if (contentType.includes("application/json")) {
      const body: unknown = await request.json().catch(() => null);

      if (body && typeof body === "object") {
        const data = body as Record<string, unknown>;

        for (const key of ["trans_id", "id_get"]) {
          if (typeof data[key] === "string") fields.set(key, data[key]);
          else if (typeof data[key] === "number")
            fields.set(key, String(data[key]));
        }
      }
    }

    return fields;
  })();
}

function isPositiveIntegerString(value: string): boolean {
  return /^\d{1,32}$/.test(value) && /[1-9]/.test(value);
}

function parseJsonObject(value: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(value);

    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }

  return null;
}

function toSafeInteger(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);

  return Number.isSafeInteger(parsed) ? parsed : null;
}

export class BitPayGateway implements PaymentGateway {
  readonly code = "bitpay";

  async createPayment(
    input: CreateGatewayPaymentInput,
  ): Promise<CreateGatewayPaymentResult> {
    if (!Number.isSafeInteger(input.amountRial) || input.amountRial <= 0) {
      throw new Error("Invalid BitPay payment amount.");
    }

    const api = getApiKey();
    const fields = new URLSearchParams({
      api,
      amount: String(input.amountRial),
      redirect: input.callbackUrl,
      factorId: input.factorId,
      name: input.customerName ?? "",
      email: input.customerEmail ?? "",
      description: input.description.slice(0, 250),
    });

    const response = await postForm(REQUEST_URL, fields);

    if (!isPositiveIntegerString(response)) {
      console.error("[BITPAY_REQUEST_REJECTED]", {
        response,
        amountRial: input.amountRial,
        amountToman: input.amountRial / 10,
        factorId: input.factorId,
        callbackHost: new URL(input.callbackUrl).host,
        descriptionLength: input.description.length,
        hasCustomerName: Boolean(input.customerName),
        hasCustomerEmail: Boolean(input.customerEmail),
      });

      throw new Error(`BitPay rejected payment request: ${response}`);
      // throw new Error(`BitPay rejected payment request: ${response.slice(0, 80)}`);
    }

    const paymentUrl = `${BITPAY_BASE_URL}/payment/gateway-${response}-get`;

    return {
      authority: response,
      paymentUrl,
    };
  }

  async parseCallback(request: Request): Promise<GatewayCallbackResult> {
    const fields = await getCallbackFields(request);
    const authority = fields.get("id_get")?.trim() ?? "";
    const transactionId = fields.get("trans_id")?.trim() ?? "";

    return {
      authority,
      transactionId,
      succeeded:
        isPositiveIntegerString(authority) &&
        isPositiveIntegerString(transactionId),
    };
  }

  async verifyPayment(
    input: VerifyGatewayPaymentInput,
  ): Promise<VerifyGatewayPaymentResult> {
    const transactionId = input.transactionId?.trim() ?? "";

    if (
      !isPositiveIntegerString(input.authority) ||
      !isPositiveIntegerString(transactionId) ||
      !Number.isSafeInteger(input.amountRial) ||
      input.amountRial <= 0
    ) {
      return { success: false };
    }

    const fields = new URLSearchParams({
      api: getApiKey(),
      id_get: input.authority,
      trans_id: transactionId,
      json: "1",
    });

    const response = await postForm(VERIFY_URL, fields);
    const result = parseJsonObject(response);

    if (!result || Number(result.status) !== 1) {
      return { success: false };
    }

    const verifiedAmount = toSafeInteger(result.amount);

    if (verifiedAmount !== input.amountRial) {
      return { success: false };
    }

    if (
      input.factorId &&
      (result.factorId === undefined ||
        String(result.factorId) !== input.factorId)
    ) {
      return { success: false };
    }

    const referenceValue =
      result.refId ?? result.refID ?? result.referenceId ?? result.trans_id;

    return {
      success: true,
      referenceId:
        typeof referenceValue === "string" || typeof referenceValue === "number"
          ? String(referenceValue)
          : transactionId,
    };
  }
}
