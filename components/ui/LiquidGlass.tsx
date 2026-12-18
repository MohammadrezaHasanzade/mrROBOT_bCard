interface LiquidGlassProps {
  children: React.ReactNode;
  className?: string;
  theme: "dark" | "light";
}

export default function LiquidGlass({
  children,
  className = "",
  theme = "dark",
}: LiquidGlassProps) {
  return (
    <div
      className={`
        relative isolate
        flex min-h-0 flex-col
        overflow-hidden rounded-xl
        border-2
        backdrop-blur-[3px]
        inset-ring-1
        shadow-[0_8px_32px_rgba(70,70,70,0.2)]
        z-10
        ${className}
        ${
          theme === "light"
            ? "border-white/10 bg-olive-100/2 inset-ring-white/25"
            : "border-gray-800/30 bg-gray-950/20 inset-ring-gray-100/25"
        }
      `}
    >
      {/* Background */}

      <div
        aria-hidden="true"
        className={`
          pointer-events-none absolute inset-0
          rounded-[inherit]
          bg-linear-to-br
          ${
            theme === "light"
              ? "from-white/10 via-white/2 to-transparent"
              : "from-mist-700/30 via-mist-900/20 to-transparent"
          }
        `}
      />

      {/* Top Highlight */}

      <div
        aria-hidden="true"
        className={`
          pointer-events-none absolute inset-x-6 top-0
          h-px
          bg-linear-to-r
          ${
            theme === "light"
              ? "from-transparent via-white/50 to-transparent"
              : "from-transparent via-mist-700/50 to-transparent"
          }
        `}
      />

      {/* Content */}

      <div className="relative z-20 flex min-h-0 w-full flex-1 flex-col">
        {children}
      </div>
    </div>
  );
}