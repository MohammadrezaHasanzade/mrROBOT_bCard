"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import PhoneScreen from "./PhoneScreen";

interface PhoneMockupProps {
  children?: ReactNode;
  className?: string;
}

export default function PhoneMockup({
  children,
  className = "",
}: PhoneMockupProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const handleRetry = () => {
    setImageLoaded(false);
    setImageError(false);
    setRetryCount((prev) => prev + 1);
  };

  return (
    <div
      className={`
        absolute bottom-0 left-1/2 z-10
        w-[115%] -translate-x-1/2
        isolate overflow-hidden
        ${className}
      `}
      style={{
        aspectRatio: "430 / 385",
      }}
    >
      <div
        className="
          absolute right-1/2 bottom-2
          z-0 h-[90%] w-[70%]
          translate-x-1/2
          overflow-hidden rounded-t-[10%]
          bg-conic-120 from-indigo-950/80 via-green-950/80 to-blue-950/80
        "
      />

      {imageLoaded && !imageError && (
        <div
          className="
            absolute right-1/2 bottom-2
            z-10 h-[90%] w-[70%]
            translate-x-1/2
            overflow-hidden rounded-t-[10%]
          "
        >
          <PhoneScreen>{children}</PhoneScreen>
        </div>
      )}

      <Image
        key={retryCount}
        src="/images/phone-frame.png"
        alt="قاب گوشی"
        fill
        sizes="(max-width: 640px) 90vw, (max-width: 1024px) 65vw, 570px"
        loading="eager"
        decoding="async"
        draggable={false}
        onLoad={() => {
          setImageLoaded(true);
          setImageError(false);
        }}
        onError={() => {
          setImageLoaded(false);
          setImageError(true);
        }}
        className="
          object-cover object-top
          select-none pointer-events-none
        "
      />

      {imageError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3">
          <p className="text-sm text-red-500">
            بارگذاری تصویر با خطا مواجه شد.
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="
              flex flex-col items-center gap-2
              rounded-lg bg-blue-600
              px-4 py-2
              text-sm font-medium text-white
              transition-colors hover:bg-blue-900
              active:scale-95
            "
          >
            تلاش دوباره
          </button>
        </div>
      )}
    </div>
  );
}