"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

export interface SectionProps {
  id: string;
  title: string;
  description: ReactNode;
}

interface SectionsPropsGroup {
  sectionData: SectionProps[] | null;
}

export default function SectionsScroll({ sectionData }: SectionsPropsGroup) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelLocked = useRef(false);

  const sections = sectionData ?? [];
  const sectionCount = sections.length;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || sectionCount <= 1) return;

    const elements = Array.from(container.children);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => b.intersectionRatio - a.intersectionRatio,
          );

        if (visible.length > 0) {
          const index = Number(
            (visible[0].target as HTMLElement).dataset.index,
          );

          if (Number.isInteger(index)) {
            setActiveIndex(index);
          }
        }
      },
      {
        root: container,
        threshold: [0.25, 0.5, 0.65, 0.8],
      },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [sectionCount]);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || sectionCount <= 1) return;

    let unlockTimer: ReturnType<typeof setTimeout>;

    const handleWheel = (event: WheelEvent) => {
      const target = event.target;
      const innerScroller =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-wheel-scroll]")
          : null;

      if (innerScroller) {
        const canScroll = innerScroller.scrollHeight > innerScroller.clientHeight + 1;
        const hasRoom =
          event.deltaY > 0
            ? innerScroller.scrollTop + innerScroller.clientHeight < innerScroller.scrollHeight - 1
            : innerScroller.scrollTop > 1;

        if (canScroll && hasRoom) return;
      }

      event.preventDefault();

      if (wheelLocked.current || Math.abs(event.deltaY) < 10) {
        return;
      }

      const sectionHeight =
        container.firstElementChild?.getBoundingClientRect().height;

      if (!sectionHeight) return;

      const currentIndex = Math.round(
        container.scrollTop / sectionHeight,
      );

      const direction = event.deltaY > 0 ? 1 : -1;

      const nextIndex = Math.max(
        0,
        Math.min(sectionCount - 1, currentIndex + direction),
      );

      if (nextIndex === currentIndex) return;

      wheelLocked.current = true;

      container.scrollTo({
        top: nextIndex * sectionHeight,
        behavior: "smooth",
      });

      unlockTimer = setTimeout(() => {
        wheelLocked.current = false;
      }, 700);
    };

    container.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      container.removeEventListener("wheel", handleWheel);
      clearTimeout(unlockTimer);
    };
  }, [sectionCount]);

  if (sectionCount === 0) return null;

  return (
    <section className="mx-auto h-[70dvh] w-full max-w-lg overflow-hidden">
      <div
        ref={containerRef}
        className="
          h-full w-full
          overflow-x-hidden overflow-y-auto
          snap-y snap-mandatory
          overscroll-y-contain
          touch-pan-y
          scrollbar-none
        "
      >
        {sections.map((section, index) => (
          <section
            key={section.id}
            id={section.id}
            data-index={index}
            aria-labelledby={`${section.id}-title`}
            className="
              relative
              h-[65dvh] min-h-[60dvh]
              w-full
              snap-start snap-always
              px-4 py-2
            "
          >
            <div
              className="
                relative flex h-full min-h-0 w-full flex-col
                overflow-hidden
                rounded-3xl
                border border-white/10
                bg-white/3
                p-5
                backdrop-blur-lg
              "
            >
              <div className="flex shrink-0 items-center justify-between">
                <div
                  id={`${section.id}-title`}
                  className="text-lg font-bold text-white"
                >
                  {section.title}
                </div>

                {sectionCount > 1 && (
                  <span
                    dir="ltr"
                    className="rounded-2xl border border-white/20 bg-black px-2 py-1 text-xs text-white/60"
                  >
                    {index + 1} / {sectionCount}
                  </span>
                )}
              </div>

              <div className="mt-1 min-h-0 flex-1 overflow-hidden text-white/80">
                {activeIndex === index ? section.description : null}
              </div>
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}