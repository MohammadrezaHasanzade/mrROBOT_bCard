import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getAuthCollections, type SupportMessageDocument } from "@/lib/mongodb";
import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const MAX_MESSAGE_LENGTH = 2_000;

export async function GET(request: NextRequest) {
  await connection();

  try {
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
        { userId, senderRole: "customer", readAt: null },
        { $set: { readAt: new Date() } },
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
            id: message._id?.toString(),
            senderRole: message.senderRole,
            senderName: message.senderName,
            text: message.text,
            createdAt: message.createdAt.toISOString(),
          })),
        },
        { headers: noStore },
      );
    }

    type ConversationRow = {
      _id: ObjectId;
      latest: SupportMessageDocument;
      unreadCount: number;
    };

    const rows = await supportMessages
      .aggregate<ConversationRow>([
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: "$userId",
            latest: { $first: "$$ROOT" },
            unreadCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$senderRole", "customer"] },
                      { $eq: ["$readAt", null] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ])
      .toArray();

    const userIds = rows.map((row) => row._id);
    const customers = userIds.length
      ? await users.find({ _id: { $in: userIds } }).toArray()
      : [];

    const customerMap = new Map(
      customers.map((customer) => [customer._id.toString(), customer]),
    );

    const conversations = rows
      .map((row) => {
        const userId = row._id.toString();
        const customer = customerMap.get(userId);

        return {
          userId,
          name: customer?.name ?? row.latest.senderName,
          phone: customer?.phone ?? null,
          latestMessage: row.latest.text,
          latestMessageAt: row.latest.createdAt.toISOString(),
          latestSenderRole: row.latest.senderRole,
          unreadCount: row.unreadCount,
        };
      })
      .sort((a, b) => {
        const unreadDifference =
          Number(b.unreadCount > 0) - Number(a.unreadCount > 0);

        if (unreadDifference !== 0) return unreadDifference;

        return (
          new Date(b.latestMessageAt).getTime() -
          new Date(a.latestMessageAt).getTime()
        );
      });

    return NextResponse.json({ conversations }, { headers: noStore });
  } catch (error) {
    console.error("[ADMIN_SUPPORT_GET]", error);
    return NextResponse.json(
      { message: "دریافت گفتگوهای مشتریان ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();

  try {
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

    const body: unknown = await request.json().catch(() => null);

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
  } catch (error) {
    console.error("[ADMIN_SUPPORT_POST]", error);
    return NextResponse.json(
      { message: "ارسال پاسخ ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
