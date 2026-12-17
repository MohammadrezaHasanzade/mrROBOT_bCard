"use client";

import { useEffect, useRef } from "react";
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

  useEffect(() => {
    const container = containerRef.current;

    if (!container || sectionCount <= 1) return;

    let unlockTimer: ReturnType<typeof setTimeout>;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      if (wheelLocked.current || Math.abs(event.deltaY) < 10) {
        return;
      }

      const sectionHeight =
        container.firstElementChild?.getBoundingClientRect().height;

      if (!sectionHeight) return;

      const currentIndex = Math.round(container.scrollTop / sectionHeight);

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
                relative h-full w-full
                overflow-hidden
                rounded-3xl
                border border-white/10
                bg-white/3
                p-5
                backdrop-blur-lg
              "
            >
              <div className="flex items-center justify-between">
                <div
                  id={`${section.id}-title`}
                  className="text-lg font-bold text-white"
                >
                  {section.title}
                </div>

                {sectionCount > 1 && (
                  <span
                    dir="ltr"
                    className="text-xs text-white/60 bg-black py-1 px-2 rounded-2xl border border-white/20"
                  >
                    {index + 1} / {sectionCount}
                  </span>
                )}
              </div>

              <div className="mt-1 text-white/80">{section.description}</div>
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
