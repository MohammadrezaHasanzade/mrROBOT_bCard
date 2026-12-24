"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type ResultState = "loading" | "paid" | "pending" | "failed" | "invalid";

export default function PaymentResultClient() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const callbackStatus = searchParams.get("status");
  const [state, setState] = useState<ResultState>("loading");
  const visibleState: ResultState = orderId ? state : "invalid";

  useEffect(() => {
    if (!orderId) return;

    const controller = new AbortController();

    fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json().catch(() => null);

        if (!response.ok || !data?.order) {
          throw new Error("order_lookup_failed");
        }

        const status = data.order.status as string;

        if (status === "paid") setState("paid");
        else if (
          callbackStatus === "failed" ||
          status === "cancelled" ||
          status === "expired"
        ) {
          setState("failed");
        } else if (
          status === "pending_payment" ||
          status === "payment_review"
        ) {
          setState("pending");
        } else {
          setState("failed");
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setState("invalid");
      });

    return () => controller.abort();
  }, [orderId, callbackStatus]);

  const content = {
    loading: {
      title: "در حال بررسی سفارش",
      description: "وضعیت نهایی سفارش از سرور دریافت می‌شود.",
      icon: "loading",
    },
    paid: {
      title: "پرداخت با موفقیت تأیید شد",
      description: "تراکنش توسط سرور تأیید شده و سفارش شما ثبت نهایی شده است.",
      icon: "success",
    },
    pending: {
      title: "وضعیت پرداخت در حال بررسی است",
      description:
        "هنوز تأیید نهایی سفارش ثبت نشده است. کمی بعد از حساب کاربری وضعیت سفارش را بررسی کنید.",
      icon: "pending",
    },
    failed: {
      title: "پرداخت تکمیل نشده است",
      description:
        "سفارش پرداخت‌شده نیست. می‌توانید وضعیت سفارش را در حساب کاربری بررسی کنید و در صورت امکان دوباره پرداخت را انجام دهید.",
      icon: "failed",
    },
    invalid: {
      title: "سفارش پیدا نشد",
      description:
        "شناسه سفارش معتبر نیست یا این سفارش به حساب کاربری شما تعلق ندارد.",
      icon: "failed",
    },
  }[visibleState];

  return (
    <div
      dir="rtl"
      className="flex min-h-[70svh] items-center justify-center px-4 py-10"
    >
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-6 text-center shadow-[0_20px_70px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:p-8">
        <div
          className={`mx-auto mb-5 grid size-16 place-items-center rounded-full border ${
            visibleState === "paid"
              ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-300"
              : visibleState === "pending" || visibleState === "loading"
                ? "border-amber-300/30 bg-amber-400/10 text-amber-300"
                : "border-red-300/30 bg-red-400/10 text-red-300"
          }`}
        >
          {visibleState === "loading" ? (
            <span className="size-7 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : visibleState === "paid" ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-8"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-8"
            >
              <path d="M12 8v5m0 3h.01" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          )}
        </div>

        <h1 className="text-xl font-bold text-white">{content.title}</h1>
        <p className="mt-3 text-sm leading-7 text-white/60">
          {content.description}
        </p>

        {orderId && (
          <p
            dir="ltr"
            className="mt-4 break-all rounded-xl bg-black/20 px-3 py-2 text-xs text-white/40"
          >
            {orderId}
          </p>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/catalog"
            className="rounded-full border border-olive-200/30 bg-olive-200/10 px-6 py-3 text-sm font-semibold text-olive-100 transition hover:bg-olive-200/20"
          >
            محصولات دیگر
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm text-white/70 transition hover:bg-white/10"
          >
            صفحه اصلی
          </Link>
        </div>
      </section>
    </div>
  );
}
