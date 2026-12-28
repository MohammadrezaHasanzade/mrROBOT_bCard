import { ObjectId, type Filter } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { getAuthCollections } from "@/lib/mongodb";
import type { OrderDocument, OrderStatus } from "@/lib/payment/types";
import { isShippingRequiredProduct } from "@/lib/payment/catalog";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const PAGE_SIZE = 30;
const ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "paid",
  "cancelled",
  "expired",
  "payment_review",
];

function parsePage(value: string | null) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  await connection();

  const admin = await getAdminSession(request);

  if (!admin) {
    return NextResponse.json(
      { message: "برای مشاهده سفارش‌های مشتریان دسترسی مدیریت لازم است." },
      { status: 401, headers: noStore },
    );
  }

  try {
    const params = request.nextUrl.searchParams;
    const page = parsePage(params.get("page"));
    const rawStatus = params.get("status") ?? "paid";
    const search = (params.get("q") ?? "").trim().slice(0, 100);

    const filter: Filter<OrderDocument> = {};

    if (rawStatus !== "all" && ORDER_STATUSES.includes(rawStatus as OrderStatus)) {
      filter.status = rawStatus as OrderStatus;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      const alternatives: Filter<OrderDocument>[] = [
        { "customer.name": regex },
        { "customer.phone": regex },
        { "items.title": regex },
      ];

      if (ObjectId.isValid(search)) {
        alternatives.push({ _id: new ObjectId(search) });
      }

      filter.$or = alternatives;
    }

    const { orders } = await getAuthCollections();

    const [documents, total] = await Promise.all([
      orders
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .toArray(),
      orders.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        orders: documents.map((order) => ({
          id: order._id.toString(),
          customer: {
            name: order.customer.name,
            phone: order.customer.phone,
            email: order.customer.email,
          },
          items: order.items.map((item) => ({
            ...item,
            shippingRequired: item.shippingRequired ?? isShippingRequiredProduct(item.productId),
          })),
          zboomShipment: order.zboomShipment ? {
            ...order.zboomShipment,
            requestedAt: order.zboomShipment.requestedAt.toISOString(),
            updatedAt: order.zboomShipment.updatedAt.toISOString(),
          } : null,
          amountRial: order.amountRial,
          currency: order.currency,
          status: order.status,
          createdAt: order.createdAt.toISOString(),
          paidAt: order.paidAt?.toISOString() ?? null,
        })),
        page,
        pageSize: PAGE_SIZE,
        total,
        hasMore: page * PAGE_SIZE < total,
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("[ADMIN_ORDERS_GET]", error);
    return NextResponse.json(
      { message: "دریافت سفارش‌های مشتریان ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
