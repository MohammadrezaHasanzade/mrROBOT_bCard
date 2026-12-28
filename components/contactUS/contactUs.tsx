import Icon from "@/components/icon/icon";
import Logo from "@/components/icon/logo";
import CopyLinkButton from "@/components/ui/CopyLinkButton";
import LiquidGlass from "@/components/ui/LiquidGlass";
import { userInfo } from "@/config/conf";

export default function ContactUs() {
  return (
    <div className="w-full flex flex-col justify-center items-center gap-5 mt-5">
      <div className="flex flex-col justify-center items-center gap-3 w-full">
        <h1 className="text-gray-200 font-semibold" id="cantact">
          ارتباط با ما
        </h1>

        <div className="w-full h-24 flex justify-around items-center">
          <LiquidGlass
            theme="light"
            className="w-fit p-2 hover:scale-110 hover:p-3 transition-all"
          >
            <a
              href={`https://wa.me/${userInfo.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex justify-center items-center"
            >
              <Logo src="/logo/whatsapp.svg" alt="WhatsApp" width={50} />
            </a>
          </LiquidGlass>
          <LiquidGlass
            theme="light"
            className="w-fit p-2 hover:scale-110 hover:p-3 transition-all"
          >
            <a
              href={`https://t.me/${userInfo.telegram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex justify-center items-center"
            >
              <Logo src="/logo/telegram.svg" alt="Telegram" width={50} />
            </a>
          </LiquidGlass>

          <LiquidGlass
            theme="light"
            className="w-fit p-2 hover:scale-110 hover:p-3 transition-all"
          >
            <a
              href={`https://instagram.com/${userInfo.instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex justify-center items-center"
            >
              <Logo src="/logo/instagram.svg" alt="Instagram" width={50} />
            </a>
          </LiquidGlass>
        </div>
      </div>
      <div className="size-full flex flex-col justify-center items-center gap-3">
        <h2>ارتباط تلفنی با پشتیبانی</h2>
        <LiquidGlass theme="light">
          <a
            href={`tel:${userInfo.phoneNumber}`}
            className="flex justify-center items-end gap-2 hover:scale-105 transition-all"
          >
            <span className="tracking-widest shine-text text-2xl font-bold">
              {userInfo.phone}
            </span>
            <Icon src="/icons/phone.svg" className="text-white/80" />
          </a>
        </LiquidGlass>
      </div>
      <div
        id="location"
        className="flex flex-col justify-start items-center gap-3 size-full"
      >
        <h5 className="text-slate-200 font-bold">آدرس و مسیریابی</h5>

        <CopyLinkButton
          url={userInfo.map.src}
          className="text-olive-200 w-full flex justify-center items-center"
        >
          <Icon src="/icons/location.svg" />
          <p className="text-sm font-bold text-wrap text-center">
            {userInfo.address}
          </p>
        </CopyLinkButton>

        <div className="flex justify-around items-center w-full h-20 ">
          <LiquidGlass
            theme="light"
            className=" p-2 hover:scale-110 hover:p-3 transition-all"
          >
            <a
              href={userInfo.neshan_loc}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Logo
                src="/logo/Neshan-Logo.svg"
                alt="Neshan"
                width={90}
                height={90}
              />
            </a>
          </LiquidGlass>

          <LiquidGlass
            theme="light"
            className=" p-2 hover:scale-110 hover:p-3 transition-all"
          >
            <a
              href={userInfo.balad_loc}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Logo src="/logo/Balad-Logo.svg" alt="Balad" width={50} />
            </a>
          </LiquidGlass>
        </div>
      </div>
    </div>
  );
}
