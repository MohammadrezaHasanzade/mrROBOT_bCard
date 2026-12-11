import LiquidGlass from "../ui/LiquidGlass";

interface GoogleMapCardProps {
  title: string;
  src: string;
  lat: number;
  lng: number;
  className?: string;
}

export default function GoogleMapCard({
  title,
  src,
  lat,
  lng,
  className = "",
}: GoogleMapCardProps) {
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <LiquidGlass theme="dark" className="p-1">
      <section
        dir="rtl"
        className={`
        relative isolate overflow-hidden
        ${className}
      `}
      >
        {/* Background Highlight */}
        <div
          aria-hidden="true"
          className="
          pointer-events-none absolute
          -top-32 -left-24
          size-60 rounded-full
          bg-emerald-500/[0.07]
          blur-[100px]
        "
        />

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 px-2 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="
              grid size-11 shrink-0 place-items-center
              rounded-2xl
              border border-emerald-400/15
              bg-emerald-400/10
              text-emerald-400
              inset-ring-1 inset-ring-white/5
            "
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="size-6"
              >
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">{title}</h2>

              <p className="mt-1 text-xs text-slate-400">
                موقعیت مکانی روی نقشه
              </p>
            </div>
          </div>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`مسیریابی به ${title} در Google Maps`}
            className="
            inline-flex shrink-0 items-center gap-2
            rounded-xl
            border border-emerald-400/20
            bg-emerald-500
            px-3 py-2.5
            text-xs font-semibold text-white
            shadow-[0_4px_20px_rgba(16,185,129,0.2)]
            transition-all duration-200
            hover:border-emerald-300/30
            hover:bg-emerald-400
            active:scale-95
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-emerald-400
          "
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-4"
            >
              <path d="M12 22s8-4 8-11a8 8 0 1 0-16 0c0 7 8 11 8 11Z" />
              <circle cx="12" cy="11" r="2.5" />
            </svg>
            مسیریابی
          </a>
        </div>

        {/* Map */}
        <div
          className="
          relative isolate overflow-hidden
          rounded-2xl
          px-5
          
        "
        >
          <iframe
            title={`نقشه ${title}`}
            src={src}
            width={800}
            height={320}
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="
            block h-52 w-full
            border-0
            rounded-xl
          "
          />
        </div>

        {/* Footer */}
        <div
          className="
          relative flex items-center justify-between gap-3
          px-2 pt-4 pb-1
        "
        >
          <div
            className="
          flex min-w-0 items-center gap-2
          text-xs text-slate-200
        "
          >
            <span
              className="
            size-2 shrink-0 rounded-full
            bg-emerald-400
            shadow-[0_0_10px_rgba(52,211,153,0.6)]
          "
            />
            مشاهده موقعیت در Google Maps
          </div>

          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="
            shrink-0 text-xs
            text-emerald-400
            transition-colors
            hover:text-emerald-300
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-emerald-400
          "
          >
            <span className="text-emerald-700">نمایش نقشه</span>
            <span aria-hidden="true" className="text-emerald-700"> ↗</span>
          </a>
        </div>
      </section>
    </LiquidGlass>
  );
}
