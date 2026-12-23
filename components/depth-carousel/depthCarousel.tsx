"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import Image from "next/image";
import gsap from "gsap";


export type DepthCarouselItem = string | {
  src: string;
  alt?: string;
};

type NormalizedItem = {
  src: string;
  alt?: string;
};

type TiltDirection = "left" | "right";

export interface DepthCarouselProps {
  items?: DepthCarouselItem[];
  cardWidth?: number;
  cardHeight?: number;
  radius?: number;
  tint?: string;
  depth?: number;
  spread?: number;
  tilt?: number;
  tiltDirection?: TiltDirection;
  perspective?: number;
  visibleCards?: number;
  falloff?: number;
  blur?: number;
  duration?: number;
  ease?: string;
  autoplay?: boolean;
  autoplayDelay?: number;
  loop?: boolean;
  showControls?: boolean;
  showIndicators?: boolean;
  onChange?: (index: number, item: NormalizedItem) => void;
  className?: string;
  containerWidth?: number;
  containerHeight?: number;
}

interface CarouselConfig {
  count: number;
  depth: number;
  spread: number;
  tilt: number;
  tiltDirection: TiltDirection;
  visibleCards: number;
  falloff: number;
  blur: number;
  duration: number;
  ease: string;
  loop: boolean;
  cardWidth: number;
  autoplayDelay: number;
}

interface DragState {
  startX: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  startPosition: number;
  moved: boolean;
  pointerId: number;
}


const DEFAULT_ITEMS: DepthCarouselItem[] = [
  { src: "https://picsum.photos/seed/depth1/800/1000", alt: "Slide 1" },
  { src: "https://picsum.photos/seed/depth2/800/1000", alt: "Slide 2" },
  { src: "https://picsum.photos/seed/depth3/800/1000", alt: "Slide 3" },
  { src: "https://picsum.photos/seed/depth4/800/1000", alt: "Slide 4" },
  { src: "https://picsum.photos/seed/depth5/800/1000", alt: "Slide 5" },
  { src: "https://picsum.photos/seed/depth6/800/1000", alt: "Slide 6" },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const normalizeItem = (item: DepthCarouselItem): NormalizedItem =>
  typeof item === "string"
    ? { src: item, alt: "" }
    : item;

/* -------------------------------------------------------------------------- */
/*                                  Card                                      */
/* -------------------------------------------------------------------------- */



/* -------------------------------------------------------------------------- */
/*                               Main Carousel                                */
/* -------------------------------------------------------------------------- */

export default function DepthCarousel({
  items = DEFAULT_ITEMS,
  cardWidth = 300,
  cardHeight = 380,
  radius = 18,
  tint = "",
  depth = 220,
  spread = 90,
  tilt = 22,
  tiltDirection = "right",
  perspective = 1400,
  visibleCards = 4,
  falloff = 0.2,
  blur = 4,
  duration = 700,
  ease = "power3.out",
  autoplay = false,
  autoplayDelay = 3200,
  loop = true,
  showControls = true,
  showIndicators = true,
  onChange,
  className = "",
}: DepthCarouselProps) {
  const data = useMemo(
    () => items.map(normalizeItem),
    [items],
  );

  const count = data.length;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const overlayRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const posRef = useRef(0);
  const focusRef = useRef(0);

  const scaleRef = useRef(1);

  const tweenRef = useRef<gsap.core.Tween | null>(null);

  const dragRef = useRef<DragState | null>(null);

  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ignoreClickUntilRef = useRef(0);

  const reducedMotionRef = useRef(false);

  const configRef = useRef<CarouselConfig>({
  count,
  depth,
  spread,
  tilt,
  tiltDirection,
  visibleCards,
  falloff,
  blur,
  duration,
  ease,
  loop,
  cardWidth,
  autoplayDelay,
});

const onChangeRef = useRef(onChange);

  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
  configRef.current = {
    count,
    depth,
    spread,
    tilt,
    tiltDirection,
    visibleCards,
    falloff,
    blur,
    duration,
    ease,
    loop,
    cardWidth,
    autoplayDelay,
  };

  onChangeRef.current = onChange;
}, [
  count,
  depth,
  spread,
  tilt,
  tiltDirection,
  visibleCards,
  falloff,
  blur,
  duration,
  ease,
  loop,
  cardWidth,
  autoplayDelay,
  onChange,
]);

  /* ---------------------------------------------------------------------- */
  /*                              Layout                                    */
  /* ---------------------------------------------------------------------- */

  const layout = useCallback((position: number) => {
    const config = configRef.current;
    const total = config.count;

    if (!total) return;

    const direction = config.tiltDirection === "left" ? -1 : 1;
    const scale = scaleRef.current;

    for (let i = 0; i < total; i++) {
      const element = cardRefs.current[i];

      if (!element) continue;

      let distance = i - position;

      if (config.loop && total > 1) {
        distance = ((distance % total) + total) % total;

        if (distance > total / 2) {
          distance -= total;
        }
      }

      const back = Math.max(0, distance);
      const absDistance = Math.abs(distance);

      const visible = absDistance <= config.visibleCards + 0.5;

      const translateZ = -config.depth * distance;
      const translateX = direction * config.spread * distance;

      const rotateY =
        direction * config.tilt * clamp(distance, 0, 1);

      let opacity = distance < 0
        ? Math.max(0, 1 + distance)
        : 1;

      if (!visible) opacity = 0;

      const brightness = Math.max(
        0.15,
        1 - back * config.falloff,
      );

      const blurAmount = config.blur > 0
        ? Math.min(
            config.blur,
            (back / Math.max(1, config.visibleCards)) * config.blur,
          )
        : 0;

      const zIndex = Math.round(2000 - distance * 20);

      element.style.transform =
        `translate(-50%, -50%) scale(${scale}) ` +
        `translateX(${translateX}px) ` +
        `translateZ(${translateZ}px) ` +
        `rotateY(${rotateY}deg)`;

      element.style.opacity = String(opacity);

      element.style.filter =
        `brightness(${brightness}) blur(${blurAmount}px)`;

      element.style.zIndex = String(zIndex);

      element.style.visibility = visible ? "visible" : "hidden";

      element.style.pointerEvents =
        visible && opacity > 0.05 ? "auto" : "none";

      const overlay = overlayRefs.current[i];

      if (overlay) {
        overlay.style.opacity = String(
          clamp(back * config.falloff * 1.25, 0, 0.86),
        );
      }
    }
  }, []);

  /* ---------------------------------------------------------------------- */
  /*                            Active item                                 */
  /* ---------------------------------------------------------------------- */

  const notify = useCallback(
    (index: number) => {
      setActive(index);
      onChangeRef.current?.(index, data[index]);
    },
    [data],
  );

  /* ---------------------------------------------------------------------- */
  /*                              Animation                                 */
  /* ---------------------------------------------------------------------- */

  const tweenTo = useCallback(
    (target: number, animate: boolean) => {
      tweenRef.current?.kill();

      const config = configRef.current;

      const proxy = {
        position: posRef.current,
      };

      const animationDuration =
        animate && !reducedMotionRef.current
          ? config.duration / 1000
          : 0;

      tweenRef.current = gsap.to(proxy, {
        position: target,
        duration: animationDuration,
        ease: config.ease,

        onUpdate: () => {
          posRef.current = proxy.position;
          layout(proxy.position);
        },

        onComplete: () => {
          const total = configRef.current.count;

          if (configRef.current.loop && total > 0) {
            posRef.current =
              ((proxy.position % total) + total) % total;
          } else {
            posRef.current = proxy.position;
          }

          layout(posRef.current);
          tweenRef.current = null;
        },
      });
    },
    [layout],
  );

  const setFocus = useCallback(
    (rawIndex: number, animate = true) => {
      const config = configRef.current;
      const total = config.count;

      if (!total) return;

      const index = config.loop
        ? ((rawIndex % total) + total) % total
        : clamp(rawIndex, 0, total - 1);

      let delta = index - posRef.current;

      if (config.loop && total > 1) {
        delta = ((delta % total) + total) % total;

        if (delta > total / 2) {
          delta -= total;
        }
      }

      tweenTo(posRef.current + delta, animate);

      if (index !== focusRef.current) {
        focusRef.current = index;
        notify(index);
      }
    },
    [tweenTo, notify],
  );

  const navigateBy = useCallback(
    (step: number) => {
      setFocus(focusRef.current + step, true);
    },
    [setFocus],
  );

  /* ---------------------------------------------------------------------- */
  /*                           Wheel control                                */
  /* ---------------------------------------------------------------------- */

  const handleWheel = useCallback(
    (event: WheelEvent) => {
      const config = configRef.current;

      if (config.count < 2) return;

      const raw =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;

      if (!raw) return;

      event.preventDefault();

      tweenRef.current?.kill();

      const delta = event.deltaMode === 1 ? raw * 24 : raw;

      const step = clamp(
        delta / (config.cardWidth * 0.9),
        -0.6,
        0.6,
      );

      posRef.current += step;

      layout(posRef.current);

      if (wheelTimerRef.current) {
        clearTimeout(wheelTimerRef.current);
      }

      wheelTimerRef.current = setTimeout(() => {
        setFocus(Math.round(posRef.current), true);
      }, 130);
    },
    [layout, setFocus],
  );

  useEffect(() => {
    const root = rootRef.current;

    if (!root) return;

    root.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      root.removeEventListener("wheel", handleWheel);

      if (wheelTimerRef.current) {
        clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }
    };
  }, [handleWheel]);

  /* ---------------------------------------------------------------------- */
  /*                           Pointer / Drag                               */
  /* ---------------------------------------------------------------------- */

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const config = configRef.current;

      if (config.count < 2) return;

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      tweenRef.current?.kill();

      dragRef.current = {
        startX: event.clientX,
        lastX: event.clientX,
        lastTime: performance.now(),
        velocity: 0,
        startPosition: posRef.current,
        moved: false,
        pointerId: event.pointerId,
      };
    },
    [],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) return;

      const config = configRef.current;

      const deltaX = event.clientX - drag.startX;

      if (!drag.moved && Math.abs(deltaX) > 4) {
        drag.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }

      if (!drag.moved) return;

      const now = performance.now();
      const elapsed = Math.max(now - drag.lastTime, 1);

      drag.velocity = (event.clientX - drag.lastX) / elapsed;

      drag.lastX = event.clientX;
      drag.lastTime = now;

      const stepWidth = Math.max(
        config.cardWidth * 0.55 * scaleRef.current,
        40,
      );

      posRef.current = drag.startPosition - deltaX / stepWidth;

      layout(posRef.current);
    },
    [layout],
  );

  const handlePointerEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) return;

      dragRef.current = null;

      if (!drag.moved) return;

      ignoreClickUntilRef.current = performance.now() + 400;

      const config = configRef.current;

      const stepWidth = Math.max(
        config.cardWidth * 0.55 * scaleRef.current,
        40,
      );

      const projected =
        posRef.current - (drag.velocity * 180) / stepWidth;

      setFocus(Math.round(projected), true);
    },
    [setFocus],
  );

  const handleCardSelect = useCallback(
    (index: number) => {
      if (performance.now() < ignoreClickUntilRef.current) {
        return;
      }

      setFocus(index, true);
    },
    [setFocus],
  );

  /* ---------------------------------------------------------------------- */
  /*                           Keyboard control                             */
  /* ---------------------------------------------------------------------- */

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigateBy(-1);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        navigateBy(1);
      }
    },
    [navigateBy],
  );

  /* ---------------------------------------------------------------------- */
  /*                              Responsive                                */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    const root = rootRef.current;

    if (!root) return;

    const updateScale = (width: number) => {
      const availableWidth = Math.max(width - 20, 1);

      scaleRef.current = clamp(
        availableWidth / configRef.current.cardWidth,
        0.4,
        1,
      );

      layout(posRef.current);
    };

    updateScale(root.clientWidth);

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;

      if (width !== undefined) {
        updateScale(width);
      }
    });

    observer.observe(root);

    return () => observer.disconnect();
  }, [layout, cardWidth]);

  /* ---------------------------------------------------------------------- */
  /*                         Items / Layout changes                         */
  /* ---------------------------------------------------------------------- */

  useLayoutEffect(() => {
    tweenRef.current?.kill();

    const nextIndex = count
      ? loop
        ? ((focusRef.current % count) + count) % count
        : clamp(focusRef.current, 0, count - 1)
      : 0;

    focusRef.current = nextIndex;
    posRef.current = nextIndex;

    setActive((current) =>
      current === nextIndex ? current : nextIndex,
    );

    layout(nextIndex);
  }, [count, loop, layout]);

  useLayoutEffect(() => {
    layout(posRef.current);
  }, [
    layout,
    depth,
    spread,
    tilt,
    tiltDirection,
    visibleCards,
    falloff,
    blur,
    cardWidth,
    cardHeight,
    radius,
  ]);

  /* ---------------------------------------------------------------------- */
  /*                              Autoplay                                  */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!autoplay || count < 2) return;

    const root = rootRef.current;
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    let hovered = false;
    let focused = false;

    reducedMotionRef.current = media.matches;

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
    };

    const handleMouseEnter = () => {
      hovered = true;
    };

    const handleMouseLeave = () => {
      hovered = false;
    };

    const handleFocusIn = () => {
      focused = true;
    };

    const handleFocusOut = (event: FocusEvent) => {
      const nextTarget = event.relatedTarget as Node | null;

      if (nextTarget && root?.contains(nextTarget)) return;

      focused = false;
    };

    root?.addEventListener("mouseenter", handleMouseEnter);
    root?.addEventListener("mouseleave", handleMouseLeave);
    root?.addEventListener("focusin", handleFocusIn);
    root?.addEventListener("focusout", handleFocusOut);

    media.addEventListener("change", handleMotionChange);

    autoTimerRef.current = setInterval(() => {
      if (
        !hovered &&
        !focused &&
        !reducedMotionRef.current
      ) {
        navigateBy(1);
      }
    }, Math.max(autoplayDelay, 600));

    return () => {
      if (autoTimerRef.current) {
        clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }

      root?.removeEventListener("mouseenter", handleMouseEnter);
      root?.removeEventListener("mouseleave", handleMouseLeave);
      root?.removeEventListener("focusin", handleFocusIn);
      root?.removeEventListener("focusout", handleFocusOut);

      media.removeEventListener("change", handleMotionChange);
    };
  }, [autoplay, autoplayDelay, count, navigateBy]);

  /* ---------------------------------------------------------------------- */
  /*                                Cleanup                                 */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    return () => {
      tweenRef.current?.kill();

      if (wheelTimerRef.current) {
        clearTimeout(wheelTimerRef.current);
      }

      if (autoTimerRef.current) {
        clearInterval(autoTimerRef.current);
      }
    };
  }, []);

  if (!count) return null;

  /* ---------------------------------------------------------------------- */
  /*                                  JSX                                   */
  /* ---------------------------------------------------------------------- */

  return (
      <div
        ref={rootRef}
        className={`relative flex h-full min-h-80 w-full cursor-grab touch-pan-y select-none items-center justify-center outline-none perspective-origin-[50%_50%] active:cursor-grabbing focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-white/50 focus-visible:outline-offset-4 ${className}`.trim()}
        style={{
          perspective: `${perspective}px`,
          transformStyle: "preserve-3d",
        }}
        role="group"
        aria-roledescription="carousel"
        aria-label="Depth carousel"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        onKeyDown={handleKeyDown}
      >
        {/* Cards */}
        <div className="absolute inset-0 transform-3d">
          {data.map((item, index) => (
  <div
    key={`${item.src}-${index}`}
    ref={(element) => {
      cardRefs.current[index] = element;
    }}
    className="absolute left-1/2 top-1/2 cursor-pointer overflow-hidden bg-[#0b0d12] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.65),0_8px_20px_-10px_rgba(0,0,0,0.5)] origin-center will-change-[transform,opacity,filter]"
    style={{
      width: cardWidth,
      height: cardHeight,
      borderRadius: radius,
    }}
    role="group"
    aria-roledescription="slide"
    aria-label={`${index + 1} of ${count}`}
    aria-hidden={active !== index}
    onClick={() => handleCardSelect(index)}
  >
    <Image
      src={item.src}
      alt={item.alt || ""}
      fill
      sizes={`${cardWidth}px`}
      loading={active === index ? "eager" : "lazy"}
      draggable={false}
      className="pointer-events-none block h-full w-full select-none object-cover object-center [-webkit-user-drag:none]"
    />

    <span
      ref={(element) => {
        overlayRefs.current[index] = element;
      }}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 mix-blend-multiply"
      style={{
        background: tint,
        opacity: 0,
      }}
    />
  </div>
))}
        </div>

        {/* Navigation */}
        {showControls && count > 1 && (
          <>
            <button
              type="button"
              className="absolute left-4 top-1/2 z-3000 grid size-10.5 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[rgba(18,20,26,0.55)] text-white backdrop-blur-md transition-[background,border-color,transform] duration-200 hover:border-white/40 hover:bg-[rgba(28,31,40,0.85)] active:scale-95"
              aria-label="Previous slide"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => navigateBy(-1)}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                aria-hidden="true"
              >
                <path
                  d="M15 5l-7 7 7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              className="absolute right-2 top-1/2 z-3000 grid size-10.5 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[rgba(18,20,26,0.55)] text-white backdrop-blur-md transition-[background,border-color,transform] duration-200 hover:border-white/40 hover:bg-[rgba(28,31,40,0.85)] active:scale-95"
              aria-label="Next slide"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => navigateBy(1)}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                aria-hidden="true"
              >
                <path
                  d="M9 5l7 7-7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </>
        )}

        {/* Indicators */}
        {showIndicators && count > 1 && (
          <div
            className="absolute bottom-4 left-1/2 z-3000 flex -translate-x-1/2 gap-2 rounded-full bg-[rgba(14,16,22,0.4)] px-3 py-2 backdrop-blur-sm"
            role="tablist"
            aria-label="Slides"
            onPointerDown={(event) => event.stopPropagation()}
          >
            {data.map((_, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-label={`Go to slide ${index + 1}`}
                className={`h-1.75 cursor-pointer rounded-full transition-[width,background] duration-250 ${
                  active === index
                    ? "w-5 bg-white"
                    : "w-1.75 bg-white/30"
                }`}
                onClick={() => setFocus(index, true)}
              />
            ))}
          </div>
        )}
      </div>
  );
}