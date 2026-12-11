"use client";

import { useEffect, useRef } from "react";

const sections = [
  {
    id: "all",
    title: "همه اعلان‌ها",
    description: "تمام اعلان‌های دریافتی شما در این بخش نمایش داده می‌شوند.",
  },
  {
    id: "unread",
    title: "اعلان‌های خوانده‌نشده",
    description: "اعلان‌هایی که هنوز مشاهده نکرده‌اید.",
  },
  {
    id: "system",
    title: "اعلان‌های سیستمی",
    description: "اطلاع‌رسانی‌ها و پیام‌های مربوط به سیستم.",
  },
  {
    id: "other",
    title: "سایر اعلان‌ها",
    description: "سایر پیام‌ها و اطلاع‌رسانی‌ها.",
  },
];

export default function NotificationsSections() {
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelLocked = useRef(false);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    let unlockTimer: ReturnType<typeof setTimeout>;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      if (wheelLocked.current || Math.abs(event.deltaY) < 10) return;

      const currentIndex = Math.round(
        container.scrollTop / (container.clientHeight * (80 / 90)),
      );

      const nextIndex = Math.max(
        0,
        Math.min(
          sections.length - 1,
          currentIndex + (event.deltaY > 0 ? 1 : -1),
        ),
      );

      if (nextIndex === currentIndex) return;

      wheelLocked.current = true;

      container.scrollTo({
        top: nextIndex * container.clientHeight * (80 / 90),
        behavior: "smooth",
      });

      unlockTimer = setTimeout(() => {
        wheelLocked.current = false;
      }, 650);
    };

    container.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      container.removeEventListener("wheel", handleWheel);
      clearTimeout(unlockTimer);
    };
  }, []);

  return (
    <main className="w-full h-[90dvh] overflow-hidden  max-w-lg mx-auto">
      <div
        ref={containerRef}
        className="
          h-full w-full
          overflow-y-auto overflow-x-hidden
          snap-y snap-mandatory
          overscroll-y-contain
          scrollbar-none
        "
      >
        {sections.map((section, index) => (
          <section
            key={section.id}
            id={section.id}
            className="
              relative
              h-[80dvh] min-h-[80dvh]
              w-full
              snap-start snap-always
              px-4 py-5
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
                backdrop-blur-2xl
              "
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">
                  {section.title}
                </h2>

                <span className="text-xs text-white/40">
                  {index + 1} / {sections.length}
                </span>
              </div>

              <p className="mt-3 text-sm text-white/50">
                {section.description}
              </p>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}