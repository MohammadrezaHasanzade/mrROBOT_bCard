"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import LiquidGlass from "@/components/ui/LiquidGlass";

interface AdminInfo {
  phone: string;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
  phoneVerified: boolean;
  status: string;
}

interface DashboardData {
  total: number;
  customers: Customer[];
}

export default function AdminDashboard() {
  const router = useRouter();

  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const loadingRef = useRef(false);

  const [adminNote, setAdminNote] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isPublishingAnnouncement, setIsPublishingAnnouncement] = useState(false);
  const [noteMessage, setNoteMessage] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (
        !active ||
        loadingRef.current ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      loadingRef.current = true;

      try {
        const [adminResponse, customersResponse] = await Promise.all([
          fetch("/api/admin/me", { cache: "no-store" }),
          fetch("/api/admin/customers", { cache: "no-store" }),
        ]);

        if (adminResponse.status === 401) {
          router.replace("/profile");
          router.refresh();
          return;
        }

        if (!adminResponse.ok || !customersResponse.ok) {
          throw new Error("دریافت اطلاعات داشبورد ناموفق بود.");
        }

        const [adminData, dashboardData] = await Promise.all([
          adminResponse.json(),
          customersResponse.json(),
        ]);

        if (!active) return;

        setAdmin(adminData.admin);
        setDashboard(dashboardData);
        setError("");
      } catch (cause) {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "خطا در دریافت اطلاعات داشبورد.",
        );
      } finally {
        loadingRef.current = false;
        if (active) setLoading(false);
      }
    }

    void loadDashboard();

    const interval = window.setInterval(() => {
      void loadDashboard();
    }, 15000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadDashboard();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "خروج ناموفق بود.");

      setAdmin(null);
      router.replace("/profile");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "خروج از حساب مدیریت ناموفق بود.",
      );
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleSaveNote() {
    const text = adminNote.trim();
    if (!text || isSavingNote) return;

    setIsSavingNote(true);
    setNoteMessage("");

    try {
      const response = await fetch("/api/admin/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ text }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "ذخیره یادداشت ناموفق بود.");

      setNoteMessage("یادداشت ذخیره شد و در بخش یادداشت‌های مدیریت قرار گرفت.");
    } catch (cause) {
      setNoteMessage(
        cause instanceof Error ? cause.message : "ذخیره یادداشت ناموفق بود.",
      );
    } finally {
      setIsSavingNote(false);
    }
  }

  async function handlePublishAnnouncement() {
    const body = adminNote.trim();
    if (!body || isPublishingAnnouncement) return;

    setIsPublishingAnnouncement(true);
    setAnnouncementMessage("");

    try {
      const response = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          title: "اطلاعیه مدیریت",
          body,
          status: "published",
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "ارسال اطلاعیه ناموفق بود.");

      setAnnouncementMessage("اطلاعیه با موفقیت برای کاربران منتشر شد.");
    } catch (cause) {
      setAnnouncementMessage(
        cause instanceof Error ? cause.message : "ارسال اطلاعیه ناموفق بود.",
      );
    } finally {
      setIsPublishingAnnouncement(false);
    }
  }

  const customers = dashboard?.customers ?? [];
  const allSelected =
    customers.length > 0 &&
    customers.every((customer) => selectedCustomerIds.has(customer.id));

  function toggleCustomer(id: string) {
    setSelectedCustomerIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllCustomers() {
  setSelectedCustomerIds(
    allSelected ? new Set() : new Set(customers.map((customer) => customer.id))
  );
}

  if (loading) {
    return (
      <LiquidGlass theme="dark" className="px-3">
        <main dir="rtl" className="mx-auto grid min-h-full place-items-center text-olive-50">
          <div className="my-16 flex flex-col items-center gap-4">
            <div className="size-12 animate-spin rounded-full border-8 border-white/10 border-t-indigo-600" />
            <p className="text-sm text-slate-400">در حال بارگذاری داشبورد...</p>
          </div>
        </main>
      </LiquidGlass>
    );
  }

  if (!admin) {
    return (
      <main dir="rtl" className="grid min-h-full place-items-center bg-[#080e19] p-6">
        <p className="text-sm text-red-400">{error || "دسترسی مدیریت تأیید نشد."}</p>
      </main>
    );
  }

  return (
    <LiquidGlass theme="dark" className="mx-5 mb-10">
      <main dir="rtl" className="min-h-full p-4 text-olive-50 sm:p-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/3 p-5">
            <div>
              <p className="text-xs text-emerald-400">MANAGEMENT PANEL</p>
              <h1 className="mt-2 text-xl font-bold">داشبورد مدیریت</h1>
              <p dir="ltr" className="mt-2 text-xs text-slate-500">{admin.phone}</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-400/20 disabled:opacity-50"
            >
              {loggingOut ? "در حال خروج..." : "خروج از مدیریت"}
            </button>
          </header>

          {error && (
            <div dir="ltr" role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Statistics */}

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
              <p className="text-sm text-slate-400">تعداد کل مشتریان</p>
              <p className="mt-4 text-3xl font-bold text-emerald-400">
                {dashboard?.total ?? 0}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
              <p className="text-sm text-slate-400">شماره‌های تأییدنشده</p>
              <p className="mt-4 text-3xl font-bold text-amber-400">
                {customers.filter((customer) => !customer.phoneVerified).length}
              </p>
              <p className="mt-2 text-[11px] text-slate-500">از میان تمام مشتریان</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
              <p className="text-sm text-slate-400">مشتریان انتخاب‌شده</p>
              <p className="mt-4 text-3xl font-bold text-blue-400">
                {selectedCustomerIds.size.toLocaleString("fa-IR")}
              </p>
            </div>
          </section>

          {/* Note Composer */}

          <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/3">
            <div className="border-b border-white/10 p-5">
              <h2 className="font-bold text-white">یادداشت و اطلاعیه مدیریت</h2>
              <p className="mt-2 text-xs text-slate-500">
                متن را بنویسید و مشخص کنید به‌عنوان یادداشت ذخیره شود یا برای همه کاربران منتشر شود.
              </p>
            </div>

            <div className="space-y-4 p-5">
              <textarea
                value={adminNote}
                onChange={(event) => {
                  setAdminNote(event.target.value);
                  setNoteMessage("");
                  setAnnouncementMessage("");
                }}
                maxLength={10000}
                rows={7}
                placeholder="متن موردنظر خود را اینجا بنویسید..."
                className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-8 text-white outline-none placeholder:text-slate-600 transition focus:border-emerald-400/40 focus:ring-2 focus:ring-emerald-400/10"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {adminNote.length.toLocaleString("fa-IR")} / ۱۰٬۰۰۰
                </span>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveNote()}
                    disabled={isSavingNote || !adminNote.trim()}
                    className="rounded-xl bg-blue-600 px-5 py-3 text-xs font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSavingNote ? "در حال ذخیره..." : "ذخیره به‌عنوان یادداشت"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handlePublishAnnouncement()}
                    disabled={isPublishingAnnouncement || !adminNote.trim()}
                    className="rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPublishingAnnouncement ? "در حال انتشار..." : "ارسال بعنوان اطلاعیه"}
                  </button>
                </div>
              </div>

              {noteMessage && <p role="status" className="text-xs text-blue-300">{noteMessage}</p>}
              {announcementMessage && <p role="status" className="text-xs text-emerald-400">{announcementMessage}</p>}
            </div>
          </section>

          {/* All Customers */}

          <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
              <div>
                <h2 className="font-bold">همه مشتریان</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {customers.length.toLocaleString("fa-IR")} مشتری · {selectedCustomerIds.size.toLocaleString("fa-IR")} انتخاب‌شده
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAllCustomers}
                  disabled={customers.length === 0}
                  className="size-4 accent-emerald-500"
                />
                انتخاب همه
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-2xl text-right text-sm">
                <thead className="bg-white/3 text-xs text-slate-400">
                  <tr>
                    <th className="w-12 px-4 py-4">
                      <span className="sr-only">انتخاب</span>
                    </th>
                    <th className="px-5 py-4 font-medium">نام</th>
                    <th className="px-5 py-4 font-medium">شماره موبایل</th>
                    <th className="px-5 py-4 font-medium">وضعیت شماره</th>
                    <th className="px-5 py-4 font-medium">تاریخ ثبت</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/6">
                  {customers.map((customer) => (
                    <tr key={customer.id} className={selectedCustomerIds.has(customer.id) ? "bg-emerald-500/5" : ""}>
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedCustomerIds.has(customer.id)}
                          onChange={() => toggleCustomer(customer.id)}
                          aria-label={`انتخاب ${customer.name}`}
                          className="size-4 accent-emerald-500"
                        />
                      </td>
                      <td className="px-5 py-4 text-slate-200">{customer.name}</td>
                      <td dir="ltr" className="px-5 py-4 text-left text-slate-300">{customer.phone}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-[11px] ${customer.phoneVerified ? "bg-emerald-400/10 text-emerald-400" : "bg-amber-400/10 text-amber-400"}`}>
                          {customer.phoneVerified ? "تأییدشده" : "تأییدنشده"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        {new Date(customer.createdAt).toLocaleDateString("fa-IR")}
                      </td>
                    </tr>
                  ))}

                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                        هنوز مشتری‌ای ثبت نشده است.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </LiquidGlass>
  );
}
