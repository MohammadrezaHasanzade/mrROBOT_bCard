import "server-only";

type TorobPayEnvelope<T> = {
  successful?: boolean;
  response?: T;
  error?: {
    code?: number;
    message?: string;
    user_message?: string;
  };
};

type TorobPayTokenResponse = {
  access_token?: string;
};

type EligibilityResponse = {
  eligible?: boolean;
  title_message?: string;
  description?: string;
};

type PaymentTokenResponse = {
  paymentToken?: string;
  paymentPageUrl?: string;
};

type TransactionResponse = {
  transactionId?: string;
};

type PaymentStatusResponse = {
  status?: "PENDING" | "VERIFY" | "SETTLE" | "REVERT" | string;
  amount?: number;
  transactionId?: string;
};

type TokenCache = {
  accessToken: string;
  expiresAt: number;
};

type TorobPayGlobal = typeof globalThis & {
  __torobPayTokenCache?: TokenCache;
};

const globalForTorobPay = globalThis as TorobPayGlobal;
const TOKEN_SAFETY_WINDOW_MS = 2 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15_000;

export const TOROBPAY_MIN_AMOUNT_RIAL = 200_000;
export const TOROBPAY_MAX_AMOUNT_RIAL = 1_000_000_000;

function getConfig() {
  const clientId = process.env.TOROBPAY_CLIENT_ID?.trim();
  const clientSecret = process.env.TOROBPAY_CLIENT_SECRET?.trim();
  const username = process.env.TOROBPAY_USERNAME?.trim();
  const password = process.env.TOROBPAY_PASSWORD?.trim();

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error("اطلاعات اتصال ترب‌پی کامل تنظیم نشده است.");
  }

  return {
    baseUrl: (process.env.TOROBPAY_BASE_URL?.trim() || "https://cpg.torobpay.com")
      .replace(/\/+$/, ""),
    clientId,
    clientSecret,
    username,
    password,
  };
}

export function isTorobPayConfigured(): boolean {
  return Boolean(
    process.env.TOROBPAY_CLIENT_ID?.trim() &&
      process.env.TOROBPAY_CLIENT_SECRET?.trim() &&
      process.env.TOROBPAY_USERNAME?.trim() &&
      process.env.TOROBPAY_PASSWORD?.trim(),
  );
}

async function readJson<T>(response: Response): Promise<T> {
  return (await response.json().catch(() => null)) as T;
}

function getApiError(data: TorobPayEnvelope<unknown>, status: number): Error {
  return new Error(
    data.error?.user_message ||
      data.error?.message ||
      `خطای API ترب‌پی (HTTP ${status})`,
  );
}

export async function getTorobPayAccessToken(forceRefresh = false): Promise<string> {
  const config = getConfig();
  const cached = globalForTorobPay.__torobPayTokenCache;

  if (
    !forceRefresh &&
    cached &&
    cached.expiresAt > Date.now() + TOKEN_SAFETY_WINDOW_MS
  ) {
    return cached.accessToken;
  }

  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  const response = await fetch(`${config.baseUrl}/api/online/v1/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username: config.username, password: config.password }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = await readJson<TorobPayTokenResponse & TorobPayEnvelope<unknown>>(response);
  const accessToken = data?.access_token;

  if (!response.ok || typeof accessToken !== "string" || !accessToken) {
    const envelope = data as TorobPayEnvelope<unknown>;
    throw getApiError(envelope ?? {}, response.status);
  }

  globalForTorobPay.__torobPayTokenCache = {
    accessToken,
    expiresAt: Date.now() + 60 * 60 * 1000 - TOKEN_SAFETY_WINDOW_MS,
  };

  return accessToken;
}

export async function torobPayRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const config = getConfig();
  let token = await getTorobPayAccessToken();

  const perform = (accessToken: string) => {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    headers.set("Accept", "application/json");
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    return fetch(`${config.baseUrl}/${path.replace(/^\/+/, "")}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  };

  let response = await perform(token);

  if (response.status === 401) {
    token = await getTorobPayAccessToken(true);
    response = await perform(token);
  }

  const data = await readJson<TorobPayEnvelope<T>>(response);

  if (!response.ok || data?.successful !== true || data.response === undefined) {
    throw getApiError(data ?? {}, response.status);
  }

  return data.response;
}

export async function checkTorobPayEligibility(amountRial: number): Promise<EligibilityResponse> {
  if (
    !Number.isSafeInteger(amountRial) ||
    amountRial < TOROBPAY_MIN_AMOUNT_RIAL ||
    amountRial > TOROBPAY_MAX_AMOUNT_RIAL
  ) {
    return { eligible: false };
  }

  return torobPayRequest<EligibilityResponse>(
    `/api/online/offer/v1/eligible?amount=${amountRial}`,
    { method: "GET" },
  );
}

export async function createTorobPayPaymentToken(input: {
  amountRial: number;
  transactionId: string;
  returnURL: string;
  mobile: string;
  registrationPhoneNumber: string;
  customerFullName: string;
  address: string;
  postalCode: string;
  city: string;
  province: string;
  cartList: Array<{
    cartId: string;
    totalAmount: number;
    cartItems: Array<{
      id: string;
      name: string;
      count: number;
      amount: number;
      category: string;
    }>;
  }>;
}): Promise<PaymentTokenResponse> {
  return torobPayRequest<PaymentTokenResponse>("/api/online/payment/v1/token", {
    method: "POST",
    body: JSON.stringify({
      amount: input.amountRial,
      mobile: input.mobile,
      registration_phone_number: input.registrationPhoneNumber,
      customer_full_name: input.customerFullName,
      address: input.address,
      postalCode: input.postalCode,
      city: input.city,
      province: input.province,
      paymentMethodTypeDto: "ONLINE_CREDIT",
      returnURL: input.returnURL,
      transactionId: input.transactionId,
      cartList: input.cartList,
    }),
  });
}

export async function verifyTorobPayPayment(paymentToken: string): Promise<TransactionResponse> {
  return torobPayRequest<TransactionResponse>("/api/online/payment/v1/verify", {
    method: "POST",
    body: JSON.stringify({ paymentToken }),
  });
}

export async function settleTorobPayPayment(paymentToken: string): Promise<TransactionResponse> {
  return torobPayRequest<TransactionResponse>("/api/online/payment/v1/settle", {
    method: "POST",
    body: JSON.stringify({ paymentToken }),
  });
}

export async function revertTorobPayPayment(paymentToken: string): Promise<TransactionResponse> {
  return torobPayRequest<TransactionResponse>("/api/online/payment/v1/revert", {
    method: "POST",
    body: JSON.stringify({ paymentToken }),
  });
}

export async function getTorobPayPaymentStatus(paymentToken: string): Promise<PaymentStatusResponse> {
  return torobPayRequest<PaymentStatusResponse>(
    `/api/online/payment/v1/status?paymentToken=${encodeURIComponent(paymentToken)}`,
    { method: "GET" },
  );
}
