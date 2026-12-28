import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import {
  getZBoomCategories,
  getZBoomProvinces,
  getZBoomWarehouses,
} from "@/lib/shipping/zboom/client";

const noStore = { "Cache-Control": "no-store, max-age=0" };

type RouteContext = {
  params: Promise<{ kind: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  await connection();

  const admin = await getAdminSession(request);
  if (!admin) {
    return NextResponse.json(
      { message: "برای دریافت اطلاعات ارسال، دسترسی مدیریت لازم است." },
      { status: 401, headers: noStore },
    );
  }

  const { kind } = await params;

  try {
    let choices;
    switch (kind) {
      case "warehouses":
        choices = await getZBoomWarehouses();
        break;
      case "categories":
        choices = await getZBoomCategories();
        break;
      case "provinces":
        choices = await getZBoomProvinces();
        break;
      default:
        return NextResponse.json(
          { message: "نوع فهرست درخواستی معتبر نیست." },
          { status: 404, headers: noStore },
        );
    }

    return NextResponse.json({ choices }, { headers: noStore });
  } catch (error) {
    console.error("[ZBOOM_CHOICES_GET]", { kind, error });
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "دریافت اطلاعات زی‌بوم ناموفق بود." },
      { status: 502, headers: noStore },
    );
  }
}
