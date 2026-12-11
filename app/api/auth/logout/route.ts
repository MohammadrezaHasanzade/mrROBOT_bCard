import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isSameOrigin } from "@/lib/auth/helpers";
import { destroySession } from "@/lib/auth/session";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};


export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore }
      );
    }

    const response = NextResponse.json(
      { success: true },
      { headers: noStore }
    );

    await destroySession(request, response);

    return response;
  } catch (error) {
    console.error("[AUTH_LOGOUT]", error);

    return NextResponse.json(
      { message: "خروج از حساب ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}