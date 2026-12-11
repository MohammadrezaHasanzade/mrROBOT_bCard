import { connection, NextResponse, NextRequest } from "next/server";
import { getAuthCollections } from "@/lib/mongodb";
import { getCustomerUser } from "@/lib/auth/customer-session";

export async function GET(request: NextRequest) {
  await connection();

  const { announcements, announcementReads } = await getAuthCollections();

  const user = await getCustomerUser(request);

  const items = await announcements
    .find({ status: "published" })
    .sort({ publishedAt: -1 })
    .limit(50)
    .toArray();

  let readIds = new Set<string>();

  if (user && items.length > 0) {
    const reads = await announcementReads
      .find({
        userId: user._id,
        announcementId: {
          $in: items.map((item) => item._id),
        },
      })
      .project({ announcementId: 1 })
      .toArray();

    readIds = new Set(
      reads.map((item) => item.announcementId.toString()),
    );
  }

  return NextResponse.json(
    {
      authenticated: Boolean(user),
      announcements: items.map((item) => ({
        id: item._id.toString(),
        title: item.title,
        body: item.body,
        publishedAt: item.publishedAt,
        isRead: user ? readIds.has(item._id.toString()) : null,
      })),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}