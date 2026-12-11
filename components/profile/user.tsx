"use client";

import { useEffect, useState, type SubmitEvent } from "react";

type ProfileUser = {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  createdAt?: string;
};

type ApiResponse<T> = {
  user?: T;
  message?: string;
  retryAfter?: number;
};

type ProfileStatus =
  | "checking"
  | "unauthenticated"
  | "otp"
  | "authenticated"
  | "error";

const normalizeDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

function normalizeIranPhone(value: string) {
  const digits = normalizeDigits(value).replace(/\D/g, "");

  if (digits.startsWith("0098")) {
    return `+${digits.slice(2)}`;
  }

  if (digits.startsWith("98")) {
    return `+${digits}`;
  }

  if (digits.startsWith("09")) {
    return `+98${digits.slice(1)}`;
  }

  return "";
}

async function getApiResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      (data as ApiResponse<unknown>).message ||
        "در ارتباط با سرور مشکلی رخ داد.",
    );
  }

  return data as T;
}

export default function Profile() {
  const [status, setStatus] = useState<ProfileStatus>("checking");

  const [user, setUser] = useState<ProfileUser | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  // Check authentication
  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 401) {
          setStatus("unauthenticated");
          return;
        }

        const data = await getApiResponse<ApiResponse<ProfileUser>>(response);

        if (!data.user) {
          setStatus("unauthenticated");
          return;
        }

        setUser(data.user);
        setStatus("authenticated");
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "برقراری ارتباط با سرور امکان‌پذیر نیست.",
        );

        setStatus("error");
      }
    }

    void checkSession();

    return () => controller.abort();
  }, []);

  // OTP resend countdown
  useEffect(() => {
    if (resendSeconds <= 0) return;

    const timer = window.setTimeout(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  // Request OTP
  async function sendOtp() {
    setError("");

    const normalizedPhone = normalizeIranPhone(phone);

    if (!/^\+989\d{9}$/.test(normalizedPhone)) {
      setError("شماره موبایل معتبر نیست.");
      return;
    }

    if (name.trim().length < 2) {
      setError("نام و نام خانوادگی را وارد کنید.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          phone: normalizedPhone,
        }),
      });

      const data = await getApiResponse<ApiResponse<never>>(response);

      setCode("");
      setStatus("otp");
      setResendSeconds(data.retryAfter ?? 60);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "ارسال کد تأیید ناموفق بود.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // Verify OTP
  async function verifyOtp(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedCode = normalizeDigits(code).replace(/\D/g, "");

    if (!/^\d{6}$/.test(normalizedCode)) {
      setError("کد تأیید باید ۶ رقم باشد.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          phone: normalizeIranPhone(phone),
          code: normalizedCode,
        }),
      });

      const data = await getApiResponse<ApiResponse<ProfileUser>>(response);

      if (!data.user) {
        throw new Error("اطلاعات کاربر از سرور دریافت نشد.");
      }

      setUser(data.user);
      setStatus("authenticated");
      setCode("");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "کد تأیید معتبر نیست.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Logout
  async function logout() {
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "خروج از حساب ناموفق بود.");
      }

      setUser(null);
      setName("");
      setPhone("");
      setCode("");
      setStatus("unauthenticated");
      setResendSeconds(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خروج از حساب ناموفق بود.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handlePhoneSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendOtp();
  }

  function handleResendOtp() {
    if (resendSeconds > 0 || isSubmitting) return;
    void sendOtp();
  }

  const initials = user?.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

  return (
    <section
      dir="rtl"
      className="
        relative isolate mx-auto w-full max-w-md
        overflow-hidden rounded-[28px]
        border border-white/10
        bg-[#0b1220]
        shadow-[0_20px_60px_rgba(0,0,0,0.35)]
        inset-ring-1 inset-ring-white/4
      "
    >
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -left-24 -top-32
          size-72 rounded-full
          bg-emerald-500/8
          blur-[100px]
        "
      />

      {/* Header */}
      <div className="relative border-b border-white/[0.07] px-6 py-5">
        <div className="flex items-center gap-3">
          <div
            className="
            grid size-12 shrink-0 place-items-center
            rounded-2xl
            border border-emerald-400/20
            bg-emerald-400/10
            text-emerald-400
            inset-ring-1 inset-ring-white/5
          "
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="size-6"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            </svg>
          </div>

          <div>
            <h2 className="font-bold text-white">حساب کاربری</h2>

            <p className="mt-1 text-xs text-slate-400">
              مدیریت حساب و اطلاعات شخصی
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative p-6">
        {/* Loading */}
        {status === "checking" && (
          <div className="flex min-h-48 flex-col items-center justify-center gap-4">
            <div
              className="
              size-9 animate-spin rounded-full
              border-2 border-white/10
              border-t-emerald-400
            "
            />

            <p className="text-sm text-slate-400">
              در حال بررسی حساب کاربری...
            </p>
          </div>
        )}

        {/* Error */}
        {status === "error" && (
          <div className="flex min-h-40 flex-col items-center justify-center gap-4 text-center">
            <p className="text-sm text-red-400">{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="
                rounded-xl border border-white/10
                bg-white/5 px-5 py-2.5
                text-sm text-white
                transition hover:bg-white/10
              "
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {/* Registration Form */}
        {status === "unauthenticated" && (
          <form onSubmit={handlePhoneSubmit} className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">ورود یا ثبت‌نام</h3>

              <p className="text-sm leading-7 text-slate-400">
                برای ورود به حساب کاربری، نام و شماره موبایل خود را وارد کنید.
                کد تأیید برای شما ارسال خواهد شد.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-name" className="text-sm text-slate-300">
                نام و نام خانوادگی
              </label>

              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="نام خود را وارد کنید"
                className="
                  h-12 w-full rounded-xl
                  border border-white/10
                  bg-white/4
                  px-4 text-sm text-white
                  outline-none
                  placeholder:text-slate-600
                  transition
                  focus:border-emerald-400/50
                  focus:ring-2 focus:ring-emerald-400/10
                "
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-phone" className="text-sm text-slate-300">
                شماره موبایل
              </label>

              <input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="09123456789"
                className="
                  h-12 w-full rounded-xl
                  border border-white/10
                  bg-white/4
                  px-4 text-left text-sm text-white
                  outline-none
                  placeholder:text-slate-600
                  transition
                  focus:border-emerald-400/50
                  focus:ring-2 focus:ring-emerald-400/10
                "
              />

              <p className="text-[11px] text-slate-500">
                شماره موبایل باید متعلق به شبکه تلفن همراه ایران باشد.
              </p>
            </div>

            {error && <ErrorMessage message={error} />}

            <SubmitButton loading={isSubmitting} disabled={isSubmitting}>
              ارسال کد تأیید
            </SubmitButton>
          </form>
        )}

        {/* OTP Form */}
        {status === "otp" && (
          <form onSubmit={verifyOtp} className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">
                تأیید شماره موبایل
              </h3>

              <p className="text-sm leading-7 text-slate-400">
                کد تأیید ارسال‌شده به شماره{" "}
                <span
                  dir="ltr"
                  className="inline-block font-semibold text-emerald-400"
                >
                  {normalizeIranPhone(phone)}
                </span>{" "}
                را وارد کنید.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-otp" className="text-sm text-slate-300">
                کد تأیید ۶ رقمی
              </label>

              <input
                id="profile-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                maxLength={6}
                required
                value={code}
                onChange={(event) =>
                  setCode(
                    normalizeDigits(event.target.value)
                      .replace(/\D/g, "")
                      .slice(0, 6),
                  )
                }
                placeholder="------"
                className="
                  h-14 w-full rounded-xl
                  border border-white/10
                  bg-white/4
                  px-4 text-center
                  text-2xl font-bold tracking-[0.6em] text-white
                  outline-none
                  placeholder:text-slate-600
                  transition
                  focus:border-emerald-400/50
                  focus:ring-2 focus:ring-emerald-400/10
                "
              />
            </div>

            {error && <ErrorMessage message={error} />}

            <SubmitButton loading={isSubmitting} disabled={isSubmitting}>
              تأیید و ورود به حساب
            </SubmitButton>

            <div className="flex items-center justify-between gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStatus("unauthenticated");
                  setCode("");
                  setError("");
                }}
                className="text-slate-400 transition hover:text-white"
              >
                ویرایش شماره موبایل
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendSeconds > 0 || isSubmitting}
                className="
                  font-medium text-emerald-400
                  transition
                  hover:text-emerald-300
                  disabled:cursor-not-allowed
                  disabled:text-slate-600
                "
              >
                {resendSeconds > 0
                  ? `ارسال مجدد پس از ${resendSeconds} ثانیه`
                  : "ارسال مجدد کد"}
              </button>
            </div>
          </form>
        )}

        {/* Authenticated Profile */}
        {status === "authenticated" && user && (
          <div className="space-y-6">
            <div className="flex flex-col items-center py-3 text-center">
              <div
                className="
                grid size-24 place-items-center
                rounded-full
                border border-emerald-400/20
                bg-linear-to-br from-emerald-400/20 to-cyan-500/10
                text-3xl font-bold text-emerald-300
                shadow-[0_0_40px_rgba(16,185,129,0.08)]
                inset-ring-1 inset-ring-white/10
              "
              >
                {initials || "?"}
              </div>

              <h3 className="mt-4 text-lg font-bold text-white">{user.name}</h3>

              <div
                className="
                mt-2 inline-flex items-center gap-1.5
                rounded-full border border-emerald-400/20
                bg-emerald-400/10 px-3 py-1
                text-[11px] font-medium text-emerald-400
              "
              >
                <span className="size-1.5 rounded-full bg-emerald-400" />
                حساب کاربری فعال
              </div>
            </div>

            <div
              className="
              overflow-hidden rounded-2xl
              border border-white/8
              bg-white/2.5
            "
            >
              <ProfileItem label="نام و نام خانوادگی" value={user.name} />

              <ProfileItem label="شماره موبایل" value={user.phone} dir="ltr" />

              {user.email && (
                <ProfileItem label="ایمیل" value={user.email} dir="ltr" />
              )}

              {user.createdAt && (
                <ProfileItem
                  label="تاریخ عضویت"
                  value={new Date(user.createdAt).toLocaleDateString("fa-IR")}
                />
              )}
            </div>

            {error && <ErrorMessage message={error} />}

            <button
              type="button"
              onClick={logout}
              disabled={isSubmitting}
              className="
                flex h-12 w-full items-center justify-center gap-2
                rounded-xl
                border border-red-400/15
                bg-red-400/[0.07]
                text-sm font-medium text-red-400
                transition
                hover:bg-red-400/13
                active:scale-[0.99]
                disabled:opacity-50
              "
            >
              {isSubmitting ? "در حال خروج..." : "خروج از حساب کاربری"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="
        rounded-xl border border-red-400/15
        bg-red-400/[0.07]
        px-4 py-3
        text-xs leading-6 text-red-300
      "
    >
      {message}
    </div>
  );
}

function SubmitButton({
  children,
  loading,
  disabled,
}: {
  children: React.ReactNode;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="
        flex h-12 w-full items-center justify-center gap-2
        rounded-xl
        bg-emerald-500
        text-sm font-bold text-white
        shadow-[0_5px_20px_rgba(16,185,129,0.15)]
        transition
        hover:bg-emerald-400
        active:scale-[0.99]
        disabled:cursor-not-allowed
        disabled:opacity-50
      "
    >
      {loading && (
        <span
          className="
          size-4 animate-spin rounded-full
          border-2 border-white/30 border-t-white
        "
        />
      )}

      {loading ? "لطفاً صبر کنید..." : children}
    </button>
  );
}

function ProfileItem({
  label,
  value,
  dir = "rtl",
}: {
  label: string;
  value: string;
  dir?: "rtl" | "ltr";
}) {
  return (
    <div
      className="
      flex items-center justify-between gap-4
      border-b border-white/6
      px-4 py-4 last:border-b-0
    "
    >
      <span className="shrink-0 text-xs text-slate-500">{label}</span>

      <span dir={dir} className="min-w-0 truncate text-sm text-slate-200">
        {value}
      </span>
    </div>
  );
}
