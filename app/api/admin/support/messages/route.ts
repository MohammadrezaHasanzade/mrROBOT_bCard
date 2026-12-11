import { ObjectId } from "mongodb";
import { connection, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";

const noStore = { "Cache-Control": "no-store" };
const MAX_MESSAGE_LENGTH = 2000;

export async function GET(request: Request) {
  await connection();

  const admin = await getAdminSession(request);

  if (!admin) {
    return NextResponse.json(
      { message: "دسترسی غیرمجاز است." },
      { status: 401, headers: noStore },
    );
  }

  const { searchParams } = new URL(request.url);
  const userIdParam = searchParams.get("userId");

  const { supportMessages, users } = await getAuthCollections();

  // Get one customer's conversation
  if (userIdParam) {
    if (!ObjectId.isValid(userIdParam)) {
      return NextResponse.json(
        { message: "شناسه کاربر معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const userId = new ObjectId(userIdParam);
    const customer = await users.findOne({ _id: userId });

    if (!customer) {
      return NextResponse.json(
        { message: "کاربر پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    await supportMessages.updateMany(
      {
        userId,
        senderRole: "customer",
        readAt: null,
      },
      {
        $set: { readAt: new Date() },
      },
    );

    const documents = await supportMessages
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json(
      {
        customer: {
          id: customer._id.toString(),
          name: customer.name,
          phone: customer.phone,
        },

        messages: documents.reverse().map((message) => ({
          id: message._id.toString(),
          senderRole: message.senderRole,
          senderName: message.senderName,
          text: message.text,
          createdAt: message.createdAt.toISOString(),
        })),
      },
      { headers: noStore },
    );
  }
  

  // Get latest conversations
  const documents = await supportMessages
    .find({})
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();

  const latestByUser = new Map<
    string,
    (typeof documents)[number]
  >();

  for (const message of documents) {
    const id = message.userId.toString();

    if (!latestByUser.has(id)) {
      latestByUser.set(id, message);
    }
  }

  const userIds = [...latestByUser.keys()].map(
    (id) => new ObjectId(id),
  );

  const customers = await users
    .find({ _id: { $in: userIds } })
    .toArray();

  const customerMap = new Map(
    customers.map((customer) => [
      customer._id.toString(),
      customer,
    ]),
  );


  const unreadRows = await supportMessages
  .aggregate<{ _id: ObjectId; count: number }>([
    {
      $match: {
        userId: { $in: userIds },
        senderRole: "customer",
        readAt: null,
      },
    },
    {
      $group: {
        _id: "$userId",
        count: { $sum: 1 },
      },
    },
  ])
  .toArray();

const unreadMap = new Map(
  unreadRows.map((item) => [
    item._id.toString(),
    item.count,
  ]),
);

  const conversations = [...latestByUser.entries()].map(
    ([userId, message]) => {
      const customer = customerMap.get(userId);

      return {
        userId,
        name: customer?.name ?? message.senderName,
        phone: customer?.phone ?? null,
        latestMessage: message.text,
        latestMessageAt: message.createdAt.toISOString(),
        unreadCount: unreadMap.get(userId) ?? 0,
      };
    },
  );

  return NextResponse.json(
    { conversations },
    { headers: noStore },
  );
}

export async function POST(request: Request) {
  await connection();

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "درخواست نامعتبر است." },
      { status: 403, headers: noStore },
    );
  }

  const admin = await getAdminSession(request);

  if (!admin) {
    return NextResponse.json(
      { message: "دسترسی غیرمجاز است." },
      { status: 401, headers: noStore },
    );
  }

  const body = await request.json().catch(() => null);

  if (
    !body ||
    typeof body !== "object" ||
    !("userId" in body) ||
    !("text" in body) ||
    typeof body.userId !== "string" ||
    typeof body.text !== "string"
  ) {
    return NextResponse.json(
      { message: "اطلاعات پیام معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  if (!ObjectId.isValid(body.userId)) {
    return NextResponse.json(
      { message: "شناسه کاربر معتبر نیست." },
      { status: 400, headers: noStore },
    );
  }

  const text = body.text.trim();

  if (!text || text.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { message: "پیام باید بین ۱ تا ۲۰۰۰ کاراکتر باشد." },
      { status: 400, headers: noStore },
    );
  }

  const { supportMessages, users } = await getAuthCollections();

  const userId = new ObjectId(body.userId);
  const customer = await users.findOne({ _id: userId });

  if (!customer) {
    return NextResponse.json(
      { message: "کاربر پیدا نشد." },
      { status: 404, headers: noStore },
    );
  }

  const message = {
    userId,
    senderRole: "admin" as const,
    senderName: "مدیریت",
    text,
    createdAt: new Date(),
    readAt: null,
  };

  const result = await supportMessages.insertOne(message);

  return NextResponse.json(
    {
      success: true,
      message: {
        id: result.insertedId.toString(),
        senderRole: message.senderRole,
        senderName: message.senderName,
        text: message.text,
        createdAt: message.createdAt.toISOString(),
      },
    },
    { status: 201, headers: noStore },
  );
}