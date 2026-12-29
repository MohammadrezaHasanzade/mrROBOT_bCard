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

export type TorobTokenVerification =
  | { valid: true }
  | { valid: false; reason: string; details?: Record<string, unknown> };

export function verifyTorobTokenDetailed(
  token: string,
  expectedAudience: string,
): TorobTokenVerification {
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) {
    return { valid: false, reason: "invalid_jwt_format" };
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = decodeJsonSegment<{ alg?: unknown; typ?: unknown; v?: unknown }>(encodedHeader);
  const payload = decodeJsonSegment<TorobJwtPayload>(encodedPayload);

  if (!header || header.alg !== "EdDSA" || !payload) {
    return { valid: false, reason: "invalid_jwt_header_or_payload" };
  }

  if (typeof payload.aud !== "string" || payload.aud !== expectedAudience) {
    return {
      valid: false,
      reason: "audience_mismatch",
      details: { expectedAudience, receivedAudience: payload.aud },
    };
  }

  if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
    return { valid: false, reason: "invalid_exp" };
  }

  if (typeof payload.nbf !== "number" || !Number.isFinite(payload.nbf)) {
    return { valid: false, reason: "invalid_nbf" };
  }

  const now = Math.floor(Date.now() / 1000);
  if (now >= payload.exp) {
    return { valid: false, reason: "token_expired", details: { exp: payload.exp, now } };
  }
  if (now < payload.nbf) {
    return { valid: false, reason: "token_not_yet_valid", details: { nbf: payload.nbf, now } };
  }

  try {
    const signatureIsValid = verify(
      null,
      Buffer.from(`${encodedHeader}.${encodedPayload}`),
      TOROB_PUBLIC_KEY,
      Buffer.from(encodedSignature, "base64url"),
    );

    return signatureIsValid
      ? { valid: true }
      : { valid: false, reason: "invalid_signature" };
  } catch {
    return { valid: false, reason: "signature_verification_error" };
  }
}

export function verifyTorobToken(token: string, expectedAudience: string): boolean {
  return verifyTorobTokenDetailed(token, expectedAudience).valid;
}
