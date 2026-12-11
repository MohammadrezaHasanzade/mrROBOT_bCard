import "server-only";

import {
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import type { NextRequest } from "next/server";

import {
  OTP_LENGTH,
} from "@/lib/auth/config";

export function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );
}

export function normalizeIranPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;

  let digits = normalizeDigits(value).replace(/\D/g, "");

  if (digits.startsWith("0098")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("98")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (!/^9\d{9}$/.test(digits)) return null;

  return `+98${digits}`;
}

export function normalizeName(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const name = value
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ");

  if (name.length < 2 || name.length > 80) {
    return null;
  }

  return name;
}

export function generateOtp() {
  return randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, "0");
}

export function hashOtp(phone: string, code: string) {
  const secret = process.env.OTP_SECRET;

  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("OTP_SECRET must contain at least 32 bytes.");
  }

  return createHmac("sha256", secret)
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(
  phone: string,
  code: string,
  storedHash: string
) {
  const incomingHash = Buffer.from(hashOtp(phone, code), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  return (
    incomingHash.length === savedHash.length &&
    timingSafeEqual(incomingHash, savedHash)
  );
}

export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  if (!origin) return true;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) return false;

  try {
    return (
      new URL(origin).origin ===
      new URL(request.url).origin
    );
  } catch {
    return false;
  }
}

export function publicUser(user: {
  _id: { toString(): string };
  name: string;
  phone: string;
  email?: string | null;
  createdAt: Date;
  phoneVerifiedAt?: Date | null;
  registrationStatus: "unverified" | "verified";
}) {
  return {
    id: user._id.toString(),
    name: user.name,
    phone: user.phone,
    email: user.email ?? null,
    createdAt: user.createdAt.toISOString(),
    phoneVerified: Boolean(user.phoneVerifiedAt),
    registrationStatus: user.registrationStatus,
  };
}