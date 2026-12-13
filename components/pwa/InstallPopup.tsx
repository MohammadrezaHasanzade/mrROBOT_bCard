"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";

interface InstallPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onInstall: () => void;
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
  const isStandalone = window.matchMedia(
    "(display-mode: standalone)",
  ).matches;

  const isIOSStandalone =
    "standalone" in navigator &&
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return isStandalone || isIOSStandalone;
};

const getServerSnapshot = () => false;

export default function InstallPopup({
  isOpen,
  onClose,
  onInstall,
}: InstallPopupProps) {
  const isInstalled = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  if (!isOpen || isInstalled) return null;

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gray-100">
          <Image
            src="/icons/icon-192.png"
            alt="App Icon"
            width={64}
            height={64}
            className="size-16 object-contain"
          />
        </div>

        <h2 className="mb-2 text-xl font-bold text-gray-900">
          نصب اپلیکیشن
        </h2>

        <p className="mb-6 text-sm leading-7 text-gray-600">
          برای دسترسی سریع‌تر و تجربه بهتر، اپلیکیشن ما را روی گوشی خود نصب
          کنید.
        </p>

        <button
          onClick={onInstall}
          className="w-full rounded-xl bg-blue-600 py-3 font-bold text-white transition hover:bg-blue-700"
        >
          نصب اپلیکیشن
        </button>

        <button
          onClick={onClose}
          className="mt-3 w-full py-2 text-sm text-gray-500"
        >
          فعلاً نه
        </button>
      </div>
    </div>
  );
}