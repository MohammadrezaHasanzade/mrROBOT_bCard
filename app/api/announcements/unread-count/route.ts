import { connection, NextResponse, NextRequest } from "next/server";
import { getAuthCollections } from "@/lib/mongodb";
import { getCustomerUser } from "@/lib/auth/customer-session";

export async function GET(request: NextRequest) {
  await connection();

  const user = await getCustomerUser(request);

  if (!user) {
    return NextResponse.json(
      {
        authenticated: false,
        count: 0,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const { announcements, announcementReads } = await getAuthCollections();

  const publishedIds = await announcements.distinct("_id", {
    status: "published",
  });

  if (publishedIds.length === 0) {
    return NextResponse.json({
      authenticated: true,
      count: 0,
    });
  }

  const readCount = await announcementReads.countDocuments({
    userId: user._id,
    announcementId: {
      $in: publishedIds,
    },
  });

  const count = Math.max(0, publishedIds.length - readCount);

  return NextResponse.json(
    {
      authenticated: true,
      count,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}