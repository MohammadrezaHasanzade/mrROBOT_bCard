import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import { getCustomerUser } from "@/lib/auth/customer-session";
import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { consumeRateLimit } from "@/lib/auth/rate-limit";

const MAX_MESSAGE_LENGTH = 1_000;
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: NextRequest) {
  await connection();

  try {
    const { communityMessages } = await getAuthCollections();

    const [user, admin, documents] = await Promise.all([
      getCustomerUser(request),
      getAdminSession(request),
      communityMessages.find({}).sort({ createdAt: -1 }).limit(100).toArray(),
    ]);

    return NextResponse.json(
      {
        viewer: user
          ? { id: user._id.toString(), name: user.name }
          : null,
        isAdmin: Boolean(admin),
        messages: documents.reverse().map((message) => ({
          id: message._id?.toString(),
          userId: message.userId.toString(),
          senderName: message.senderName,
          text: message.text,
          createdAt: message.createdAt.toISOString(),
        })),
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("[COMMUNITY_GET]", error);
    return NextResponse.json(
      { message: "دریافت پیام‌های عمومی ناموفق بود." },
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

    const user = await getCustomerUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "برای ارسال پیام ابتدا وارد حساب شوید." },
        { status: 401, headers: noStore },
      );
    }

    const allowed = await consumeRateLimit(
      `community-message:${user._id}`,
      5,
      60_000,
    );

    if (!allowed) {
      return NextResponse.json(
        { message: "تعداد پیام‌های ارسالی بیش از حد مجاز است." },
        { status: 429, headers: noStore },
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      !("text" in body) ||
      typeof body.text !== "string"
    ) {
      return NextResponse.json(
        { message: "متن پیام معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const text = body.text.trim();

    if (!text || text.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { message: "پیام باید بین ۱ تا ۱۰۰۰ کاراکتر باشد." },
        { status: 400, headers: noStore },
      );
    }

    const { communityMessages } = await getAuthCollections();
    const message = {
      userId: user._id,
      senderName: user.name,
      text,
      createdAt: new Date(),
    };

    const result = await communityMessages.insertOne(message);

    return NextResponse.json(
      {
        success: true,
        message: {
          id: result.insertedId.toString(),
          userId: user._id.toString(),
          senderName: user.name,
          text,
          createdAt: message.createdAt.toISOString(),
        },
      },
      { status: 201, headers: noStore },
    );
  } catch (error) {
    console.error("[COMMUNITY_POST]", error);
    return NextResponse.json(
      { message: "ارسال پیام ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}

export async function DELETE(request: NextRequest) {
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
        { message: "فقط مدیریت اجازه حذف پیام را دارد." },
        { status: 401, headers: noStore },
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      !("messageId" in body) ||
      typeof body.messageId !== "string" ||
      !ObjectId.isValid(body.messageId)
    ) {
      return NextResponse.json(
        { message: "شناسه پیام معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const { communityMessages } = await getAuthCollections();
    const result = await communityMessages.deleteOne({
      _id: new ObjectId(body.messageId),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { message: "پیام پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    return NextResponse.json({ success: true }, { headers: noStore });
  } catch (error) {
    console.error("[COMMUNITY_DELETE]", error);
    return NextResponse.json(
      { message: "حذف پیام ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
