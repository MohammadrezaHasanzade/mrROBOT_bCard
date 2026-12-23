"use client";

import { useState, type ButtonHTMLAttributes } from "react";

interface CheckoutButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "type" | "onError"
> {
  productId: string;
  quantity?: number;
  onError?: (message: string) => void;
}

type ApiResponse = {
  message?: string;
  order?: { id: string };
  paymentUrl?: string;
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    if (loading || disabled) return;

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
        body: JSON.stringify({ orderId: orderData.order.id }),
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
      <button
        {...buttonProps}
        type="button"
        disabled={disabled || loading}
        onClick={handleCheckout}
        className={className}
      >
        {loading ? "در حال انتقال به درگاه..." : children}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-sm leading-6 text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
