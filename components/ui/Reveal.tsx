"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  once?: boolean;
}

export default function Reveal({
  children,
  delay = 0,
  className = "",
  once = true,
}: RevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);

          if (once) {
            observer.unobserve(element);
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [once]);

  return (
    <div
      ref={elementRef}
      className={`
        transition-[opacity,transform]
        duration-700 ease-out
        motion-reduce:transition-none
        ${
          isVisible
            ? "translate-y-0 opacity-100"
            : "translate-y-6 opacity-0"
        }
        motion-reduce:translate-y-0
        motion-reduce:opacity-100
        ${className}
      `}
      style={{
        transitionDelay: isVisible ? `${delay}ms` : "0ms",
      }}
    >
      {children}
    </div>
  );
}


// import Reveal from "@/components/ui/Reveal";

// const items = [
//   { id: 1, title: "طراحی وب‌سایت" },
//   { id: 2, title: "توسعه وب‌اپلیکیشن" },
//   { id: 3, title: "کارت ویزیت دیجیتال" },
//   { id: 4, title: "طراحی لوگو" },
// ];


// export default function Services() {
//   return (
//     <div className="grid grid-cols-2 gap-4">
//       {items.map((item, index) => (
//         <Reveal key={item.id} delay={index * 100}>
//           <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
//             {item.title}
//           </div>
//         </Reveal>
//       ))}
//     </div>
//   );
// }
// delay={Math.min(index * 80, 400)}