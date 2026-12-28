import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getCustomerUser } from "@/lib/auth/customer-session";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { getAuthCollections } from "@/lib/mongodb";
import { getPurchasableProduct, isShippingRequiredProduct } from "@/lib/payment/catalog";
import type { OrderItemSnapshot } from "@/lib/payment/types";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const MAX_ORDER_LINES = 10;
const MAX_QUANTITY = 10;

function parseRequestedItems(value: unknown): Array<{ productId: string; quantity: number }> | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_ORDER_LINES) {
    return null;
  }

  const items: Array<{ productId: string; quantity: number }> = [];

  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;

    const data = entry as Record<string, unknown>;

    if (
      typeof data.productId !== "string" ||
      data.productId.length < 1 ||
      data.productId.length > 80 ||
      !Number.isInteger(data.quantity) ||
      (data.quantity as number) < 1 ||
      (data.quantity as number) > MAX_QUANTITY
    ) {
      return null;
    }

    items.push({ productId: data.productId, quantity: data.quantity as number });
  }

  return items;
}

export async function GET(request: NextRequest) {
  await connection();

  const user = await getCustomerUser(request);

  if (!user) {
    return NextResponse.json(
      { message: "برای مشاهده سفارش‌ها وارد حساب کاربری شوید." },
      { status: 401, headers: noStore },
    );
  }

  try {
    const { orders } = await getAuthCollections();
    const documents = await orders
      .find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json(
      {
        orders: documents.map((order) => ({
          id: order._id.toString(),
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
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("[ORDERS_GET]", error);
    return NextResponse.json(
      { message: "دریافت سفارش‌ها ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}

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
      { message: "برای ثبت سفارش ابتدا وارد حساب کاربری شوید." },
      { status: 401, headers: noStore },
    );
  }

  const allowed = await consumeRateLimit(`create-order:${user._id}`, 5, 60_000);

  if (!allowed) {
    return NextResponse.json(
      { message: "تعداد درخواست‌های ثبت سفارش بیش از حد مجاز است." },
      { status: 429, headers: noStore },
    );
  }

  const body = await request.json().catch(() => null);
  const requestedItems = parseRequestedItems(
    body && typeof body === "object" ? (body as Record<string, unknown>).items : null,
  );

  if (!requestedItems) {
    return NextResponse.json(
      { message: "فهرست محصولات یا تعداد آن‌ها معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  const itemMap = new Map<string, number>();

  for (const item of requestedItems) {
    itemMap.set(item.productId, (itemMap.get(item.productId) ?? 0) + item.quantity);
  }

  const orderItems: OrderItemSnapshot[] = [];
  let amountRial = 0;

  for (const [productId, quantity] of itemMap) {
    if (quantity > MAX_QUANTITY) {
      return NextResponse.json(
        { message: "تعداد یک محصول بیش از حد مجاز است." },
        { status: 400, headers: noStore },
      );
    }

    const product = getPurchasableProduct(productId);

    if (!product) {
      return NextResponse.json(
        {
          message: `محصول ${productId} هنوز برای پرداخت آنلاین فعال نشده است. قیمت و وضعیت فروش آن را در تنظیمات سرور مشخص کنید.`,
        },
        { status: 422, headers: noStore },
      );
    }

    const lineTotalRial = product.priceRial * quantity;

    if (!Number.isSafeInteger(lineTotalRial)) {
      return NextResponse.json(
        { message: "مبلغ سفارش معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    amountRial += lineTotalRial;

    if (!Number.isSafeInteger(amountRial)) {
      return NextResponse.json(
        { message: "مبلغ کل سفارش معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    orderItems.push({
      productId,
      title: product.title,
      quantity,
      unitPriceRial: product.priceRial,
      lineTotalRial,
      shippingRequired: product.shippingRequired,
    });
  }

  if (amountRial <= 0) {
    return NextResponse.json(
      { message: "مبلغ سفارش باید بیشتر از صفر باشد." },
      { status: 400, headers: noStore },
    );
  }

  try {
    const { orders } = await getAuthCollections();
    const now = new Date();

    const order = {
      _id: new ObjectId(),
      userId: user._id,
      customer: {
        name: user.name,
        phone: user.phone,
        email: user.email ?? null,
      },
      items: orderItems,
      amountRial,
      currency: "IRR" as const,
      status: "pending_payment" as const,
      createdAt: now,
      updatedAt: now,
    };

    await orders.insertOne(order);

    return NextResponse.json(
      {
        success: true,
        order: {
          id: order._id.toString(),
          items: order.items,
          amountRial: order.amountRial,
          currency: order.currency,
          status: order.status,
          createdAt: order.createdAt.toISOString(),
        },
      },
      { status: 201, headers: noStore },
    );
  } catch (error) {
    console.error("[ORDERS_POST]", error);
    return NextResponse.json(
      { message: "ثبت سفارش ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
