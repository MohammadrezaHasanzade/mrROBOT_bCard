import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { getZBoomCities } from "@/lib/shipping/zboom/client";

const noStore = { "Cache-Control": "no-store, max-age=0" };

type RouteContext = {
  params: Promise<{ provinceId: string }>;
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

  const { provinceId: rawProvinceId } = await params;
  const provinceId = Number(rawProvinceId);

  if (!Number.isSafeInteger(provinceId) || provinceId <= 0) {
    return NextResponse.json(
      { message: "شناسه استان معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  try {
    const choices = await getZBoomCities(provinceId);
    return NextResponse.json({ choices }, { headers: noStore });
  } catch (error) {
    console.error("[ZBOOM_CITIES_GET]", { provinceId, error });
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "دریافت شهرها از زی‌بوم ناموفق بود." },
      { status: 502, headers: noStore },
    );
  }
}
