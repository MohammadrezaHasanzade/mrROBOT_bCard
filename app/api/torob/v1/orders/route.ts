import { connection, NextRequest, NextResponse } from "next/server";
import type { Filter } from "mongodb";

import { getAuthCollections } from "@/lib/mongodb";
import type { OrderDocument } from "@/lib/payment/types";
import { verifyTorobTokenDetailed } from "@/lib/torob/auth";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const MAX_LIMIT = 1000;

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status, headers: noStore },
  );
}

function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const fallback = "https://mrrobot-bcard.vercel.app";
  const value = configured || fallback;
  return value.replace(/\/+$/, "");
}

function toUtcIso(value: Date) {
  return value.toISOString();
}

export async function GET(request: NextRequest) {
  await connection();

  if (process.env.TOROB_ORDER_TRACKING_ENABLED !== "true") {
    return jsonError("Torob order tracking is disabled for this shop.", 403);
  }

  // const tokenVersion = request.headers.get("x-torob-token-version");
  // const token = request.headers.get("x-torob-token");
  // const host = request.headers.get("host");

  // if (tokenVersion !== "1" || !token || !host || !verifyTorobToken(token, host)) {
  //   return jsonError("Unauthorized Torob request.", 401);
  // }

  const tokenVersion = request.headers.get("x-torob-token-version");

  const token = (request.headers.get("x-torob-token") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();

  const host = request.headers.get("host") ?? "";

  console.info("[TOROB_REQUEST]", {
    host,
    forwardedHost: request.headers.get("x-forwarded-host"),
    tokenVersion,
    hasToken: Boolean(token),
    tokenLength: token.length,
    query: Object.fromEntries(request.nextUrl.searchParams.entries()),
  });

  if (tokenVersion !== "1" || !token || !host) {
    console.error("[TOROB_AUTH_HEADERS_INVALID]", {
      host,
      tokenVersion,
      hasToken: Boolean(token),
    });

    return jsonError("Unauthorized Torob request.", 401);
  }

  const authResult = verifyTorobTokenDetailed(token, host);

  if (!authResult.valid) {
    console.error("[TOROB_AUTH_REJECTED]", {
      host,
      ...authResult,
    });

    return jsonError("Unauthorized Torob request.", 401);
  }

  const params = request.nextUrl.searchParams;
  const rawTimestamp = params.get("purchase_timestamp_gt");
  const rawLimit = params.get("limit");

  if (!rawTimestamp || !rawLimit) {
    return jsonError("purchase_timestamp_gt and limit are required.", 400);
  }

  const purchaseTimestamp = new Date(rawTimestamp);
  if (!Number.isFinite(purchaseTimestamp.getTime())) {
    return jsonError(
      "purchase_timestamp_gt must be a valid ISO 8601 timestamp.",
      400,
    );
  }

  const limit = Number(rawLimit);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    return jsonError("limit must be an integer between 1 and 1000.", 400);
  }

  try {
    const { orders } = await getAuthCollections();

    const filter: Filter<OrderDocument> = {
      torobClid: { $type: "string", $ne: "" },
      createdAt: { $gt: purchaseTimestamp },
      $or: [
        { status: "paid" },
        { status: "cancelled", paidAt: { $type: "date" } },
      ],
    };

    const documents = await orders
      .find(filter)
      .sort({ createdAt: 1, _id: 1 })
      .limit(limit)
      .toArray();

    const siteUrl = getSiteUrl();
    const data = documents.map((order) => ({
      purchase_timestamp: toUtcIso(order.createdAt),
      last_updated_timestamp: toUtcIso(order.updatedAt ?? order.createdAt),
      torob_clid: order.torobClid!,
      status: order.status === "cancelled" ? "cancelled" : "completed",
      order_value: Math.round(order.amountRial / 10),
      phone_number: order.customer.phone,
      products: order.items.map((item) => ({
        product_url: `${siteUrl}/catalog/${encodeURIComponent(item.productId)}`,
        product_price: Math.round(item.unitPriceRial / 10),
        quantity: item.quantity,
      })),
    }));

    return NextResponse.json(
      { success: true, data },
      {
        status: 200,
        headers: { ...noStore, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("[TOROB_ORDERS_GET]", error);
    return jsonError("Unable to retrieve Torob orders.", 500);
  }
}
