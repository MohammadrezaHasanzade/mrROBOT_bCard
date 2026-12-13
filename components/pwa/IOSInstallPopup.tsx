"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";

interface IOSInstallPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const subscribe = (callback: () => void) => {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");

  mediaQuery.addEventListener("change", callback);
  window.addEventListener("pageshow", callback);
  window.addEventListener("focus", callback);

  return () => {
    mediaQuery.removeEventListener("change", callback);
    window.removeEventListener("pageshow", callback);
    window.removeEventListener("focus", callback);
  };
};

const getSnapshot = () => {
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches;

  const isIOSStandalone =
    "standalone" in navigator &&
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return isStandalone || isIOSStandalone;
};

const getServerSnapshot = () => false;

export default function IOSInstallPopup({
  isOpen,
  onClose,
}: IOSInstallPopupProps) {
  const isInstalled = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  if (!isOpen || isInstalled) return null;

  return (
    <div
      className="
        fixed inset-0 z-9999
        flex items-center justify-center
        overflow-y-auto
        bg-black/60 p-4
        backdrop-blur-sm
      "
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="
          my-auto w-full max-w-sm
          max-h-[90dvh] overflow-y-auto
          rounded-3xl bg-white
          p-5 sm:p-6
          text-center text-gray-900
          shadow-2xl
        "
      >
        <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-2xl bg-gray-100">
          <Image
            src="/icons/icon-192.png"
            alt="App Icon"
            width={64}
            height={64}
            className="size-16 object-contain"
          />
        </div>

        <h2 id="ios-install-title" className="mb-2 text-xl font-bold">
          نصب اپلیکیشن روی آیفون
        </h2>

        <p className="mb-5 text-sm leading-7 text-gray-600">
          برای نصب اپلیکیشن روی آیفون یا آیپد، مراحل زیر را انجام دهید:
        </p>

        <div className="space-y-4 text-right text-sm leading-7 text-gray-700">
          <div className="flex items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
              ۱
            </span>

            <p>
              در مرورگر Safari، روی دکمه اشتراک‌گذاری
              <span className="mx-1 font-bold text-blue-600">Share</span>
              بزنید.
            </p>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
              ۲
            </span>

            <p>
              گزینه
              <span className="mx-1 font-bold text-gray-900">
                Add to Home Screen
              </span>
              را انتخاب کنید.
            </p>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
              ۳
            </span>

            <p>
              در مرحله آخر روی
              <span className="mx-1 font-bold text-gray-900">Add</span>
              بزنید تا اپلیکیشن به صفحه اصلی اضافه شود.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-gray-50 p-3 text-xs leading-6 text-gray-500">
          توجه: برای نصب، صفحه را در مرورگر Safari باز کنید.
        </div>

        <button
          type="button"
          onClick={onClose}
          className="
            mt-5 w-full rounded-xl
            bg-blue-600 py-3
            font-bold text-white
            transition hover:bg-blue-700
            active:scale-[0.98]
          "
        >
          متوجه شدم
        </button>
      </div>
    </div>
  );
}
