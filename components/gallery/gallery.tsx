"use client";

import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import LiquidGlass from "../ui/LiquidGlass";

export type GalleryImage = {
  title: string;
  src: string;
  alt: string;
};

export type GalleryItem = {
  id: string;
  title: string;
  description?: string;
  cover?: string;
  images: GalleryImage[];
  href?: string;
};

interface GalleryProps {
  items: GalleryItem[];
  className?: string;
}

export default function Gallery({
  items,
  className = "",
}: GalleryProps) {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const pointerStartX = useRef(0);
  const pointerStartY = useRef(0);
  const activePointerId = useRef<number | null>(null);

  const selectedItem =
    items.find((item) => item.id === selectedItemId) ?? null;

  const galleryImages = selectedItem?.images ?? [];
  const imageCount = galleryImages.length;
  const activeImage = galleryImages[activeIndex];

  // Fullscreen Management

  useEffect(() => {
    if (!isFullscreen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFullscreen(false);
      }
    };

    document.addEventListener("keydown", handleGlobalKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [isFullscreen]);

  if (items.length === 0) return null;

  // Navigation

  const openItem = (item: GalleryItem) => {
    setActiveIndex(0);
    setSelectedItemId(item.id);
  };

  const goBack = () => {
    activePointerId.current = null;
    setSelectedItemId(null);
    setActiveIndex(0);
  };

  const goToNext = () => {
    if (imageCount < 2) return;

    setActiveIndex((current) => (current + 1) % imageCount);
  };

  const goToPrevious = () => {
    if (imageCount < 2) return;

    setActiveIndex((current) => (current - 1 + imageCount) % imageCount);
  };

  const goToIndex = (index: number) => {
    if (index < 0 || index >= imageCount) return;

    setActiveIndex(index);
  };

  // Swipe

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || imageCount < 2) return;

    if (event.pointerType === "mouse" && event.button !== 0) return;

    if (
      event.target instanceof Element &&
      event.target.closest("button, a")
    ) {
      return;
    }

    pointerStartX.current = event.clientX;
    pointerStartY.current = event.clientY;
    activePointerId.current = event.pointerId;

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== event.pointerId) return;

    const deltaX = event.clientX - pointerStartX.current;
    const deltaY = event.clientY - pointerStartY.current;

    activePointerId.current = null;

    if (
      Math.abs(deltaX) < 50 ||
      Math.abs(deltaX) < Math.abs(deltaY)
    ) {
      return;
    }

    if (deltaX < 0) {
      goToNext();
    } else {
      goToPrevious();
    }
  };

  const handlePointerCancel = () => {
    activePointerId.current = null;
  };

  // Keyboard

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();

      if (isFullscreen) {
        setIsFullscreen(false);
      } else if (selectedItem) {
        goBack();
      }

      return;
    }

    if (!selectedItem) return;

    if (
      event.target instanceof Element &&
      event.target.closest("button, a")
    ) {
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToPrevious();
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToNext();
    }
  };

  // Gallery Content

  const galleryContent = (
    <div
      className={`
        relative mx-auto
        flex h-full min-h-0 w-full flex-1 flex-col
        ${className}
      `}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="گالری تصاویر"
    >
      {/* Fullscreen Button */}

      <div className="mb-3 flex shrink-0 items-center justify-end">
        <button
          type="button"
          onClick={() => setIsFullscreen((current) => !current)}
          aria-label={
            isFullscreen ? "خروج از تمام‌صفحه" : "نمایش تمام‌صفحه"
          }
          className="
            flex items-center gap-2
            rounded-xl border border-white/10
            bg-white/10 px-3 py-2
            text-sm font-medium text-white
            backdrop-blur-md
            transition hover:bg-white/20
            active:scale-95
          "
        >
          {isFullscreen ? (
            <>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
              >
                <path d="M8 3v5H3M16 3v5h5M8 21v-5H3m13 5v-5h5" />
              </svg>

              خروج از تمام‌صفحه
            </>
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
              >
                <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3" />
              </svg>

              نمایش تمام‌صفحه
            </>
          )}
        </button>
      </div>

      {!selectedItem ? (
        <>
          {/* List Header */}

          <div className="shrink-0 text-center">
            <h2 className="text-2xl font-black shine-text">
              گالری تصاویر
            </h2>

            <p className="mt-2 text-sm text-white/60">
              برای مشاهده تصاویر، یک دسته را انتخاب کنید.
            </p>
          </div>

          {/* Scrollable List */}

          <div
            className="
              mt-3
              flex min-h-0 min-w-0 flex-1 basis-0
              flex-col gap-3
              overflow-x-hidden overflow-y-auto
              overscroll-y-contain
              touch-pan-y
              pr-1
            "
            style={{
              WebkitOverflowScrolling: "touch",
            }}
          >
            {items.map((item) => {
              const cover = item.cover ?? item.images[0]?.src;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openItem(item)}
                  className="
                    flex w-full shrink-0 items-center gap-3
                    rounded-xl border border-white/10
                    bg-white/5 p-3 text-right
                    transition
                    hover:border-white/20 hover:bg-white/10
                    active:scale-[0.98]
                    focus-visible:outline-2
                    focus-visible:outline-white
                  "
                >
                  {/* Cover */}

                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-white/10">
                    {cover ? (
                      <Image
                        src={cover}
                        alt={item.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-white/40">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          className="size-8"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="3"
                          />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <path d="m21 15-5-5L5 21" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Information */}

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-white">
                      {item.title}
                    </h3>

                    <p className="mt-1 truncate text-xs text-white/50">
                      {item.description ?? `${item.images.length} تصویر`}
                    </p>
                  </div>

                  {/* Arrow */}

                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="size-5 shrink-0 text-white/50"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {/* Gallery Header */}

          <div className="relative mb-4 flex shrink-0 items-center justify-center">
            <h2 className="truncate px-20 text-xl font-black shine-text">
              {selectedItem.title}
            </h2>

            <button
              type="button"
              onClick={goBack}
              className="
                absolute right-0
                flex items-center gap-1
                rounded-lg bg-white/10
                px-3 py-2 text-sm text-white
                transition hover:bg-white/20
                active:scale-95
              "
              aria-label="بازگشت به فهرست"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-4"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>

          {activeImage ? (
            <>
              {/* Active Image Container */}

              <div
                className={`
                  relative w-full min-h-0
                  overflow-hidden rounded-2xl
                  select-none touch-pan-y
                  ${
                    isFullscreen
                      ? "flex min-h-0 flex-1 basis-0 items-center justify-center bg-black/30"
                      : "aspect-4/6 shrink-0"
                  }
                `}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                onLostPointerCapture={handlePointerCancel}
              >
                {/* Active Image */}

                <Image
                  key={activeImage.src}
                  src={activeImage.src}
                  alt={activeImage.alt}
                  fill
                  sizes={
                    isFullscreen
                      ? "100vw"
                      : "(max-width: 448px) 80vw, 320px"
                  }
                  draggable={false}
                  className={`
                    pointer-events-none
                    ${
                      isFullscreen
                        ? "object-contain"
                        : "object-cover"
                    }
                  `}
                />

                {/* Image Title */}

                {activeImage.title && (
                  <div
                    className="
                      absolute bottom-3 left-1/2 z-10
                      -translate-x-1/2
                      rounded-full bg-black/40
                      px-4 py-2 text-sm font-bold text-white
                      backdrop-blur-md
                    "
                  >
                    {activeImage.title}
                  </div>
                )}

                {/* Image Counter */}

                {imageCount > 1 && (
                  <div
                    className="
                      absolute right-3 top-3 z-10
                      rounded-full bg-black/20
                      px-3 py-1 text-xs text-white
                      backdrop-blur-md
                    "
                    dir="ltr"
                  >
                    {activeIndex + 1} / {imageCount}
                  </div>
                )}

                {/* Previous and Next Buttons */}

                {imageCount > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goToPrevious}
                      aria-label="عکس قبلی"
                      className="
                        absolute left-1 top-2/3 z-20
                        grid size-10 -translate-y-1/3
                        place-items-center rounded-full
                        bg-gray-500/50 text-white
                        backdrop-blur-md transition-colors
                        border border-black/70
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
                      onClick={goToNext}
                      aria-label="عکس بعدی"
                      className="
                        absolute right-1 top-2/3 z-20
                        grid size-10 -translate-y-1/3
                        place-items-center rounded-full
                        bg-gray-500/50 text-white
                        backdrop-blur-md transition-colors
                        border border-black/70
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

                <span className="sr-only" aria-live="polite">
                  تصویر {activeIndex + 1} از {imageCount}
                </span>
              </div>

              {/* Pagination */}

              {imageCount > 1 && (
                <div
                  className="
                    mt-4 flex shrink-0
                    items-center justify-center gap-2
                  "
                  dir="ltr"
                >
                  {galleryImages.map((image, index) => (
                    <button
                      key={`${image.src}-${index}`}
                      type="button"
                      onClick={() => goToIndex(index)}
                      aria-label={`نمایش تصویر ${index + 1}`}
                      aria-current={
                        activeIndex === index ? "true" : undefined
                      }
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

              {/* Optional Link */}

              {selectedItem.href && (
                <Link
                  href={selectedItem.href}
                  className="
                    shrink-0 self-start rounded-md w-7/12 max-w-lg
                    bg-emerald-700/80 px-5 py-2
                    text-lg font-bold text-white/90
                    transition hover:bg-emerald-400
                    active:scale-[0.99]
                    fixed bottom-2 right-1/2 translate-x-1/2
                    flex justify-center items-center
                  "
                >
                  خرید
                </Link>
              )}
            </>
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-white/60">
              تصویری برای این دسته ثبت نشده است.
            </div>
          )}
        </>
      )}
    </div>
  );

  // Fullscreen Portal

  if (isFullscreen) {
    return createPortal(
      <div
        dir="rtl"
        className="
          fixed inset-0 z-10000
          box-border flex h-dvh w-screen
          flex-col overflow-hidden
          bg-neutral-950 p-3
          pt-[max(0.75rem,env(safe-area-inset-top))]
          pb-[max(0.75rem,env(safe-area-inset-bottom))]
        "
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {galleryContent}
        </div>
      </div>,
      document.body,
    );
  }

  // Normal Mode

  return (
    <LiquidGlass
      theme="dark"
      className="
        mx-auto mt-5
        flex h-full min-h-0
        w-full max-w-80
        flex-col overflow-hidden
        px-4 py-4
      "
    >
      {galleryContent}
    </LiquidGlass>
  );
}