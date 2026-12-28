import { isShippingRequiredProduct } from "@/lib/payment/catalog";
import { connection, NextRequest, NextResponse } from "next/server";

import { getCustomerUser } from "@/lib/auth/customer-session";
import { getAuthCollections } from "@/lib/mongodb";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const PAGE_SIZE = 30;

function parsePage(value: string | null) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

export async function GET(request: NextRequest) {
  await connection();

  const user = await getCustomerUser(request);

  if (!user) {
    return NextResponse.json(
      { message: "برای مشاهده سوابق خرید ابتدا وارد حساب کاربری شوید." },
      { status: 401, headers: noStore },
    );
  }

  try {
    const page = parsePage(request.nextUrl.searchParams.get("page"));
    const { orders } = await getAuthCollections();
    const filter = { userId: user._id };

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
    console.error("[ORDER_HISTORY_GET]", error);
    return NextResponse.json(
      { message: "دریافت سوابق خرید ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
