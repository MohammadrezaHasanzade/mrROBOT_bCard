import { connection, NextRequest, NextResponse } from "next/server";

import { verifyTorobTokenDetailed } from "@/lib/torob/auth";
import { getTorobProducts, type TorobProduct } from "@/lib/torob/product-catalog";

const API_VERSION = "torob_api_v3";
const PAGE_SIZE = 100;
const MAX_LOOKUP_ITEMS = 500;
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate",
  Pragma: "no-cache",
  "Content-Type": "application/json; charset=utf-8",
};

type RequestBody = Record<string, unknown>;

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: NO_STORE_HEADERS },
  );
}

function isRecord(value: unknown): value is RequestBody {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizePageUrl(value: string): string | null {
  try {
    const url = new URL(value);
    url.hash = "";
    url.search = "";
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function response(
  body: Record<string, unknown>,
  status = 200,
) {
  return NextResponse.json(body, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

function validateAuth(request: NextRequest): string | null {
  const token = (request.headers.get("x-torob-token") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  const tokenVersion = request.headers.get("x-torob-token-version");
  const host = request.headers.get("host") ?? request.headers.get("x-forwarded-host");

  if (!token) return "X-Torob-Token header is required.";
  if (tokenVersion !== "1" || !host) {
    return "The provided Torob token is invalid.";
  }

  const result = verifyTorobTokenDetailed(token, host);
  if (!result.valid) {
    console.warn("[TOROB_PRODUCTS_AUTH_FAILED]", {
      host,
      tokenVersion,
      tokenLength: token.length,
      reason: result.reason,
    });
    return "The provided Torob token is invalid.";
  }

  return null;
}

function makeLookupResponse(products: TorobProduct[]) {
  return response({
    api_version: API_VERSION,
    current_page: 1,
    total: products.length,
    max_pages: 1,
    next_cursor: null,
    products,
  });
}

function handleLookupByUnique(
  input: unknown,
  allProducts: TorobProduct[],
) {
  if (!Array.isArray(input) || input.length < 1 || input.length > MAX_LOOKUP_ITEMS) {
    return jsonError(`page_uniques must be a non-empty list with at most ${MAX_LOOKUP_ITEMS} items.`, 400);
  }

  if (!input.every((item) => typeof item === "string" && item.trim().length > 0)) {
    return jsonError("Every page_uniques item must be a non-empty string.", 400);
  }

  const byUnique = new Map(allProducts.map((product) => [product.page_unique, product]));
  const products = (input as string[])
    .map((unique) => byUnique.get(unique.trim()))
    .filter((product): product is TorobProduct => Boolean(product));

  return makeLookupResponse(products);
}

function handleLookupByUrl(
  input: unknown,
  allProducts: TorobProduct[],
) {
  if (!Array.isArray(input) || input.length < 1 || input.length > MAX_LOOKUP_ITEMS) {
    return jsonError(`page_urls must be a non-empty list with at most ${MAX_LOOKUP_ITEMS} items.`, 400);
  }

  if (!input.every((item) => typeof item === "string" && item.trim().length > 0)) {
    return jsonError("Every page_urls item must be a non-empty absolute URL.", 400);
  }

  const byUrl = new Map(
    allProducts.map((product) => [normalizePageUrl(product.page_url), product]),
  );
  const normalizedUrls = (input as string[]).map((url) => normalizePageUrl(url.trim()));

  if (normalizedUrls.some((url) => url === null)) {
    return jsonError("Every page_urls item must be a valid absolute URL.", 400);
  }

  const products = normalizedUrls
    .map((url) => byUrl.get(url!))
    .filter((product): product is TorobProduct => Boolean(product));

  return makeLookupResponse(products);
}

export async function POST(request: NextRequest) {
  await connection();

  if (process.env.TOROB_PRODUCTS_API_ENABLED !== "true") {
    return jsonError("Torob products endpoint is disabled.", 403);
  }

  const authError = validateAuth(request);
  if (authError) return jsonError(authError, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  if (!isRecord(body)) {
    return jsonError("Request body must be a JSON object.", 400);
  }

  const hasPageUrls = Object.hasOwn(body, "page_urls");
  const hasPageUniques = Object.hasOwn(body, "page_uniques");
  const hasPage = Object.hasOwn(body, "page");
  const hasSort = Object.hasOwn(body, "sort");
  const hasCursor = Object.hasOwn(body, "cursor");

  const modeCount = Number(hasPageUrls) + Number(hasPageUniques) + Number(hasPage || hasSort || hasCursor);
  if (modeCount !== 1 || (hasPageUrls && hasPageUniques)) {
    return jsonError("Send exactly one request mode: page_urls, page_uniques, or pagination parameters.", 400);
  }

  try {
    const allProducts = getTorobProducts();

    if (hasPageUrls) {
      if (Object.keys(body).length !== 1) {
        return jsonError("page_urls must be sent alone.", 400);
      }
      return handleLookupByUrl(body.page_urls, allProducts);
    }

    if (hasPageUniques) {
      if (Object.keys(body).length !== 1) {
        return jsonError("page_uniques must be sent alone.", 400);
      }
      return handleLookupByUnique(body.page_uniques, allProducts);
    }

    if (!hasSort || typeof body.sort !== "string") {
      return jsonError("sort parameter is required.", 400);
    }

    if (body.sort === "product_id_desc") {
      if (hasPage || Object.hasOwn(body, "limit") || Object.hasOwn(body, "size")) {
        return jsonError("Cursor pagination must not include page, limit, or size.", 400);
      }

      if (hasCursor && (typeof body.cursor !== "string" || body.cursor.length === 0)) {
        return jsonError("cursor must be a non-empty string when provided.", 400);
      }

      const sorted = [...allProducts].sort((a, b) =>
        b.page_unique.localeCompare(a.page_unique, "en"),
      );
      const cursor = hasCursor ? (body.cursor as string) : null;
      const remaining = cursor
        ? sorted.filter((product) => product.page_unique < cursor)
        : sorted;
      const products = remaining.slice(0, PAGE_SIZE);
      const hasMore = remaining.length > products.length;
      const nextCursor = hasMore && products.length > 0
        ? products[products.length - 1].page_unique
        : null;

      return response({
        api_version: API_VERSION,
        total: null,
        max_pages: null,
        next_cursor: nextCursor,
        products,
      });
    }

    if (body.sort !== "date_added_desc") {
      return jsonError("sort must be date_added_desc or product_id_desc.", 400);
    }

    if (!hasPage || !Number.isSafeInteger(body.page) || (body.page as number) < 1) {
      return jsonError("page must be an integer greater than or equal to 1.", 400);
    }

    if (hasCursor || Object.hasOwn(body, "limit") || Object.hasOwn(body, "size")) {
      return jsonError("Page pagination requires only page and sort parameters.", 400);
    }

    const sorted = [...allProducts].sort((a, b) =>
      b.date_added.localeCompare(a.date_added) ||
      b.page_unique.localeCompare(a.page_unique, "en"),
    );

    const page = body.page as number;
    const total = sorted.length;
    const maxPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const products = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return response({
      api_version: API_VERSION,
      current_page: page,
      total,
      max_pages: maxPages,
      next_cursor: null,
      products,
    });
  } catch (error) {
    console.error("[TOROB_PRODUCTS_POST]", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return jsonError("Could not retrieve products.", 500);
  }
}
