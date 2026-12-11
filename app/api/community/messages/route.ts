import { connection, NextResponse, NextRequest } from "next/server";

import { getAuthCollections } from "@/lib/mongodb";
import { getCustomerUser } from "@/lib/auth/customer-session";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { consumeRateLimit } from "@/lib/auth/rate-limit";

const MAX_MESSAGE_LENGTH = 1000;
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  await connection();

  const { communityMessages } = await getAuthCollections();

  const [user, documents] = await Promise.all([
    getCustomerUser(request),
    communityMessages
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray(),
  ]);

  return NextResponse.json(
    {
      viewer: user
        ? {
            id: user._id.toString(),
            name: user.name,
          }
        : null,

      messages: documents.reverse().map((message) => ({
        id: message._id.toString(),
        userId: message.userId.toString(),
        senderName: message.senderName,
        text: message.text,
        createdAt: message.createdAt.toISOString(),
      })),
    },
    { headers: noStore },
  );
}

export async function POST(request: NextRequest) {
  await connection();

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

  const body = await request.json().catch(() => null);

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
}