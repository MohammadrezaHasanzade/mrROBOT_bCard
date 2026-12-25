import { connection, NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import { getPaymentGateway } from "@/lib/payment/gateway";

import type {
  GatewayCallbackResult,
  PaymentGateway,
  PaymentGatewayCode,
} from "@/lib/payment/gateway";

import type { PaymentDocument } from "@/lib/payment/types";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

const GATEWAY_CODES: PaymentGatewayCode[] = [
  "digipay",
  "zarinpal",
  "bitpay",
];

const DIGIPAY_PURCHASE_TYPES = [5, 11, 13, 24];

function resultUrl(
  request: NextRequest,
  status: "success" | "pending" | "failed" | "invalid",
  orderId?: string,
) {
  const url = new URL("/payment/result", request.nextUrl.origin);

  url.searchParams.set("status", status);

  if (orderId) {
    url.searchParams.set("orderId", orderId);
  }

  return url;
}

function redirectResult(
  request: NextRequest,
  status: "success" | "pending" | "failed" | "invalid",
  orderId?: string,
) {
  return NextResponse.redirect(
    resultUrl(request, status, orderId),
    {
      status: 303,
      headers: noStore,
    },
  );
}

function isValidDigipayCallback(
  callback: GatewayCallbackResult,
  payment: PaymentDocument,
): boolean {
  return (
    callback.authority === payment.authority &&
    Boolean(callback.transactionId) &&
    callback.amountRial === payment.amountRial &&
    callback.purchaseType !== undefined &&
    DIGIPAY_PURCHASE_TYPES.includes(callback.purchaseType)
  );
}

async function handleCallback(request: NextRequest) {
  let resolvedOrderId: string | undefined;

  try {
    await connection();

    const { orders, payments } = await getAuthCollections();

    let gateway: PaymentGateway | null = null;
    let callback: GatewayCallbackResult | null = null;
    let payment: PaymentDocument | null = null;

    // Identify the payment gateway and its corresponding payment record.
    for (const code of GATEWAY_CODES) {
      const candidateGateway = getPaymentGateway(code);

      let candidateCallback: GatewayCallbackResult;

      try {
        candidateCallback = await candidateGateway.parseCallback(
          request.clone(),
        );
      } catch (error) {
        console.warn("[PAYMENT_CALLBACK_PARSE]", {
          gateway: code,
          error,
        });

        continue;
      }

      if (!candidateCallback.authority) {
        continue;
      }

      const candidatePayment = await payments.findOne({
        gateway: candidateGateway.code,
        authority: candidateCallback.authority,
      });

      if (!candidatePayment) {
        continue;
      }

      gateway = candidateGateway;
      callback = candidateCallback;
      payment = candidatePayment;

      break;
    }

    // No matching payment was found.
    if (!gateway || !callback || !payment) {
      return redirectResult(request, "invalid");
    }

    resolvedOrderId = payment.orderId.toString();

    // Already verified.
    if (payment.status === "paid") {
      return redirectResult(
        request,
        "success",
        resolvedOrderId,
      );
    }

    // Previously failed payment.
    if (payment.status === "failed") {
      return redirectResult(
        request,
        "failed",
        resolvedOrderId,
      );
    }

    const isDigipay = gateway.code === "digipay";

    /*
     * DIGIPAY CALLBACK
     *
     * A successful callback must be checked against the
     * payment record before calling the Verify API.
     */

    if (isDigipay) {
      const callbackMatches = isValidDigipayCallback(
        callback,
        payment,
      );

      // Handle a reported failure only when its transaction
      // information matches the original payment.
      if (callback.failed) {
        if (callbackMatches) {
          await payments.updateOne(
            {
              _id: payment._id,
              status: { $in: ["creating", "pending"] },
            },
            {
              $set: {
                status: "failed",
                failureCode: "digipay_payment_failed",
                updatedAt: new Date(),
              },
            },
          );

          return redirectResult(
            request,
            "failed",
            resolvedOrderId,
          );
        }

        return redirectResult(
          request,
          "pending",
          resolvedOrderId,
        );
      }

      /*
       * Empty GET callbacks may occur when the customer
       * cancels the payment.
       *
       * Such callbacks must never be treated as successful
       * payments or as proof of payment failure.
       */
      if (!callback.succeeded || !callbackMatches) {
        return redirectResult(
          request,
          "pending",
          resolvedOrderId,
        );
      }

      /*
       * Save Digipay-specific callback information.
       *
       * These fields are kept on the payment document
       * to support verification and eventual delivery.
       */

      const digipayFields: Record<string, unknown> = {
        trackingCode: callback.transactionId,
        purchaseType: callback.purchaseType,
        updatedAt: new Date(),
      };

      if (callback.isCredit !== undefined) {
        digipayFields.isCredit = callback.isCredit;
      }

      if (callback.creditProvider) {
        digipayFields.creditProvider = callback.creditProvider;
      }

      if (callback.repaymentOption !== undefined) {
        digipayFields.repaymentOption = callback.repaymentOption;
      }

      if (callback.rrn) {
        digipayFields.rrn = callback.rrn;
      }

      await payments.updateOne(
        {
          _id: payment._id,
          status: { $in: ["creating", "pending"] },
        },
        {
          $set: digipayFields,
        },
      );
    } else {
      /*
       * ZARINPAL / BITPAY CALLBACK
       *
       * Preserve their existing callback behavior.
       */

      if (!callback.succeeded) {
        if (callback.failed) {
          await payments.updateOne(
            {
              _id: payment._id,
              status: { $in: ["creating", "pending"] },
            },
            {
              $set: {
                status: "failed",
                failureCode: "gateway_cancelled_or_declined",
                updatedAt: new Date(),
              },
            },
          );
        }

        return redirectResult(
          request,
          callback.failed ? "failed" : "pending",
          resolvedOrderId,
        );
      }
    }

    /*
     * VERIFY PAYMENT
     *
     * Digipay requires the actual purchase type received
     * through its callback.
     */

    const verification = await gateway.verifyPayment({
      authority: callback.authority,
      transactionId: callback.transactionId,
      factorId: payment.factorId,
      amountRial: payment.amountRial,
      orderId: resolvedOrderId,
      purchaseType: callback.purchaseType,
    });

    if (!verification.success) {
      console.error("[PAYMENT_VERIFICATION_FAILED]", {
        gateway: gateway.code,
        paymentId: payment._id.toString(),
        orderId: resolvedOrderId,
      });

      return redirectResult(
        request,
        "pending",
        resolvedOrderId,
      );
    }

    /*
     * VERIFIED PAYMENT
     *
     * Only after successful gateway verification can
     * the order be marked as paid.
     */

    const verifiedAt = new Date();

    const orderUpdate = await orders.updateOne(
      {
        _id: payment.orderId,
        userId: payment.userId,
        status: "pending_payment",
      },
      {
        $set: {
          status: "paid",
          paidAt: verifiedAt,
          updatedAt: verifiedAt,
        },
      },
    );

    /*
     * If the order could not be updated, inspect its
     * current state to handle duplicate callbacks and
     * unexpected order states.
     */

    if (orderUpdate.matchedCount === 0) {
      const currentOrder = await orders.findOne({
        _id: payment.orderId,
        userId: payment.userId,
      });

      if (currentOrder && currentOrder.status !== "paid") {
        await orders.updateOne(
          {
            _id: payment.orderId,
            userId: payment.userId,
            status: { $ne: "paid" },
          },
          {
            $set: {
              status: "payment_review",
              updatedAt: verifiedAt,
            },
          },
        );
      }
    }

    /*
     * UPDATE PAYMENT RECORD
     */

    const paymentFields: Record<string, unknown> = {
      status: "paid",
      verifiedAt,
      updatedAt: verifiedAt,
    };

    if (verification.referenceId) {
      paymentFields.referenceId = verification.referenceId;
    }

    /*
     * Preserve Digipay callback information and mark
     * CREDIT / BNPL payments as awaiting delivery.
     */

    if (isDigipay) {
      paymentFields.trackingCode = callback.transactionId;
      paymentFields.purchaseType = callback.purchaseType;

      if (callback.isCredit !== undefined) {
        paymentFields.isCredit = callback.isCredit;
      }

      if (callback.creditProvider) {
        paymentFields.creditProvider = callback.creditProvider;
      }

      if (callback.repaymentOption !== undefined) {
        paymentFields.repaymentOption = callback.repaymentOption;
      }

      if (callback.rrn) {
        paymentFields.rrn = callback.rrn;
      }

      if ([5, 13].includes(callback.purchaseType ?? 0)) {
        paymentFields.deliveryStatus = "pending";
      }
    }

    await payments.updateOne(
      {
        _id: payment._id,
        status: { $ne: "paid" },
      },
      {
        $set: paymentFields,
        $unset: {
          failureCode: "",
        },
      },
    );

    console.info("[PAYMENT_VERIFIED]", {
      gateway: gateway.code,
      paymentId: payment._id.toString(),
      orderId: resolvedOrderId,
      amountRial: payment.amountRial,
      referenceId: verification.referenceId ?? null,
    });

    return redirectResult(
      request,
      "success",
      resolvedOrderId,
    );
  } catch (error) {
    console.error("[PAYMENT_CALLBACK]", error);

    return redirectResult(
      request,
      resolvedOrderId ? "pending" : "invalid",
      resolvedOrderId,
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCallback(request);
}

export async function POST(request: NextRequest) {
  return handleCallback(request);
}