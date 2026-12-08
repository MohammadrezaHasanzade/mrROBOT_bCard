import {
  connection,
  NextResponse,
  type NextRequest,
} from "next/server";

import { getAuthenticatedUser } from "@/lib/auth/session";
import { publicUser } from "@/lib/auth/helpers";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};


export async function GET(request: NextRequest) {
  await connection();

  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "کاربر وارد حساب نشده است." },
        {
          status: 401,
          headers: noStore,
        }
      );
    }

    return NextResponse.json(
      { user: publicUser(user) },
      {
        headers: noStore,
      }
    );
  } catch (error) {
    console.error("[AUTH_ME]", error);

    return NextResponse.json(
      { message: "خطا در بررسی حساب کاربری." },
      {
        status: 500,
        headers: noStore,
      }
    );
  }
}