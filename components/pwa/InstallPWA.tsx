"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import InstallPopup from "./InstallPopup";
import IOSInstallPopup from "./IOSInstallPopup";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

type DevicePlatform = "ios" | "android" | null;

/* -------------------------------------------------------------------------- */
/*                            Platform Detection                              */
/* -------------------------------------------------------------------------- */

function detectPlatform(): DevicePlatform {
  const userAgent = navigator.userAgent;
  const platform = navigator.platform;
  const touchPoints = navigator.maxTouchPoints;

  const isIOS =
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (/Macintosh|MacIntel/i.test(userAgent + platform) &&
      touchPoints > 1);

  if (isIOS) return "ios";

  if (/Android/i.test(userAgent)) return "android";

  return null;
}

function subscribeToPlatform(callback: () => void) {
  window.addEventListener("pageshow", callback);
  window.addEventListener("focus", callback);
  window.addEventListener("resize", callback);

  queueMicrotask(callback);

  return () => {
    window.removeEventListener("pageshow", callback);
    window.removeEventListener("focus", callback);
    window.removeEventListener("resize", callback);
  };
}

function getPlatformSnapshot(): DevicePlatform {
  return detectPlatform();
}

function getServerPlatformSnapshot(): DevicePlatform {
  return null;
}

/* -------------------------------------------------------------------------- */
/*                              Installed State                               */
/* -------------------------------------------------------------------------- */

const installedSubscribers = new Set<() => void>();

let installedByPrompt = false;

function markPwaInstalled() {
  if (installedByPrompt) return;

  installedByPrompt = true;

  installedSubscribers.forEach((callback) => callback());
}

function getInstalledSnapshot(): boolean {
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches;

  const isIOSStandalone =
    (navigator as Navigator & { standalone?: boolean })
      .standalone === true;

  return installedByPrompt || isStandalone || isIOSStandalone;
}

function getServerInstalledSnapshot() {
  return false;
}

function subscribeToInstalledState(callback: () => void) {
  installedSubscribers.add(callback);

  const mediaQuery = window.matchMedia("(display-mode: standalone)");

  const handleAppInstalled = () => {
    markPwaInstalled();
  };

  mediaQuery.addEventListener("change", callback);

  window.addEventListener("pageshow", callback);
  window.addEventListener("focus", callback);
  window.addEventListener("appinstalled", handleAppInstalled);

  queueMicrotask(callback);

  return () => {
    installedSubscribers.delete(callback);

    mediaQuery.removeEventListener("change", callback);

    window.removeEventListener("pageshow", callback);
    window.removeEventListener("focus", callback);
    window.removeEventListener("appinstalled", handleAppInstalled);
  };
}

/* -------------------------------------------------------------------------- */
/*                              Install PWA                                   */
/* -------------------------------------------------------------------------- */

export default function InstallPWA() {
  const platform = useSyncExternalStore(
    subscribeToPlatform,
    getPlatformSnapshot,
    getServerPlatformSnapshot,
  );

  const isInstalled = useSyncExternalStore(
    subscribeToInstalledState,
    getInstalledSnapshot,
    getServerInstalledSnapshot,
  );

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [isIOSPopupDismissed, setIsIOSPopupDismissed] =
    useState(false);

  /* Android Install Event */

  useEffect(() => {
    if (platform !== "android" || isInstalled) return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();

      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstall,
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstall,
      );
    };
  }, [platform, isInstalled]);

  /* Install Handler */

  const handleInstall = async () => {
    if (!deferredPrompt || isInstalled) return;

    try {
      await deferredPrompt.prompt();

      const result = await deferredPrompt.userChoice;

      if (result.outcome === "accepted") {
        markPwaInstalled();
      }
    } catch (error) {
      console.error("[PWA_INSTALL]", error);
    } finally {
      setDeferredPrompt(null);
    }
  };

  /* iOS */

  if (platform === "ios") {
    return (
      <IOSInstallPopup
        isOpen={!isInstalled && !isIOSPopupDismissed}
        onClose={() => setIsIOSPopupDismissed(true)}
      />
    );
  }

  /* Other Installed Platforms */

  if (isInstalled) return null;

  /* Android */

  if (platform === "android") {
    return (
      <InstallPopup
        isOpen={!!deferredPrompt}
        onClose={() => setDeferredPrompt(null)}
        onInstall={handleInstall}
      />
    );
  }

  return null;
}