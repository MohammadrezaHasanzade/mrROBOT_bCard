import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";

import {
  isSameOrigin,
  normalizeIranPhone,
  normalizeName,
  generateOtp,
  hashOtp,
} from "@/lib/auth/helpers";

import {
  OTP_MAX_REQUESTS_PER_HOUR,
  OTP_RESEND_SECONDS,
  OTP_TTL_SECONDS,
} from "@/lib/auth/config";

import { sendOtpSms } from "@/lib/sms";


const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { message: "اطلاعات درخواست معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const name = normalizeName(body.name);
    const phone = normalizeIranPhone(body.phone);

    if (!name || !phone) {
      return NextResponse.json(
        { message: "نام یا شماره موبایل معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const {
      otpChallenges,
      otpRateLimits,
    } = await getAuthCollections();

    const now = new Date();

    const hourAgo = new Date(
      now.getTime() - 60 * 60 * 1000
    );

    // Atomic hourly rate limit
    await otpRateLimits.updateOne(
      { _id: phone },
      [
        {
          $set: {
            _newWindow: {
              $or: [
                {
                  $eq: [
                    { $type: "$windowStartedAt" },
                    "missing",
                  ],
                },
                {
                  $lte: [
                    "$windowStartedAt",
                    hourAgo,
                  ],
                },
              ],
            },
          },
        },
        {
          $set: {
            windowStartedAt: {
              $cond: [
                "$_newWindow",
                now,
                "$windowStartedAt",
              ],
            },
            count: {
              $cond: [
                "$_newWindow",
                1,
                {
                  $add: [
                    { $ifNull: ["$count", 0] },
                    1,
                  ],
                },
              ],
            },
            expiresAt: new Date(
              now.getTime() + 2 * 60 * 60 * 1000
            ),
          },
        },
        {
          $unset: "_newWindow",
        },
      ],
      { upsert: true }
    );

    const rateLimit = await otpRateLimits.findOne({
      _id: phone,
    });

    if (
      !rateLimit ||
      rateLimit.count > OTP_MAX_REQUESTS_PER_HOUR
    ) {
      const retryAfter = rateLimit
        ? Math.max(
            1,
            Math.ceil(
              (
                rateLimit.windowStartedAt.getTime() +
                60 * 60 * 1000 -
                Date.now()
              ) / 1000
            )
          )
        : 3600;

      return NextResponse.json(
        {
          message: "تعداد درخواست‌های شما بیش از حد مجاز است.",
          retryAfter,
        },
        { status: 429, headers: noStore }
      );
    }

    const code = generateOtp();
    const codeHash = hashOtp(phone, code);

    const expiresAt = new Date(
      now.getTime() + OTP_TTL_SECONDS * 1000
    );

    const cooldownBefore = new Date(
      now.getTime() - OTP_RESEND_SECONDS * 1000
    );

    try {
      await otpChallenges.updateOne(
        {
          _id: phone,
          $or: [
            { lastSentAt: { $lte: cooldownBefore } },
            { lastSentAt: { $exists: false } },
          ],
        },
        {
          $set: {
            phone,
            name,
            codeHash,
            attempts: 0,
            createdAt: now,
            lastSentAt: now,
            expiresAt,
          },
        },
        { upsert: true }
      );
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        return NextResponse.json(
          {
            message: "لطفاً قبل از ارسال مجدد کد کمی صبر کنید.",
            retryAfter: OTP_RESEND_SECONDS,
          },
          { status: 429, headers: noStore }
        );
      }

      throw error;
    }

    try {
      await sendOtpSms(phone, code);
    } catch (error) {
      await otpChallenges.deleteOne({
        _id: phone,
        codeHash,
      });

      console.error("[OTP_SMS]", error);

      return NextResponse.json(
        { message: "ارسال پیامک با مشکل مواجه شد." },
        { status: 503, headers: noStore }
      );
    }

    return NextResponse.json(
      {
        message: "کد تأیید ارسال شد.",
        retryAfter: OTP_RESEND_SECONDS,
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error("[OTP_REQUEST]", error);

    return NextResponse.json(
      { message: "درخواست ارسال کد ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}