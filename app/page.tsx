import { userInfo } from "@/config/conf";
import DynamicText from "@/components/DynamicText/DynamicText";
import Link from "next/link";
import TypingText from "@/components/ui/TypingText";
import Reveal from "@/components/ui/Reveal";
import { SheenPillButton } from "@/components/ui/glassyBtn";
// import AddContactButton from "@/components/ui/AddContactButton";

import Icon from "@/components/icon/icon";
import AddToContact from "@/components/profile/AddToContact";

export default function Page() {
  return (
    <section className="w-full flex flex-col justify-start items-center gap-5">
      <div className="flex flex-col justify-center items-center gap-5">
        <Reveal delay={1000}>
          <TypingText
            text={userInfo.business_name}
            deletingSpeed={50}
            holdDuration={10_000}
            typingSpeed={70}
            className={`font-semibold text-4xl text-center text-olive-50`}
          />
        </Reveal>
        <Reveal delay={1500}>
          <p className=" text-xl shine-text-gold text-center">
            {userInfo.title_one}
          </p>
        </Reveal>
        <Reveal delay={2000}>
          <a
            href={`tel:${userInfo.phoneNumber}`}
            className="flex justify-center items-end gap-2 hover:scale-105 transition-all"
          >
            <span className="tracking-widest shine-text text-2xl font-bold">
              {userInfo.phone}
            </span>
            <Icon src="/icons/phone.svg" className="text-white/80" />
          </a>
        </Reveal>
        <Reveal delay={2500}>
          <DynamicText data={userInfo.title_three} />
        </Reveal>
      </div>
      <Reveal
        delay={3000}
        className="flex flex-col justify-start items-center gap-5"
      >
        <SheenPillButton
          width={270}
          height={50}
          className="flex justify-center items-center bgshine"
        >
          <Link href="/cart" className="flex justify-center items-center">
            <span className="text-olive-200 text-sm font-bold ">
              درخواست کارت ویزیت دیجیتال
            </span>
            <span className="grid place-items-center text-olive-100">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-7"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </span>
          </Link>
        </SheenPillButton>

        <Link
          href="/catalog#b-card"
          className="flex justify-center items-center gap-1"
        >
          <Icon src="/icons/info.svg" className="text-gray-400" />
          <span className="text-gray-400 text-xs font-semibold">
            درباره کارت ویزیت هوشمند{" "}
          </span>
        </Link>
      </Reveal>
      <Reveal
        delay={3500}
        className="w-full flex justify-around items-center gap-2 max-w-md "
      >
        <Link
          href="/catalog"
          className="flex justify-center items-center gap-1"
        >
          <Icon
            src="/icons/image.svg"
            className="text-emerald-200/80 animate-pulse"
          />
          <span className="text-sm font-semibold text-emerald-200/80 animate-pulse">
            مشاهده نمونه ها
          </span>
        </Link>
        <Link href="/notifications#support">
          <span className="text-sm text-emerald-200/80">دریافت مشاوره</span>
        </Link>
      </Reveal>
      <Reveal
        delay={4000}
        className="w-full flex justify-around items-center gap-2 max-w-md my-3"
      >
        {/* <AddContactButton name="حسن زاده-مسترربات" phone="+989301968800" /> */}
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
      </Reveal>
    </section>
  );
}
