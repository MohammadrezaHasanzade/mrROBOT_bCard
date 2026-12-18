"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface PhoneScreenProps {
  children: ReactNode;
  designWidth?: number;
  designHeight?: number;
  className?: string;
}

export default function PhoneScreen({
  children,
  designWidth = 390,
  designHeight = 492,
  className = "",
}: PhoneScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;

      if (!width || !height) return;

      const nextScale = Math.min(width / designWidth, height / designHeight);

      setScale(Number(nextScale.toFixed(4)));
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, [designWidth, designHeight]);

  return (
    <div
      ref={containerRef}
      className={`relative size-full overflow-hidden flex h-full min-h-0 w-full flex-col ${className}`}
    >
      <div
        className="
          absolute left-1/2 top-1/2
          flex flex-col
          overflow-hidden
          h-full min-h-0 w-full flex-1
        "
        style={{
          width: designWidth,
          height: designHeight,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center",
          visibility: scale > 0 ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
