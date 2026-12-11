import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { getAuthCollections } from "@/lib/mongodb";

import { isSameOriginRequest } from "@/lib/auth/helpers";

const NOTE_ID = "dashboard-note";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdminSession(request);

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401, headers: noStore }
      );
    }

    const { adminNotes } = await getAuthCollections();

    const note = await adminNotes.findOne({
      _id: NOTE_ID,
    });

    return NextResponse.json(
      {
        text: note?.text ?? "",
        updatedAt: note?.updatedAt?.toISOString() ?? null,
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error("[ADMIN_NOTE_GET]", error);

    return NextResponse.json(
      { message: "دریافت یادداشت ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}

export async function PUT(request: NextRequest) {
  await connection()
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore }
      );
    }

    const admin = await getAdminSession(request);

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401, headers: noStore }
      );
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body.text !== "string" ||
      body.text.length > 10000
    ) {
      return NextResponse.json(
        { message: "متن واردشده معتبر نیست." },
        { status: 400, headers: noStore }
      );
    }

    const { adminNotes } = await getAuthCollections();

    const now = new Date();

    await adminNotes.updateOne(
      { _id: NOTE_ID },
      {
        $set: {
          text: body.text,
          updatedAt: now,
          updatedBy: admin.phone,
        },
        $setOnInsert: {
        createdAt: now,
      },
      },
      { upsert: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: "متن با موفقیت ذخیره شد.",
        updatedAt: now.toISOString(),
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error("[ADMIN_NOTE_PUT]", error);

    return NextResponse.json(
      { message: "ذخیره متن ناموفق بود." },
      { status: 500, headers: noStore }
    );
  }
}