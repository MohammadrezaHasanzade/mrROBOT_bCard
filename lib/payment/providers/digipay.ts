import "server-only";

import { digipayRequest } from "@/lib/payment/digipay";

import type {
  CreateGatewayPaymentInput,
  CreateGatewayPaymentResult,
  DeliverGatewayPaymentInput,
  GatewayCallbackResult,
  PaymentGateway,
  VerifyGatewayPaymentInput,
  VerifyGatewayPaymentResult,
} from "@/lib/payment/gateway";

type DigipayResult = {
  status?: number;
  title?: string;
  message?: string;
};

type DigipayTicketResponse = {
  result?: DigipayResult;
  ticket?: string;
  redirectUrl?: string;
};

type DigipayVerifyResponse = {
  result?: DigipayResult;
  providerId?: string;
  trackingCode?: string;
  amount?: number;
  rrn?: string | number;
};

const PURCHASE_TYPES = [5, 11, 13, 24];

function isPurchaseType(value: number): boolean {
  return PURCHASE_TYPES.includes(value);
}

function toSafeInteger(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    (typeof value !== "string" || !/^\d+$/.test(value))
  ) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) ? parsed : null;
}

function toStringValue(value: unknown): string {
  if (typeof value === "string") return value.trim();

  if (typeof value === "number" && Number.isSafeInteger(value)) {
    return String(value);
  }

  return "";
}

function normalizeMobile(value: string): string {
  const digits = value.replace(/\D/g, "");

  if (/^09\d{9}$/.test(digits)) return digits;

  if (/^9\d{9}$/.test(digits)) return `0${digits}`;

  if (/^989\d{9}$/.test(digits)) {
    return `0${digits.slice(2)}`;
  }

  if (/^00989\d{9}$/.test(digits)) {
    return `0${digits.slice(4)}`;
  }

  throw new Error("شماره موبایل مشتری برای دیجی‌پی معتبر نیست.");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

async function readCallbackFields(
  request: Request,
): Promise<Record<string, unknown>> {
  const url = new URL(request.url);

  const fields: Record<string, unknown> = Object.fromEntries(
    url.searchParams.entries(),
  );

  if (request.method !== "POST") {
    return fields;
  }

  const contentType =
    request.headers.get("content-type")?.toLowerCase() ?? "";

  if (contentType.includes("application/json")) {
    const body: unknown = await request.json().catch(() => null);

    if (isRecord(body)) {
      Object.assign(fields, body);
    }
  } else if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    const formData = await request.formData().catch(() => null);

    formData?.forEach((value, key) => {
      if (typeof value === "string") {
        fields[key] = value;
      }
    });
  }

  return fields;
}

function getOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;

  if (typeof value === "string") {
    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;
  }

  return undefined;
}

export class DigipayGateway implements PaymentGateway {
  readonly code = "digipay" as const;

  async createPayment(
    input: CreateGatewayPaymentInput,
  ): Promise<CreateGatewayPaymentResult> {
    if (
      !Number.isSafeInteger(input.amountRial) ||
      input.amountRial <= 0
    ) {
      throw new Error("مبلغ پرداخت دیجی‌پی معتبر نیست.");
    }

    if (!input.customerPhone) {
      throw new Error("شماره موبایل مشتری برای دیجی‌پی الزامی است.");
    }

    const products = input.items ?? [];

    if (products.length === 0) {
      throw new Error("سبد خرید برای دیجی‌پی خالی است.");
    }

    const providerId = input.paymentId;

    if (providerId.length > 100) {
      throw new Error("شناسه سفارش دیجی‌پی بیش از حد مجاز است.");
    }

    const basketId = input.paymentId.slice(0, 30);

    const callbackUrl = new URL(input.callbackUrl);

    callbackUrl.searchParams.set("providerId", providerId);

    const basketItems = products.map((item) => {
      if (
        !item.productCode ||
        !Number.isSafeInteger(item.count) ||
        item.count < 1 ||
        ![1, 2, 3, 4].includes(item.productType)
      ) {
        throw new Error("اطلاعات یکی از محصولات سبد خرید نامعتبر است.");
      }

      return {
        productCode: item.productCode,
        brand: "mr_ROBOT",
        productType: item.productType,
        count: item.count,
      };
    });

    const response = await digipayRequest<DigipayTicketResponse>(
      "tickets/business?type=11",
      {
        method: "POST",
        body: JSON.stringify({
          amount: input.amountRial,
          cellNumber: normalizeMobile(input.customerPhone),
          providerId,
          callbackUrl: callbackUrl.toString(),
          basketDetailsDto: {
            basketId,
            items: basketItems,
          },
        }),
      },
    );

    const status = toSafeInteger(response.result?.status);

    if (status !== 0 || !response.redirectUrl) {
      throw new Error(
        response.result?.message ??
          "دیجی‌پی نتوانست تیکت پرداخت ایجاد کند.",
      );
    }

    let redirectUrl: URL;

    try {
      redirectUrl = new URL(response.redirectUrl);
    } catch {
      throw new Error("آدرس بازگشت دیجی‌پی معتبر نیست.");
    }

    if (
      redirectUrl.protocol !== "https:" ||
      !(
        redirectUrl.hostname === "mydigipay.com" ||
        redirectUrl.hostname.endsWith(".mydigipay.com")
      )
    ) {
      throw new Error("دامنه آدرس پرداخت دیجی‌پی معتبر نیست.");
    }

    return {
      authority: providerId,
      paymentUrl: redirectUrl.toString(),
    };
  }

  async parseCallback(
    request: Request,
  ): Promise<GatewayCallbackResult> {
    const fields = await readCallbackFields(request);

    const authority = toStringValue(fields.providerId);
    const transactionId = toStringValue(fields.trackingCode);

    const amountRial = toSafeInteger(fields.amount);
    const purchaseType = toSafeInteger(fields.type);

    const result = toStringValue(fields.result).toUpperCase();

    const valid =
      Boolean(authority) &&
      Boolean(transactionId) &&
      amountRial !== null &&
      amountRial > 0 &&
      purchaseType !== null &&
      isPurchaseType(purchaseType);

    const failed = result === "FAILURE";

    const resultRequired =
      purchaseType === 5 || purchaseType === 13;

    const succeeded =
      valid &&
      !failed &&
      (!resultRequired || result === "SUCCESS") &&
      (result === "" || result === "SUCCESS");

    return {
      authority,
      transactionId: transactionId || undefined,
      amountRial: amountRial ?? undefined,
      purchaseType: purchaseType ?? undefined,
      isCredit: getOptionalBoolean(fields.isCredit),
      creditProvider:
        toStringValue(fields.creditProvider) || undefined,
      repaymentOption:
        toSafeInteger(fields.repaymentOption) ?? undefined,
      rrn: toStringValue(fields.rrn) || undefined,
      succeeded,
      failed,
    };
  }

  async verifyPayment(
    input: VerifyGatewayPaymentInput,
  ): Promise<VerifyGatewayPaymentResult> {
    const trackingCode = input.transactionId?.trim() ?? "";
    const purchaseType = input.purchaseType;

    if (
      !input.authority ||
      !trackingCode ||
      !isPurchaseType(purchaseType ?? 0) ||
      !Number.isSafeInteger(input.amountRial) ||
      input.amountRial <= 0
    ) {
      return { success: false };
    }

    const response = await digipayRequest<DigipayVerifyResponse>(
      `purchases/verify?type=${purchaseType}`,
      {
        method: "POST",
        body: JSON.stringify({
          trackingCode,
          providerId: input.authority,
        }),
      },
    );

    const status = toSafeInteger(response.result?.status);
    const verifiedAmount = toSafeInteger(response.amount);

    if (
      status !== 0 ||
      verifiedAmount !== input.amountRial ||
      response.providerId !== input.authority ||
      response.trackingCode !== trackingCode
    ) {
      return { success: false };
    }

    return {
      success: true,
      referenceId:
        toStringValue(response.rrn) || trackingCode,
    };
  }

  async deliverPurchase(
    input: DeliverGatewayPaymentInput,
  ): Promise<void> {
    if (![5, 13].includes(input.purchaseType)) {
      throw new Error(
        "Delivery فقط برای پرداخت‌های CREDIT و BNPL پشتیبانی می‌شود.",
      );
    }

    if (
      !input.trackingCode ||
      !input.invoiceNumber ||
      input.products.length === 0
    ) {
      throw new Error("اطلاعات تحویل سفارش دیجی‌پی ناقص است.");
    }

    const response = await digipayRequest<{
      result?: DigipayResult;
    }>(
      `purchases/deliver?type=${input.purchaseType}`,
      {
        method: "POST",
        body: JSON.stringify({
          deliveryDate: input.deliveryDate ?? Date.now(),
          invoiceNumber: input.invoiceNumber,
          trackingCode: input.trackingCode,
          products: input.products,
        }),
      },
    );

    if (toSafeInteger(response.result?.status) !== 0) {
      throw new Error(
        response.result?.message ??
          "ثبت تحویل سفارش در دیجی‌پی ناموفق بود.",
      );
    }
  }
}