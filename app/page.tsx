import { userInfo } from "@/config/conf";
import DynamicText from "@/components/DynamicText/DynamicText";
import Icon from "@/components/icon/logo";
import Link from "next/link";

export default function Page() {
  return (
    <section className="relative w-full flex flex-col justify-start items-center gap-10 overflow-hidden">
      {/* <a
        dir="ltr"
        href={"https://wa.me/989301968800"}
        target="_blank"
        rel="noopener noreferrer"
        className={`text-orange-700 absolute bottom-0 left-2 flex justify-start items-start gap-3 z-40 ${kenia.variable}`}
      >
        <span className="text-xs font-bold">by</span>
        <h1 className="font-black text-sm">mr. ROBOT</h1>
      </a> */}
      <div className="flex flex-col justify-center items-center gap-5 text-pretty">
        <p className="font-semibold text-2xl shine-text-gold">
          {userInfo.title_one}
        </p>
        <h2 className="text-4xl font-black shine-text text-wrap text-center">
          {userInfo.business_name}
        </h2>

        <p className="font-bold text-xl shine-text-gold">
          {userInfo.title_two}
        </p>
        <a
          href={`tel:${userInfo.phoneNumber}`}
          className="flex justify-center items-end gap-2 hover:scale-105 transition-all"
        >
          <span className="tracking-wider shine-text text-2xl font-black">
            {userInfo.phone}
          </span>
          <Icon src="/icons/phone.svg" alt="Phone" height={5} width={25} />
        </a>
        <DynamicText data={userInfo.title_three} />
      </div>
      <div>
        <Link href="/about#location" className="text-gray-100 text-lg font-bold text-wrap text-center">
          {userInfo.address}
        </Link>
      </div>
    </section>
  );
}
