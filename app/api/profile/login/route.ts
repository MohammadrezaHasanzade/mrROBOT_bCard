import { NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";

import {
  normalizeIranPhone,
  isSameOriginRequest,
  publicUser,
} from "@/lib/auth/helpers";

import { verifyPassword } from "@/lib/auth/password";
import { createCustomerSession } from "@/lib/auth/customer-session";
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

    const phone = normalizeIranPhone(body?.phone);

    const password =
      typeof body?.password === "string"
        ? body.password
        : "";

    if (!phone || !password || password.length > 256) {
      return NextResponse.json(
        { message: "اطلاعات ورود معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const phoneAllowed = await consumeRateLimit(
      `profile-login:phone:${phone}`,
      5,
      15 * 60 * 1000
    );

    const ipAllowed = await consumeRateLimit(
      `profile-login:ip:${getClientIp(request)}`,
      20,
      15 * 60 * 1000
    );

    if (!phoneAllowed || !ipAllowed) {
      return NextResponse.json(
        { message: "تعداد تلاش‌های ورود بیش از حد مجاز است." },
        { status: 429, headers: noStore }
      );
    }

    const { users } = await getAuthCollections();

    const user = await users.findOne({ phone });

    if (!user?.passwordHash) {
      return NextResponse.json(
        { message: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401, headers: noStore }
      );
    }

    const validPassword = await verifyPassword(
      password,
      user.passwordHash
    );

    if (!validPassword) {
      return NextResponse.json(
        { message: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401, headers: noStore }
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        user: publicUser(user),
      },
      { headers: noStore }
    );

    await createCustomerSession(response, user._id);

    return response;
  } catch (error) {
    console.error("[PROFILE_LOGIN]", error);

    return NextResponse.json(
      { message: "ورود به حساب ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}