"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import VpnProxyWarning from "./VpnProxyWarning";

type DetectionStatus = "unknown" | "clear" | "vpn" | "proxy";

interface DetectionResponse {
  status?: DetectionStatus;
}

export default function VpnProxyMonitor() {
  const [status, setStatus] = useState<DetectionStatus>("unknown");

  const lastCheck = useRef(0);
  const isChecking = useRef(false);

  const checkVPN = useCallback(async () => {
    if (isChecking.current) return;

    isChecking.current = true;
    lastCheck.current = Date.now();

    try {
      const response = await fetch("/api/vpn-check", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      if (!response.ok) {
        setStatus("unknown");
        return;
      }

      const data = (await response.json()) as DetectionResponse;

      const validStatuses: DetectionStatus[] = [
        "unknown",
        "clear",
        "vpn",
        "proxy",
      ];

      setStatus(
        validStatuses.includes(data.status as DetectionStatus)
          ? (data.status as DetectionStatus)
          : "unknown",
      );
    } catch {
      setStatus("unknown");
    } finally {
      isChecking.current = false;
    }
  }, []);

  useEffect(() => {
  const initialCheck = window.setTimeout(() => {
    void checkVPN();
  }, 0);

  const interval = window.setInterval(() => {
    void checkVPN();
  }, 10 * 60 * 1000);

  const handleVisibility = () => {
    if (
      document.visibilityState === "visible" &&
      Date.now() - lastCheck.current > 30 * 1000
    ) {
      void checkVPN();
    }
  };

  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    window.clearTimeout(initialCheck);
    window.clearInterval(interval);

    document.removeEventListener(
      "visibilitychange",
      handleVisibility,
    );
  };
}, [checkVPN]);

  return <VpnProxyWarning status={status} />;
}