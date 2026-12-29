import { connection, NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import {
  getTorobPayPaymentStatus,
  revertTorobPayPayment,
  settleTorobPayPayment,
  verifyTorobPayPayment,
} from "@/lib/payment/torobpay";

const noStore = { "Cache-Control": "no-store, max-age=0" };

type CallbackFields = {
  transactionId: string;
  state: string;
  amount: number | null;
};

function resultUrl(request: NextRequest, status: "success" | "pending" | "failed" | "invalid", orderId?: string) {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const origin = configuredSiteUrl ? new URL(configuredSiteUrl).origin : request.nextUrl.origin;
  const url = new URL("/payment/result", origin);
  url.searchParams.set("status", status);
  if (orderId) url.searchParams.set("orderId", orderId);
  return url;
}

function safeRedirect(request: NextRequest, status: "success" | "pending" | "failed" | "invalid", orderId?: string) {
  return NextResponse.redirect(resultUrl(request, status, orderId), {
    status: 303,
    headers: noStore,
  });
}

function normalizeAmount(value: unknown): number | null {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) ? amount : null;
}

async function readCallback(request: NextRequest): Promise<CallbackFields> {
  const url = request.nextUrl;
  const values: Record<string, unknown> = {
    transactionId: url.searchParams.get("transactionId"),
    state: url.searchParams.get("state"),
    amount: url.searchParams.get("amount"),
  };

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

    if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
      const form = await request.formData().catch(() => null);
      form?.forEach((value, key) => {
        if (typeof value === "string") values[key] = value;
      });
    } else if (contentType.includes("application/json")) {
      const body: unknown = await request.json().catch(() => null);
      if (body && typeof body === "object" && !Array.isArray(body)) {
        Object.assign(values, body);
      }
    }
  }

  return {
    transactionId: typeof values.transactionId === "string" ? values.transactionId.trim() : "",
    state: typeof values.state === "string" ? values.state.trim().toUpperCase() : "",
    amount: normalizeAmount(values.amount),
  };
}

async function markPaymentFailed(payments: Awaited<ReturnType<typeof getAuthCollections>>["payments"], paymentId: import("mongodb").ObjectId, failureCode: string) {
  await payments.updateOne(
    { _id: paymentId, status: { $ne: "paid" } },
    { $set: { status: "failed", failureCode, updatedAt: new Date() } },
  );
}

async function setOrderPaymentReview(orders: Awaited<ReturnType<typeof getAuthCollections>>["orders"], orderId: import("mongodb").ObjectId, userId: import("mongodb").ObjectId) {
  await orders.updateOne(
    { _id: orderId, userId, status: { $ne: "paid" } },
    { $set: { status: "payment_review", updatedAt: new Date() } },
  );
}

export async function GET(request: NextRequest) {
  return handleCallback(request);
}

export async function POST(request: NextRequest) {
  return handleCallback(request);
}

async function handleCallback(request: NextRequest) {
  await connection();
  let orderIdForRedirect: string | undefined;

  try {
    const callback = await readCallback(request);
    if (!callback.transactionId) return safeRedirect(request, "invalid");

    const { orders, payments } = await getAuthCollections();
    const payment = await payments.findOne({
      gateway: "torobpay",
      factorId: callback.transactionId,
    });

    if (!payment) return safeRedirect(request, "invalid");
    orderIdForRedirect = payment.orderId.toString();

    if (payment.status === "paid") {
      return safeRedirect(request, "success", orderIdForRedirect);
    }

    if (payment.status === "failed") {
      return safeRedirect(request, "failed", orderIdForRedirect);
    }

    if (!payment.authority) {
      await setOrderPaymentReview(orders, payment.orderId, payment.userId);
      return safeRedirect(request, "pending", orderIdForRedirect);
    }

    if (callback.amount === null || callback.amount !== payment.amountRial) {
      console.error("[TOROBPAY_CALLBACK_AMOUNT_MISMATCH]", {
        transactionId: callback.transactionId,
        receivedAmount: callback.amount,
        expectedAmount: payment.amountRial,
      });
      await setOrderPaymentReview(orders, payment.orderId, payment.userId);
      await payments.updateOne(
        { _id: payment._id, status: { $ne: "paid" } },
        { $set: { failureCode: "torobpay_callback_amount_mismatch", updatedAt: new Date() } },
      );
      return safeRedirect(request, "pending", orderIdForRedirect);
    }

    if (callback.state === "FAILED") {
      await markPaymentFailed(payments, payment._id, "torobpay_customer_payment_failed");
      return safeRedirect(request, "failed", orderIdForRedirect);
    }

    if (callback.state !== "OK") {
      return safeRedirect(request, "pending", orderIdForRedirect);
    }

    const paymentToken = payment.authority;
    let settled = false;
    let referenceId: string | undefined;

    try {
      const verified = await verifyTorobPayPayment(paymentToken);
      if (!verified.transactionId) {
        throw new Error("ترب‌پی پاسخ معتبر برای Verify برنگرداند.");
      }

      try {
        const settle = await settleTorobPayPayment(paymentToken);
        if (!settle.transactionId) {
          throw new Error("ترب‌پی پاسخ معتبر برای Settle برنگرداند.");
        }
        referenceId = settle.transactionId;
        settled = true;
      } catch (settleError) {
        const status = await getTorobPayPaymentStatus(paymentToken).catch(() => null);
        if (status?.status === "SETTLE") {
          referenceId = status.transactionId ?? verified.transactionId;
          settled = true;
        } else {
          throw settleError;
        }
      }
    } catch (verificationError) {
      const status = await getTorobPayPaymentStatus(paymentToken).catch(() => null);

      if (status?.status === "SETTLE") {
        referenceId = status.transactionId;
        settled = true;
      } else {
        try {
          await revertTorobPayPayment(paymentToken);
          await markPaymentFailed(payments, payment._id, "torobpay_verify_or_settle_failed_reverted");
          console.error("[TOROBPAY_VERIFY_REVERTED]", {
            transactionId: callback.transactionId,
            message: verificationError instanceof Error ? verificationError.message : "Unknown error",
          });
          return safeRedirect(request, "failed", orderIdForRedirect);
        } catch (revertError) {
          console.error("[TOROBPAY_REVERT_FAILED]", {
            transactionId: callback.transactionId,
            verifyMessage: verificationError instanceof Error ? verificationError.message : "Unknown error",
            revertMessage: revertError instanceof Error ? revertError.message : "Unknown error",
            status: status?.status ?? null,
          });
          await setOrderPaymentReview(orders, payment.orderId, payment.userId);
          await payments.updateOne(
            { _id: payment._id, status: { $ne: "paid" } },
            { $set: { failureCode: "torobpay_revert_requires_manual_review", updatedAt: new Date() } },
          );
          return safeRedirect(request, "pending", orderIdForRedirect);
        }
      }
    }

    if (!settled) {
      await setOrderPaymentReview(orders, payment.orderId, payment.userId);
      return safeRedirect(request, "pending", orderIdForRedirect);
    }

    const paidAt = new Date();
    const orderUpdate = await orders.updateOne(
      { _id: payment.orderId, userId: payment.userId, status: "pending_payment" },
      { $set: { status: "paid", paidAt, updatedAt: paidAt } },
    );

    if (orderUpdate.matchedCount === 0) {
      const currentOrder = await orders.findOne({ _id: payment.orderId, userId: payment.userId });
      if (currentOrder && currentOrder.status !== "paid") {
        await setOrderPaymentReview(orders, payment.orderId, payment.userId);
      }
    }

    await payments.updateOne(
      { _id: payment._id, status: { $ne: "paid" } },
      { $set: { status: "paid", referenceId, verifiedAt: paidAt, updatedAt: paidAt } },
    );

    return safeRedirect(request, "success", orderIdForRedirect);
  } catch (error) {
    console.error("[TOROBPAY_CALLBACK]", {
      orderId: orderIdForRedirect,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return safeRedirect(request, orderIdForRedirect ? "pending" : "invalid", orderIdForRedirect);
  }
}
