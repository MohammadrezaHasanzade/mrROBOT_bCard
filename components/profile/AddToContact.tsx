"use client";

import { useState } from "react";
import { RgbSheenPillButton } from "../ui/rgbGlassBtn";

interface ContactInfo {
  name: string;
  phone: string;
  email?: string;
  website?: string;
  company?: string;
  jobTitle?: string;
  address?: string;
}

interface AddToContactProps {
  contact: ContactInfo;
  className?: string;
}

function escapeVCard(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\n|\r/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function createVCard(contact: ContactInfo) {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:;${escapeVCard(contact.name)};;;`,
    `FN:${escapeVCard(contact.name)}`,
    `TEL;TYPE=CELL,VOICE:${escapeVCard(contact.phone)}`,
  ];

  if (contact.email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(contact.email)}`);
  }

  if (contact.website) {
    lines.push(`URL:${escapeVCard(contact.website)}`);
  }

  if (contact.company) {
    lines.push(`ORG:${escapeVCard(contact.company)}`);
  }

  if (contact.jobTitle) {
    lines.push(`TITLE:${escapeVCard(contact.jobTitle)}`);
  }

  if (contact.address) {
    lines.push(`ADR;TYPE=WORK:;;${escapeVCard(contact.address)};;;;`);
  }

  lines.push("END:VCARD");

  return lines.join("\r\n");
}

function downloadVCard(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = file.name;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AddToContact({
  contact,
  className = "",
}: AddToContactProps) {
  const [status, setStatus] = useState("");

  async function handleAddContact() {
    const vcard = createVCard(contact);

    const safeName = contact.name
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
      .replace(/\s+/g, "-") || "contact";

    const file = new File([vcard], `${safeName}.vcf`, {
      type: "text/vcard",
    });

    try {
      if (
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: "ذخیره مخاطب",
          });

          setStatus("فایل مخاطب به اشتراک گذاشته شد.");
          return;
        } catch (error) {
          if (
            error instanceof DOMException &&
            error.name === "AbortError"
          ) {
            setStatus("عملیات لغو شد.");
            return;
          }
        }
      }

      downloadVCard(file);
      setStatus("فایل مخاطب دانلود شد؛ آن را باز کنید.");
    } catch {
      setStatus("ساخت فایل مخاطب با خطا مواجه شد.");
    }
  }

  return (
    <div className="w-8/12 flex flex-col items-center justify-center gap-2">
      <RgbSheenPillButton className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-green-100/80 active:scale-95 bgshineSlow ${className}`} onClick={handleAddContact}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="size-5"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M19 8v6m-3-3h6" />
        </svg>
        <span>ذخیره مخاطب</span>
      </RgbSheenPillButton>

      {status && (
        <p role="status" className="text-xs text-white/60">
          {status}
        </p>
      )}
    </div>
  );
}