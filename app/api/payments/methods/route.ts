import { connection, NextResponse } from "next/server";

import { getAvailablePaymentGateways } from "@/lib/payment/gateway";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  await connection();

  return NextResponse.json(
    { methods: getAvailablePaymentGateways() },
    { headers: noStore },
  );
}
