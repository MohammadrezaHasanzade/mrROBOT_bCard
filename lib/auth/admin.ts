import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

import type { NextResponse } from "next/server";

import {
  getAuthCollections,
  type AdminSessionDocument,
} from "@/lib/mongodb";

import { normalizeIranPhone } from "@/lib/auth/helpers";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

const ADMIN_SESSION_COOKIE = IS_PRODUCTION
  ? "__Host-admin-session"
  : "admin_session";

const ADMIN_SESSION_TTL = 12 * 60 * 60 * 1000;

const SCRYPT_KEY_LENGTH = 64;

const SCRYPT_OPTIONS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}

/* -------------------------------------------------------------------------- */
/*                            Admin Credentials                              */
/* -------------------------------------------------------------------------- */

export function isAdminUsername(username: string): boolean {
  const configuredUsername = process.env.ADMIN_USERNAME?.trim();

  if (!configuredUsername || !username) {
    return false;
  }

  return safeCompare(username, configuredUsername);
}

export function isAdminPhone(phone: string): boolean {
  const configuredPhones = process.env.ADMIN_PHONE_NUMBERS;

  if (!configuredPhones || !phone) {
    return false;
  }

  const normalizedPhone = normalizeIranPhone(phone);

  if (!normalizedPhone) {
    return false;
  }

  const allowedPhones = configuredPhones
    .split(/[,\n;]/)
    .map((value) => normalizeIranPhone(value.trim()))
    .filter((value): value is string => Boolean(value));

  return allowedPhones.some((allowedPhone) =>
    safeCompare(normalizedPhone, allowedPhone),
  );
}

function derivePasswordKey(
  password: string,
  salt: string,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      SCRYPT_KEY_LENGTH,
      SCRYPT_OPTIONS,
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      },
    );
  });
}

export async function verifyAdminPassword(
  password: string,
): Promise<boolean> {
  const salt = process.env.ADMIN_PASSWORD_SALT;
  const storedHash = process.env.ADMIN_PASSWORD_HASH;

  if (
    !salt ||
    !storedHash ||
    !password ||
    !/^[a-fA-F0-9]{128}$/.test(storedHash)
  ) {
    return false;
  }

  try {
    const expectedHash = Buffer.from(storedHash, "hex");

    const derivedHash = await derivePasswordKey(password, salt);

    return timingSafeEqual(derivedHash, expectedHash);
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                              Admin Session                                */
/* -------------------------------------------------------------------------- */

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function getSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  for (const cookie of cookieHeader.split(";")) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie.slice(0, separatorIndex).trim();

    if (name !== ADMIN_SESSION_COOKIE) {
      continue;
    }

    const value = cookie.slice(separatorIndex + 1).trim();

    return value || null;
  }

  return null;
}

function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function createAdminSession(
  phone: string,
  response: NextResponse,
): Promise<void> {
  const token = randomBytes(32).toString("base64url");

  const now = new Date();

  const expiresAt = new Date(
    now.getTime() + ADMIN_SESSION_TTL,
  );

  const { adminSessions } = await getAuthCollections();

  const session: AdminSessionDocument = {
    _id: hashToken(token),
    phone,
    createdAt: now,
    expiresAt,
  };

  await adminSessions.insertOne(session);

  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    token,
    getCookieOptions(ADMIN_SESSION_TTL / 1000),
  );
}

export async function getAdminSession(
  request: Request,
): Promise<AdminSessionDocument | null> {
  const token = getSessionToken(request);

  if (!token) {
    return null;
  }

  const { adminSessions } = await getAuthCollections();

  return adminSessions.findOne({
    _id: hashToken(token),
    expiresAt: {
      $gt: new Date(),
    },
  });
}

export async function destroyAdminSession(
  request: Request,
  response: NextResponse,
): Promise<void> {
  const token = getSessionToken(request);

  if (token) {
    const { adminSessions } = await getAuthCollections();

    await adminSessions.deleteOne({
      _id: hashToken(token),
    });
  }

  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    ...getCookieOptions(0),
    expires: new Date(0),
  });
}