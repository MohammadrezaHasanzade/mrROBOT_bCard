import { NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import {
  normalizeIranPhone,
  normalizeName,
  isSameOriginRequest,
} from "@/lib/auth/helpers";

import { consumeRateLimit } from "@/lib/auth/rate-limit";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

function getClientIp(request: NextRequest) {
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore }
      );
    }

    const body = await request.json().catch(() => null);

    const name = normalizeName(body?.name);
    const phone = normalizeIranPhone(body?.phone);

    if (!name || !phone) {
      return NextResponse.json(
        { message: "نام یا شماره موبایل معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const phoneAllowed = await consumeRateLimit(
      `profile-check:phone:${phone}`,
      8,
      60 * 60 * 1000
    );

    const ipAllowed = await consumeRateLimit(
      `profile-check:ip:${getClientIp(request)}`,
      30,
      60 * 60 * 1000
    );

    if (!phoneAllowed || !ipAllowed) {
      return NextResponse.json(
        { message: "تعداد درخواست‌ها بیش از حد مجاز است." },
        { status: 429, headers: noStore }
      );
    }

    const { users } = await getAuthCollections();

    const user = await users.findOne(
      { phone },
      {
        projection: {
          _id: 1,
          passwordHash: 1,
        },
      }
    );

    return NextResponse.json(
      {
        exists: Boolean(user),
        canLogin: Boolean(user?.passwordHash),
        message: user
          ? user.passwordHash
            ? "این شماره قبلاً ثبت شده است. رمز عبور خود را وارد کنید."
            : "این شماره قبلاً ثبت شده اما هنوز رمز عبور ندارد. برای بازیابی حساب با مدیریت تماس بگیرید."
          : "شماره ثبت نشده است. برای ادامه رمز عبور تعیین کنید.",
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error("[PROFILE_CHECK]", error);

    return NextResponse.json(
      { message: "بررسی اطلاعات با خطا مواجه شد." },
      { status: 500, headers: noStore }
    );
  }
}