import { ObjectId } from "mongodb";
import { connection, NextResponse } from "next/server";
import { getAuthCollections } from "@/lib/mongodb";
import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";

const MAX_TITLE_LENGTH = 120;
const MAX_BODY_LENGTH = 10_000;

export async function GET(request: Request) {
  await connection();

  const admin = await getAdminSession(request);

  if (!admin) {
    return NextResponse.json(
      { message: "دسترسی غیرمجاز است." },
      { status: 401 },
    );
  }

  const { announcements } = await getAuthCollections();

  const items = await announcements
    .find({})
    .sort({ updatedAt: -1 })
    .limit(100)
    .toArray();

  return NextResponse.json(
    {
      announcements: items.map((item) => ({
        id: item._id.toString(),
        title: item.title,
        body: item.body,
        status: item.status,
        createdBy: item.createdBy,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        publishedAt: item.publishedAt,
      })),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  await connection();

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "درخواست نامعتبر است." },
      { status: 403 },
    );
  }

  const admin = await getAdminSession(request);

  if (!admin) {
    return NextResponse.json(
      { message: "دسترسی غیرمجاز است." },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "بدنه درخواست معتبر نیست." },
      { status: 400 },
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { message: "اطلاعات اطلاعیه معتبر نیست." },
      { status: 400 },
    );
  }

  const data = body as Record<string, unknown>;

  if (
    typeof data.title !== "string" ||
    typeof data.body !== "string"
  ) {
    return NextResponse.json(
      { message: "عنوان و متن اطلاعیه الزامی هستند." },
      { status: 400 },
    );
  }

  const title = data.title.trim();
  const content = data.body.trim();

  if (!title || title.length > MAX_TITLE_LENGTH) {
    return NextResponse.json(
      { message: "عنوان اطلاعیه باید بین ۱ تا ۱۲۰ کاراکتر باشد." },
      { status: 400 },
    );
  }

  if (!content || content.length > MAX_BODY_LENGTH) {
    return NextResponse.json(
      { message: "متن اطلاعیه باید بین ۱ تا ۱۰۰۰۰ کاراکتر باشد." },
      { status: 400 },
    );
  }

  const status =
    data.status === "published" ? "published" : "draft";

  const now = new Date();

  const { announcements } = await getAuthCollections();

  const announcement = {
    _id: new ObjectId(),
    title,
    body: content,
    status,
    createdBy: admin.phone,
    createdAt: now,
    updatedAt: now,
    publishedAt: status === "published" ? now : null,
  } as const;

  await announcements.insertOne(announcement);

  return NextResponse.json(
    {
      success: true,
      announcement: {
        id: announcement._id.toString(),
        title: announcement.title,
        body: announcement.body,
        status: announcement.status,
        publishedAt: announcement.publishedAt,
      },
    },
    { status: 201 },
  );
}