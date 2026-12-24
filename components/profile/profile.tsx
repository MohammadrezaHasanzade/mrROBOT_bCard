"use client";

import { useEffect, useState, type SubmitEvent } from "react";

import { useRouter } from "next/navigation";
import LiquidGlass from "../ui/LiquidGlass";

type User = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  createdAt: string;
  phoneVerified: boolean;
  registrationStatus: "unverified" | "verified";
};

type Mode = "customer" | "admin";
type Step = "checking" | "details" | "password" | "profile";

function getSafeReturnTo(): string | null {
  const value = new URLSearchParams(window.location.search)
    .get("returnTo");

  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }

  const destination = new URL(value, window.location.origin);

  if (destination.origin !== window.location.origin) {
    return null;
  }

  return (
    destination.pathname +
    destination.search +
    destination.hash
  );
}

export default function Profile() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("customer");
  const [step, setStep] = useState<Step>("checking");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [username, setUsername] = useState("");

  const [accountExists, setAccountExists] = useState(false);
  const [accountNeedsRecovery, setAccountNeedsRecovery] = useState(false);

  const [user, setUser] = useState<User | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [consent, setConsent] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAdminNavigating, setIsAdminNavigating] = useState(false);

  // Initial customer session check
  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch("/api/profile/me", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });

        if (response.status === 401) {
          setStep("details");
          return;
        }

        const data = await response.json();

        if (!response.ok || !data.user) {
          throw new Error(data.message || "دریافت اطلاعات کاربر ناموفق بود.");
        }

        setUser(data.user);
        setStep("profile");
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error ? err.message : "خطا در دریافت اطلاعات کاربر.",
        );

        setStep("details");
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, []);

  // Automatically refresh authenticated profile
  useEffect(() => {
    if (step !== "profile" || mode !== "customer") return;

    let active = true;
    let requestInProgress = false;

    async function refreshProfile() {
      if (
        !active ||
        requestInProgress ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      requestInProgress = true;

      try {
        const response = await fetch("/api/profile/me", {
          cache: "no-store",
          credentials: "same-origin",
        });

        if (response.status === 401) {
          if (active) {
            setUser(null);
            setStep("details");
          }

          return;
        }

        if (!response.ok) return;

        const data = await response.json();

        if (active && data.user) {
          setUser(data.user);
        }
      } catch (err) {
        console.error("[PROFILE_REFRESH]", err);
      } finally {
        requestInProgress = false;
      }
    }

    const interval = window.setInterval(() => {
      void refreshProfile();
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshProfile();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [step, mode]);

  function resetFields() {
    setName("");
    setPhone("");
    setPassword("");
    setConfirmPassword("");
    setUsername("");
    setError("");
    setSuccess("");
    setConsent(false);
    setAccountExists(false);
    setAccountNeedsRecovery(false);
  }

  function switchMode(nextMode: Mode) {
    resetFields();
    setMode(nextMode);
    setStep("details");
  }

  // Step 1: Check customer phone
  async function handleDetailsSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/profile/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          phone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "بررسی اطلاعات ناموفق بود.");
      }

      setAccountExists(data.exists);
      setAccountNeedsRecovery(data.exists && !data.canLogin);

      setPassword("");
      setConfirmPassword("");
      setStep("password");

      if (data.exists) {
        setError(data.message);
      } else {
        setSuccess(data.message);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "بررسی شماره موبایل ناموفق بود.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // Step 2: Register or login
  async function handlePasswordSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (accountNeedsRecovery) {
      setError(
        "این حساب هنوز رمز عبور ندارد  یک رمز عبور تعیین کند.",
      );
      return;
    }

    if (!accountExists && !consent) {
      setError("تأیید رضایت برای ثبت اطلاعات الزامی است.");
      return;
    }

    if (!accountExists && password !== confirmPassword) {
      setError("رمز عبور و تکرار آن یکسان نیستند.");
      return;
    }

    if (password.length < 12) {
      setError("رمز عبور باید حداقل ۱۲ کاراکتر باشد.");
      return;
    }

    setIsSubmitting(true);

    try {
      const endpoint = accountExists
        ? "/api/profile/login"
        : "/api/profile/register";

      const body = accountExists
        ? {
            phone,
            password,
          }
        : {
            name: name.trim(),
            phone,
            password,
            consent,
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "عملیات ناموفق بود.");
      }

      if (!data.user) {
        throw new Error("اطلاعات پروفایل دریافت نشد.");
      }

      setUser(data.user);
      setPassword("");
      setConfirmPassword("");
      setConsent(false);

      const returnTo = getSafeReturnTo();

if (returnTo && returnTo !== "/profile") {
  router.replace(returnTo);
  router.refresh();
  return;
}

      setStep("profile");

      setSuccess(
        accountExists
          ? "با موفقیت وارد حساب کاربری شدید."
          : "ثبت‌نام با موفقیت انجام شد.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "عملیات ناموفق بود.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Admin Login
  async function handleAdminSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    let navigationStarted = false;

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          username: username.trim(),
          phone,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ورود مدیریت ناموفق بود.");
      }

      resetFields();

      navigationStarted = true;
      setIsAdminNavigating(true);

      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ورود مدیریت ناموفق بود.");
    } finally {
      if (!navigationStarted) {
        setIsSubmitting(false);
      }
    }
  }

  // Customer logout
  async function handleCustomerLogout() {
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/profile/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "خروج از حساب ناموفق بود.");
      }

      setUser(null);
      resetFields();
      setStep("details");
    } catch (err) {
      setError(err instanceof Error ? err.message : "خروج ناموفق بود.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isBusy = isSubmitting || isAdminNavigating;

  return (
    <LiquidGlass theme="dark" className="transition-all duration-100 mb-16">
      <section
        dir="rtl"
        className="
        relative isolate mx-auto w-full max-w-md
        overflow-hidden 
        
      "
      >
        <div
          aria-hidden="true"
          className="
          pointer-events-none absolute -left-24 -top-32
          size-72 rounded-full bg-emerald-500/8
          blur-[100px]
        "
        />

        {/* Header */}
        <div
          className="
        relative border-b border-white/[0.07] p-6
      "
        >
          <h2 className="text-lg font-bold text-white">
            {step === "profile" && mode === "customer"
              ? "پروفایل کاربری"
              : mode === "admin"
                ? "ورود مدیریت"
                : "حساب کاربری"}
          </h2>

          <p className="mt-2 text-xs text-slate-400">
            {mode === "admin"
              ? "ورود امن به داشبورد مدیریت"
              : "مدیریت اطلاعات حساب کاربری"}
          </p>

          {step !== "profile" && (
            <div
              className="
            mt-6 grid grid-cols-2 gap-1
            rounded-xl border border-white/10
            bg-black/20 p-1
          "
            >
              <button
                type="button"
                onClick={() => switchMode("customer")}
                className={`
                rounded-lg px-3 py-2.5 text-xs font-semibold
                transition-colors
                ${
                  mode === "customer"
                    ? "bg-emerald-500 text-white"
                    : "text-slate-400 hover:text-white"
                }
              `}
              >
                ثبت‌نام / ورود مشتری
              </button>

              <button
                type="button"
                onClick={() => switchMode("admin")}
                className={`
                rounded-lg px-3 py-2.5 text-xs font-semibold
                transition-colors
                ${
                  mode === "admin"
                    ? "bg-emerald-500 text-white"
                    : "text-slate-400 hover:text-white"
                }
              `}
              >
                مدیریت
              </button>
            </div>
          )}
        </div>

        <div className="relative space-y-5 p-6">
          {/* Initial Loading */}
          {step === "checking" && (
            <div
              className="
            flex min-h-48 flex-col items-center
            justify-center gap-4
          "
            >
              <span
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

          {/* Customer Profile */}
          {mode === "customer" && step === "profile" && user && (
            <>
              <div className="flex flex-col items-center py-3 text-center">
                <div
                  className="
                grid size-24 place-items-center
                rounded-full border border-emerald-400/20
                bg-linear-to-br from-emerald-400/20 to-cyan-500/10
                text-3xl font-bold text-emerald-300
                inset-ring-1 inset-ring-white/10
              "
                >
                  {user.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part.charAt(0))
                    .join("")}
                </div>

                <h3 className="mt-4 text-lg font-bold text-white">
                  {user.name}
                </h3>

                <span
                  className="
                mt-2 rounded-full
                border border-emerald-400/20
                bg-emerald-400/10
                px-3 py-1 text-[11px] text-emerald-400
              "
                >
                  عضو باشگاه مشتریان
                </span>
              </div>

              <div
                className="
              overflow-hidden rounded-2xl
              border border-white/8
              bg-white/2.5
            "
              >
                <ProfileItem label="نام و نام خانوادگی" value={user.name} />

                <ProfileItem
                  label="شماره موبایل"
                  value={user.phone}
                  dir="ltr"
                />

                <ProfileItem
                  label="وضعیت شماره"
                  value={user.phoneVerified ? "تأییدشده" : "تأییدنشده"}
                />

                <ProfileItem
                  label="تاریخ عضویت"
                  value={new Date(user.createdAt).toLocaleDateString("fa-IR")}
                />
              </div>

              {success && <StatusMessage message={success} />}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCustomerLogout}
                className="
                h-12 w-full rounded-xl
                border border-red-400/15
                bg-red-400/[0.07]
                text-sm font-medium text-red-400
                transition hover:bg-red-400/13
                disabled:opacity-50
              "
              >
                {isSubmitting ? "در حال خروج..." : "خروج از حساب کاربری"}
              </button>
            </>
          )}

          {/* Customer Step 1 */}
          {mode === "customer" && step === "details" && (
            <form onSubmit={handleDetailsSubmit} className="space-y-5">
              <div>
                <h3 className="font-bold text-white">
                  {user ? "ورود به حساب" : "اطلاعات اولیه"}
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-400">
                  نام و شماره موبایل خود را وارد کنید.
                </p>
              </div>

              <FormInput
                id="customer-name"
                label="نام و نام خانوادگی"
                value={name}
                onChange={setName}
                placeholder="نام خود را وارد کنید"
              />

              <FormInput
                id="customer-phone"
                label="شماره موبایل"
                value={phone}
                onChange={setPhone}
                placeholder="09123456789"
                dir="ltr"
                inputMode="tel"
                type="tel"
              />

              {error && <StatusMessage message={error} error />}
              {success && <StatusMessage message={success} />}

              <SubmitButton disabled={isBusy} loading={isSubmitting}>
                بررسی و ادامه
              </SubmitButton>
            </form>
          )}

          {/* Customer Step 2 */}
          {mode === "customer" && step === "password" && (
            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <div>
                <h3 className="font-bold text-white">
                  {accountExists ? "ورود به حساب کاربری" : "تعیین رمز عبور"}
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-400">
                  {accountExists
                    ? "این شماره قبلاً ثبت شده است. رمز عبور حساب خود را وارد کنید."
                    : "برای تکمیل ثبت‌نام، یک رمز عبور انتخاب کنید."}
                </p>
              </div>

              <div
                className="
              rounded-xl border border-white/10
              bg-white/3 p-3
            "
              >
                <p className="text-xs text-slate-500">نام</p>

                <p className="mt-1 text-sm text-white">{name}</p>

                <p className="mt-3 text-xs text-slate-500">شماره موبایل</p>

                <p dir="ltr" className="mt-1 text-left text-sm text-white">
                  {phone}
                </p>
              </div>

              {accountNeedsRecovery ? (
                <StatusMessage
                  error
                  message="این شماره قبلاً ثبت شده اما رمز عبور ندارد.لطفا یک رمز عبور تعیین کنید."
                />
              ) : (
                <>
                  <FormInput
                    id="customer-password"
                    label="رمز عبور"
                    type="password"
                    autoComplete={
                      accountExists ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={setPassword}
                    placeholder="حداقل ۱۲ کاراکتر"
                  />

                  {!accountExists && (
                    <FormInput
                      id="customer-confirm-password"
                      label="تکرار رمز عبور"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      placeholder="رمز عبور را مجدداً وارد کنید"
                    />
                  )}

                  {!accountExists && (
                    <label
                      className="
                    flex items-start gap-3
                    text-xs leading-6 text-slate-400
                  "
                    >
                      <input
                        type="checkbox"
                        required
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                        className="mt-1 size-4 accent-emerald-500"
                      />

                      <span>
                        با ذخیره نام و شماره تماس خود موافقم و اطلاع دارم که
                        شماره موبایل من در این مرحله تأیید نشده است.
                      </span>
                    </label>
                  )}

                  {error && <StatusMessage message={error} error />}

                  <SubmitButton disabled={isBusy} loading={isSubmitting}>
                    {accountExists ? "ورود به پروفایل" : "تکمیل ثبت‌نام"}
                  </SubmitButton>
                </>
              )}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setStep("details");
                  setPassword("");
                  setConfirmPassword("");
                  setError("");
                  setSuccess("");
                }}
                className="
                w-full text-xs text-slate-400
                transition hover:text-white
                disabled:opacity-50
              "
              >
                بازگشت و ویرایش اطلاعات
              </button>
            </form>
          )}

          {/* Admin Login */}
          {mode === "admin" && (
            <form onSubmit={handleAdminSubmit} className="space-y-5">
              <FormInput
                id="admin-username"
                label="نام کاربری مدیریت"
                value={username}
                onChange={setUsername}
                placeholder="نام کاربری"
                autoComplete="username"
              />

              <FormInput
                id="admin-phone"
                label="شماره موبایل"
                value={phone}
                onChange={setPhone}
                placeholder="09123456789"
                dir="ltr"
                type="tel"
                inputMode="tel"
              />

              <FormInput
                id="admin-password"
                label="رمز عبور مدیریت"
                type="password"
                value={password}
                onChange={setPassword}
                placeholder="رمز عبور"
                autoComplete="current-password"
              />

              {error && <StatusMessage message={error} error />}

              <SubmitButton
                disabled={isBusy}
                loading={isSubmitting || isAdminNavigating}
              >
                {isAdminNavigating
                  ? "در حال ورود به داشبورد..."
                  : "ورود به مدیریت"}
              </SubmitButton>
            </form>
          )}
        </div>
      </section>
    </LiquidGlass>
  );
}

function FormInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  dir = "rtl",
  inputMode,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  dir?: "rtl" | "ltr";
  inputMode?: "text" | "tel" | "numeric";
  autoComplete?: string;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm text-slate-300">
        {label}
      </label>

      <input
        id={id}
        type={type}
        dir={dir}
        inputMode={inputMode}
        autoComplete={autoComplete}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="
          h-12 w-full rounded-xl
          border border-white/10
          bg-gray-50/3
          px-4 text-sm text-white
          outline-none placeholder:text-slate-600
          transition
          focus:border-emerald-400/50
          focus:ring-2 focus:ring-emerald-400/10
        "
      />
    </div>
  );
}

function SubmitButton({
  children,
  disabled,
  loading,
}: {
  children: React.ReactNode;
  disabled: boolean;
  loading: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="
        flex h-12 w-full items-center
        justify-center gap-2 rounded-xl
        bg-emerald-500
        text-sm font-bold text-white
        transition hover:bg-emerald-400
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

      {children}
    </button>
  );
}

function StatusMessage({
  message,
  error = false,
}: {
  message: string;
  error?: boolean;
}) {
  return (
    <div
      role={error ? "alert" : "status"}
      className={`
        rounded-xl border px-4 py-3
        text-xs leading-6
        ${
          error
            ? "border-red-400/15 bg-red-400/[0.07] text-red-300"
            : "border-emerald-400/15 bg-emerald-400/[0.07] text-emerald-300"
        }
      `}
    >
      {message}
    </div>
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
