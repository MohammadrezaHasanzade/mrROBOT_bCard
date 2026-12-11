import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

import { getAuthCollections, UserDocument } from "@/lib/mongodb";

import {
  isSameOrigin,
  normalizeDigits,
  normalizeIranPhone,
  verifyOtpHash,
  publicUser,
} from "@/lib/auth/helpers";

import { OTP_MAX_ATTEMPTS } from "@/lib/auth/config";

import { createSession } from "@/lib/auth/session";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) {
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

    const phone = normalizeIranPhone(body.phone);

    const code =
      typeof body.code === "string"
        ? normalizeDigits(body.code).replace(/\D/g, "")
        : "";

    if (!phone || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { message: "شماره موبایل یا کد تأیید معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const { users, otpChallenges } = await getAuthCollections();

    const now = new Date();

    const challenge = await otpChallenges.findOne({
      _id: phone,
      expiresAt: { $gt: now },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    });

    if (!challenge) {
      return NextResponse.json(
        { message: "کد تأیید منقضی شده یا معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const isValid = verifyOtpHash(phone, code, challenge.codeHash);

    if (!isValid) {
      await otpChallenges.updateOne(
        {
          _id: phone,
          codeHash: challenge.codeHash,
          attempts: { $lt: OTP_MAX_ATTEMPTS },
        },
        {
          $inc: { attempts: 1 },
        },
      );

      return NextResponse.json(
        { message: "کد تأیید اشتباه است." },
        { status: 400, headers: noStore },
      );
    }

    // Consume OTP exactly once
    const consumed = await otpChallenges.deleteOne({
      _id: phone,
      codeHash: challenge.codeHash,
      expiresAt: { $gt: now },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    });

    if (consumed.deletedCount !== 1) {
      return NextResponse.json(
        { message: "کد تأیید قبلاً استفاده شده است." },
        { status: 400, headers: noStore },
      );
    }

    // Existing users are logged in without changing their name.
    let user = await users.findOne({ phone });

    if (!user) {
      const newUser: UserDocument = {
        _id: new ObjectId(),
        name: challenge.name,
        phone,
        email: null,
        phoneVerifiedAt: now,
        registrationStatus: "verified",
        createdAt: now,
        updatedAt: now,
      };

      try {
        await users.insertOne(newUser);
        user = newUser;
      } catch (error) {
        const isDuplicate =
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === 11000;

        if (!isDuplicate) throw error;

        user = await users.findOne({ phone });

        if (user) {
          await users.updateOne(
            { _id: user._id },
            {
              $set: {
                phoneVerifiedAt: now,
                registrationStatus: "verified",
                updatedAt: now,
              },
            },
          );

          user = await users.findOne({ _id: user._id });
        }
      }
    }

    if (!user) {
      throw new Error("User creation or lookup failed.");
    }

    const response = NextResponse.json(
      {
        user: publicUser(user),
      },
      { headers: noStore },
    );

    await createSession(response, user._id);

    return response;
  } catch (error) {
    console.error("[OTP_VERIFY]", error);

    return NextResponse.json(
      { message: "تأیید کد با خطا مواجه شد." },
      { status: 500, headers: noStore },
    );
  }
}
