import { connection, NextRequest, NextResponse } from "next/server";

import { getAvailablePaymentGateways } from "@/lib/payment/gateway";
import { getPurchasableProduct } from "@/lib/payment/catalog";
import {
  checkTorobPayEligibility,
  isTorobPayConfigured,
  TOROBPAY_MAX_AMOUNT_RIAL,
  TOROBPAY_MIN_AMOUNT_RIAL,
} from "@/lib/payment/torobpay";

const noStore = { "Cache-Control": "no-store, max-age=0" };

type Method = {
  code: string;
  title: string;
  description: string;
};

export async function GET(request: NextRequest) {
  await connection();

  const methods: Method[] = getAvailablePaymentGateways();
  const productId = request.nextUrl.searchParams.get("productId") ?? "";
  const quantityValue = Number(request.nextUrl.searchParams.get("quantity") ?? "1");
  const product = getPurchasableProduct(productId);

  if (
    isTorobPayConfigured() &&
    product &&
    Number.isInteger(quantityValue) &&
    quantityValue >= 1 &&
    quantityValue <= 10
  ) {
    const amountRial = product.priceRial * quantityValue;

    if (
      Number.isSafeInteger(amountRial) &&
      amountRial >= TOROBPAY_MIN_AMOUNT_RIAL &&
      amountRial <= TOROBPAY_MAX_AMOUNT_RIAL
    ) {
      try {
        const eligibility = await checkTorobPayEligibility(amountRial);

        if (eligibility.eligible === true) {
          methods.push({
            code: "torobpay",
            title: eligibility.title_message?.trim() || "ترب‌پی",
            description:
              eligibility.description?.trim() ||
              "خرید اعتباری و اقساطی از طریق ترب‌پی",
          });
        }
      } catch (error) {
        console.error("[TOROBPAY_ELIGIBILITY]", {
          productId,
          amountRial,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  }

  return NextResponse.json({ methods }, { headers: noStore });
}
