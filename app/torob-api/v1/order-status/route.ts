import { connection, NextRequest, NextResponse } from "next/server";
import type { Filter } from "mongodb";

import { getAuthCollections } from "@/lib/mongodb";
import type { OrderDocument, OrderStatus } from "@/lib/payment/types";
import { verifyTorobTokenDetailed } from "@/lib/torob/auth";

const noStore = {
  "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate",
  Pragma: "no-cache",
};

const MAX_ORDERS = 100;
const SIX_MONTHS = 6;
const API_VERSION = "torob_order_status_api_v1";

type TorobOrderStatus =
  | "WAITING_FOR_USER_PAYMENT"
  | "WAITING_FOR_SHOP"
  | "PROCESSING"
  | "SHIPPED"
  | "CANCELED_PAID"
  | "CANCELED_UNPAID";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function getSixMonthsAgo(now: Date) {
  const result = new Date(now);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() - SIX_MONTHS);
  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(day, lastDayOfTargetMonth));
  return result;
}

function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || "https://mrrobot-bcard.vercel.app").replace(/\/+$/, "");
}

function getOrderStatus(order: OrderDocument): {
  status: TorobOrderStatus;
  explanation: string;
} {
  switch (order.status as OrderStatus) {
    case "pending_payment":
      return {
        status: "WAITING_FOR_USER_PAYMENT",
        explanation: "سفارش شما ثبت شده و در انتظار پرداخت است. پس از پرداخت موفق، وضعیت سفارش به‌روزرسانی می‌شود.",
      };

    case "payment_review":
      return {
        status: "WAITING_FOR_SHOP",
        explanation: "وضعیت پرداخت سفارش در حال بررسی است. پس از بررسی و تأیید فروشگاه، وضعیت سفارش به‌روزرسانی می‌شود.",
      };

    case "expired":
      return {
        status: "CANCELED_UNPAID",
        explanation: "مهلت پرداخت سفارش به پایان رسیده و سفارش بدون پرداخت لغو شده است.",
      };

    case "cancelled":
      return order.paidAt
        ? {
            status: "CANCELED_PAID",
            explanation: "سفارش پس از پرداخت لغو شده است. برای اطلاع از وضعیت بازگشت وجه با پشتیبانی فروشگاه تماس بگیرید.",
          }
        : {
            status: "CANCELED_UNPAID",
            explanation: "سفارش پیش از پرداخت لغو شده است و مبلغی بابت آن پرداخت نشده است.",
          };

    case "paid": {
      const shipment = order.zboomShipment;
      if (shipment?.status === "created") {
        const barcodes = shipment.parcels?.map((parcel) => parcel.barcode).filter(Boolean) ?? [];
        const shipmentCode = shipment.orderCode ? ` کد مرسوله زی‌بوم: ${shipment.orderCode}.` : "";
        const barcodeText = barcodes.length
          ? ` بارکد مرسوله: ${barcodes.join("، ")}.`
          : "";

        return {
          status: "PROCESSING",
          explanation: `پرداخت سفارش تأیید شده و مرسوله در زی‌بوم ثبت شده است. سفارش در مرحله آماده‌سازی و تحویل به شرکت حمل‌ونقل قرار دارد.${shipmentCode}${barcodeText}`,
        };
      }

      return {
        status: "WAITING_FOR_SHOP",
        explanation: "پرداخت سفارش با موفقیت تأیید شده است و سفارش در انتظار تأیید و اقدام فروشگاه قرار دارد.",
      };
    }

    default:
      return {
        status: "WAITING_FOR_SHOP",
        explanation: "وضعیت سفارش در حال بررسی توسط فروشگاه است.",
      };
  }
}

export async function GET(request: NextRequest) {
  await connection();

  if (process.env.TOROB_ORDER_TRACKING_ENABLED !== "true") {
    return errorResponse("Order status endpoint is disabled", 403);
  }

  const token = (request.headers.get("x-torob-token") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  if (!token) {
    return errorResponse("X-Torob-Token header is required.", 401);
  }

  const tokenVersion = request.headers.get("x-torob-token-version");
  const host = request.headers.get("host");

  const authResult =
    tokenVersion === "1" && host
      ? verifyTorobTokenDetailed(token, host)
      : { valid: false as const, reason: "invalid_token_version_or_host" };

  if (!authResult.valid) {
    console.warn("[TOROB_ORDER_STATUS_AUTH_FAILED]", {
      host,
      tokenVersion,
      tokenLength: token.length,
      ...authResult,
    });
    return errorResponse("The provided Torob token is invalid.", 401);
  }

  const rawPhone = request.nextUrl.searchParams.get("customer_phone");
  if (!rawPhone?.trim()) {
    return errorResponse("customer_phone parameter is required", 400);
  }

  const customerPhone = normalizeDigits(rawPhone.trim());
  if (!/^09\d{9}$/.test(customerPhone)) {
    return errorResponse(
      "customer_phone must be a valid 11-digit Iranian mobile number starting with 09",
      400,
    );
  }

  try {
    const { orders } = await getAuthCollections();
    const now = new Date();
    const sixMonthsAgo = getSixMonthsAgo(now);

    const filter: Filter<OrderDocument> = {
      "customer.phone": customerPhone,
      createdAt: { $gte: sixMonthsAgo },
    };

    const documents = await orders
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(MAX_ORDERS)
      .toArray();

    const siteUrl = getSiteUrl();
    const data = documents.map((order) => {
      const mapped = getOrderStatus(order);
      return {
        order_number: `ORD-${order._id.toString().toUpperCase()}`,
        order_url: `${siteUrl}/notifications`,
        order_date: order.createdAt.toISOString(),
        order_status: mapped.status,
        customer_name: order.customer.name.slice(0, 200),
        customer_phone: customerPhone,
        total_amount: Math.round(order.amountRial / 10),
        explanation: mapped.explanation.slice(0, 2000),
      };
    });

    console.info("[TOROB_ORDER_STATUS_SUCCESS]", {
      host,
      orderCount: data.length,
      phoneSuffix: customerPhone.slice(-4),
    });

    return NextResponse.json(
      {
        api_version: API_VERSION,
        total_orders: data.length,
        orders: data,
      },
      { status: 200, headers: { ...noStore, "Content-Type": "application/json; charset=utf-8" } },
    );
  } catch (error) {
    console.error("[TOROB_ORDER_STATUS_GET]", error);
    return errorResponse("Could not retrieve customer orders.", 500);
  }
}
