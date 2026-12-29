import { createPublicKey, verify } from "node:crypto";

const TOROB_PUBLIC_KEY_DER_BASE64 =
  "MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=";

const TOROB_PUBLIC_KEY = createPublicKey({
  key: Buffer.from(TOROB_PUBLIC_KEY_DER_BASE64, "base64"),
  format: "der",
  type: "spki",
});

type TorobJwtPayload = {
  aud?: unknown;
  exp?: unknown;
  nbf?: unknown;
};

function decodeJsonSegment<T>(segment: string): T | null {
  try {
    return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function verifyTorobToken(token: string, expectedAudience: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) return false;

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = decodeJsonSegment<{ alg?: unknown; typ?: unknown }>(encodedHeader);
  const payload = decodeJsonSegment<TorobJwtPayload>(encodedPayload);

  if (!header || header.alg !== "EdDSA" || !payload) return false;
  if (typeof payload.aud !== "string" || payload.aud !== expectedAudience) return false;
  if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) return false;
  if (typeof payload.nbf !== "number" || !Number.isFinite(payload.nbf)) return false;

  const now = Math.floor(Date.now() / 1000);
  if (now >= payload.exp || now < payload.nbf) return false;

  try {
    const signingInput = Buffer.from(`${encodedHeader}.${encodedPayload}`);
    const signature = Buffer.from(encodedSignature, "base64url");
    return verify(null, signingInput, TOROB_PUBLIC_KEY, signature);
  } catch {
    return false;
  }
}
