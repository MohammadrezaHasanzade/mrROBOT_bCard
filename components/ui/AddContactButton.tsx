"use client";

import { useState } from "react";
import { RgbSheenPillButton } from "./rgbGlassBtn";
import Icon from "../icon/icon";

//! auto add to contact for android
//! didnt work
interface AddContactButtonProps {
  name: string;
  phone: string;
  className?: string;
}

function normalizePhone(phone: string) {
  return phone
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[^\d+*#;,]/g, "");
}

export default function AddContactButton({
  name,
  phone,
}: AddContactButtonProps) {
  const [message, setMessage] = useState("");

  const handleAddContact = () => {
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);

    if (!cleanName || !cleanPhone) {
      setMessage("نام و شماره تلفن معتبر نیست.");
      return;
    }

    const isAndroid = /Android/i.test(navigator.userAgent);

    if (isAndroid) {
      const intentUrl = [
        "intent:#Intent",
        "action=android.intent.action.INSERT",
        "type=vnd.android.cursor.dir/contact",
        `S.name=${encodeURIComponent(cleanName)}`,
        `S.phone=${encodeURIComponent(cleanPhone)}`,
        "end",
      ].join(";");

      window.location.href = intentUrl;
      return;
    }

    setMessage("ذخیره مستقیم مخاطب در این مرورگر پشتیبانی نمی‌شود.");
  };

  return (
    <div className="w-full flex flex-col justify-center items-center gap-2">
      <RgbSheenPillButton
        type="button"
        onClick={handleAddContact}
        className={`
          flex items-center justify-center gap-5
          rounded-xl 
          px-5 py-3
          transition bgshineSlow
        `}
      >
        <Icon
          src="/icons/person_add.svg"
          className="text-green-100/70 flex justify-center items-center"
        />
        <span className=" text-green-100/70 text-sm font-bold flex justify-center items-center">
          فراموشم نکن
        </span>
      </RgbSheenPillButton>

      {message && (
        <p role="status" className="w-full text-center text-xs text-amber-500">
          {message}
        </p>
      )}
    </div>
  );
}
