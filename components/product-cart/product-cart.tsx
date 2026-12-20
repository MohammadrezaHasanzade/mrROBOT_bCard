"use client";

import { userInfo } from "@/config/conf";
import LiquidGlass from "../ui/LiquidGlass";
import Logo from "../icon/logo";
import Icon from "../icon/icon";
import { useRouter } from "next/navigation";

export default function ProductCart() {
    const router = useRouter();
  const message = encodeURIComponent(
    "سلام من برای کسب و کارم یک کارت ویزیت هوشمند دیجیتال میخوام.",
  );

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();

    const isIOS =
      /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const href = isIOS
      ? `sms:+989301968800&body=${message}`
      : `sms:+989301968800?body=${message}`;

    window.location.href = href;
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <LiquidGlass theme="dark" className="max-w-md p-4 mx-auto flex flex-col justify-start items-center gap-5">
      <div className="size-full text-justify font-semibold flex flex-col justify-start items-start gap-1 text-white/80">
        <button onClick={handleBack} className="text-white/30 self-end">
            <Icon src="/icons/back.svg" />
        </button>
        <h3>از اینکه مسترربات را انتخاب کردید سپاسگذاریم</h3>
        <span>دوست عزیز؛</span>
        <span>با عرض پوزش،</span>
        <p>
          به علت اختلال در سامانه های بانکی کشور و عدم تحویل درگاه بانکی ، درحال
          حاضر برای ادامه روند خرید خود از طریق گزینه های ذیل اقدام نمایید
        </p>
        <p className="self-center">با تشکر از همراهی شما</p>
        <p className="self-center">مدیریت مجموعه مستر ربات</p>
      </div>
      <div className="w-full flex justify-around gap-2 items-center text-white mt-8">
        <LiquidGlass theme="light" className="bgshine">
          <a
            href={`https://wa.me/${userInfo.whatsapp}?text=${message}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex justify-center items-center gap-2 group-hover:scale-105,bgshine transition-all p-3"
          >
            <Logo src="/logo/whatsapp.svg" alt="WhatsApp" width={50} />
          </a>
        </LiquidGlass>
        <LiquidGlass theme="light" className="bgshine">
          <a
            href={`tel:${userInfo.phoneNumber}`}
            className="flex justify-center items-center gap-2 group-hover:scale-105,bgshine transition-all p-5"
          >
            <Icon src="/icons/phone.svg" className="text-lg text-blue-600/50" />
          </a>
        </LiquidGlass>
        <LiquidGlass theme="light" className="bgshine">
          <a
            href={`sms:${userInfo.phoneNumber}`}
            onClick={handleClick}
            className="p-5 flex justify-center items-center"
          >
            <Icon src="/icons/comment.svg" className="text-lg text-amber-300/60" />
          </a>
        </LiquidGlass>
      </div>
    </LiquidGlass>
  );
}
