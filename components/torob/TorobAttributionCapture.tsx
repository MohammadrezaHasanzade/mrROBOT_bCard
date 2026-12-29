"use client";

import { useEffect } from "react";

const COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const TOROB_CLID_PATTERN = /^[A-Za-z0-9._~-]{1,128}$/;

export default function TorobAttributionCapture() {
  useEffect(() => {
    const torobClid = new URLSearchParams(window.location.search).get("torob_clid");

    if (!torobClid || !TOROB_CLID_PATTERN.test(torobClid)) return;

    const attributes = [
      `torob_clid=${encodeURIComponent(torobClid)}`,
      `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
      "Path=/",
      "SameSite=Lax",
    ];

    if (window.location.protocol === "https:") {
      attributes.push("Secure");
    }

    document.cookie = attributes.join("; ");
  }, []);

  return null;
}
