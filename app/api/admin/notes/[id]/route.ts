import { ObjectId } from "mongodb";
import { connection, NextRequest, NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/auth/helpers";
import { getAuthCollections } from "@/lib/mongodb";

const MAX_NOTE_LENGTH = 10_000;
const noStore = { "Cache-Control": "no-store, max-age=0" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

function getNoteId(id: string): string | ObjectId | null {
  if (id === "dashboard-note") return id;
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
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

    const { id } = await context.params;
    const noteId = getNoteId(id);

    if (!noteId) {
      return NextResponse.json(
        { message: "شناسه یادداشت معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { message: "اطلاعات ارسالی معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const data = body as Record<string, unknown>;
    const update: {
      text?: string;
      isPinned?: boolean;
      updatedAt: Date;
      updatedBy: string;
    } = {
      updatedAt: new Date(),
      updatedBy: admin.phone,
    };

    if ("text" in data) {
      if (typeof data.text !== "string") {
        return NextResponse.json(
          { message: "متن یادداشت معتبر نیست." },
          { status: 400, headers: noStore },
        );
      }

      const text = data.text.trim();

      if (!text || text.length > MAX_NOTE_LENGTH) {
        return NextResponse.json(
          { message: "یادداشت باید بین ۱ تا ۱۰۰۰۰ کاراکتر باشد." },
          { status: 400, headers: noStore },
        );
      }

      update.text = text;
    }

    if ("isPinned" in data) {
      if (typeof data.isPinned !== "boolean") {
        return NextResponse.json(
          { message: "وضعیت سنجاق معتبر نیست." },
          { status: 400, headers: noStore },
        );
      }

      update.isPinned = data.isPinned;
    }

    if (!("text" in data) && !("isPinned" in data)) {
      return NextResponse.json(
        { message: "تغییری برای ذخیره ارسال نشده است." },
        { status: 400, headers: noStore },
      );
    }

    const { adminNotes } = await getAuthCollections();
    const result = await adminNotes.updateOne(
      { _id: noteId },
      { $set: update },
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "یادداشت پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    return NextResponse.json({ success: true }, { headers: noStore });
  } catch (error) {
    console.error("[ADMIN_NOTE_PATCH]", error);
    return NextResponse.json(
      { message: "ویرایش یادداشت ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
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

    const { id } = await context.params;
    const noteId = getNoteId(id);

    if (!noteId) {
      return NextResponse.json(
        { message: "شناسه یادداشت معتبر نیست." },
        { status: 400, headers: noStore },
      );
    }

    const { adminNotes } = await getAuthCollections();
    const result = await adminNotes.deleteOne({ _id: noteId });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { message: "یادداشت پیدا نشد." },
        { status: 404, headers: noStore },
      );
    }

    return NextResponse.json({ success: true }, { headers: noStore });
  } catch (error) {
    console.error("[ADMIN_NOTE_DELETE]", error);
    return NextResponse.json(
      { message: "حذف یادداشت ناموفق بود." },
      { status: 500, headers: noStore },
    );
  }
}
