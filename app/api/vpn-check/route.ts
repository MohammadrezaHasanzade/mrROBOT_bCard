import { isIP } from "node:net";

interface IPInfoAnonymousResponse {
  name?: string;
  is_vpn?: boolean;
  is_proxy?: boolean;
  is_relay?: boolean;
  is_tor?: boolean;
}

type DetectionStatus = "vpn" | "proxy" | "clear" | "unknown";

function jsonResponse(
  data: {
    status: DetectionStatus;
    isVpn?: boolean;
    isProxy?: boolean;
    service?: string | null;
    message?: string;
  },
  statusCode = 200,
) {
  return Response.json(data, {
    status: statusCode,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);

  if (parts.length !== 4) return false;

  const [a, b] = parts;

  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

function isPrivateIP(ip: string): boolean {
  if (isIP(ip) === 0) return true;

  if (isIP(ip) === 4) {
    return isPrivateIPv4(ip);
  }

  const normalized = ip.toLowerCase();

  return (
    normalized === "::1" ||
    normalized === "::" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80:")
  );
}

export async function GET(request: Request) {
  const token = process.env.IPINFO_TOKEN;

  if (!token) {
    return jsonResponse(
      {
        status: "unknown",
        message: "IPINFO_TOKEN is not configured",
      },
      503,
    );
  }

  // Get the real client IP from Vercel

  const forwardedFor = request.headers.get("x-forwarded-for");

  const ip = forwardedFor?.split(",")[0]?.trim();

  if (!ip || isPrivateIP(ip)) {
    return jsonResponse({
      status: "unknown",
      message: "Public client IP is unavailable",
    });
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 5000);

  try {
    const endpoint = new URL(
      `https://api.ipinfo.io/lookup/${ip}/anonymous`,
    );

    endpoint.searchParams.set("token", token);

    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return jsonResponse(
        {
          status: "unknown",
          message: "IPinfo request failed",
        },
        502,
      );
    }

    const data =
      (await response.json()) as IPInfoAnonymousResponse;

    if (
      typeof data.is_vpn !== "boolean" ||
      typeof data.is_proxy !== "boolean"
    ) {
      return jsonResponse(
        {
          status: "unknown",
          message: "Privacy detection is unavailable for this token",
        },
        502,
      );
    }

    const isVpn = data.is_vpn;
    const isProxy = data.is_proxy;

    let status: DetectionStatus = "clear";

    if (isVpn) {
      status = "vpn";
    } else if (isProxy) {
      status = "proxy";
    }

    return jsonResponse({
      status,
      isVpn,
      isProxy,
      service: data.name ?? null,
    });
  } catch {
    return jsonResponse(
      {
        status: "unknown",
        message: "Could not connect to IPinfo",
      },
      502,
    );
  } finally {
    clearTimeout(timeout);
  }
}