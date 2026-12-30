import { userInfo } from "@/config/conf";
import DynamicText from "@/components/DynamicText/DynamicText";
import Link from "next/link";
import TypingText from "@/components/ui/TypingText";
import Reveal from "@/components/ui/Reveal";

import Icon from "@/components/icon/icon";
import AddToContact from "@/components/profile/AddToContact";
import ProductLinkRotator from "@/components/ui/ProductLinkRotator";

const productLink = [
  {
    id: "bcard-link",
    href: "/catalog",
    title: "درخواست کارت ویزیت دیجیتال",
  },
  {
    id: "lead-agent-link",
    href: "/catalog/lead-agent",
    title: "درخواست ایجنت جذب مشتری",
  },
  {
    id: "website-link",
    href: "/catalog/ecommerce-website",
    title: "درخواست وبسایت فروشگاهی یا ...",
  },
  {
    id: "qr-code-stand",
    href: "/catalog/wall-stand",
    title: "درخواست ساخت استند رومیزی یا دیواری",
  },
];

export default function Page() {
  return (
    <Reveal delay={1500}>
      <section className="w-full flex flex-col justify-start items-center gap-5">
        <div className="flex flex-col justify-center items-center gap-5">
          <TypingText
            text={userInfo.business_name}
            deletingSpeed={50}
            holdDuration={10_000}
            typingSpeed={70}
            className={`font-semibold text-4xl text-center text-olive-50`}
          />

          <h2 className=" text-xl shine-text-gold text-center">
            {userInfo.title_one}
          </h2>

          <a
            href={`tel:${userInfo.phoneNumber}`}
            className="flex justify-center items-end gap-2 hover:scale-105 transition-all"
          >
            <span className="tracking-widest shine-text text-2xl font-bold">
              {userInfo.phone}
            </span>
            <Icon src="/icons/phone.svg" className="text-white/80" />
          </a>

          <DynamicText data={userInfo.title_three} />
        </div>

        <h1>
          <ProductLinkRotator items={productLink} width={280} height={50} />
        </h1>

        <Link
          href="/catalog#b-card"
          className="flex justify-center items-center gap-1"
        >
          <Icon src="/icons/info.svg" className="text-gray-400" />
          <span className="text-gray-400 text-xs font-semibold">
            اطلاعات بیشتر کارت ویزیت هوشمند{" "}
          </span>
        </Link>

        <div className="size-full flex justify-around items-center gap-5 max-w-md">
          <Link
            href="/catalog"
            className="flex justify-center items-center gap-1"
          >
            <Icon
              src="/icons/image.svg"
              className="text-emerald-200/80 animate-pulse"
            />
            <h4 className="text-sm font-semibold text-emerald-200/80 animate-pulse">
              مشاهده نمونه ها
            </h4>
          </Link>
          <Link href="/notifications#support">
            <h4 className="text-sm text-emerald-200/80">دریافت مشاوره</h4>
          </Link>
        </div>

        <AddToContact
          contact={{
            name: "mr_ROBOT||مسترربات",
            phone: "+989301968800",
            email: "muhammadreza.hasanzade@gmail.com",
            website: "https://mrrobot-bcard.vercel.app",
            company: "mr_ROBOT",
            jobTitle: "Web Developer|برنامه نویس",
            address: "Karaj, Iran",
          }}
        />
      </section>
    </Reveal>
  );
}
