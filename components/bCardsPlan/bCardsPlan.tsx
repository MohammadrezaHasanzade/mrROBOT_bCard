"use client";
import {
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import Reveal from "../ui/Reveal";

interface DetailsItem {
  id: string;
  title: string;
  description?: string;
  listItems: string[];
  fkPrice?: number;
  price: number;
}

const details: DetailsItem[] = [
  {
    id: "b-card-plan-baseic",
    title: "پلن - پایه",
    description: "شامل اطلاعات کامل کسب و کار  و شغل شما عزیزان مانند:",
    listItems: [
      "نام برند و فروشگاه",
      "شماره تماس و پیامک",
      "لینک مستقیم سوشیال مدیا و شبکه های اجتماعی",
      "آدرس به همراه مسیریابی در برنامه نشان و بلد",
      "ثبت برند و نام فروشگاه در گوگل مپ، نشان و بلد",
      "قابل نصب روی موبایل (PWA)",
      "شعار و برندسازی",
      "قابل طراحی مجدد",
      "لوگو اختصاصی",
      "کارت NFC و فایل QR Code هدیه",
      "قابل اتصال به استندهای تبلیغاتی رومیزی و دیواری و جاسویچی و ...",
    ],
    fkPrice: 8_800_000,
    price: 5_900_000,
  },
  {
    id: "b-card-plan-special",
    title: "پلن - ویژه",
    description: "شامل تمام امکانات پلن - پایه به همراه :",
    listItems: [
      "تعداد صفحات متعدد",
      "کاتالوگ و البوم محصولات و خدمات با قابلیت اضافه نمودن لیست قیمت",
      "ارسال پیام تبلیغی،اطلاع رسانی و یا مناسبتی برای تمامی مشتری ها و نمایش ازنوتیفیکشن",
      "صفحه چت اختصاصی بین شما و کاربر",
      "منو انلاین (کافه و رستوران)",
      "بخش گفت و گو وکامنت برای تمام مشتریان",
      "پنل مدیریت",
      "باشگاه مشتریان",
      "پنل پیامکی به همراه پیامک منطقه ای",
      "صفحه جذب مشتری",
    ],
    price: 10_900_000,
    fkPrice: 13_900_000,
  },
  {
    id: "b-card-plan-pro",
    title: "پلن - پرو(حرفه ای)",
    description: "شامل تمام امکانات پلن - ویژه به همراه :",
    listItems: [
      "راه اندازی سامانه نوبت دهی",
      "ثبت سفارش لحظه ای(سفارش ایتم منو و اطلاع رسانی در لحظه به سوپروایزر)",
      "رزرو مکان ، خدمات و یا پیش خرید محصول با درج زمان دقیق",
      "قابل اتصال درگاه بانکی جهت خرید اینترنتی",
    ],
    price: 14_900_000,
    fkPrice: 17_900_000,
  },
];

const sections = details.map((item) => (
  <section
    key={item.id}
    className="size-full max-h-full min-h-full text-xs text-white/70 flex flex-col justify-between items-start gap-2 mx-auto"
  >
    <h2 className="self-center font-bold">{item.title}</h2>
    <p>{item.description}</p>
    <ul className="w-full flex flex-col justify-start items-start overflow-y-scroll">
      {item.listItems.map((list, index) => (
        <li key={item.id + index + 1} className="list-item list-disc">
          {list}
        </li>
      ))}
    </ul>
    <div dir="ltr" className="w-full flex justify-between px-2 items-center gap-5">
      <div className="w-full flex flex-col justify-end items-end">
      <div className="text-lg relative">
        <span>{"تومان" + " " + item.fkPrice}</span>
        <span className="absolute w-full z-10  bg-red-600/50 h-0.5 left-0 top-2/3 -translate-y-1/3"></span>
      </div>
      <span className="text-lg font-semibold text-white/85 ">
        {"تومان" + " " + item.price}
      </span>
    </div>
    <button className="border border-blue-700/60 inset-0.5 inset-ring-blue-800/70 inset-ring-1 py-2 px-3 w-full text-center bg-blue-600/70 active:scale-90 transition-all rounded-md font-bold text-white/90 text-lg">
      ثبت سفارش
    </button>
    </div>
  </section>
));

export default function BCardsPlan() {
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
    <Reveal delay={500}>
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
        {/* {secCount > 1 && (
          <div className="fixed bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center gap-2">
            {sections.map((sec, index) => (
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
        )} */}
      </div>
    </Reveal>
  );
}
