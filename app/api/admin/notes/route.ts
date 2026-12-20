import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { getAuthCollections } from "@/lib/mongodb";

const MAX_NOTE_LENGTH = 10_000;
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

    const { adminNotes } = await getAuthCollections();
    const documents = await adminNotes
      .find({})
      .sort({ isPinned: -1, updatedAt: -1 })
      .toArray();

    const notes = documents
      .filter((note) => note.text.trim().length > 0)
      .map((note) => ({
        id: note._id.toString(),
        text: note.text,
        isPinned: note.isPinned ?? false,
        createdAt: note.createdAt?.toISOString() ?? note.updatedAt.toISOString(),
        updatedAt: note.updatedAt.toISOString(),
      }));

    return NextResponse.json({ notes }, { headers: noStore });
  } catch (error) {
    console.error("[ADMIN_NOTES_GET]", error);
    return NextResponse.json(
      { message: "دریافت یادداشت‌ها ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();

  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "درخواست غیرمجاز است." },
        { status: 403, headers: noStore },
      );
    }

    const admin = await getAdminSession(request);

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401, headers: noStore },
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      !("text" in body) ||
      typeof body.text !== "string"
    ) {
      return NextResponse.json(
        { message: "متن یادداشت معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const text = body.text.trim();

    if (!text || text.length > MAX_NOTE_LENGTH) {
      return NextResponse.json(
        { message: "یادداشت باید بین ۱ تا ۱۰۰۰۰ کاراکتر باشد." },
        { status: 400, headers: noStore },
      );
    }

    const { adminNotes } = await getAuthCollections();
    const now = new Date();
    const note = {
      _id: new ObjectId(),
      text,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
      updatedBy: admin.phone,
    };

    await adminNotes.insertOne(note);

    return NextResponse.json(
      {
        success: true,
        note: {
          id: note._id.toString(),
          text: note.text,
          isPinned: note.isPinned,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      },
      { status: 201, headers: noStore },
    );
  } catch (error) {
    console.error("[ADMIN_NOTES_POST]", error);
    return NextResponse.json(
      { message: "ایجاد یادداشت ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
