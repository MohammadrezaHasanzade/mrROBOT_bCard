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
        relative isolate mx-auto
        shrink-0 overflow-hidden
        ${className}
      `}
      style={{
        width: "110%",
        // maxWidth: "100%",
        aspectRatio: "430 / 385",
      }}
    >
      {/* Screen Background */}

      <div
        className="
          absolute
          left-[15%] top-[10%]
          z-0 h-[90%] w-[70%]
          overflow-hidden
          rounded-t-[10%]
          bg-olive-950
        "
      />

      {/* Screen Content */}

      {imageLoaded && !imageError && (
        <div
          className="
            absolute
            left-[15%] top-[10%]
            z-10 h-[90%] w-[70%]
            overflow-hidden
            rounded-t-[10%]
          "
        >
          <PhoneScreen>{children}</PhoneScreen>
        </div>
      )}

      {/* Phone Frame */}

      <Image
        key={retryCount}
        src="/images/phone-frame.png"
        alt="قاب گوشی"
        fill
        sizes="(max-width: 640px) 98vw, (max-width: 1024px) 70vw, 600px"
        loading="lazy"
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
          z-20
          object-cover object-top
          select-none pointer-events-none
        "
      />

      {/* Image Error */}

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
            <span>تلاش دوباره</span>
          </button>
        </div>
      )}
    </div>
  );
}