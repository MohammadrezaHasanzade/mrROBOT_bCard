import { Suspense } from "react";
import PaymentResultClient from "./PaymentResultClient";

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="flex min-h-[70svh] items-center justify-center px-4 py-10"
        >
          <div className="h-56 w-full max-w-md animate-pulse rounded-3xl border border-white/10 bg-white/5" />
        </div>
      }
    >
      <PaymentResultClient />
    </Suspense>
  );
}
