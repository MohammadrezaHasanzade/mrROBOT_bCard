"use client";

import {
  useEffect,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";

import { useRouter } from "next/navigation";

import { RgbSheenPillButton } from "@/components/ui/rgbGlassBtn";

interface CheckoutButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "type" | "onError"
> {
  productId: string;
  quantity?: number;
  onError?: (message: string) => void;
}

type PaymentGatewayCode = "bitpay" | "zarinpal" | "digipay" | "torobpay";

interface PaymentMethod {
  code: PaymentGatewayCode;
  title: string;
  description: string;
}

type ApiResponse = {
  message?: string;
  order?: { id: string };
  paymentUrl?: string;
  methods?: PaymentMethod[];
};

async function readJson(response: Response): Promise<ApiResponse> {
  return response.json().catch(() => ({}));
}

export default function CheckoutButton({
  productId,
  quantity = 1,
  disabled,
  className,
  children = "پرداخت و ثبت سفارش",
  onError,
  ...buttonProps
}: CheckoutButtonProps) {
  const inputGroupId = useId();
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<
    PaymentGatewayCode | ""
  >("");
  const [error, setError] = useState<string | null>(null);
  const [torobAddress, setTorobAddress] = useState("");
  const [torobPostalCode, setTorobPostalCode] = useState("");
  const [torobCity, setTorobCity] = useState("");
  const [torobProvince, setTorobProvince] = useState("");

  const router = useRouter();

  const redirectToLogin = () => {
    const returnTo =
      window.location.pathname + window.location.search + window.location.hash;

    setModalOpen(false);
    setLoading(false);

    router.push(`/profile?returnTo=${encodeURIComponent(returnTo)}`);
  };

  useEffect(() => {
    const controller = new AbortController();

    const methodsUrl = new URL("/api/payments/methods", window.location.origin);
    methodsUrl.searchParams.set("productId", productId);
    methodsUrl.searchParams.set("quantity", String(quantity));

    fetch(methodsUrl.toString(), {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await readJson(response);

        if (!response.ok) {
          throw new Error(data.message ?? "دریافت روش‌های پرداخت ناموفق بود.");
        }

        const available = Array.isArray(data.methods) ? data.methods : [];
        setMethods(available);
        setSelectedGateway((current) =>
          available.some((method) => method.code === current) ? current : "",
        );
      })
      .catch((caught: unknown) => {
        if (caught instanceof Error && caught.name === "AbortError") return;

        const message =
          caught instanceof Error
            ? caught.message
            : "دریافت روش‌های پرداخت ناموفق بود.";

        setError(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMethods(false);
      });

    return () => controller.abort();
  }, [productId, quantity]);

  useEffect(() => {
    if (!modalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        setModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen, loading]);

  const handleCheckout = async () => {
    if (loading || disabled || !selectedGateway) return;

    if (
      selectedGateway === "torobpay" &&
      (!torobAddress.trim() || !torobCity.trim() || !torobProvince.trim() ||
        !/^\d{10}$/.test(torobPostalCode.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/\D/g, "")))
    ) {
      setError("برای پرداخت ترب‌پی، آدرس، استان، شهر و کدپستی ۱۰ رقمی را کامل کن.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          items: [{ productId, quantity }],
        }),
      });

      if (orderResponse.status === 401) {
        redirectToLogin();
        return;
      }

      const orderData = await readJson(orderResponse);

      if (!orderResponse.ok || !orderData.order?.id) {
        throw new Error(orderData.message ?? "ثبت سفارش ناموفق بود.");
      }

      const torobPaySelected = selectedGateway === "torobpay";
      const paymentResponse = await fetch(
        torobPaySelected ? "/api/payments/torobpay/request" : "/api/payments/request",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify(
            torobPaySelected
              ? {
                  orderId: orderData.order.id,
                  address: torobAddress,
                  postalCode: torobPostalCode,
                  city: torobCity,
                  province: torobProvince,
                }
              : {
                  orderId: orderData.order.id,
                  gateway: selectedGateway,
                },
          ),
        },
      );

      if (paymentResponse.status === 401) {
        redirectToLogin();
        return;
      }

      const paymentData = await readJson(paymentResponse);

      if (!paymentResponse.ok || !paymentData.paymentUrl) {
        throw new Error(paymentData.message ?? "ایجاد لینک پرداخت ناموفق بود.");
      }

      const destination = new URL(paymentData.paymentUrl);

      if (destination.protocol !== "https:") {
        throw new Error("آدرس درگاه پرداخت امن نیست.");
      }

      window.location.assign(destination.toString());
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "خطای غیرمنتظره در شروع پرداخت.";

      setError(message);
      onError?.(message);
      setLoading(false);
    }
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !loading) {
      setModalOpen(false);
    }
  };

  const paymentModal = modalOpen ? (
    <div
      className="fixed inset-0 z-10000 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onMouseDown={handleBackdropClick}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={`payment-dialog-title-${inputGroupId}`}
        aria-describedby={`payment-dialog-description-${inputGroupId}`}
        className="relative max-h-[min(90dvh,720px)] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#151515] p-5 text-white shadow-2xl sm:p-6"
        dir="rtl"
      >
        <button
          type="button"
          aria-label="بستن پنجره انتخاب درگاه"
          disabled={loading}
          onClick={() => setModalOpen(false)}
          className="absolute left-4 top-4 flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-xl text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          ×
        </button>

        <div className="mb-5 pr-1">
          <h2
            id={`payment-dialog-title-${inputGroupId}`}
            className="text-lg font-bold"
          >
            انتخاب درگاه پرداخت
          </h2>
          <p
            id={`payment-dialog-description-${inputGroupId}`}
            className="mt-2 text-sm leading-6 text-white/55"
          >
            روش پرداخت موردنظرت را انتخاب کن و سپس ادامه بده.
          </p>
        </div>

        {loadingMethods ? (
          <div className="rounded-2xl border border-white/10 bg-white/4 px-4 py-6 text-center text-sm text-white/60">
            در حال دریافت درگاه‌های فعال...
          </div>
        ) : methods.length > 0 ? (
          <fieldset disabled={loading} className="grid grid-cols-1 gap-3">
            <legend className="sr-only">درگاه پرداخت</legend>

            {methods.map((method) => {
              const selected = selectedGateway === method.code;

              return (
                <label
                  key={method.code}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-right transition-colors ${
                    selected
                      ? "border-olive-200/70 bg-olive-200/10 ring-1 ring-olive-200/25"
                      : "border-white/10 bg-white/[0.035] hover:border-white/25 hover:bg-white/6"
                  } ${loading ? "cursor-wait opacity-70" : ""}`}
                >
                  <input
                    type="radio"
                    name={`payment-gateway-${productId}-${inputGroupId}`}
                    value={method.code}
                    checked={selected}
                    onChange={() => {
                      setSelectedGateway(method.code);
                      setError(null);
                    }}
                    className="mt-1 size-4 shrink-0 accent-lime-400"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-white">
                      {method.title}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-white/50">
                      {method.description}
                    </span>
                  </span>
                  {selected && (
                    <span className="text-xs font-medium text-lime-300">
                      انتخاب شد
                    </span>
                  )}
                </label>
              );
            })}
          </fieldset>
        ) : (
          <p className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm leading-6 text-amber-200/80">
            در حال حاضر هیچ درگاه پرداختی روی سرور پیکربندی نشده است.
          </p>
        )}

        {selectedGateway === "torobpay" && (
          <fieldset disabled={loading} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
            <legend className="px-1 text-sm font-semibold text-white">اطلاعات لازم برای خرید اقساطی</legend>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/65">آدرس کامل</span>
              <textarea
                value={torobAddress}
                onChange={(event) => setTorobAddress(event.target.value)}
                rows={3}
                maxLength={500}
                autoComplete="street-address"
                className="w-full resize-y rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none transition focus:border-lime-300/60"
                placeholder="استان، شهر، خیابان، پلاک و واحد"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs text-white/65">استان</span>
                <input
                  value={torobProvince}
                  onChange={(event) => setTorobProvince(event.target.value)}
                  maxLength={80}
                  autoComplete="address-level1"
                  className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none transition focus:border-lime-300/60"
                  placeholder="مثلاً تهران"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs text-white/65">شهر</span>
                <input
                  value={torobCity}
                  onChange={(event) => setTorobCity(event.target.value)}
                  maxLength={80}
                  autoComplete="address-level2"
                  className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none transition focus:border-lime-300/60"
                  placeholder="مثلاً کرج"
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/65">کدپستی ۱۰ رقمی</span>
              <input
                value={torobPostalCode}
                onChange={(event) => setTorobPostalCode(event.target.value)}
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={10}
                className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none transition focus:border-lime-300/60"
                placeholder="۱۰ رقم بدون خط تیره"
              />
            </label>
            <p className="text-xs leading-5 text-white/45">شماره موبایل و نام از حساب کاربری دریافت می‌شود.</p>
          </fieldset>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 text-center text-sm leading-6 text-red-400"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            disabled={loading}
            onClick={() => setModalOpen(false)}
            className="min-h-11 flex-1 rounded-full border border-white/15 px-4 text-sm text-white/70 transition hover:bg-white/5 disabled:opacity-40"
          >
            انصراف
          </button>
          <RgbSheenPillButton
            type="button"
            width={170}
            height={40}
            disabled={
              loading ||
              loadingMethods ||
              methods.length === 0 ||
              !selectedGateway
            }
            onClick={handleCheckout}
            className="w-full flex-1 shrink-0 self-center justify-self-center text-sm font-semibold text-green-50 hover:text-white hover:shine-text py-4 animate-pulse sm:w-auto"
          >
            {loading ? "در حال انتقال به درگاه..." : "ادامه و پرداخت"}
          </RgbSheenPillButton>
        </div>
      </section>
    </div>
  ) : null;

  return (
    <div className="w-full">
      <RgbSheenPillButton
        {...buttonProps}
        type="button"
        width={280}
        height={60}
        disabled={disabled || loading}
        onClick={() => {
          setError(null);
          setModalOpen(true);
        }}
        className={className}
      >
        {loading ? "در حال انتقال به درگاه..." : children}
      </RgbSheenPillButton>

      {error && (
        <p
          role="alert"
          className="mt-2 text-center text-sm leading-6 text-red-400"
        >
          {error}
        </p>
      )}

      {modalOpen && typeof document !== "undefined"
        ? createPortal(paymentModal, document.body)
        : null}
    </div>
  );
}
