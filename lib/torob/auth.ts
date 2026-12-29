import { createPublicKey, verify } from "node:crypto";

const PUBLIC_KEY =
  "MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=";

const publicKey = createPublicKey({
  key: Buffer.from(PUBLIC_KEY, "base64"),
  format: "der",
  type: "spki",
});

type JwtPayload = {
  aud?: unknown;
  exp?: unknown;
  nbf?: unknown;
};

function decodeSegment<T>(segment: string): T | null {
  try {
    return JSON.parse(
      Buffer.from(segment, "base64url").toString("utf8")
    ) as T;
  } catch {
    return null;
  }
}

export function verifyTorobTokenDetailed(
  token: string,
  expectedAudience: string
):
  | { valid: true }
  | {
      valid: false;
      reason: string;
      details?: Record<string, unknown>;
    } {
  const parts = token.split(".");

  if (parts.length !== 3 || parts.some((part) => !part)) {
    return { valid: false, reason: "invalid_jwt_format" };
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;

  const header = decodeSegment<{ alg?: unknown }>(encodedHeader);
  const payload = decodeSegment<JwtPayload>(encodedPayload);

  if (!header || !payload) {
    return { valid: false, reason: "invalid_jwt_payload" };
  }

  if (header.alg !== "EdDSA") {
    return {
      valid: false,
      reason: "invalid_algorithm",
      details: { algorithm: header.alg },
    };
  }

  const audienceMatches =
    payload.aud === expectedAudience ||
    (Array.isArray(payload.aud) &&
      payload.aud.includes(expectedAudience));

  if (!audienceMatches) {
    return {
      valid: false,
      reason: "audience_mismatch",
      details: {
        expected: expectedAudience,
        received: payload.aud,
      },
    };
  }

  if (
    typeof payload.exp !== "number" ||
    typeof payload.nbf !== "number"
  ) {
    return {
      valid: false,
      reason: "invalid_exp_or_nbf",
      details: {
        exp: payload.exp,
        nbf: payload.nbf,
      },
    };
  }

  const now = Math.floor(Date.now() / 1000);

  if (now >= payload.exp) {
    return {
      valid: false,
      reason: "token_expired",
      details: { exp: payload.exp, now },
    };
  }

  if (now < payload.nbf) {
    return {
      valid: false,
      reason: "token_not_yet_valid",
      details: { nbf: payload.nbf, now },
    };
  }

  try {
    const validSignature = verify(
      null,
      Buffer.from(`${encodedHeader}.${encodedPayload}`),
      publicKey,
      Buffer.from(encodedSignature, "base64url")
    );

    if (!validSignature) {
      return {
        valid: false,
        reason: "invalid_signature",
      };
    }

    return { valid: true };
  } catch {
    return {
      valid: false,
      reason: "signature_verification_error",
    };
  }
}
