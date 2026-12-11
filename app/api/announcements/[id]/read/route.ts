import { ObjectId } from "mongodb";
import { connection, NextResponse,NextRequest } from "next/server";
import { getAuthCollections } from "@/lib/mongodb";
import { getCustomerUser } from "@/lib/auth/customer-session";
import { isSameOriginRequest } from "@/lib/auth/helpers";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  await connection();

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "درخواست نامعتبر است." },
      { status: 403 },
    );
  }

  const user = await getCustomerUser(request);

  if (!user) {
    return NextResponse.json(
      { message: "برای انجام این عملیات ابتدا وارد حساب شوید." },
      { status: 401 },
    );
  }

  const { id } = await context.params;

  if (!ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "شناسه اطلاعیه معتبر نیست." },
      { status: 400 },
    );
  }

  const announcementId = new ObjectId(id);
  const { announcements, announcementReads } = await getAuthCollections();

  const announcement = await announcements.findOne({
    _id: announcementId,
    status: "published",
  });

  if (!announcement) {
    return NextResponse.json(
      { message: "اطلاعیه پیدا نشد." },
      { status: 404 },
    );
  }

  const now = new Date();

  await announcementReads.updateOne(
    {
      announcementId,
      userId: user._id,
    },
    {
      $setOnInsert: {
        announcementId,
        userId: user._id,
        readAt: now,
      },
    },
    { upsert: true },
  );

  return NextResponse.json({
    success: true,
    isRead: true,
  });
}