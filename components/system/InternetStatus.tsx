"use client";

import { ReactNode, useEffect, useState } from "react";
import Icon from "../icon/icon";

type NetworkStatus = "normal" | "weak" | "offline";

interface NetworkInformation extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformation;
}


export default function InternetStatus() {
  const [notice, setNotice] = useState<NetworkStatus | null>(null);

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    let previousStatus: NetworkStatus | null = null;

    let noticeTimer: ReturnType<typeof setTimeout> | null = null;
    let activeController: AbortController | null = null;

    const clearNoticeTimer = () => {
      if (noticeTimer) {
        clearTimeout(noticeTimer);
        noticeTimer = null;
      }
    };

    const updateStatus = (next: NetworkStatus) => {
      if (disposed) return;

      if (next === "normal") {
        if (
          previousStatus !== null &&
          previousStatus !== "normal"
        ) {
          clearNoticeTimer();

          setNotice("normal");

          noticeTimer = setTimeout(() => {
            if (!disposed) setNotice(null);
            noticeTimer = null;
          }, 5000);
        } else if (previousStatus === null) {
          setNotice(null);
        }

        previousStatus = next;
        return;
      }

      clearNoticeTimer();
      setNotice(next);
      previousStatus = next;
    };

    const checkNetwork = async () => {
      if (disposed || inFlight) return;

      if (!navigator.onLine) {
        updateStatus("offline");
        return;
      }

      inFlight = true;

      const controller = new AbortController();
      activeController = controller;

      let timedOut = false;

      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 4500);

      const startedAt = performance.now();

      try {
        const response = await fetch(
          `/api/network-check?t=${Date.now()}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const latency = performance.now() - startedAt;

        if (disposed) return;

        if (!response.ok) {
          updateStatus("weak");
          return;
        }

        const connection = (
          navigator as NavigatorWithConnection
        ).connection;

        const weakByMetrics =
          connection !== undefined &&
          (
            connection.effectiveType === "slow-2g" ||
            connection.effectiveType === "2g" ||
            (connection.downlink !== undefined &&
              connection.downlink < 0.8) ||
            (connection.rtt !== undefined &&
              connection.rtt > 1200)
          );

        const isWeak = weakByMetrics || latency > 1500;

        updateStatus(isWeak ? "weak" : "normal");
      } catch {
        if (disposed) return;

        updateStatus(timedOut || navigator.onLine ? "weak" : "offline");
      } finally {
        clearTimeout(timeout);

        if (activeController === controller) {
          activeController = null;
        }

        inFlight = false;
      }
    };

    const handleOnline = () => {
      checkNetwork();
    };

    const handleOffline = () => {
      updateStatus("offline");
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkNetwork();
      }
    };

    const connection = (
      navigator as NavigatorWithConnection
    ).connection;

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);

    connection?.addEventListener("change", checkNetwork);

    const interval = setInterval(checkNetwork, 30000);

    checkNetwork();

    return () => {
      disposed = true;

      clearInterval(interval);
      clearNoticeTimer();

      activeController?.abort();

      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility,
      );

      connection?.removeEventListener("change", checkNetwork);
    };
  }, []);

  if (!notice) return null;

  const messages: Record<NetworkStatus, string> = {
    normal:  "وضعیت اینترنت نرمال شد",
    weak: "اینترنت شما ضعیف است",
    offline:  "اینترنت شما قطع می‌باشد",
  };

  const messageIcons : Record<NetworkStatus, ReactNode>={
    normal: <Icon src="/icons/wifi.svg" />,
    weak: <Icon src="/icons/wifi_alert.svg" />,
    offline: <Icon src="/icons/wifi_off.svg"/>
  }

  const icnStyl : Record<NetworkStatus, string>={
    normal: "text-green-500 text-lg",
    weak: "text-yellow-500 text-lg",
    offline: "text-red-500 text-lg"
  }

  const styles: Record<NetworkStatus, string> = {
    normal: "border-emerald-500 bg-emerald-100/10 text-emerald-950",
    weak: "border-amber-500 bg-amber-100/10 text-amber-950",
    offline: "border-red-500 bg-red-100/10 text-red-950",
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`
        fixed top-3 left-1/2 z-10001
        w-max max-w-[calc(100vw-2rem)]
        -translate-x-1/2
        rounded-md border
        px-5 py-3 flex justify-center items-center gap-2
        text-sm font-bold
        shadow-2xl backdrop-blur-xs
        ${styles[notice]}
      `}
    >
      <p>{messages[notice]}</p>
      <span className={`${icnStyl[notice]}`}>{messageIcons[notice]}</span>
    </div>
  );
}