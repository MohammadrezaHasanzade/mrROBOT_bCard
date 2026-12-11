import { timingSafeEqual } from "node:crypto";

function safeCompare(a: string, b: string) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
}

export async function POST(request: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!expectedSecret) {
    console.error("TELEGRAM_WEBHOOK_SECRET is missing.");

    return Response.json(
      { message: "Webhook configuration error." },
      { status: 500 }
    );
  }

  const receivedSecret = request.headers.get(
    "x-telegram-bot-api-secret-token"
  );

  if (
    !receivedSecret ||
    !safeCompare(receivedSecret, expectedSecret)
  ) {
    return Response.json(
      { message: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const update = await request.json();

    const message = update.message;

    console.info("[TELEGRAM_WEBHOOK]", {
      updateId: update.update_id,
      hasMessage: Boolean(message),
      hasContact: Boolean(message?.contact),
      hasText: Boolean(message?.text),
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error("[TELEGRAM_WEBHOOK]", error);

    return Response.json(
      { message: "Invalid webhook payload." },
      { status: 400 }
    );
  }
}