"use client";

import Image from "next/image";
import {
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import LiquidGlass from "../ui/LiquidGlass";
import Link from "next/link";

export type GalleryImage = {
  title: string;
  src: string;
  alt: string;
};

interface GalleryProps {
  images: GalleryImage[];
  className?: string;
}

export default function Gallery({ images, className = "" }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const pointerStartX = useRef(0);
  const pointerStartY = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPress = useRef(false);
  const moved = useRef(false);
  const suppressClick = useRef(false);

  const imageCount = images.length;
  const activeImage = images[activeIndex];

  if (imageCount === 0) return null;

  const clearHoldTimer = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const goToNext = () => {
    setActiveIndex((current) => (current + 1) % imageCount);
  };

  const goToPrevious = () => {
    setActiveIndex((current) => (current - 1 + imageCount) % imageCount);
  };

  const goToIndex = (index: number) => {
    setActiveIndex(index);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);

    pointerStartX.current = event.clientX;
    pointerStartY.current = event.clientY;

    isLongPress.current = false;
    moved.current = false;
    suppressClick.current = false;

    holdTimer.current = setTimeout(() => {
      isLongPress.current = true;
      suppressClick.current = true;
      goToNext();
    }, 550);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const deltaX = Math.abs(event.clientX - pointerStartX.current);
    const deltaY = Math.abs(event.clientY - pointerStartY.current);

    if (deltaX > 10 || deltaY > 10) {
      clearHoldTimer();
    }

    if (deltaX > 50) {
      moved.current = true;
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    clearHoldTimer();

    if (isLongPress.current) return;

    const deltaX = event.clientX - pointerStartX.current;

    if (Math.abs(deltaX) > 50) {
      suppressClick.current = true;

      if (deltaX < 0) {
        goToNext();
      } else {
        goToPrevious();
      }
    }
  };

  const handlePointerCancel = () => {
    clearHoldTimer();
    isLongPress.current = false;
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressClick.current || moved.current) {
      suppressClick.current = false;
      moved.current = false;
      return;
    }

    const { left, width } = event.currentTarget.getBoundingClientRect();
    const clickPosition = event.clientX - left;

    if (clickPosition < width / 2) {
      goToPrevious();
    } else {
      goToNext();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToPrevious();
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToNext();
    }
  };

  return (
    <LiquidGlass
      theme="dark"
      className="py-4 px-6 mx-auto w-full max-w-80 h-11/12 mt-8"
    >
      <div
        className={`relative mx-auto size-full ${className}`}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="region"
        aria-label="گالری تصاویر"
      >
        <h2 className="text-2xl font-black shine-text absolute top-1 right-1/2 translate-x-1/2 z-10">
          {activeImage.title}
        </h2>
        {/* Gallery */}
        <div
          className="
          relative aspect-4/6 w-full
          overflow-hidden rounded-2xl
          select-none
          touch-pan-y
        "
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onLostPointerCapture={handlePointerCancel}
          onClick={handleClick}
        >
          {/* Active Image */}
          <Image
            key={activeImage.src}
            src={activeImage.src}
            alt={activeImage.alt}
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            draggable={false}
            className="pointer-events-none object-cover"
          />

          {/* Image Counter */}
          <div
            className="
            absolute right-3 top-3 z-10
            rounded-full bg-black/20
            px-3 py-1
            text-xs text-white
            backdrop-blur-md
          "
            dir="ltr"
          >
            {activeIndex + 1} / {imageCount}
          </div>

          {/* Navigation Buttons */}
          {imageCount > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  goToPrevious();
                }}
                aria-label="عکس قبلی"
                className="
                absolute left-1 top-2/3 z-20
                -translate-y-1/3
                grid size-10 place-items-center
                rounded-full
                 bg-white/20 text-white
                backdrop-blur-md
                transition-colors
                hover:bg-black/10
                focus-visible:outline-2
                focus-visible:outline-white
              "
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="size-10"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  goToNext();
                }}
                aria-label="عکس بعدی"
                className="
                absolute right-1 top-2/3 z-20
                -translate-y-1/3
                grid size-10 place-items-center
                rounded-full
                bg-white/20 text-white
                backdrop-blur-md
                transition-colors
                hover:bg-black/10
                focus-visible:outline-2
                focus-visible:outline-white
              "
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="size-10"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </>
          )}

          {/* Screen Reader Status */}
          <span className="sr-only" aria-live="polite">
            تصویر {activeIndex + 1} از {imageCount}
          </span>
        </div>

        {/* Pagination */}
        {imageCount > 1 && (
          <div
            className="mt-4 flex items-center justify-center gap-2"
            dir="ltr"
          >
            {images.map((image, index) => (
              <button
                key={`${image.src}-${index}`}
                type="button"
                onClick={() => goToIndex(index)}
                aria-label={`نمایش تصویر ${index + 1}`}
                aria-current={activeIndex === index ? "true" : undefined}
                className={`
                h-1.5 rounded-full
                transition-all duration-300
                ${
                  activeIndex === index
                    ? "w-7 bg-blue-500"
                    : "w-1.5 bg-neutral-400/50 hover:bg-neutral-400"
                }
              `}
              />
            ))}
          </div>
        )}
        <Link
          href={""}
          className="absolute bottom-5 left-3 py-2 px-5 rounded-md
        bg-emerald-500/80
        text-2xl font-bold text-white/80
        transition hover:bg-emerald-400
        active:scale-[0.99]
        disabled:cursor-not-allowed
        disabled:opacity-50"
        >
          مشاهده
        </Link>
      </div>
    </LiquidGlass>
  );
}
