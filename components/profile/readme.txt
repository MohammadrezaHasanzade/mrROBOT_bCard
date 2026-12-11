قرارداد API موردنیاز
کامپوننت برای عملکرد واقعی به چهار Endpoint نیاز دارد:
Method	Endpoint	وظیفه
GET	/api/auth/me	بررسی Session و دریافت اطلاعات کاربر
POST	/api/auth/otp/request	ارسال کد تأیید
POST	/api/auth/otp/verify	تأیید کد، ثبت‌نام یا ورود
POST	/api/auth/logout	خروج از حساب
درخواست ارسال کد
{
  "name": "محمد رضایی",
  "phone": "+989123456789"
}
پاسخ موفق:
{
  "retryAfter": 60
}
سرور نباید خود کد OTP را در پاسخ API برگرداند.
درخواست تأیید کد
{
  "phone": "+989123456789",
  "code": "123456"
}
پاسخ موفق:
{
  "user": {
    "id": "user_123",
    "name": "محمد رضایی",
    "phone": "+989123456789",
    "email": null,
    "createdAt": "2026-12-08T10:00:00.000Z"
  }
}
در همین درخواست، سرور باید Session ایجاد کند و Cookie امن را برای مرورگر ارسال کند.
۵. نکات امنیتی مهم
برای اینکه سیستم ثبت‌نام در محیط Production قابل‌اعتماد باشد:
1. کد OTP باید در سرور و با مولد تصادفی رمزنگاری‌شده تولید شود.
2. کد تأیید به‌صورت Hash ذخیره شود، نه متن ساده.
3. اعتبار کد محدود باشد؛ مثلاً ۲ دقیقه.
4. تعداد تلاش‌های ناموفق محدود شود؛ مثلاً ۵ بار.
5. برای ارسال مجدد کد، محدودیت زمانی و Rate Limit در نظر گرفته شود.
6. Session در Cookie با HttpOnly، Secure و SameSite=Lax نگهداری شود؛ نه در localStorage.
7. بررسی وجود حساب و ایجاد حساب جدید فقط در سرور انجام شود.
نکته معماری: کامپوننت بالا بخش Frontend احراز هویت است؛ تا زمانی که این چهار API را پیاده‌سازی نکرده‌ای، ارسال پیامک و ثبت‌نام واقعی انجام نمی‌شود. همچنین فرض شده نام واردشده برای شماره‌ای که از قبل ثبت‌نام کرده استفاده نمی‌شود و اطلاعات حساب قبلی از پایگاه داده خوانده می‌شود.

برای پروژه فروشگاهی‌ات، بهتر است مرحله بعدی را با پیاده‌سازی همین APIها، اتصال به MongoDB و سرویس ارسال پیامک انجام دهیم.


ای پیاده‌سازی این بخش، از Next.js Route Handlers + MongoDB + کد تأیید پیامکی (OTP) + Session مبتنی بر Cookie استفاده می‌کنیم.

با این معماری، نیازی به NextAuth یا کتابخانه احراز هویت دیگری نداریم.
معماری نهایی
product-store/
├── app/
│   └── api/
│       └── auth/
│           ├── me/
│           │   └── route.ts
│           ├── otp/
│           │   ├── request/
│           │   │   └── route.ts
│           │   └── verify/
│           │       └── route.ts
│           └── logout/
│               └── route.ts
│
├── lib/
│   ├── mongodb.ts
│   ├── sms.ts
│   └── auth/
│       ├── config.ts
│       ├── helpers.ts
│       └── session.ts
│
└── components/
    └── shared/
        └── profile.tsx

مسئولیت هر بخش:
بخش	مسئولیت
mongodb.ts	اتصال به MongoDB
sms.ts	ارتباط با سرویس ارسال پیامک
config.ts	تنظیمات امنیتی و اعتبار OTP
helpers.ts	اعتبارسنجی شماره تماس و اطلاعات ورودی
session.ts	ایجاد، بررسی و حذف Session
me/route.ts	بررسی وضعیت ورود
request/route.ts	تولید و ارسال OTP
verify/route.ts	تأیید OTP و ثبت‌نام یا ورود
logout/route.ts	خروج از حساب


Next.js برای این کار از Route Handler استفاده می‌کند؛ فایل‌های route.ts در پوشه app/api قرار می‌گیرند و متدهای HTTP مانند GET و POST را مدیریت می‌کنند. Next.js
مرحله اول: نصب و تنظیم MongoDB
اگر در پروژه هنوز MongoDB Driver نصب نشده:
npm install mongodb

در ریشه پروژه یک فایل .env.local بساز یا تنظیمات زیر را به آن اضافه کن:
MONGODB_URI="mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/"
MONGODB_DB="product_store"

# ساخت با دستور: openssl rand -hex 32
OTP_SECRET="YOUR_64_CHARACTER_RANDOM_SECRET"

برای ساخت Secret در Ubuntu:
openssl rand -hex 32

مقدار خروجی را جایگزین OTP_SECRET کن.

این متغیرها نباید با پیشوند NEXT_PUBLIC_ تعریف شوند؛ چون فقط سرور باید به آن‌ها دسترسی داشته باشد.

در MongoDB چهار Collection خواهیم داشت:
Collection	اطلاعات
users	اطلاعات کاربران
otpChallenges	کدهای تأیید موقت
sessions	نشست‌های کاربران
otpRateLimits	محدودیت درخواست کد


برای Session از Token تصادفی و ذخیره Hash آن در دیتابیس استفاده می‌کنیم. در نتیجه Token اصلی فقط در Cookie امن مرورگر قرار می‌گیرد و در MongoDB ذخیره نمی‌شود.
مرحله دوم: اتصال دیتابیس و توابع امنیتی
۲.۱. اتصال MongoDB
فایل lib/mongodb.ts:
import "server-only";

import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

if (!uri) {
  throw new Error("MONGODB_URI is not defined.");
}

if (!dbName) {
  throw new Error("MONGODB_DB is not defined.");
}

declare global {
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

const clientPromise =
  globalThis.mongoClientPromise ??
  new MongoClient(uri).connect();

if (process.env.NODE_ENV !== "production") {
  globalThis.mongoClientPromise = clientPromise;
}

export interface UserDocument {
  _id: ObjectId;
  name: string;
  phone: string;
  email?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OtpDocument {
  _id: string;
  phone: string;
  name: string;
  codeHash: string;
  attempts: number;
  createdAt: Date;
  lastSentAt: Date;
  expiresAt: Date;
}

export interface SessionDocument {
  _id: string;
  userId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
}

export interface RateLimitDocument {
  _id: string;
  count: number;
  windowStartedAt: Date;
  expiresAt: Date;
}

let indexesPromise: Promise<void> | undefined;

export async function getAuthCollections() {
  const client = await clientPromise;
  const db = client.db(dbName);

  if (!indexesPromise) {
    indexesPromise = Promise.all([
      db.collection<UserDocument>("users").createIndex(
        { phone: 1 },
        { unique: true, name: "unique_user_phone" }
      ),

      db.collection<OtpDocument>("otpChallenges").createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: "otp_expiration" }
      ),

      db.collection<SessionDocument>("sessions").createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: "session_expiration" }
      ),

      db.collection<RateLimitDocument>("otpRateLimits").createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: "rate_limit_expiration" }
      ),
    ]).then(() => undefined);
  }

  await indexesPromise;

  return {
    users: db.collection<UserDocument>("users"),
    otpChallenges: db.collection<OtpDocument>("otpChallenges"),
    sessions: db.collection<SessionDocument>("sessions"),
    otpRateLimits: db.collection<RateLimitDocument>("otpRateLimits"),
  };
}

اتصال MongoDB بین درخواست‌ها و در محیط Development مجدداً استفاده می‌شود. همچنین Indexهای موردنیاز به‌صورت خودکار ایجاد می‌شوند.

نکته: حذف اسناد توسط TTL در MongoDB فوری نیست؛ بنابراین در اعتبارسنجی OTP و Session حتماً زمان انقضا را نیز مستقیماً بررسی می‌کنیم.
۲.۲. تنظیمات احراز هویت
فایل lib/auth/config.ts:
import "server-only";

export const OTP_LENGTH = 6;

export const OTP_TTL_SECONDS = 120;

export const OTP_RESEND_SECONDS = 60;

export const OTP_MAX_ATTEMPTS = 5;

export const OTP_MAX_REQUESTS_PER_HOUR = 5;

export const SESSION_TTL_DAYS = 30;

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-session"
    : "session";

۲.۳. توابع اعتبارسنجی و OTP
فایل lib/auth/helpers.ts:
import "server-only";

import {
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import type { NextRequest } from "next/server";

import {
  OTP_LENGTH,
  OTP_SECRET,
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

export function publicUser(user: {
  _id: { toString(): string };
  name: string;
  phone: string;
  email?: string | null;
  createdAt: Date;
}) {
  return {
    id: user._id.toString(),
    name: user.name,
    phone: user.phone,
    email: user.email ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

در این پیاده‌سازی:
- شماره‌های فارسی و عربی به ارقام انگلیسی تبدیل می‌شوند.
- شماره‌های ایرانی به فرمت استاندارد +989... تبدیل می‌شوند.
- OTP با crypto.randomInt تولید می‌شود.
- به‌جای ذخیره کد خام، HMAC آن ذخیره می‌شود.
- مقایسه کد با timingSafeEqual انجام می‌شود.
۲.۴. مدیریت Session
فایل lib/auth/session.ts:
import "server-only";

import {
  createHash,
  randomBytes,
} from "node:crypto";

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

import { getAuthCollections } from "@/lib/mongodb";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_DAYS,
} from "@/lib/auth/config";

function hashSessionToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires,
  };
}

export async function getAuthenticatedUser(
  request: NextRequest
) {
  const token = request.cookies.get(
    SESSION_COOKIE_NAME
  )?.value;

  if (!token) return null;

  const { sessions, users } = await getAuthCollections();

  const session = await sessions.findOne({
    _id: hashSessionToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!session) return null;

  return users.findOne({
    _id: session.userId,
  });
}

export async function createSession(
  response: NextResponse,
  userId: ObjectId
) {
  const token = randomBytes(32).toString("base64url");

  const now = new Date();

  const expiresAt = new Date(
    now.getTime() +
      SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  const { sessions } = await getAuthCollections();

  await sessions.insertOne({
    _id: hashSessionToken(token),
    userId,
    createdAt: now,
    expiresAt,
  });

  response.cookies.set(
    SESSION_COOKIE_NAME,
    token,
    {
      ...cookieOptions(expiresAt),
      maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
    }
  );
}

export async function destroySession(
  request: NextRequest,
  response: NextResponse
) {
  const token = request.cookies.get(
    SESSION_COOKIE_NAME
  )?.value;

  if (token) {
    const { sessions } = await getAuthCollections();

    await sessions.deleteOne({
      _id: hashSessionToken(token),
    });
  }

  response.cookies.set(
    SESSION_COOKIE_NAME,
    "",
    {
      ...cookieOptions(new Date(0)),
      maxAge: 0,
    }
  );
}

در Production نام Cookie از پیشوند __Host- استفاده می‌کند. این Cookie دارای HttpOnly، Secure، SameSite=Lax و Path=/ است.
مرحله سوم: سرویس ارسال پیامک
فایل lib/sms.ts:

چون هنوز سرویس پیامکی مشخص نکرده‌ای، فعلاً یک Adapter مستقل می‌سازیم. در Development کد OTP در Terminal سرور چاپ می‌شود تا بتوانی جریان ثبت‌نام را بدون پرداخت هزینه پیامک آزمایش کنی.
import "server-only";

export async function sendOtpSms(
  phone: string,
  code: string
) {
  if (process.env.NODE_ENV !== "production") {
    console.info(`[DEV OTP] ${phone}: ${code}`);
    return;
  }

  throw new Error(
    "SMS provider is not configured. Configure sendOtpSms before production."
  );
}

در Production این تابع عمداً خطا می‌دهد تا بدون اتصال سرویس پیامکی، سیستم به‌اشتباه تصور نکند پیام ارسال شده است.
مرحله چهارم: ایجاد چهار API
۴.۱. بررسی وضعیت کاربر
مسیر app/api/auth/me/route.ts:
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getAuthenticatedUser } from "@/lib/auth/session";
import { publicUser } from "@/lib/auth/helpers";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "کاربر وارد حساب نشده است." },
        {
          status: 401,
          headers: noStore,
        }
      );
    }

    return NextResponse.json(
      { user: publicUser(user) },
      {
        headers: noStore,
      }
    );
  } catch (error) {
    console.error("[AUTH_ME]", error);

    return NextResponse.json(
      { message: "خطا در بررسی حساب کاربری." },
      {
        status: 500,
        headers: noStore,
      }
    );
  }
}

این Endpoint هنگام ورود به صفحه Profile اجرا می‌شود. اگر Session معتبر باشد، اطلاعات کاربر برمی‌گردد و در غیر این صورت پاسخ 401 دریافت می‌کنیم.
۴.۲. درخواست ارسال OTP
مسیر app/api/auth/otp/request/route.ts:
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

چند نکته در این Endpoint:
- برای هر شماره، حداکثر ۵ درخواست در هر ساعت مجاز است.
- فاصله ارسال مجدد حداقل ۶۰ ثانیه است.
- اعتبار کد ۱۲۰ ثانیه است.
- درخواست ارسال کد با عملیات اتمیک MongoDB کنترل می‌شود.
- اگر سرویس پیامک خطا بدهد، کد ذخیره‌شده حذف می‌شود.
- وضعیت ثبت‌نام کاربر در پاسخ افشا نمی‌شود.
۴.۳. تأیید OTP و ثبت‌نام یا ورود
مسیر app/api/auth/otp/verify/route.ts:
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { ObjectId } from "mongodb";

import { getAuthCollections } from "@/lib/mongodb";

import {
  isSameOrigin,
  normalizeDigits,
  normalizeIranPhone,
  verifyOtpHash,
  publicUser,
} from "@/lib/auth/helpers";

import {
  OTP_MAX_ATTEMPTS,
} from "@/lib/auth/config";

import { createSession } from "@/lib/auth/session";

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

    const phone = normalizeIranPhone(body.phone);

    const code =
      typeof body.code === "string"
        ? normalizeDigits(body.code).replace(/\D/g, "")
        : "";

    if (!phone || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { message: "شماره موبایل یا کد تأیید معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const {
      users,
      otpChallenges,
    } = await getAuthCollections();

    const now = new Date();

    const challenge = await otpChallenges.findOne({
      _id: phone,
      expiresAt: { $gt: now },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    });

    if (!challenge) {
      return NextResponse.json(
        { message: "کد تأیید منقضی شده یا معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const isValid = verifyOtpHash(
      phone,
      code,
      challenge.codeHash
    );

    if (!isValid) {
      await otpChallenges.updateOne(
        {
          _id: phone,
          codeHash: challenge.codeHash,
          attempts: { $lt: OTP_MAX_ATTEMPTS },
        },
        {
          $inc: { attempts: 1 },
        }
      );

      return NextResponse.json(
        { message: "کد تأیید اشتباه است." },
        { status: 400, headers: noStore }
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
        { status: 400, headers: noStore }
      );
    }

    // Existing users are logged in without changing their name.
    let user = await users.findOne({ phone });

    // New users are registered with the name stored in OTP challenge.
    if (!user) {
      const newUser = {
        name: challenge.name,
        phone,
        email: null,
        createdAt: now,
        updatedAt: now,
      };

      try {
        const result = await users.insertOne(newUser);

        user = {
          ...newUser,
          _id: result.insertedId,
        };
      } catch (error) {
        const isDuplicate =
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === 11000;

        if (!isDuplicate) throw error;

        user = await users.findOne({ phone });
      }
    }

    if (!user) {
      throw new Error("User creation or lookup failed.");
    }

    const response = NextResponse.json(
      {
        user: publicUser(user),
      },
      { headers: noStore }
    );

    await createSession(response, user._id);

    return response;
  } catch (error) {
    console.error("[OTP_VERIFY]", error);

    return NextResponse.json(
      { message: "تأیید کد با خطا مواجه شد." },
      { status: 500, headers: noStore }
    );
  }
}

در این مرحله اتفاقات زیر انجام می‌شود:
1. اعتبار و زمان انقضای OTP بررسی می‌شود.
2. تعداد تلاش‌های ناموفق کنترل می‌شود.
3. کد با یک عملیات اتمیک فقط یک‌بار قابل استفاده است.
4. اگر شماره قبلاً ثبت‌نام کرده باشد، اطلاعات قبلی دریافت می‌شود.
5. اگر کاربر جدید باشد، حساب ایجاد می‌شود.
6. Session ساخته و Cookie امن به مرورگر ارسال می‌شود.
۴.۴. خروج از حساب کاربری
مسیر app/api/auth/logout/route.ts:
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isSameOrigin } from "@/lib/auth/helpers";
import { destroySession } from "@/lib/auth/session";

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

    const response = NextResponse.json(
      { success: true },
      { headers: noStore }
    );

    await destroySession(request, response);

    return response;
  } catch (error) {
    console.error("[AUTH_LOGOUT]", error);

    return NextResponse.json(
      { message: "خروج از حساب ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}

یک اصلاح کوچک در کدهای قبلی
در lib/auth/helpers.ts، قسمت Import باید به این شکل باشد؛ OTP_SECRET در config.ts تعریف نشده و مستقیماً از Environment خوانده می‌شود:
import {
  OTP_LENGTH,
} from "@/lib/auth/config";

همچنین Import زیر را از app/api/auth/otp/verify/route.ts حذف کن، چون استفاده نمی‌شود:
import { ObjectId } from "mongodb";

مرحله پنجم: اجرای پروژه و آزمایش
۵.۱. تعیین Runtime
چون از MongoDB Driver و node:crypto استفاده می‌کنیم، در هر چهار فایل route.ts این خط را قرار بده:
export const runtime = "nodejs";

۵.۲. اجرای پروژه
npm run dev

سپس وارد مسیر زیر شو:
http://localhost:3000/profile

مراحل آزمایش:
1. نام و شماره موبایل را وارد کن.
2. روی «ارسال کد تأیید» کلیک کن.
3. Terminal اجرای Next.js را بررسی کن. کد در Development به این شکل نمایش داده می‌شود:
[DEV OTP] +989123456789: 123456

4. کد را در فرم وارد کن.
5. حساب کاربری در MongoDB ایجاد می‌شود.
6. مرورگر Cookie مربوط به Session را دریافت می‌کند.
7. با Reload صفحه، اطلاعات کاربر از طریق /api/auth/me دریافت می‌شود.
8. با خروج از حساب، Session از دیتابیس حذف می‌شود.
۵.۳. بررسی صحت کدها
این دستورات را اجرا کن:
npm run lint

npx tsc --noEmit

و در نهایت:
npm run build

نکات مهم قبل از Production
این پیاده‌سازی زیرساخت اصلی احراز هویت را ایجاد می‌کند، اما قبل از انتشار عمومی چند مورد باید تکمیل شود:
مورد	وضعیت
اتصال MongoDB	پیاده‌سازی شده
ثبت‌نام و ورود با OTP	پیاده‌سازی شده
اعتبار OTP و انقضا	پیاده‌سازی شده
جلوگیری از استفاده مجدد OTP	پیاده‌سازی شده
محدودیت درخواست OTP برای هر شماره	پیاده‌سازی شده
Session امن و Cookie	پیاده‌سازی شده
اتصال واقعی پنل پیامک	نیازمند انتخاب سرویس
Rate Limit بر اساس IP	باید اضافه شود
CAPTCHA یا مقابله با SMS Pumping	برای ثبت‌نام عمومی توصیه می‌شود


همچنین .env.local را به GitHub ارسال نکن و مطمئن شو در .gitignore قرار دارد.

یک نکته مهم درباره سرویس پیامک: در حال حاضر کد در محیط Development داخل Terminal نمایش داده می‌شود و در Production ارسال واقعی انجام نمی‌شود. عمداً API پنل پیامکی خاصی را فرض نکرده‌ام.

نام پنل پیامکی موردنظرت را مشخص کن؛ مثلاً کاوه‌نگار، SMS.ir یا ملی‌پیامک، تا تابع sendOtpSms را دقیقاً مطابق API همان سرویس پیاده‌سازی کنیم.
