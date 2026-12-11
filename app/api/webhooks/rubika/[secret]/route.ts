import { timingSafeEqual } from "node:crypto";

function safeCompare(a: string, b: string) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
}

interface RubikaUpdate {
  type?: string;
  chat_id?: string;
  new_message?: {
    text?: string;
    contact_message?: {
      phone_number?: string;
      first_name?: string;
      last_name?: string;
    };
    aux_data?: {
      start_id?: string | null;
    };
  };
}

interface RubikaWebhookPayload {
  update?: RubikaUpdate;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ secret: string }> }
) {
  const expectedSecret = process.env.RUBIKA_WEBHOOK_PATH_SECRET;

  if (!expectedSecret) {
    console.error("RUBIKA_WEBHOOK_PATH_SECRET is missing.");

    return Response.json(
      { message: "Webhook configuration error." },
      { status: 500 }
    );
  }

  const { secret } = await context.params;

  if (!safeCompare(secret, expectedSecret)) {
    return Response.json(
      { message: "Not found." },
      { status: 404 }
    );
  }

  try {
    const payload =
      (await request.json()) as RubikaWebhookPayload;

    const update = payload.update;

    console.info("[RUBIKA_WEBHOOK]", {
      updateType: update?.type,
      hasMessage: Boolean(update?.new_message),
      hasContact: Boolean(
        update?.new_message?.contact_message
      ),
      hasStartId: Boolean(
        update?.new_message?.aux_data?.start_id
      ),
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error("[RUBIKA_WEBHOOK]", error);

    return Response.json(
      { message: "Invalid webhook payload." },
      { status: 400 }
    );
  }
}