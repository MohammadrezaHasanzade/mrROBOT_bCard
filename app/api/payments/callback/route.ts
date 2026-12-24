import { connection, NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import { getPaymentGateway } from "@/lib/payment/gateway";

const noStore = { "Cache-Control": "no-store, max-age=0" };

function resultUrl(
  request: NextRequest,
  status: "success" | "pending" | "failed" | "invalid",
  orderId?: string,
) {
  const url = new URL("/payment/result", request.nextUrl.origin);
  url.searchParams.set("status", status);

  if (orderId) url.searchParams.set("orderId", orderId);
  return url;
}

async function handleCallback(request: NextRequest) {
  let resolvedOrderId: string | undefined;

  try {
    await connection();
    const { orders, payments } = await getAuthCollections();
    const zarinpalGateway = getPaymentGateway("zarinpal");
    const zarinpalCallback = await zarinpalGateway.parseCallback(request.clone());

    let gateway = zarinpalGateway;
    let callback = zarinpalCallback;
    let payment = zarinpalCallback.authority
      ? await payments.findOne({
          gateway: zarinpalGateway.code,
          authority: zarinpalCallback.authority,
        })
      : null;

    if (!payment) {
      const bitpayGateway = getPaymentGateway("bitpay");
      const bitpayCallback = await bitpayGateway.parseCallback(request.clone());

      if (bitpayCallback.authority) {
        const bitpayPayment = await payments.findOne({
          gateway: bitpayGateway.code,
          authority: bitpayCallback.authority,
        });

        if (bitpayPayment) {
          gateway = bitpayGateway;
          callback = bitpayCallback;
          payment = bitpayPayment;
        }
      }
    }

    if (!payment) {
      return NextResponse.redirect(resultUrl(request, "invalid"), {
        status: 303,
        headers: noStore,
      });
    }

    resolvedOrderId = payment.orderId.toString();

    if (payment.status === "paid") {
      return NextResponse.redirect(
        resultUrl(request, "success", payment.orderId.toString()),
        { status: 303, headers: noStore },
      );
    }

    if (payment.status === "failed") {
      return NextResponse.redirect(
        resultUrl(request, "failed", payment.orderId.toString()),
        { status: 303, headers: noStore },
      );
    }

    if (!callback.succeeded) {
      if (callback.failed) {
        await payments.updateOne(
          { _id: payment._id, status: { $in: ["creating", "pending"] } },
          {
            $set: {
              status: "failed",
              failureCode: "gateway_cancelled_or_declined",
              updatedAt: new Date(),
            },
          },
        );
      }

      return NextResponse.redirect(
        resultUrl(
          request,
          callback.failed ? "failed" : "pending",
          payment.orderId.toString(),
        ),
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
        resultUrl(request, "pending", payment.orderId.toString()),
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
      resultUrl(request, "success", payment.orderId.toString()),
      { status: 303, headers: noStore },
    );
  } catch (error) {
    console.error("[PAYMENT_CALLBACK]", error);
    return NextResponse.redirect(
      resultUrl(request, resolvedOrderId ? "pending" : "invalid", resolvedOrderId),
      { status: 303, headers: noStore },
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCallback(request);
}

export async function POST(request: NextRequest) {
  return handleCallback(request);
}
