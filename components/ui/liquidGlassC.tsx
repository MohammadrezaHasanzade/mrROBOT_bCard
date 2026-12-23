"use client";

import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import { cn } from "@/lib/cn";

export type SheenPillDivProps = Readonly<
  {
    children: ReactNode;
    width?: number;
    height?: number;
    highlight?: number;
  } & ComponentPropsWithoutRef<"div">
>;

const SHEEN_PILL_RADIUS = 15;

const SHEEN_SHELL =
  "group relative inline-flex shrink-0 items-center justify-center overflow-clip border border-double border-[rgba(51,51,51,0.08)] bg-[rgba(255,255,255,0.03)] backdrop-blur-xs";

const SHEEN_SHELL_SHADOW =
  "[box-shadow:inset_2px_-2px_1px_-1px_rgba(255,255,255,0.9),inset_-2px_2px_1px_-1px_rgba(255,255,255,0.9),inset_6px_-6px_1px_-6px_rgba(255,255,255,0.55),inset_-6px_6px_1px_-6px_rgba(255,255,255,0.55),inset_0_0_2px_rgba(0,0,0,0.8),0_4px_8px_rgba(0,0,0,0.2)]";

export const SheenPillDiv = forwardRef<
  HTMLDivElement,
  SheenPillDivProps
>(
  (
    {
      children,
      className,
      width = 360,
      height = 60,
      highlight = 15,
      style,
      ...props
    },
    ref,
  ) => {
    const safeHighlight = Math.min(
      Math.max(highlight, 0),
      50,
    );

    return (
      <div
        ref={ref}
        data-slot="sheen-pill-div"
        className={cn(
          SHEEN_SHELL,
          SHEEN_SHELL_SHADOW,
          className,
        )}
        style={{
          width,
          height,
          borderRadius: SHEEN_PILL_RADIUS,
          ...style,
        }}
        {...props}
      >
        {/* Shade veil */}
        <div
          aria-hidden="true"
          data-layer="sheen-shade-veil"
          className="pointer-events-none absolute top-[35%] left-1/2 z-0 -translate-x-1/2 border border-[rgba(0,0,0,0.9)]"
          style={{
            width: "calc(100% - 16px)",
            height: "calc(100% - 16px)",
            borderRadius: "inherit",
          }}
        />

        {/* Light band */}
        <div
          aria-hidden="true"
          data-layer="sheen-light-band"
          className="pointer-events-none absolute inset-0 z-10 opacity-80 blur-xs"
          style={{
            borderRadius: "inherit",
            background: `linear-gradient(
              45deg,
              rgba(255,255,255,0.8) 0%,
              transparent ${safeHighlight}%,
              transparent calc(100% - ${safeHighlight}%),
              rgba(255,255,255,0.8) 100%
            )`,
          }}
        />

        {/* Rim wire */}
        <div
          aria-hidden="true"
          data-layer="sheen-rim-wire"
          className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 border border-[rgba(255,255,255,0.2)] blur-[1px]"
          style={{
            width: "calc(100% - 9px)",
            height: "calc(100% - 9px)",
            borderRadius: "inherit",
          }}
        />

        {/* Content */}
        <div
          data-layer="sheen-label-well"
          className="relative z-30 flex h-full w-full min-w-0 items-center justify-center px-[0.8rem] text-[#e1e1e1] transform-3d"
        >
          {children}
        </div>
      </div>
    );
  },
);

SheenPillDiv.displayName = "SheenPillDiv";