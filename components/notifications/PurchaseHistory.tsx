"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import ZBoomShipmentDialog from "@/components/notifications/ZBoomShipmentDialog";

type PurchaseStatus =
  | "pending_payment"
  | "paid"
  | "cancelled"
  | "expired"
  | "payment_review";

interface PurchaseItem {
  productId: string;
  title: string;
  quantity: number;
  unitPriceRial: number;
  lineTotalRial: number;
  shippingRequired?: boolean;
}

interface PurchaseOrder {
  id: string;
  customer?: {
    name: string;
    phone: string;
    email: string | null;
  };
  items: PurchaseItem[];
  amountRial: number;
  currency: "IRR";
  status: PurchaseStatus;
  createdAt: string;
  paidAt: string | null;
  zboomShipment?: {
    status: "creating" | "created" | "failed" | "unknown";
    attemptId: string;
    requestedAt: string;
    updatedAt: string;
    orderId?: number;
    orderCode?: string;
    warehouseId?: number;
    parcels?: Array<{ id: number; externalId: string; barcode: string }>;
    errorMessage?: string;
  } | null;
}

interface OrdersResponse {
  orders: PurchaseOrder[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
  message?: string;
}

interface PurchaseHistoryProps {
  mode: "customer" | "admin";
  authenticated?: boolean;
}

const STATUS_LABELS: Record<PurchaseStatus, string> = {
  pending_payment: "در انتظار پرداخت",
  paid: "پرداخت موفق · آماده‌سازی",
  cancelled: "لغوشده",
  expired: "منقضی‌شده",
  payment_review: "نیازمند بررسی مدیریت",
};

const STATUS_STYLES: Record<PurchaseStatus, string> = {
  pending_payment: "border-amber-400/20 bg-amber-400/10 text-amber-200",
  paid: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  cancelled: "border-white/10 bg-white/5 text-white/50",
  expired: "border-white/10 bg-white/5 text-white/50",
  payment_review: "border-rose-400/20 bg-rose-400/10 text-rose-300",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatToman(amountRial: number) {
  const amountToman = Math.round(amountRial / 10);
  return `${new Intl.NumberFormat("fa-IR").format(amountToman)} تومان`;
}

function OrderCard({
  order,
  mode,
  onShipmentCreated,
}: {
  order: PurchaseOrder;
  mode: "customer" | "admin";
  onShipmentCreated: (orderId: string, shipment: NonNullable<PurchaseOrder["zboomShipment"]>) => void;
}) {
  const [shipmentDialogOpen, setShipmentDialogOpen] = useState(false);
  const purchaseDate = order.paidAt ?? order.createdAt;
  const isPaid = order.status === "paid";

  return (
    <article className="rounded-2xl border border-white/10 bg-white/4.5 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {mode === "admin" ? (
            <>
              <h3 className="wrap-break-word text-sm font-bold text-white">
                {order.customer?.name || "مشتری بدون نام"}
              </h3>
              <a
                href={`tel:${order.customer?.phone ?? ""}`}
                dir="ltr"
                className="mt-1 inline-block text-left text-xs text-white/55 transition hover:text-emerald-300"
              >
                {order.customer?.phone || "شماره ثبت نشده"}
              </a>
            </>
          ) : (
            <h3 className="text-sm font-bold text-white">
              سفارش {order.id.slice(-8).toUpperCase()}
            </h3>
          )}
        </div>

        <span
          className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-medium ${STATUS_STYLES[order.status]}`}
        >
          {STATUS_LABELS[order.status]}
        </span>
      </div>

      <div className="mt-4 space-y-2 border-t border-white/8 pt-3">
        {order.items.map((item, index) => (
          <div
            key={`${item.productId}-${index}`}
            className="flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <span className="min-w-0 flex-1 text-white/80">
              {item.title}
              <span className="mr-2 text-white/40">× {item.quantity}</span>
            </span>
            {mode === "admin" && order.items.length > 1 && (
              <span className="shrink-0 text-white/45">
                {formatToman(item.lineTotalRial)}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-white/8 pt-3">
        <div className="space-y-1">
          <p className="text-[10px] text-white/40">
            {isPaid ? "زمان پرداخت" : "زمان ثبت سفارش"}
          </p>
          <time className="block text-xs text-white/65" dateTime={purchaseDate}>
            {formatDate(purchaseDate)}
          </time>
          {mode === "customer" && order.paidAt && (
            <p className="text-[10px] text-white/35">
              ثبت سفارش: {formatDate(order.createdAt)}
            </p>
          )}
        </div>

        <div className="text-left">
          <p className="text-[10px] text-white/40">مبلغ کل</p>
          <p className="mt-1 text-sm font-bold text-emerald-200">
            {formatToman(order.amountRial)}
          </p>
        </div>
      </div>

      {order.items.some((item) => item.shippingRequired) && order.zboomShipment?.status === "created" && (
        <div className="mt-3 rounded-xl border border-emerald-400/15 bg-emerald-400/5 p-3 text-xs">
          <p className="font-semibold text-emerald-200">مرسوله در زی‌بوم ثبت شده است</p>
          {order.zboomShipment.orderCode && (
            <p className="mt-2 text-white/65">کد سفارش زی‌بوم: <b dir="ltr">{order.zboomShipment.orderCode}</b></p>
          )}
          {order.zboomShipment.parcels?.map((parcel) => (
            <p key={`${parcel.id}-${parcel.barcode}`} className="mt-1 text-white/65">بارکد مرسوله: <b dir="ltr">{parcel.barcode}</b></p>
          ))}
        </div>
      )}

      {mode === "admin" && isPaid && order.items.some((item) => item.shippingRequired) && (
        <div className="mt-3 border-t border-white/8 pt-3">
          {order.zboomShipment?.status === "creating" && (
            <p className="text-xs text-amber-200">درخواست ثبت مرسوله در حال انجام است...</p>
          )}
          {order.zboomShipment?.status === "unknown" && (
            <p role="alert" className="text-xs leading-6 text-amber-200">پاسخ قطعی زی‌بوم دریافت نشده است. برای جلوگیری از ثبت تکراری، ابتدا پنل زی‌بوم را با شناسه سفارش بررسی کن.</p>
          )}
          {order.zboomShipment?.status === "failed" && (
            <p className="mb-2 text-xs text-rose-300">ثبت قبلی ناموفق بود: {order.zboomShipment.errorMessage || "خطای نامشخص"}</p>
          )}
          {order.zboomShipment?.status !== "created" && order.zboomShipment?.status !== "creating" && order.zboomShipment?.status !== "unknown" && (
            <button type="button" onClick={() => setShipmentDialogOpen(true)} className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-300/15">
              {order.zboomShipment?.status === "failed" ? "تلاش مجدد ثبت مرسوله" : "ثبت مرسوله در زی‌بوم"}
            </button>
          )}
        </div>
      )}

      {shipmentDialogOpen && order.customer && (
        <ZBoomShipmentDialog
          orderId={order.id}
          customer={{ name: order.customer.name, phone: order.customer.phone }}
          onClose={() => setShipmentDialogOpen(false)}
          onCreated={(shipment) => onShipmentCreated(order.id, shipment)}
        />
      )}

      {mode === "customer" && (
        <div className="mt-3 border-t border-white/8 pt-3 text-left">
          <Link
            href={`/payment/result?orderId=${encodeURIComponent(order.id)}`}
            className="inline-flex items-center gap-1 text-xs text-emerald-300 transition hover:text-emerald-200"
          >
            جزئیات و پیگیری سفارش
            <span aria-hidden="true">←</span>
          </Link>
        </div>
      )}
    </article>
  );
}

export default function PurchaseHistory({
  mode,
  authenticated = true,
}: PurchaseHistoryProps) {
  const endpoint =
    mode === "admin" ? "/api/admin/orders" : "/api/orders/history";
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState<"all" | PurchaseStatus>(
    mode === "admin" ? "paid" : "all",
  );
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  const handleShipmentCreated = useCallback(
    (orderId: string, shipment: NonNullable<PurchaseOrder["zboomShipment"]>) => {
      setOrders((current) => current.map((order) =>
        order.id === orderId ? { ...order, zboomShipment: shipment } : order,
      ));
    },
    [],
  );

  const loadPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (mode === "customer" && !authenticated) return false;

      const requestId = ++requestIdRef.current;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({ page: String(targetPage) });
        if (mode === "admin") {
          params.set("status", status);
          if (appliedSearch) params.set("q", appliedSearch);
        }

        const response = await fetch(`${endpoint}?${params.toString()}`, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const data = (await response.json()) as OrdersResponse;

        if (!response.ok) {
          throw new Error(data.message || "دریافت سوابق خرید ناموفق بود.");
        }

        if (requestId !== requestIdRef.current) return false;

        setOrders((current) => {
          if (!append) return data.orders;
          const existingIds = new Set(current.map((order) => order.id));
          return [
            ...current,
            ...data.orders.filter((order) => !existingIds.has(order.id)),
          ];
        });
        setPage(targetPage);
        setTotal(data.total);
        setHasMore(data.hasMore);
        return true;
      } catch (cause) {
        if (requestId === requestIdRef.current) {
          setError(
            cause instanceof Error
              ? cause.message
              : "ارتباط با سرور برقرار نشد.",
          );
        }
        return false;
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [mode, authenticated, endpoint, status, appliedSearch],
  );

  useEffect(() => {
  if (mode === "customer" && !authenticated) return;

  const timer = window.setTimeout(() => {
    void loadPage(1, false);
  }, 0);

  return () => {
    window.clearTimeout(timer);
    requestIdRef.current += 1;
  };
}, [loadPage, mode, authenticated]);

  const refresh = () => {
    void loadPage(1, false);
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    await loadPage(page + 1, true);
  };

  if (mode === "customer" && !authenticated) {
    return (
      <div
        className="grid min-h-40 place-items-center rounded-2xl border border-white/10 bg-white/3 px-5 py-8 text-center"
        dir="rtl"
      >
        <div>
          <p className="text-sm font-semibold text-white/80">
            برای مشاهده سوابق خرید وارد حساب کاربری شوید.
          </p>
          <p className="mt-2 text-xs text-white/40">
            پس از ورود، سفارش‌ها و وضعیت پرداخت آن‌ها در همین بخش نمایش داده
            می‌شوند.
          </p>
          <Link
            href="/profile"
            className="mt-4 inline-flex rounded-full border border-emerald-300/20 bg-emerald-300/10 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-300/15"
          >
            ورود به حساب کاربری
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section
      className="flex h-full min-h-0 flex-col gap-3 text-white"
      dir="rtl"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs text-white/50">
            {mode === "admin"
              ? "سفارش‌های پرداخت‌شده مشتریان؛ جدیدترین سفارش‌ها در ابتدا"
              : "فهرست سفارش‌ها و وضعیت پرداخت شما"}
          </p>
          <p className="mt-1 text-[10px] text-white/35">
            {new Intl.NumberFormat("fa-IR").format(total)} سفارش ثبت‌شده
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-white/70 transition hover:bg-white/10 disabled:opacity-40"
        >
          {loading ? "در حال دریافت..." : "به‌روزرسانی"}
        </button>
      </div>

      {mode === "admin" && (
        <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="جست‌وجوی نام، شماره تماس، محصول یا شناسه سفارش..."
            className="min-w-0 rounded-xl border border-white/10 bg-white/4 px-3 py-2.5 text-xs text-white outline-none placeholder:text-white/30 focus:border-emerald-300/30"
          />
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "all" | PurchaseStatus)
            }
            className="rounded-xl border border-white/10 bg-[#171b17] px-3 py-2.5 text-xs text-white/80 outline-none focus:border-emerald-300/30"
            aria-label="فیلتر وضعیت سفارش"
          >
            <option value="paid">فقط پرداخت‌شده‌ها</option>
            <option value="all">همه سفارش‌ها</option>
            <option value="pending_payment">در انتظار پرداخت</option>
            <option value="payment_review">نیازمند بررسی</option>
            <option value="cancelled">لغوشده</option>
            <option value="expired">منقضی‌شده</option>
          </select>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="shrink-0 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      <div
        data-wheel-scroll
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain rounded-2xl pr-1 scrollbar-gutter-stable"
      >
        {loading && orders.length === 0 && (
          <div className="space-y-3" aria-label="در حال بارگذاری">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-2xl border border-white/5 bg-white/4"
              />
            ))}
          </div>
        )}

        {!loading && orders.length === 0 && !error && (
          <div className="grid min-h-40 place-items-center rounded-2xl border border-dashed border-white/10 px-5 text-center text-xs text-white/40">
            {mode === "admin"
              ? "سفارشی مطابق فیلتر انتخاب‌شده پیدا نشد."
              : "هنوز سفارشی برای حساب شما ثبت نشده است."}
          </div>
        )}

        {orders.map((order) => (
          <OrderCard key={order.id} order={order} mode={mode} onShipmentCreated={handleShipmentCreated} />
        ))}

        {hasMore && (
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/70 transition hover:bg-white/10 disabled:opacity-40"
          >
            {loadingMore
              ? "در حال دریافت سفارش‌های بیشتر..."
              : "نمایش سفارش‌های بیشتر"}
          </button>
        )}

        {!hasMore && orders.length > 0 && (
          <p className="py-3 text-center text-[10px] text-white/30">
            تمام سفارش‌ها نمایش داده شدند.
          </p>
        )}
      </div>
    </section>
  );
}
