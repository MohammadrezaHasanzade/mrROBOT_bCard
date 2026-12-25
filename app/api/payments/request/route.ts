import { randomInt } from "node:crypto";
import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getCustomerUser } from "@/lib/auth/customer-session";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { getAuthCollections } from "@/lib/mongodb";
import {
  getAvailablePaymentGateways,
  getPaymentGateway,
  isPaymentGatewayCode,
} from "@/lib/payment/gateway";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  await connection();

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "درخواست نامعتبر است." },
      { status: 403, headers: noStore },
    );
  }

  const user = await getCustomerUser(request);

  if (!user) {
    return NextResponse.json(
      { message: "برای پرداخت ابتدا وارد حساب کاربری شوید." },
      { status: 401, headers: noStore },
    );
  }

  const allowed = await consumeRateLimit(
    `payment-request:${user._id}`,
    5,
    60_000,
  );

  if (!allowed) {
    return NextResponse.json(
      { message: "تعداد درخواست‌های پرداخت بیش از حد مجاز است." },
      { status: 429, headers: noStore },
    );
  }

  const body = await request.json().catch(() => null);
  const bodyData =
    body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const orderIdValue = bodyData?.orderId;
  const gatewayValue = bodyData?.gateway;

  if (typeof orderIdValue !== "string" || !ObjectId.isValid(orderIdValue)) {
    return NextResponse.json(
      { message: "شناسه سفارش معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  if (!isPaymentGatewayCode(gatewayValue)) {
    return NextResponse.json(
      { message: "درگاه پرداخت انتخاب‌شده معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  const availableGateway = getAvailablePaymentGateways().find(
    (method) => method.code === gatewayValue,
  );

  if (!availableGateway) {
    return NextResponse.json(
      {
        message:
          "این درگاه در حال حاضر فعال نیست. روش پرداخت دیگری انتخاب کنید.",
      },
      { status: 503, headers: noStore },
    );
  }

  const gateway = getPaymentGateway(gatewayValue);

  try {
    const { orders, payments } = await getAuthCollections();
    const orderId = new ObjectId(orderIdValue);

    const order = await orders.findOne({
      _id: orderId,
      userId: user._id,
    });

    if (!order) {
      return NextResponse.json(
        { message: "سفارش پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    if (order.status !== "pending_payment" || order.amountRial <= 0) {
      return NextResponse.json(
        { message: "این سفارش در وضعیت قابل پرداخت نیست." },
        { status: 409, headers: noStore },
      );
    }

    const activePayment = await payments.findOne({
      orderId,
      userId: user._id,
      status: { $in: ["creating", "pending"] },
    });

    if (activePayment) {
      if (
        activePayment.status === "pending" &&
        activePayment.gateway === gateway.code &&
        activePayment.paymentUrl
      ) {
        return NextResponse.json(
          {
            success: true,
            paymentUrl: activePayment.paymentUrl,
            paymentId: activePayment._id.toString(),
            reused: true,
          },
          { headers: noStore },
        );
      }

      return NextResponse.json(
        {
          message:
            activePayment.status === "creating"
              ? "درخواست پرداخت این سفارش در حال پردازش است."
              : "برای این سفارش یک تراکنش فعال وجود دارد. همان درگاه انتخاب‌شده را ادامه دهید.",
        },
        { status: 409, headers: noStore },
      );
    }

    const now = new Date();
    const paymentId = new ObjectId();
    const factorId = String(randomInt(1_000_000_000, 9_999_999_999));

    await payments.insertOne({
      _id: paymentId,
      orderId,
      userId: user._id,
      gateway: gateway.code,
      factorId,
      amountRial: order.amountRial,
      status: "creating",
      createdAt: now,
      updatedAt: now,
    });

    const configuredCallback = process.env.PAYMENT_CALLBACK_URL?.trim();
    const callbackUrl =
      configuredCallback ||
      new URL("/api/payments/callback", request.nextUrl.origin).toString();
    const callback = new URL(callbackUrl);

    if (
      (process.env.NODE_ENV === "production" &&
        callback.protocol !== "https:") ||
      !["http:", "https:"].includes(callback.protocol)
    ) {
      await payments.updateOne(
        { _id: paymentId, status: "creating" },
        {
          $set: {
            status: "failed",
            failureCode: "invalid_callback_url",
            updatedAt: new Date(),
          },
        },
      );

      return NextResponse.json(
        {
          message: "آدرس بازگشت درگاه باید معتبر و در محیط عملیاتی HTTPS باشد.",
        },
        { status: 500, headers: noStore },
      );
    }

    try {
      const result = await gateway.createPayment({
        paymentId: paymentId.toString(),
        orderId: order._id.toString(),
        factorId,
        amountRial: order.amountRial,
        callbackUrl,
        description: `پرداخت سفارش ${order._id.toString()}`,

        customerName: order.customer.name,
        customerEmail: order.customer.email,
        customerPhone: order.customer.phone,

        items: order.items.map((item) => ({
          productCode: item.productId,
          title: item.title,
          count: item.quantity,
          productType:
            item.productId === "desk-stand" || item.productId === "wall-stand"
              ? 1
              : 3,
        })),
      });

      if (!result.authority || !result.paymentUrl) {
        throw new Error("Gateway returned an incomplete payment response.");
      }

      await payments.updateOne(
        { _id: paymentId, status: "creating" },
        {
          $set: {
            authority: result.authority,
            paymentUrl: result.paymentUrl,
            status: "pending",
            updatedAt: new Date(),
          },
        },
      );

      return NextResponse.json(
        {
          success: true,
          paymentUrl: result.paymentUrl,
          paymentId: paymentId.toString(),
          gateway: gateway.code,
          reused: false,
        },
        { headers: noStore },
      );
    } catch (error) {
      await payments.updateOne(
        { _id: paymentId, status: "creating" },
        {
          $set: {
            status: "failed",
            failureCode: "gateway_request_failed",
            updatedAt: new Date(),
          },
        },
      );

      console.error("[PAYMENT_CREATE]", { gateway: gateway.code, error });
      return NextResponse.json(
        { message: "ایجاد لینک پرداخت در درگاه انتخاب‌شده ناموفق بود." },
        { status: 502, headers: noStore },
      );
    }
  } catch (error) {
    console.error("[PAYMENT_REQUEST]", error);
    return NextResponse.json(
      { message: "آماده‌سازی پرداخت ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
