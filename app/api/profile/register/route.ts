import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";

import { getAuthCollections } from "@/lib/mongodb";

import {
  normalizeIranPhone,
  normalizeName,
  isSameOriginRequest,
  publicUser,
} from "@/lib/auth/helpers";

import { hashPassword } from "@/lib/auth/password";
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

    const name = normalizeName(body?.name);
    const phone = normalizeIranPhone(body?.phone);

    const password =
      typeof body?.password === "string"
        ? body.password
        : "";

    if (!name || !phone) {
      return NextResponse.json(
        { message: "نام یا شماره موبایل معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    if (password.length < 12 || password.length > 256) {
      return NextResponse.json(
        { message: "رمز عبور باید حداقل ۱۲ کاراکتر باشد." },
        { status: 400, headers: noStore }
      );
    }

    const phoneAllowed = await consumeRateLimit(
      `profile-register:phone:${phone}`,
      4,
      60 * 60 * 1000
    );

    const ipAllowed = await consumeRateLimit(
      `profile-register:ip:${getClientIp(request)}`,
      10,
      60 * 60 * 1000
    );

    if (!phoneAllowed || !ipAllowed) {
      return NextResponse.json(
        { message: "تعداد تلاش‌های ثبت‌نام بیش از حد مجاز است." },
        { status: 429, headers: noStore }
      );
    }

    const { users } = await getAuthCollections();

    const existingUser = await users.findOne(
      { phone },
      { projection: { _id: 1 } }
    );

    if (existingUser) {
      return NextResponse.json(
        {
          code: "ACCOUNT_EXISTS",
          message: "این شماره قبلاً ثبت شده است. وارد حساب خود شوید.",
        },
        { status: 409, headers: noStore }
      );
    }

    const now = new Date();

    const newUser = {
      _id: new ObjectId(),
      name,
      phone,
      email: null,
      passwordHash: await hashPassword(password),
      phoneVerifiedAt: null,
      registrationStatus: "unverified" as const,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await users.insertOne(newUser);
    } catch (error) {
      const duplicate =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000;

      if (duplicate) {
        return NextResponse.json(
          {
            code: "ACCOUNT_EXISTS",
            message: "این شماره قبلاً ثبت شده است.",
          },
          { status: 409, headers: noStore }
        );
      }

      throw error;
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "ثبت‌نام شما با موفقیت انجام شد.",
        user: publicUser(newUser),
      },
      { headers: noStore }
    );

    await createCustomerSession(response, newUser._id);

    return response;
  } catch (error) {
    console.error("[PROFILE_REGISTER]", error);

    return NextResponse.json(
      { message: "ثبت‌نام با خطا مواجه شد." },
      { status: 500, headers: noStore }
    );
  }
}