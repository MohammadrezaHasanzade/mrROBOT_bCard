import { connection, NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import {
  getPaymentGateway,
  PaymentGatewayUnavailableError,
} from "@/lib/payment/gateway";

const noStore = { "Cache-Control": "no-store, max-age=0" };

async function handleCallback(request: NextRequest) {
  await connection();

  let gateway;

  try {
    gateway = getPaymentGateway();
  } catch (error) {
    const message = error instanceof PaymentGatewayUnavailableError
      ? error.message
      : "پیکربندی درگاه پرداخت نامعتبر است.";

    return NextResponse.json({ message }, { status: 503, headers: noStore });
  }

  try {
    const callback = await gateway.parseCallback(request);

    if (!callback.authority) {
      return NextResponse.json(
        { message: "اطلاعات بازگشت از درگاه معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const { orders, payments } = await getAuthCollections();

    const payment = await payments.findOne({
      gateway: gateway.code,
      authority: callback.authority,
    });

    if (!payment) {
      return NextResponse.json(
        { message: "تراکنش موردنظر پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    if (payment.status === "paid") {
      return NextResponse.redirect(
        new URL(`/payment/result?status=success&orderId=${payment.orderId}`, request.nextUrl.origin),
        { status: 303, headers: noStore },
      );
    }

    if (!callback.succeeded || !callback.transactionId) {
      return NextResponse.redirect(
        new URL(`/payment/result?status=pending&orderId=${payment.orderId}`, request.nextUrl.origin),
        { status: 303, headers: noStore },
      );
    }

    const verification = await gateway.verifyPayment({
      authority: callback.authority,
      transactionId: callback.transactionId,
      factorId: payment.factorId,
      amountRial: payment.amountRial,
      orderId: payment.orderId.toString(),
    });

    if (!verification.success) {
      return NextResponse.redirect(
        new URL(`/payment/result?status=pending&orderId=${payment.orderId}`, request.nextUrl.origin),
        { status: 303, headers: noStore },
      );
    }

    const verifiedAt = new Date();

    const orderUpdate = await orders.updateOne(
      { _id: payment.orderId, userId: payment.userId, status: "pending_payment" },
      {
        $set: {
          status: "paid",
          paidAt: verifiedAt,
          updatedAt: verifiedAt,
        },
      },
    );

    if (orderUpdate.matchedCount === 0) {
      const currentOrder = await orders.findOne({
        _id: payment.orderId,
        userId: payment.userId,
      });

      if (currentOrder && currentOrder.status !== "paid") {
        await orders.updateOne(
          { _id: payment.orderId, userId: payment.userId },
          {
            $set: {
              status: "payment_review",
              updatedAt: verifiedAt,
            },
          },
        );
      }
    }

    await payments.updateOne(
      { _id: payment._id, status: { $ne: "paid" } },
      {
        $set: {
          status: "paid",
          referenceId: verification.referenceId,
          verifiedAt,
          updatedAt: verifiedAt,
        },
      },
    );

    return NextResponse.redirect(
      new URL(`/payment/result?status=success&orderId=${payment.orderId}`, request.nextUrl.origin),
      { status: 303, headers: noStore },
    );
  } catch (error) {
    console.error("[PAYMENT_CALLBACK]", error);
    return NextResponse.json(
      { message: "بررسی تراکنش با خطا مواجه شد. وضعیت پرداخت را از حساب کاربری بررسی کنید." },
      { status: 503, headers: noStore },
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCallback(request);
}

export async function POST(request: NextRequest) {
  return handleCallback(request);
}
