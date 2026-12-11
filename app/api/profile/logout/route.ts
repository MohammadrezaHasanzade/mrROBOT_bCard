import { NextRequest, NextResponse } from "next/server";

import { destroyCustomerSession } from "@/lib/auth/customer-session";
import { isSameOriginRequest } from "@/lib/auth/helpers";

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      success: true,
    });

    await destroyCustomerSession(request, response);

    return response;
  } catch (error) {
    console.error("[PROFILE_LOGOUT]", error);

    return NextResponse.json(
      { message: "خروج ناموفق بود." },
      { status: 500 }
    );
  }
}