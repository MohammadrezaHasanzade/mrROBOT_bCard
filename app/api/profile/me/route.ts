import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { getCustomerUser } from "@/lib/auth/customer-session";
import { publicUser } from "@/lib/auth/helpers";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET(request: NextRequest) {
  await connection();

  try {
    const user = await getCustomerUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری شوید." },
        { status: 401, headers: noStore }
      );
    }

    return NextResponse.json(
      { user: publicUser(user) },
      { headers: noStore }
    );
  } catch (error) {
    console.error("[PROFILE_ME]", error);

    return NextResponse.json(
      { message: "دریافت پروفایل ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}