import "server-only";

type DigipayTokenResponse = {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
};

type TokenCache = {
  accessToken: string;
  expiresAt: number;
};

const globalForDigipay = globalThis as typeof globalThis & {
  digipayTokenCache?: TokenCache;
};

function getConfig() {
  const {
    DIGIPAY_BASE_URL,
    DIGIPAY_CLIENT_ID,
    DIGIPAY_CLIENT_SECRET,
    DIGIPAY_USERNAME,
    DIGIPAY_PASSWORD,
  } = process.env;

  if (
    !DIGIPAY_BASE_URL ||
    !DIGIPAY_CLIENT_ID ||
    !DIGIPAY_CLIENT_SECRET ||
    !DIGIPAY_USERNAME ||
    !DIGIPAY_PASSWORD
  ) {
    throw new Error("Missing Digipay environment variables");
  }

  return {
    baseUrl: DIGIPAY_BASE_URL.replace(/\/+$/, ""),
    clientId: DIGIPAY_CLIENT_ID,
    clientSecret: DIGIPAY_CLIENT_SECRET,
    username: DIGIPAY_USERNAME,
    password: DIGIPAY_PASSWORD,
  };
}

export async function getDigipayAccessToken(): Promise<string> {
  const config = getConfig();

  const cached = globalForDigipay.digipayTokenCache;

  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.accessToken;
  }

  const credentials = Buffer.from(
    `${config.clientId}:${config.clientSecret}`,
  ).toString("base64");

  const form = new FormData();

  form.append("username", config.username);
  form.append("password", config.password);
  form.append("grant_type", "password");

  const response = await fetch(`${config.baseUrl}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
    },
    body: form,
    cache: "no-store",
  });

  const data = (await response.json()) as DigipayTokenResponse;

  if (!response.ok || !data.access_token) {
    throw new Error(`Digipay authentication failed: ${response.status}`);
  }

  globalForDigipay.digipayTokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000,
  };

  return data.access_token;
}

export async function digipayRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const config = getConfig();
  const token = await getDigipayAccessToken();

  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Content-Type", "application/json");
  headers.set("Agent", "WEB");
  headers.set("Digipay-Version", new Date().toISOString().slice(0, 10));

  const response = await fetch(
    `${config.baseUrl}/${path.replace(/^\/+/, "")}`,
    {
      ...options,
      headers,
      cache: "no-store",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`Digipay API error: ${response.status}`);
  }

  return data as T;
}