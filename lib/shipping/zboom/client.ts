import "server-only";

import type {
  ZBoomChoice,
  ZBoomCreateResult,
  ZBoomParcelCreateInput,
} from "@/lib/shipping/zboom/types";

const DEFAULT_BASE_URL = "https://apiz-dev.zboom.ir";

export class ZBoomApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ZBoomApiError";
  }
}

function getConfig() {
  const apiKey = process.env.ZBOOM_API_KEY?.trim();
  const eid = process.env.ZBOOM_EID?.trim();
  const baseUrl = (process.env.ZBOOM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");

  if (!apiKey) throw new Error("ZBOOM_API_KEY در تنظیمات سرور تعریف نشده است.");
  if (!eid) throw new Error("ZBOOM_EID در تنظیمات سرور تعریف نشده است.");

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error("ZBOOM_BASE_URL معتبر نیست.");
  }

  if (parsedUrl.protocol !== "https:") {
    throw new Error("آدرس ZBoom باید از HTTPS استفاده کند.");
  }

  return { apiKey, eid, baseUrl };
}

export function assertZBoomConfigured() {
  getConfig();
}

async function request<T>(
  path: string,
  options: {
    method: "GET" | "POST";
    body?: unknown;
    includeEid?: boolean;
  },
): Promise<T> {
  const config = getConfig();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Api-Key": config.apiKey,
  };

  if (options.includeEid) headers.EID = config.eid;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}${path}`, {
      method: options.method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("پاسخ زی‌بوم در مهلت مقرر دریافت نشد؛ وضعیت ثبت مرسوله باید از پنل زی‌بوم بررسی شود.");
    }
    throw new Error("ارتباط با سرویس زی‌بوم برقرار نشد.");
  }

  const text = await response.text();
  let payload: unknown = null;

  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
        ? payload.message
        : `درخواست زی‌بوم با وضعیت ${response.status} رد شد.`;
    throw new ZBoomApiError(message, response.status);
  }

  return payload as T;
}

function normalizeChoices(payload: unknown): ZBoomChoice[] {
  const rows = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && "data" in payload && Array.isArray(payload.data)
      ? payload.data
      : null;

  if (!rows) throw new Error("ساختار پاسخ فهرست‌های زی‌بوم معتبر نیست.");

  return rows.flatMap((row): ZBoomChoice[] => {
    if (!row || typeof row !== "object") return [];
    const value = row as Record<string, unknown>;
    const id = Number(value.id);
    if (!Number.isSafeInteger(id) || typeof value.title !== "string") return [];

    return [{
      id,
      title: value.title,
      ...(typeof value.subTitle === "string" ? { subTitle: value.subTitle } : {}),
    }];
  });
}

export async function getZBoomWarehouses() {
  const response = await request<unknown>("/api/ecommerce/Warehouse/Choices", {
    method: "GET",
    includeEid: true,
  });
  return normalizeChoices(response);
}

export async function getZBoomCategories() {
  const response = await request<unknown>("/api/system/Category/Choices", {
    method: "GET",
  });
  return normalizeChoices(response);
}

export async function getZBoomProvinces() {
  const response = await request<unknown>("/api/system/Province/Choices", {
    method: "GET",
  });
  return normalizeChoices(response);
}

export async function getZBoomCities(provinceId: number) {
  if (!Number.isSafeInteger(provinceId) || provinceId <= 0) {
    throw new Error("شناسه استان معتبر نیست.");
  }

  const response = await request<unknown>(`/api/system/City/Choices/${provinceId}`, {
    method: "GET",
  });
  return normalizeChoices(response);
}

export async function createZBoomParcel(input: ZBoomParcelCreateInput) {
  const response = await request<unknown>("/api/ecommerce/Parcel/DirectBulkCreate", {
    method: "POST",
    includeEid: true,
    body: { parcels: [input] },
  });

  const candidate = Array.isArray(response) ? response[0] : response;
  if (!candidate || typeof candidate !== "object") {
    throw new Error("پاسخ ثبت مرسوله از زی‌بوم قابل شناسایی نیست.");
  }

  const result = candidate as Record<string, unknown>;
  if (result.isSuccess !== true) {
    throw new ZBoomApiError("زی‌بوم ثبت مرسوله را موفق اعلام نکرد.", 422);
  }

  if (
    !Number.isSafeInteger(Number(result.orderId)) ||
    typeof result.orderCode !== "string" ||
    !Array.isArray(result.parcels)
  ) {
    throw new Error("پاسخ ثبت مرسوله از زی‌بوم ناقص است؛ برای جلوگیری از ثبت تکراری، وضعیت را از پنل زی‌بوم بررسی کن.");
  }

  const parcels = result.parcels.flatMap((parcel): ZBoomCreateResult["parcels"] => {
    if (!parcel || typeof parcel !== "object") return [];
    const value = parcel as Record<string, unknown>;
    if (typeof value.barcode !== "string" || typeof value.externalId !== "string") return [];
    return [{
      id: Number.isSafeInteger(Number(value.id)) ? Number(value.id) : 0,
      externalId: value.externalId,
      barcode: value.barcode,
    }];
  });

  if (parcels.length === 0) {
    throw new Error("زی‌بوم پاسخ موفق داده اما بارکد مرسوله برنگردانده است؛ وضعیت را از پنل زی‌بوم بررسی کن.");
  }

  return {
    orderId: Number(result.orderId),
    orderCode: result.orderCode,
    warehouseId: Number(result.warehouseId),
    parcels,
    isSuccess: true,
  } satisfies ZBoomCreateResult;
}
