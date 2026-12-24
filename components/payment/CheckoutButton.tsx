"use client";

import { useEffect, useId, useState, type ButtonHTMLAttributes } from "react";

import { RgbSheenPillButton } from "@/components/ui/rgbGlassBtn";

interface CheckoutButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "type" | "onError"
> {
  productId: string;
  quantity?: number;
  onError?: (message: string) => void;
}

type PaymentGatewayCode = "bitpay" | "zarinpal";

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
  const [loading, setLoading] = useState(false);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<PaymentGatewayCode | "">("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/payments/methods", {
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
      })
      .catch((caught: unknown) => {
        if (caught instanceof Error && caught.name === "AbortError") return;
        setError(
          caught instanceof Error
            ? caught.message
            : "دریافت روش‌های پرداخت ناموفق بود.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMethods(false);
      });

    return () => controller.abort();
  }, []);

  const handleCheckout = async () => {
    if (loading || disabled || !selectedGateway) return;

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

      const orderData = await readJson(orderResponse);

      if (!orderResponse.ok || !orderData.order?.id) {
        throw new Error(
          orderData.message ??
            (orderResponse.status === 401
              ? "برای ثبت سفارش ابتدا وارد حساب کاربری شوید."
              : "ثبت سفارش ناموفق بود."),
        );
      }

      const paymentResponse = await fetch("/api/payments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          orderId: orderData.order.id,
          gateway: selectedGateway,
        }),
      });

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

  return (
    <div className="w-full">
      <fieldset className="mb-3 space-y-2" disabled={loading || loadingMethods || methods.length === 0}>
        <legend className="mb-2 text-sm font-medium text-white/80">
          انتخاب درگاه پرداخت
        </legend>

        {loadingMethods ? (
          <p className="text-xs text-white/50">در حال دریافت درگاه‌های فعال...</p>
        ) : methods.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {methods.map((method) => {
              const selected = selectedGateway === method.code;

              return (
                <label
                  key={method.code}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-right transition ${
                    selected
                      ? "border-olive-200/60 bg-olive-200/10 ring-1 ring-olive-200/30"
                      : "border-white/10 bg-white/3 hover:border-white/25 hover:bg-white/6"
                  }`}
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
                    className="mt-1 accent-current"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">
                      {method.title}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-white/50">
                      {method.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-xs leading-6 text-amber-300/80">
            در حال حاضر هیچ درگاه پرداختی روی سرور پیکربندی نشده است.
          </p>
        )}
      </fieldset>

      <RgbSheenPillButton
        {...buttonProps}
        type="button"
        width={280}
        height={48}
        disabled={
          disabled || loading || loadingMethods || methods.length === 0 || !selectedGateway
        }
        onClick={handleCheckout}
        className={className}
      >
        {loading ? "در حال انتقال به درگاه..." : children}
      </RgbSheenPillButton>

      {error && (
        <p role="alert" className="mt-2 text-center text-sm leading-6 text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
