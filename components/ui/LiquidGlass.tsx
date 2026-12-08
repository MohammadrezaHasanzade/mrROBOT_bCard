interface LiquidGlassProps {
  children: React.ReactNode;
  className?: string;
}

export default function LiquidGlass({
  children,
  className = "",
}: LiquidGlassProps) {
  return (
    <div
      className={`
        w-full isolate overflow-hidden
        rounded-2xl
        border border-white/10
        bg-olive-100/2
        backdrop-blur-xs
        inset-ring-1 inset-ring-white/25
        shadow-[0_8px_32px_rgba(0,0,0,0.15)]
        z-30
        ${className}
      `}
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-0
          rounded-[inherit]
          bg-linear-to-br
          from-white/10
          via-white/2
          to-transparent
        "
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-x-6 top-0
          h-px
          bg-linear-to-r
          from-transparent
          via-white/50
          to-transparent
        "
      />

      <div className="relative z-20">
        {children}
      </div>
    </div>
  );
}