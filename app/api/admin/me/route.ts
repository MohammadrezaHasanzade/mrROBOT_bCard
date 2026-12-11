import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET(request: NextRequest) {
  await connection();

  try {
    const session = await getAdminSession(request);

    if (!session) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401, headers: noStore }
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        admin: {
          phone: session.phone,
        },
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error("[ADMIN_ME]", error);

    return NextResponse.json(
      { message: "بررسی دسترسی مدیریت ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}