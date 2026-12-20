import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { getAuthCollections } from "@/lib/mongodb";

const noStore = { "Cache-Control": "no-store, max-age=0" };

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

    const { users } = await getAuthCollections();

    const [customers, total] = await Promise.all([
      users
        .find(
          {},
          {
            projection: {
              name: 1,
              phone: 1,
              createdAt: 1,
              phoneVerifiedAt: 1,
              registrationStatus: 1,
            },
          },
        )
        .sort({ createdAt: -1 })
        .toArray(),
      users.countDocuments(),
    ]);

    return NextResponse.json(
      {
        total,
        customers: customers.map((customer) => ({
          id: customer._id.toString(),
          name: customer.name,
          phone: customer.phone,
          createdAt: customer.createdAt.toISOString(),
          phoneVerified: Boolean(customer.phoneVerifiedAt),
          status: customer.registrationStatus ?? "unverified",
        })),
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("[ADMIN_CUSTOMERS]", error);
    return NextResponse.json(
      { message: "دریافت اطلاعات مشتریان ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
