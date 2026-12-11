import { NextRequest, NextResponse } from "next/server";

import { isSameOriginRequest, normalizeIranPhone } from "@/lib/auth/helpers";

import {
  isAdminPhone,
  isAdminUsername,
  verifyAdminPassword,
  createAdminSession,
} from "@/lib/auth/admin";

import { consumeRateLimit } from "@/lib/auth/rate-limit";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

function getClientIp(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore },
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { message: "اطلاعات درخواست معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const username =
      typeof body.username === "string" ? body.username.trim() : "";

    const phone = normalizeIranPhone(body.phone);

    const password = typeof body.password === "string" ? body.password : "";

    if (
      !username ||
      username.length > 80 ||
      !phone ||
      !password ||
      password.length > 256
    ) {
      return NextResponse.json(
        { message: "اطلاعات ورود معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const ip = getClientIp(request);

    // Rate Limit
    const phoneAllowedByRateLimit = await consumeRateLimit(
      `admin-login:phone:${phone}`,
      5,
      15 * 60 * 1000,
    );

    const ipAllowedByRateLimit = await consumeRateLimit(
      `admin-login:ip:${ip}`,
      20,
      15 * 60 * 1000,
    );

    if (!phoneAllowedByRateLimit || !ipAllowedByRateLimit) {
      return NextResponse.json(
        {
          message: "تعداد تلاش‌های ورود بیش از حد مجاز است.",
        },
        { status: 429, headers: noStore },
      );
    }

    // Validate all three credentials
    const usernameValid = isAdminUsername(username);

    const phoneValid = isAdminPhone(phone);

    const passwordValid = await verifyAdminPassword(password);

    if (!usernameValid || !phoneValid || !passwordValid) {
      return NextResponse.json(
        {
          message: "نام کاربری، شماره موبایل یا رمز عبور اشتباه است.",
        },
        { status: 401, headers: noStore },
      );
    }

    // Create Admin Session
    const response = NextResponse.json({ success: true });

    await createAdminSession(phone, response);

    return response;


  } catch (error) {
    console.error("[ADMIN_LOGIN]", error);

    return NextResponse.json(
      {
        message: "ورود به پنل مدیریت با خطا مواجه شد.",
      },
      { status: 500, headers: noStore },
    );
  }
}
