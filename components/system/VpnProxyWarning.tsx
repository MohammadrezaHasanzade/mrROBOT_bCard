"use client";

type VpnProxyStatus = "unknown" | "clear" | "vpn" | "proxy";

interface VpnProxyWarningProps {
  status: VpnProxyStatus;
}

export default function VpnProxyWarning({
  status,
}: VpnProxyWarningProps) {
  if (status !== "vpn" && status !== "proxy") return null;

  return (
    <div
      role="alert"
      className="
        fixed left-1/2 top-5 z-10002
        flex w-max max-w-[calc(100vw-2rem)]
        -translate-x-1/2 items-center gap-3
        rounded-2xl border border-red-500/30
        bg-red-950/90 px-5 py-3
        text-sm font-bold text-white
        shadow-2xl backdrop-blur-xl
      "
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="size-5 shrink-0 text-red-400"
      >
        <path d="M12 9v4m0 4h.01M10.3 3.8 2.5 17.3A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.7L13.7 3.8a2 2 0 0 0-3.4 0Z" />
      </svg>

      لطفا وی پی ان خود را خاموش کنید
    </div>
  );
}