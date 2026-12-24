"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type ProductLinkItem = {
  id: string;
  href: string;
  title: string;
};

type Props = {
  items: ProductLinkItem[];
  width?: number;
  height?: number;
  highlight?: number;
};

const DURATION = 700;
const INTERVAL = 4000;

const SHELL_SHADOW =
  "[box-shadow:inset_2px_-2px_1px_-1px_rgba(255,255,255,0.9),inset_-2px_2px_1px_-1px_rgba(255,255,255,0.9),inset_6px_-6px_1px_-6px_rgba(255,255,255,0.55),inset_-6px_6px_1px_-6px_rgba(255,255,255,0.55),inset_0_0_2px_rgba(0,0,0,0.8),0_4px_8px_rgba(0,0,0,0.2)]";

const SHELL_HOVER_SHADOW =
  "hover:[box-shadow:inset_2px_-2px_1px_-1px_rgba(255,255,255,0.95),inset_-2px_2px_1px_-1px_rgba(255,255,255,0.95),inset_6px_-6px_1px_-6px_rgba(255,255,255,0.65),inset_-6px_6px_1px_-6px_rgba(255,255,255,0.65),inset_0_0_2px_rgba(0,0,0,0.65),0_6px_12px_rgba(0,0,0,0.22)]";

export default function ProductLinkRotator({
  items,
  width = 270,
  height = 50,
  highlight = 15,
}: Props) {
  const [index, setIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (items.length < 2) return;

    let startTimer: ReturnType<typeof setTimeout>;
    let endTimer: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const scheduleNext = () => {
      startTimer = setTimeout(() => {
        if (cancelled) return;

        setIsAnimating(true);

        endTimer = setTimeout(() => {
          if (cancelled) return;

          setIndex((current) => (current + 1) % items.length);
          setIsAnimating(false);

          scheduleNext();
        }, DURATION);
      }, INTERVAL);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      clearTimeout(endTimer);
    };
  }, [items.length]);

  if (!items.length) return null;

  const currentItem = items[index % items.length];
  const nextItem = items[(index + 1) % items.length];

  const slides = items.length > 1
    ? [currentItem, nextItem]
    : [currentItem];

  return (
    <div
      className={cn(
        "group relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden",
        "border border-double border-[rgba(51,51,51,0.08)]",
        "bg-[rgba(255,255,255,0)] backdrop-blur-[5px] brightness-[1.05] bgshine",
        "transition-[transform,background-color,box-shadow,filter] duration-250 ease-linear",
        "hover:scale-[1.02] hover:bg-transparent hover:brightness-110",
        "active:scale-100",
        SHELL_SHADOW,
        SHELL_HOVER_SHADOW,
        "motion-reduce:transition-none",
      )}
      style={{
        width,
        height,
        borderRadius: 9999,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[35%] left-1/2 z-0 -translate-x-1/2 border border-[rgba(0,0,0,0.9)] blur-sm transition-[opacity,transform,filter] duration-250 ease-linear group-hover:opacity-80 group-hover:blur-md"
        style={{
          width: width - 16,
          height: height - 16,
          borderRadius: 9999,
        }}
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-80 blur-[7px] transition-[opacity,transform,filter] duration-250 ease-linear group-hover:scale-105 group-hover:opacity-100 group-hover:blur-[9px]"
        style={{
          borderRadius: 9999,
          background: `linear-gradient(45deg, rgba(255,255,255,0.8) 0%, transparent ${highlight}%, transparent calc(100% - ${highlight}%), rgba(255,255,255,0.8) 100%)`,
        }}
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 border border-[rgba(255,255,255,0.2)] blur-[1px] transition-[border-color,opacity] duration-250 ease-linear group-hover:border-[rgba(255,255,255,0.45)]"
        style={{
          width: width - 9,
          height: height - 9,
          borderRadius: 9999,
        }}
      />

      <div className="relative z-30 h-full w-full px-[0.8rem]">
        <div className="relative h-full w-full overflow-hidden">
          {slides.map((item, position) => {
            const isCurrent = position === 0;

            return (
              <Link
                key={item.id}
                href={item.href}
                tabIndex={isCurrent && !isAnimating ? 0 : -1}
                aria-hidden={!isCurrent && !isAnimating}
                className="absolute inset-0 flex items-center justify-center gap-1 whitespace-nowrap"
                style={{
                  transform: isCurrent
                    ? isAnimating
                      ? "translateY(-100%)"
                      : "translateY(0)"
                    : isAnimating
                      ? "translateY(0)"
                      : "translateY(100%)",

                  transition: `transform ${DURATION}ms ease-in-out`,
                  pointerEvents:
                    isCurrent && !isAnimating ? "auto" : "none",
                }}
              >
                <span className="text-xs font-bold text-olive-200">
                  {item.title}
                </span>

                <span className="grid place-items-center text-olive-100">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="size-7"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}