"use client";

import { useEffect, useState } from "react";

interface BatteryManagerLike extends EventTarget {
  level: number;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

export default function BatteryWarning() {
  const [isLow, setIsLow] = useState(false);

  useEffect(() => {
    let battery: BatteryManagerLike | null = null;
    let disposed = false;

    const updateBattery = () => {
      if (!battery || disposed) return;

      setIsLow(battery.level < 0.2);
    };

    const initializeBattery = async () => {
      try {
        const getBattery = (
          navigator as NavigatorWithBattery
        ).getBattery;

        if (!getBattery) return;

        battery = await getBattery.call(navigator);

        if (disposed) return;

        updateBattery();

        battery.addEventListener("levelchange", updateBattery);
        battery.addEventListener("chargingchange", updateBattery);
      } catch {
        setIsLow(false);
      }
    };

    initializeBattery();

    return () => {
      disposed = true;

      battery?.removeEventListener("levelchange", updateBattery);
      battery?.removeEventListener("chargingchange", updateBattery);
    };
  }, []);

  if (!isLow) return null;

  return (
    <div
      role="alert"
      className="
        fixed left-1/2 top-20 z-10002
        flex w-max max-w-[calc(100vw-2rem)]
        -translate-x-1/2 items-center gap-3
        rounded-2xl border border-amber-500/30
        bg-amber-950/90 px-5 py-3
        text-sm font-bold text-white
        shadow-2xl backdrop-blur-xl
      "
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="size-5 shrink-0 text-amber-400"
      >
        <rect x="2" y="7" width="18" height="10" rx="2" />
        <path d="M22 10v4" />
        <path d="M6 10v4" />
      </svg>

      میزان باتری ضعیف است
    </div>
  );
}