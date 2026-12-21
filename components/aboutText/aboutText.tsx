"use client";
import {
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

const sections = [
  <section key="about-introduction" className="size-full cursor-grab">
    <h5 className="text-pretty flex text-justify text-sm text-white/60 mb-2">
      خلاقیت، فناوری و نوآوری؛ از ایده تا اجرا
    </h5>
    <p className="text-pretty flex text-justify text-[12px] text-white/60 mb-1.5">
      ما در مجموعه MR_ROBOT با تلفیق خلاقیت، دانش فنی و فناوری روز، راهکارهایی
      برای حضور قدرتمندتر کسب‌وکارها در دنیای دیجیتال ارائه می‌دهیم.
    </p>
    <p className="text-pretty flex text-justify text-[12px] text-white/60 mb-1.5">
      حوزه فعالیت ما طیف گسترده‌ای از خدمات دیجیتال و فناوری را شامل می‌شود؛ از
      طراحی و ساخت کارت ویزیت دیجیتال، طراحی لوگو و هویت بصری گرفته تا طراحی و
      توسعه وب‌سایت‌ها و وب‌اپلیکیشن‌های اختصاصی.
    </p>
    <p className="text-pretty flex text-justify text-[12px] text-white/60 mb-1.5">
      در کنار خدمات طراحی و توسعه نرم‌افزار، در زمینه فروش انواع موبایل، لپ‌تاپ،
      کنسول‌های بازی و لوازم جانبی آن‌ها نیز فعالیت داریم. همچنین با ارائه خدمات
      تخصصی تعمیرات سخت‌افزاری و نرم‌افزاری، تلاش می‌کنیم عملکرد و عمر مفید
      دستگاه‌های دیجیتال را بهبود ببخشیم.
    </p>
    <p className="text-pretty flex text-justify text-xs text-white/90">
      هدف ما فراتر از ارائه یک محصول یا خدمات ساده است. ما به دنبال ایجاد
      تجربه‌ای حرفه‌ای، کاربردی و قابل اعتماد برای مشتریان خود هستیم؛ جایی که
      طراحی خلاقانه، فناوری مدرن و پشتیبانی تخصصی در کنار یکدیگر قرار می‌گیرند.
    </p>
  </section>,
  <section key="about-services" className="size-full cursor-grab text-white/80 text-[13px] text-pretty ">
    <h4 className="mb-2 font-extrabold text-center ">
      خدمات ما
    </h4>
    <ul className="list-disc list-outside">
      <li>طراحی و توسعه کارت ویزیت دیجیتال (Digital Business Card)</li>
      <li>طراحی لوگو و هویت بصری برند (Logo & Brand Identity)</li>
      <li>طراحی و توسعه وب‌سایت (Web Design & Development)</li>
      <li>طراحی و برنامه‌نویسی وب‌اپلیکیشن (Web Application Development)</li>
      <li>طراحی و توسعه ربات برای شبکه های اجتماعی</li>
      <li>طراحی و توسعه ایجنت</li>
      <li>فروش انواع موبایل، لپ‌تاپ و کنسول‌های بازی</li>
      <li>فروش لوازم جانبی و تجهیزات دیجیتال</li>
      <li>تعمیرات تخصصی سخت‌افزاری و نرم‌افزاری دستگاه‌های دیجیتال</li>
      <li>نصب و راه اندازی دوربین های مداربسته و ریموت کنترل</li>
    </ul>
  </section>,
];

export default function AboutText() {
  const [activeIndex, setActiveIndex] = useState(0);

  const pointerStartX = useRef(0);
  const pointerStartY = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPress = useRef(false);
  const moved = useRef(false);
  const suppressClick = useRef(false);

  const secCount = sections.length; // props.length
  const activeSec = sections[activeIndex];

  if (secCount === 0) return null;

  const clearHoldTimer = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const goToNext = () => {
    setActiveIndex((current) => (current + 1) % secCount);
  };

  const goToPrevious = () => {
    setActiveIndex((current) => (current - 1 + secCount) % secCount);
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
    <div
      className={`relative mx-auto w-full max-w-80 `}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="اسلایدر"
    >
      <div
        className="
          relative w-full
          overflow-hidden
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
        {activeSec}
      </div>
      {/* Navigation Buttons */}
      {secCount > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goToPrevious();
            }}
            aria-label="محتوای قبلی"
            className="
                fixed left-2 bottom-3 z-20
                
                grid size-10 place-items-center
                rounded-full
                bg-black/20 text-white
                backdrop-blur-md
                border border-white/50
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
              className="size-5"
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
            aria-label="محتوای بعدی"
            className="
                fixed right-2 bottom-3  z-20
                
                grid size-10 place-items-center
                rounded-full
                bg-black/20 text-white
                backdrop-blur-md
                border border-white/50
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
              className="size-5"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </>
      )}

      {/* Screen Reader Status */}
      <span className="sr-only" aria-live="polite">
        محتوای {activeIndex + 1} از {secCount}
      </span>
      {/* Pagination */}
      {secCount > 1 && (
        <div className="fixed bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center gap-2">
          {sections.map((sec,index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToIndex(index)}
              aria-label={`نمایش بخش  ${index + 1}`}
              aria-current={activeIndex === index ? "true" : undefined}
              className={`
                h-1.5 rounded-full bg-black/50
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
    </div>
  );
}
