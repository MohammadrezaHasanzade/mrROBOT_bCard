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