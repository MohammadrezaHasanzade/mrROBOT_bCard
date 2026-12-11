import "server-only";

import {
  createHash,
  randomBytes,
} from "node:crypto";

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";

const COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-customer-session"
    : "customer_session";

const SESSION_TTL = 30 * 24 * 60 * 60;

function hashToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function createCustomerSession(
  response: NextResponse,
  userId: import("mongodb").ObjectId
) {
  const token = randomBytes(32).toString("base64url");

  const now = new Date();

  const expiresAt = new Date(
    now.getTime() + SESSION_TTL * 1000
  );

  const { customerSessions } = await getAuthCollections();

  await customerSessions.insertOne({
    _id: hashToken(token),
    userId,
    createdAt: now,
    expiresAt,
  });

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge: SESSION_TTL,
  });
}

export async function getCustomerUser(
  request: NextRequest
) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) return null;

  const { customerSessions, users } = await getAuthCollections();

  const session = await customerSessions.findOne({
    _id: hashToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!session) return null;

  return users.findOne({
    _id: session.userId,
  });
}

export async function destroyCustomerSession(
  request: NextRequest,
  response: NextResponse
) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (token) {
    const { customerSessions } = await getAuthCollections();

    await customerSessions.deleteOne({
      _id: hashToken(token),
    });
  }

  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}