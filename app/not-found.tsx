import Link from "next/link";

export default function NotFound() {
  return (
    <main
      dir="rtl"
      className="relative isolate flex min-h-[min(100svh,900px)] w-full items-center justify-center overflow-hidden  px-4 py-8 text-white sm:px-6"
    >
      <style>{`
        @keyframes nf-float {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -18px, 0);
          }
        }

        @keyframes nf-float-reverse {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(12px, 16px, 0);
          }
        }

        @keyframes nf-orbit {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes nf-appear {
          from {
            opacity: 0;
            transform: translateY(28px) scale(.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes nf-glow {
          0%, 100% {
            opacity: .35;
            transform: scale(.9);
          }
          50% {
            opacity: .8;
            transform: scale(1.1);
          }
        }

        @keyframes nf-shine {
          from {
            background-position: 200% center;
          }
          to {
            background-position: -200% center;
          }
        }

        .nf-float {
          animation: nf-float 6s ease-in-out infinite;
        }

        .nf-float-reverse {
          animation: nf-float-reverse 8s ease-in-out infinite;
        }

        .nf-appear {
          animation: nf-appear .9s cubic-bezier(.2,.8,.2,1) both;
        }

        .nf-digit-1 {
          animation-delay: .1s;
        }

        .nf-digit-2 {
          animation-delay: .25s;
        }

        .nf-digit-3 {
          animation-delay: .4s;
        }

        .nf-orbit {
          animation: nf-orbit 12s linear infinite;
        }

        .nf-glow {
          animation: nf-glow 4s ease-in-out infinite;
        }

        .nf-shine {
          background: linear-gradient(
            110deg,
            #dce5b5 0%,
            #9ca77b 30%,
            #ffffff 50%,
            #9ca77b 70%,
            #dce5b5 100%
          );
          background-size: 250% auto;
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
          animation: nf-shine 5s linear infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .nf-float,
          .nf-float-reverse,
          .nf-appear,
          .nf-orbit,
          .nf-glow,
          .nf-shine {
            animation: none !important;
          }
        }
      `}</style>

      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-40 -right-40 size-112 rounded-full bg-[#71804a]/15 blur-[120px]" />

        <div className="absolute -bottom-48 -left-40 size-125 rounded-full bg-[#a2ad6c]/10 blur-[130px]" />

        <div className="nf-float absolute top-[18%] left-[12%] size-20 rounded-full border border-white/10 bg-white/0.3 backdrop-blur-xl" />

        <div className="nf-float-reverse absolute right-[10%] bottom-[15%] size-28 rounded-full border border-[#a5b47a]/15 bg-[#a5b47a]/5 backdrop-blur-xl" />

        <div className="nf-glow absolute top-[35%] right-[15%] size-3 rounded-full bg-[#c4d28c] blur-sm" />

        <div className="nf-glow absolute bottom-[30%] left-[18%] size-2 rounded-full bg-white blur-sm" />
      </div>

      {/* Main Card */}
      <section className="nf-appear relative w-full max-h-screen max-w-2xl overflow-hidden rounded-4xl border border-white/10 bg-white/4 px-5 py-12 shadow-[0_25px_100px_rgba(0,0,0,0.4),inset_1px_1px_1px_rgba(255,255,255,0.12)] backdrop-blur-2xl sm:px-12 sm:py-14">
        {/* Card light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-px w-3/4 -translate-x-1/2 bg-linear-to-r from-transparent via-[#c6d49a]/70 to-transparent"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Brand */}
          <div dir="ltr" className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/4 px-4 py-2">
            <span className="size-2 rounded-full bg-[#b3c17d] shadow-[0_0_12px_#b3c17d] animate-pulse" />

            <span className="text-xs font-semibold tracking-[0.15em] text-white/65">
              mr_ROBOT
            </span>

            <span className="text-[10px] text-white/25">/</span>

            <span className="text-[10px] text-[#c2cf91]">
              DIGITAL EXPERIENCE
            </span>
          </div>

          {/* 404 */}
          <div
            className="relative mb-7"
            dir="ltr"
            aria-label="Error 404"
          >
            <div className="absolute inset-0 rounded-full bg-[#a9ba70]/20 blur-[65px]" />

            <div className="relative flex items-center justify-center gap-1 sm:gap-3">
              <span className="nf-appear nf-digit-1 nf-shine text-[clamp(6.5rem,25vw,11rem)] leading-[0.9] font-black tracking-[-0.08em]">
                4
              </span>

              <span className="relative nf-appear nf-digit-2 text-[clamp(6.5rem,25vw,11rem)] leading-[0.9] font-black tracking-[-0.08em]">
                <span className="nf-shine">0</span>

                <span className="nf-orbit absolute inset-[15%] rounded-full border border-dashed border-[#d5e0ab]/50" />

                <span className="absolute top-[14%] right-[13%] size-3 rounded-full bg-[#d5e0ab] shadow-[0_0_15px_#d5e0ab]" />
              </span>

              <span className="nf-appear nf-digit-3 nf-shine text-[clamp(6.5rem,25vw,11rem)] leading-[0.9] font-black tracking-[-0.08em]">
                4
              </span>
            </div>
          </div>

          {/* Message */}
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-8 bg-[#a6b579]/50" />

              <span className="text-xs font-medium tracking-wide text-[#bac88d]">
                PAGE NOT FOUND
              </span>

              <span className="h-px w-8 bg-[#a6b579]/50" />
            </div>

            <h1 className="text-xl font-bold text-white sm:text-2xl">
              به نظر می رسه مسیر رو اشتباه اومدی !
            </h1>

            <p className="mx-auto max-w-md text-sm leading-8 text-white/50 sm:text-base">
              صفحه‌ای که دنبالش هستید وجود ندارد، حذف شده یا
              آدرس آن تغییر کرده است.
              <br />
              بیایید دوباره مسیرمان را پیدا کنیم.
            </p>
          </div>

          {/* Actions */}
          <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/"
              className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full border border-[#c2d198]/30 bg-[#a7b67b]/15 px-7 text-sm font-bold text-[#e2eac8] shadow-[inset_0_1px_1px_rgba(255,255,255,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#c2d198]/60 hover:bg-[#a7b67b]/25 hover:shadow-[0_8px_30px_rgba(151,173,98,0.15)] sm:w-auto"
            >
              <span className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="relative size-5"
              >
                <path d="m3 10 9-7 9 7" />
                <path d="M5 9v11h14V9M9 20v-6h6v6" />
              </svg>

              <span className="relative">بازگشت به صفحه اصلی</span>
            </Link>

            <Link
              href="/catalog"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/4 px-7 text-sm font-medium text-white/70 transition-all duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/8 hover:text-white sm:w-auto"
            >
              مشاهده مححصولات

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="size-4"
              >
                <path d="M7 17 17 7M7 7h10v10" />
              </svg>
            </Link>
          </div>

          {/* Footer */}
          <div className="mt-10 flex items-center gap-2 text-[11px] text-white/25">
            <span className="size-1 rounded-full bg-[#a8b77c]" />
            <span>یک تجربه دیجیتال متفاوت</span>
            <span className="text-white/15">•</span>
            <span>mr_ROBOT</span>
          </div>
        </div>

        {/* Bottom decorative line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1/2 bottom-0 h-px w-1/2 translate-x-1/2 bg-linear-to-r from-transparent via-[#b8c88a]/40 to-transparent"
        />
      </section>
    </main>
  );
}