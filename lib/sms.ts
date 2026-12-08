import "server-only";

interface KavenegarResponse {
  return?: {
    status?: number;
    message?: string;
  };

  entries?: Array<{
    messageid: number;
    status: number;
    statustext: string;
    receptor: string;
    cost: number;
  }>;
}

export async function sendOtpSms(
  phone: string,
  code: string
): Promise<void> {
  const apiKey = process.env.KAVENEGAR_API_KEY;
  const template = process.env.KAVENEGAR_VERIFY_TEMPLATE;

  if (!apiKey || !template) {
    throw new Error("Kavenegar configuration is missing.");
  }

  const params = new URLSearchParams({
    receptor: phone,
    token: code,
    template,
  });

  const url =
    `https://api.kavenegar.com/v1/` +
    `${encodeURIComponent(apiKey)}/verify/lookup.json?${params}`;

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  const result = (await response.json()) as KavenegarResponse;

  if (!response.ok || result.return?.status !== 200) {
    throw new Error(
      `Kavenegar error: ${result.return?.message ?? response.statusText}`
    );
  }
}