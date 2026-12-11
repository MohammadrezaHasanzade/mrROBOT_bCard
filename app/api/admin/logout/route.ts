import { NextRequest, NextResponse, connection } from "next/server";

import { destroyAdminSession } from "@/lib/auth/admin";

import { isSameOriginRequest } from "@/lib/auth/helpers";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(request: NextRequest) {
  await connection()
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore },
      );
    }

    const response = NextResponse.json({ success: true, message: "خروج با موفقیت انجام شد" });

    await destroyAdminSession(request, response);

    return response;

  } catch (error) {
    console.error("[ADMIN_LOGOUT]", error);

    return NextResponse.json(
      { message: "خروج از حساب ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
