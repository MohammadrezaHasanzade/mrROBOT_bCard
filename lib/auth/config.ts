import "server-only";

export const OTP_LENGTH = 6;

export const OTP_TTL_SECONDS = 120;

export const OTP_RESEND_SECONDS = 60;

export const OTP_MAX_ATTEMPTS = 5;

export const OTP_MAX_REQUESTS_PER_HOUR = 5;

export const SESSION_TTL_DAYS = 30;

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-session"
    : "session";