import "server-only";

type MessengerProvider = "telegram" | "rubika";

export async function sendMessengerOtp(
  provider: MessengerProvider,
  chatId: string,
  code: string
) {
  const message = [
    "کد تأیید ورود به حساب کاربری",
    "",
    `کد: ${code}`,
    "",
    "این کد را در اختیار دیگران قرار ندهید.",
    "اعتبار کد: ۲ دقیقه",
  ].join("\n");

  if (provider === "telegram") {
    const token = process.env.TELEGRAM_BOT_TOKEN;

    if (!token) {
      throw new Error("TELEGRAM_BOT_TOKEN is missing.");
    }

    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          protect_content: true,
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(
        result.description || "Telegram message delivery failed."
      );
    }

    return;
  }

  if (provider === "rubika") {
    const token = process.env.RUBIKA_BOT_TOKEN;

    if (!token) {
      throw new Error("RUBIKA_BOT_TOKEN is missing.");
    }

    const response = await fetch(
      `https://botapi.rubika.ir/v3/${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok || result.status !== "OK") {
      throw new Error(
        result.status_det || "Rubika message delivery failed."
      );
    }

    return;
  }

  throw new Error("Unsupported messenger provider.");
}