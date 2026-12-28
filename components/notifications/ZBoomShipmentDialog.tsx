"use client";

import { useEffect, useState, type FormEvent } from "react";

interface Choice {
  id: number;
  title: string;
  subTitle?: string;
}

interface CustomerInfo {
  name: string;
  phone: string;
}

interface CreatedShipment {
  status: "created";
  attemptId: string;
  requestedAt: string;
  updatedAt: string;
  orderId?: number;
  orderCode?: string;
  warehouseId?: number;
  parcels?: Array<{ id: number; externalId: string; barcode: string }>;
}

interface Props {
  orderId: string;
  customer: CustomerInfo;
  onClose: () => void;
  onCreated: (shipment: CreatedShipment) => void;
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-emerald-300/40";
const labelClass = "mb-1.5 block text-xs text-white/65";

async function getChoices(path: string): Promise<Choice[]> {
  const response = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
  });
  const data = (await response.json()) as { choices?: Choice[]; message?: string };
  if (!response.ok) throw new Error(data.message || "دریافت فهرست زی‌بوم ناموفق بود.");
  return Array.isArray(data.choices) ? data.choices : [];
}

export default function ZBoomShipmentDialog({
  orderId,
  customer,
  onClose,
  onCreated,
}: Props) {
  const [warehouses, setWarehouses] = useState<Choice[]>([]);
  const [categories, setCategories] = useState<Choice[]>([]);
  const [provinces, setProvinces] = useState<Choice[]>([]);
  const [cities, setCities] = useState<Choice[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [requiredBarcodeCount, setRequiredBarcodeCount] = useState("1");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [fullName, setFullName] = useState(customer.name);
  const [mobile, setMobile] = useState(customer.phone);
  const [address, setAddress] = useState("");
  const [no, setNo] = useState("");
  const [unit, setUnit] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [isFragile, setIsFragile] = useState(false);
  const [allowReceiverToFillDetails, setAllowReceiverToFillDetails] = useState(true);
  const [loadingChoices, setLoadingChoices] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [warehouseChoices, categoryChoices, provinceChoices] = await Promise.all([
          getChoices("/api/admin/shipping/zboom/choices/warehouses"),
          getChoices("/api/admin/shipping/zboom/choices/categories"),
          getChoices("/api/admin/shipping/zboom/choices/provinces"),
        ]);
        if (!active) return;
        setWarehouses(warehouseChoices);
        setCategories(categoryChoices);
        setProvinces(provinceChoices);
        if (warehouseChoices[0]) setWarehouseId(String(warehouseChoices[0].id));
        if (categoryChoices[0]) setCategoryId(String(categoryChoices[0].id));
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "ارتباط با زی‌بوم برقرار نشد.");
      } finally {
        if (active) setLoadingChoices(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!provinceId) return;

    let active = true;
    async function loadCities() {
      try {
        const choices = await getChoices(`/api/admin/shipping/zboom/cities/${provinceId}`);
        if (!active) return;
        setCities(choices);
        if (choices[0]) setCityId(String(choices[0].id));
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "دریافت شهرها ناموفق بود.");
      }
    }
    void loadCities();
    return () => {
      active = false;
    };
  }, [provinceId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/admin/shipping/zboom/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          orderId,
          warehouseId: Number(warehouseId),
          categoryId: Number(categoryId),
          requiredBarcodeCount: Number(requiredBarcodeCount),
          isFragile,
          allowReceiverToFillDetails,
          receiver: {
            fullName,
            mobile,
            address,
            no,
            unit,
            postalCode,
            latitude: Number(latitude),
            longitude: Number(longitude),
            provinceId: Number(provinceId),
            cityId: Number(cityId),
          },
        }),
      });

      const data = (await response.json()) as {
        shipment?: CreatedShipment;
        message?: string;
      };

      if (!response.ok || !data.shipment || data.shipment.status !== "created") {
        throw new Error(data.message || "ثبت مرسوله ناموفق بود.");
      }

      onCreated(data.shipment);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ثبت مرسوله ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="zboom-shipment-title"
        dir="rtl"
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/10 bg-[#101713] p-4 text-white shadow-2xl sm:p-6"
      >
        <header className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="zboom-shipment-title" className="text-base font-bold">ثبت مرسوله در زی‌بوم</h2>
            <p className="mt-1 text-xs text-white/45">شناسه سفارش: {orderId.slice(-8).toUpperCase()}</p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="بستن" className="rounded-full border border-white/10 px-3 py-1 text-white/60 hover:bg-white/10 disabled:opacity-40">×</button>
        </header>

        {loadingChoices ? (
          <div className="grid min-h-40 place-items-center text-sm text-white/50">در حال دریافت انبارها و فهرست‌های زی‌بوم...</div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className={labelClass}>انبار مبدأ</span>
                <select required value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)} className={inputClass}>
                  <option value="">انتخاب انبار</option>
                  {warehouses.map((item) => <option key={item.id} value={item.id}>{item.title}{item.subTitle ? ` - ${item.subTitle}` : ""}</option>)}
                </select>
              </label>
              <label>
                <span className={labelClass}>دسته‌بندی مرسوله</span>
                <select required value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={inputClass}>
                  <option value="">انتخاب دسته‌بندی</option>
                  {categories.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                <span className={labelClass}>تعداد بارکد موردنیاز</span>
                <input required type="number" min="1" step="1" inputMode="numeric" value={requiredBarcodeCount} onChange={(event) => setRequiredBarcodeCount(event.target.value)} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>نام و نام خانوادگی گیرنده</span>
                <input required minLength={2} maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>شماره موبایل</span>
                <input required inputMode="numeric" dir="ltr" pattern="09[0-9]{9}" value={mobile} onChange={(event) => setMobile(event.target.value)} className={inputClass} />
              </label>
            </div>

            <label>
              <span className={labelClass}>آدرس کامل</span>
              <textarea required minLength={8} maxLength={1000} rows={2} value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass} />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                <span className={labelClass}>پلاک</span>
                <input required value={no} onChange={(event) => setNo(event.target.value)} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>واحد</span>
                <input required value={unit} onChange={(event) => setUnit(event.target.value)} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>کد پستی ۱۰ رقمی</span>
                <input required inputMode="numeric" dir="ltr" pattern="[0-9]{10}" maxLength={10} value={postalCode} onChange={(event) => setPostalCode(event.target.value)} className={inputClass} />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className={labelClass}>استان</span>
                <select required value={provinceId} onChange={(event) => {
                  setProvinceId(event.target.value);
                  setCities([]);
                  setCityId("");
                }} className={inputClass}>
                  <option value="">انتخاب استان</option>
                  {provinces.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </label>
              <label>
                <span className={labelClass}>شهر</span>
                <select required value={cityId} onChange={(event) => setCityId(event.target.value)} disabled={!provinceId || cities.length === 0} className={inputClass}>
                  <option value="">انتخاب شهر</option>
                  {cities.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className={labelClass}>عرض جغرافیایی (Latitude)</span>
                <input required type="number" step="any" min="-90" max="90" dir="ltr" value={latitude} onChange={(event) => setLatitude(event.target.value)} className={inputClass} placeholder="35.6892" />
              </label>
              <label>
                <span className={labelClass}>طول جغرافیایی (Longitude)</span>
                <input required type="number" step="any" min="-180" max="180" dir="ltr" value={longitude} onChange={(event) => setLongitude(event.target.value)} className={inputClass} placeholder="51.3890" />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 rounded-2xl border border-white/8 bg-white/3 p-3 text-xs text-white/70">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={isFragile} onChange={(event) => setIsFragile(event.target.checked)} className="accent-emerald-400" />
                مرسوله شکستنی است
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={allowReceiverToFillDetails} onChange={(event) => setAllowReceiverToFillDetails(event.target.checked)} className="accent-emerald-400" />
                اجازه تکمیل جزئیات توسط گیرنده
              </label>
            </div>

            <p className="text-[11px] leading-6 text-amber-200/75">
              شناسه اندازه بسته طبق نمونه مستندات ۱ است. تعداد بارکد را بر اساس تعداد مرسوله‌های لازم انتخاب کن. مختصات باید مربوط به نشانی واقعی گیرنده باشد.
            </p>

            {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-xs leading-6 text-rose-200">{error}</p>}

            <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
              <button type="button" onClick={onClose} disabled={submitting} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/65 hover:bg-white/5 disabled:opacity-40">انصراف</button>
              <button type="submit" disabled={submitting || !warehouseId || !categoryId || !provinceId || !cityId} className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40">
                {submitting ? "در حال ثبت مرسوله..." : "ثبت در زی‌بوم"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
