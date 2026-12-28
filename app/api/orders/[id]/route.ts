import { isShippingRequiredProduct } from "@/lib/payment/catalog";
import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getCustomerUser } from "@/lib/auth/customer-session";
import { getAuthCollections } from "@/lib/mongodb";

const noStore = { "Cache-Control": "no-store, max-age=0" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  await connection();

  const user = await getCustomerUser(request);

  if (!user) {
    return NextResponse.json(
      { message: "برای مشاهده سفارش وارد حساب کاربری شوید." },
      { status: 401, headers: noStore },
    );
  }

  const { id } = await params;

  if (!ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "شناسه سفارش معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  try {
    const { orders, payments } = await getAuthCollections();
    const orderId = new ObjectId(id);

    const order = await orders.findOne({ _id: orderId, userId: user._id });

    if (!order) {
      return NextResponse.json(
        { message: "سفارش موردنظر پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    const attempts = await payments
      .find({ orderId, userId: user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray();

    return NextResponse.json(
      {
        order: {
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
        },
        payments: attempts.map((payment) => ({
          id: payment._id.toString(),
          gateway: payment.gateway,
          amountRial: payment.amountRial,
          status: payment.status,
          referenceId: payment.referenceId ?? null,
          createdAt: payment.createdAt.toISOString(),
          verifiedAt: payment.verifiedAt?.toISOString() ?? null,
        })),
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("[ORDER_DETAIL_GET]", error);
    return NextResponse.json(
      { message: "دریافت جزئیات سفارش ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
