import { userInfo } from "@/config/conf";
import DynamicText from "@/components/DynamicText/DynamicText";
import Icon from "@/components/icon/logo";
import Link from "next/link";
import CopyLinkButton from "@/components/ui/CopyLinkButton";
import LiquidGlass from "@/components/ui/LiquidGlass";
import TypingText from "@/components/ui/TypingText";
import Reveal from "@/components/ui/Reveal";

export default function Page() {
  return (
    <section className="w-full flex flex-col justify-start items-center gap-10">
      <div className="flex flex-col justify-center items-center gap-5">
        <Reveal delay={1000}>
          <TypingText
            text={userInfo.business_name}
            deletingSpeed={50}
            holdDuration={10_000}
            typingSpeed={70}
            className="font-semibold text-4xl shine-text text-center"
          />
        </Reveal>
        <Reveal delay={2000}>
          <p className=" text-xl shine-text-gold text-center">{userInfo.title_one}</p>
        </Reveal>
        <Reveal delay={3000}>
          <a
            href={`tel:${userInfo.phoneNumber}`}
            className="flex justify-center items-end gap-2 hover:scale-105 transition-all"
          >
            <span className="tracking-widest shine-text text-2xl font-bold">
              {userInfo.phone}
            </span>
            <Icon src="/icons/phone.svg" alt="Phone" height={5} width={20} />
          </a>
        </Reveal>
        <Reveal delay={4000}>
          <DynamicText data={userInfo.title_three} />
        </Reveal>
      </div>
      <Reveal delay={5000}>
        <LiquidGlass
          theme="dark"
          className=" py-2 px-4 transition-all duration-100 hover:scale-105 hover:animate-pulse"
        >
          <div className="flex justify-center items-center gap-2">
            <CopyLinkButton url={userInfo.map.src}>
              <Icon src="/icons/location.svg" className="text-olive-200" />
            </CopyLinkButton>
            <Link
              href="/about#location"
              className="text-md text-wrap text-center"
            >
              <span className="text-olive-200">{userInfo.address}</span>
            </Link>
          </div>
        </LiquidGlass>
      </Reveal>
      <Reveal delay={6000}>
        <DynamicText
          data={userInfo.title_two}
          className="text-lg shine-text-gold"
        />
      </Reveal>
    </section>
  );
}
