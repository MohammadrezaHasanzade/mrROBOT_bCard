"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Icon from "../icon/icon";




interface CopyLinkButtonProps {
  url?: string | URL;
  targetId?: string;
  
  children?: ReactNode;
  popupDuration?: number;
  className?: string;
  popupText?: string;
}

export default function CopyLinkButton({
  url,
  targetId,
  children,
  popupDuration = 3000,
  className = "",
  popupText = "لینک کپی شد",
}: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      // Create URL
      const finalUrl = url
        ? new URL(url.toString(), window.location.origin)
        : new URL(window.location.href);

      

      // Set target section
      if (targetId) {
        finalUrl.hash = targetId;
      }

      // Copy URL
      await navigator.clipboard.writeText(finalUrl.toString());

      // Show popup
      setCopied(true);

      // Reset previous timer
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, popupDuration);

    } catch (error) {
      console.error("Copy link failed:", error);
      setCopied(false);
    }
  }, [url, targetId, popupDuration]);

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={handleCopy}
        aria-label="کپی لینک"
        className={`flex items-center justify-center gap-2 ${className}`}
      >
        {children ?? <Icon src="/icons/location.svg" />}
      </button>

      {/* Popup */}
      <div
        role="status"
        aria-live="polite"
        className={`absolute bottom-full left-1/2 z-50 mb-3 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black px-4 py-2 text-sm text-white shadow-lg transition-all duration-300 ${
          copied
            ? "visible translate-y-0 opacity-100"
            : "invisible translate-y-2 opacity-0"
        }`}
      >
        <span className="flex items-center gap-2">
          <Icon src="/icons/up.svg" className="text-green-500" />
          {popupText}
        </span>
      </div>
    </div>
  );
}
