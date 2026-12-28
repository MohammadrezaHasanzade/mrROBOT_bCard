import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { getAuthCollections } from "@/lib/mongodb";
import { isShippingRequiredProduct } from "@/lib/payment/catalog";
import { assertZBoomConfigured, createZBoomParcel, ZBoomApiError } from "@/lib/shipping/zboom/client";
import type { ZBoomReceiver, ZBoomStoredShipment } from "@/lib/shipping/zboom/types";

const noStore = { "Cache-Control": "no-store, max-age=0" };

function positiveInteger(value: unknown) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function nonNegativeInteger(value: unknown) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function parseReceiver(value: unknown): ZBoomReceiver | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;

  const fullName = typeof data.fullName === "string" ? data.fullName.trim() : "";
  const mobile = typeof data.mobile === "string" ? data.mobile.replace(/\s/g, "") : "";
  const address = typeof data.address === "string" ? data.address.trim() : "";
  const no = typeof data.no === "string" ? data.no.trim() : "";
  const unit = typeof data.unit === "string" ? data.unit.trim() : "";
  const postalCode = typeof data.postalCode === "string" ? data.postalCode.replace(/\s/g, "") : "";
  const latitudeRaw = data.latitude;
  const longitudeRaw = data.longitude;
  const latitude = latitudeRaw === "" || latitudeRaw === null || latitudeRaw === undefined ? Number.NaN : Number(latitudeRaw);
  const longitude = longitudeRaw === "" || longitudeRaw === null || longitudeRaw === undefined ? Number.NaN : Number(longitudeRaw);
  const provinceId = positiveInteger(data.provinceId);
  const cityId = positiveInteger(data.cityId);

  if (
    fullName.length < 2 || fullName.length > 120 ||
    !/^09\d{9}$/.test(mobile) ||
    address.length < 8 || address.length > 1000 ||
    no.length < 1 || no.length > 30 ||
    unit.length < 1 || unit.length > 30 ||
    !/^\d{10}$/.test(postalCode) ||
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
    !provinceId || !cityId
  ) {
    return null;
  }

  return {
    fullName,
    mobile,
    address,
    no,
    unit,
    postalCode,
    latitude,
    longitude,
    provinceId,
    cityId,
  };
}

export async function POST(request: NextRequest) {
  await connection();

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "درخواست نامعتبر است." },
      { status: 403, headers: noStore },
    );
  }

  const admin = await getAdminSession(request);
  if (!admin) {
    return NextResponse.json(
      { message: "برای ثبت مرسوله دسترسی مدیریت لازم است." },
      { status: 401, headers: noStore },
    );
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { message: "اطلاعات درخواست معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  const data = body as Record<string, unknown>;
  const orderId = typeof data.orderId === "string" ? data.orderId : "";
  const warehouseId = nonNegativeInteger(data.warehouseId);
  const categoryId = positiveInteger(data.categoryId);
  const requiredBarcodeCount = positiveInteger(data.requiredBarcodeCount);
  const receiver = parseReceiver(data.receiver);
  const isFragile = data.isFragile === true;
  const allowReceiverToFillDetails = data.allowReceiverToFillDetails === true;

  if (
    !ObjectId.isValid(orderId) ||
    warehouseId === null ||
    !categoryId ||
    !requiredBarcodeCount ||
    !receiver ||
    typeof data.isFragile !== "boolean" ||
    typeof data.allowReceiverToFillDetails !== "boolean"
  ) {
    return NextResponse.json(
      { message: "اطلاعات مرسوله کامل یا معتبر نیست. مشخصات گیرنده، کدپستی و مختصات را بررسی کن." },
      { status: 400, headers: noStore },
    );
  }

  const { orders } = await getAuthCollections();
  const objectId = new ObjectId(orderId);
  const order = await orders.findOne({ _id: objectId });

  if (!order) {
    return NextResponse.json(
      { message: "سفارش موردنظر پیدا نشد." },
      { status: 404, headers: noStore },
    );
  }

  if (order.status !== "paid") {
    return NextResponse.json(
      { message: "ثبت مرسوله فقط برای سفارش پرداخت‌شده مجاز است." },
      { status: 409, headers: noStore },
    );
  }

  const physicalItems = order.items.filter((item) =>
    item.shippingRequired ?? isShippingRequiredProduct(item.productId),
  );
  if (physicalItems.length === 0) {
    return NextResponse.json(
      { message: "این سفارش کالای فیزیکی برای ارسال ندارد." },
      { status: 422, headers: noStore },
    );
  }

  if (order.zboomShipment?.status === "created") {
    return NextResponse.json(
      { message: "برای این سفارش قبلاً مرسوله ثبت شده است.", shipment: order.zboomShipment },
      { status: 409, headers: noStore },
    );
  }

  if (order.zboomShipment?.status === "creating" || order.zboomShipment?.status === "unknown") {
    return NextResponse.json(
      { message: "وضعیت درخواست قبلی مشخص نیست. برای جلوگیری از ثبت تکراری، ابتدا پنل زی‌بوم را با شناسه سفارش بررسی کن.", shipment: order.zboomShipment },
      { status: 409, headers: noStore },
    );
  }

  const value = physicalItems.reduce((sum, item) => sum + item.lineTotalRial, 0);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return NextResponse.json(
      { message: "ارزش کالای فیزیکی سفارش معتبر نیست." },
      { status: 422, headers: noStore },
    );
  }

  try {
    assertZBoomConfigured();
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "تنظیمات زی‌بوم کامل نیست." },
      { status: 503, headers: noStore },
    );
  }

  const attemptId = crypto.randomUUID();
  const requestedAt = new Date();
  const claim = await orders.updateOne(
    {
      _id: objectId,
      status: "paid",
      $or: [
        { zboomShipment: { $exists: false } },
        { "zboomShipment.status": "failed" },
      ],
    },
    {
      $set: {
        zboomShipment: {
          status: "creating",
          attemptId,
          requestedAt,
          updatedAt: requestedAt,
        } satisfies ZBoomStoredShipment,
      },
    },
  );

  if (claim.modifiedCount !== 1) {
    return NextResponse.json(
      { message: "درخواست ثبت مرسوله هم‌زمان در حال انجام است؛ وضعیت سفارش را تازه‌سازی کن." },
      { status: 409, headers: noStore },
    );
  }

  try {
    const result = await createZBoomParcel({
      isFragile,
      allowReceiverToFillDetails,
      externalId: order._id.toString(),
      requiredBarcodeCount,
      value,
      warehouseId,
      categoryId,
      boxSizeId: 1,
      receiver,
    });

    const shipment: ZBoomStoredShipment = {
      status: "created",
      attemptId,
      requestedAt,
      updatedAt: new Date(),
      orderId: result.orderId,
      orderCode: result.orderCode,
      warehouseId: result.warehouseId,
      parcels: result.parcels,
    };

    await orders.updateOne(
      { _id: objectId, "zboomShipment.attemptId": attemptId },
      { $set: { zboomShipment: shipment, updatedAt: new Date() } },
    );

    return NextResponse.json({ success: true, shipment }, { headers: noStore });
  } catch (error) {
    const status = error instanceof ZBoomApiError && error.status < 500 ? "failed" : "unknown";
    const message = error instanceof Error ? error.message : "ثبت مرسوله در زی‌بوم ناموفق بود.";
    const shipment: ZBoomStoredShipment = {
      status,
      attemptId,
      requestedAt,
      updatedAt: new Date(),
      errorMessage: message.slice(0, 500),
    };

    await orders.updateOne(
      { _id: objectId, "zboomShipment.attemptId": attemptId },
      { $set: { zboomShipment: shipment, updatedAt: new Date() } },
    );

    console.error("[ZBOOM_CREATE]", { orderId, status, error });
    return NextResponse.json(
      {
        message: status === "unknown"
          ? "پاسخ قطعی از زی‌بوم دریافت نشد. برای جلوگیری از ثبت تکراری، ابتدا وضعیت سفارش را در پنل زی‌بوم بررسی کن."
          : message,
        shipment,
      },
      { status: status === "unknown" ? 504 : 502, headers: noStore },
    );
  }
}
