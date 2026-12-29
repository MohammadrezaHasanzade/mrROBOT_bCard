import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getCustomerUser } from "@/lib/auth/customer-session";
import { normalizeDigits, isSameOriginRequest } from "@/lib/auth/helpers";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { getAuthCollections } from "@/lib/mongodb";
import {
  createTorobPayPaymentToken,
  checkTorobPayEligibility,
  isTorobPayConfigured,
  TOROBPAY_MAX_AMOUNT_RIAL,
  TOROBPAY_MIN_AMOUNT_RIAL,
} from "@/lib/payment/torobpay";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const MAX_ADDRESS_LENGTH = 500;

function cleanText(value: unknown, min: number, max: number): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.normalize("NFC").trim().replace(/\s+/g, " ");
  return normalized.length >= min && normalized.length <= max ? normalized : null;
}

function normalizeDigitsOnly(value: string): string {
  return normalizeDigits(value).replace(/\D/g, "");
}

function normalizeMobile(value: string): string | null {
  const digits = normalizeDigitsOnly(value);
  if (/^09\d{9}$/.test(digits)) return digits;
  if (/^9\d{9}$/.test(digits)) return `0${digits}`;
  if (/^989\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  if (/^00989\d{9}$/.test(digits)) return `0${digits.slice(4)}`;
  return null;
}

function getProductCategory(productId: string): string {
  if (productId.includes("stand")) return "استند و تجهیزات تبلیغاتی";
  if (productId.includes("website")) return "طراحی وب‌سایت و خدمات نرم‌افزاری";
  if (productId.includes("logo")) return "طراحی گرافیک";
  if (productId.includes("agent")) return "خدمات نرم‌افزاری";
  return "خدمات دیجیتال";
}

export async function POST(request: NextRequest) {
  await connection();

  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403, headers: noStore });
  }

  const user = await getCustomerUser(request);
  if (!user) {
    return NextResponse.json({ message: "برای پرداخت ابتدا وارد حساب کاربری شوید." }, { status: 401, headers: noStore });
  }

  if (!isTorobPayConfigured()) {
    return NextResponse.json({ message: "اطلاعات اتصال ترب‌پی روی سرور تنظیم نشده است." }, { status: 503, headers: noStore });
  }

  const allowed = await consumeRateLimit(`torobpay-request:${user._id}`, 5, 60_000);
  if (!allowed) {
    return NextResponse.json({ message: "تعداد درخواست‌های پرداخت بیش از حد مجاز است." }, { status: 429, headers: noStore });
  }

  const body: unknown = await request.json().catch(() => null);
  const data = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const orderIdValue = data?.orderId;

  if (typeof orderIdValue !== "string" || !ObjectId.isValid(orderIdValue)) {
    return NextResponse.json({ message: "شناسه سفارش معتبر نیست." }, { status: 400, headers: noStore });
  }

  const address = cleanText(data?.address, 8, MAX_ADDRESS_LENGTH);
  const city = cleanText(data?.city, 2, 80);
  const province = cleanText(data?.province, 2, 80);
  const postalCode = typeof data?.postalCode === "string"
    ? normalizeDigitsOnly(data.postalCode)
    : "";
  const mobile = normalizeMobile(user.phone);

  if (!address || !city || !province || !/^\d{10}$/.test(postalCode)) {
    return NextResponse.json(
      { message: "آدرس، استان، شهر و کدپستی ۱۰ رقمی را به‌درستی وارد کن." },
      { status: 400, headers: noStore },
    );
  }

  if (!mobile) {
    return NextResponse.json({ message: "شماره موبایل حساب کاربری معتبر نیست." }, { status: 400, headers: noStore });
  }

  try {
    const { orders, payments } = await getAuthCollections();
    const orderId = new ObjectId(orderIdValue);
    const order = await orders.findOne({ _id: orderId, userId: user._id });

    if (!order) {
      return NextResponse.json({ message: "سفارش پیدا نشد." }, { status: 404, headers: noStore });
    }

    if (order.status !== "pending_payment" || !Number.isSafeInteger(order.amountRial) || order.amountRial <= 0) {
      return NextResponse.json({ message: "این سفارش در وضعیت قابل پرداخت نیست." }, { status: 409, headers: noStore });
    }

    if (order.amountRial < TOROBPAY_MIN_AMOUNT_RIAL || order.amountRial > TOROBPAY_MAX_AMOUNT_RIAL) {
      return NextResponse.json({ message: "مبلغ سفارش خارج از محدوده مجاز ترب‌پی است." }, { status: 422, headers: noStore });
    }

    const eligibility = await checkTorobPayEligibility(order.amountRial);
    if (eligibility.eligible !== true) {
      return NextResponse.json({ message: "این سفارش در حال حاضر واجد شرایط خرید اعتباری ترب‌پی نیست." }, { status: 422, headers: noStore });
    }

    const activePayment = await payments.findOne({
      orderId,
      userId: user._id,
      status: { $in: ["creating", "pending"] },
    });

    if (activePayment) {
      if (
        activePayment.gateway === "torobpay" &&
        activePayment.status === "pending" &&
        activePayment.paymentUrl
      ) {
        return NextResponse.json({ success: true, paymentUrl: activePayment.paymentUrl, reused: true }, { headers: noStore });
      }

      return NextResponse.json(
        { message: "برای این سفارش یک تراکنش فعال وجود دارد. ابتدا همان تراکنش را تعیین تکلیف کن." },
        { status: 409, headers: noStore },
      );
    }

    const now = new Date();
    const paymentId = new ObjectId();
    const transactionId = randomBytes(16).toString("hex");
    const defaultCallbackUrl = new URL(
      "/api/payments/torobpay/callback",
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin,
    );
    const callbackUrl = new URL(
      process.env.TOROBPAY_CALLBACK_URL?.trim() || defaultCallbackUrl.toString(),
    );

    if (process.env.NODE_ENV === "production" && callbackUrl.protocol !== "https:") {
      return NextResponse.json({ message: "آدرس بازگشت ترب‌پی باید HTTPS باشد." }, { status: 500, headers: noStore });
    }

    await payments.insertOne({
      _id: paymentId,
      orderId,
      userId: user._id,
      gateway: "torobpay",
      factorId: transactionId,
      amountRial: order.amountRial,
      status: "creating",
      createdAt: now,
      updatedAt: now,
    });

    try {
      const tokenResponse = await createTorobPayPaymentToken({
        amountRial: order.amountRial,
        transactionId,
        returnURL: callbackUrl.toString(),
        mobile,
        registrationPhoneNumber: mobile,
        customerFullName: user.name,
        address,
        postalCode,
        city,
        province,
        cartList: [
          {
            cartId: order._id.toString(),
            totalAmount: order.amountRial,
            cartItems: order.items.map((item) => ({
              id: item.productId,
              name: item.title,
              count: item.quantity,
              amount: item.unitPriceRial,
              category: getProductCategory(item.productId),
            })),
          },
        ],
      });

      if (!tokenResponse.paymentToken || !tokenResponse.paymentPageUrl) {
        throw new Error("پاسخ ترب‌پی شامل توکن یا آدرس پرداخت نیست.");
      }

      let paymentUrl: URL;
      try {
        paymentUrl = new URL(tokenResponse.paymentPageUrl);
      } catch {
        throw new Error("آدرس صفحه پرداخت ترب‌پی معتبر نیست.");
      }

      if (paymentUrl.protocol !== "https:") {
        throw new Error("آدرس صفحه پرداخت ترب‌پی امن نیست.");
      }

      await payments.updateOne(
        { _id: paymentId, status: "creating" },
        {
          $set: {
            authority: tokenResponse.paymentToken,
            paymentUrl: paymentUrl.toString(),
            status: "pending",
            updatedAt: new Date(),
          },
        },
      );

      return NextResponse.json(
        { success: true, paymentUrl: paymentUrl.toString(), paymentId: paymentId.toString(), gateway: "torobpay", reused: false },
        { headers: noStore },
      );
    } catch (error) {
      await payments.updateOne(
        { _id: paymentId, status: "creating" },
        { $set: { status: "failed", failureCode: "torobpay_token_request_failed", updatedAt: new Date() } },
      );
      console.error("[TOROBPAY_CREATE]", {
        orderId: orderId.toString(),
        message: error instanceof Error ? error.message : "Unknown error",
      });
      return NextResponse.json({ message: error instanceof Error ? error.message : "ایجاد پرداخت ترب‌پی ناموفق بود." }, { status: 502, headers: noStore });
    }
  } catch (error) {
    console.error("[TOROBPAY_REQUEST]", error);
    return NextResponse.json({ message: "آماده‌سازی پرداخت ترب‌پی ناموفق بود." }, { status: 500, headers: noStore });
  }
}
