import GoogleMapCard from "@/components/google-map-card/google-map-card";
import Icon from "@/components/icon/icon";
import Logo from "@/components/icon/logo";
import CopyLinkButton from "@/components/ui/CopyLinkButton";
import LiquidGlass from "@/components/ui/LiquidGlass";
import SmoothWheelScroll from "@/components/ui/smooth-wheel-scroll";
import { userInfo } from "@/config/conf";

export default function About() {
  return (
    <section className="w-full mt-5 mb-10">
      <SmoothWheelScroll />
      <h2 className="text-2xl font-bold text-slate-300 text-center">
        ارتباط با ما
      </h2>
      <div className="w-full flex flex-col justify-center items-center gap-5">
        <div className="flex flex-col justify-center items-center gap-3">
          <p className="text-gray-200 font-semibold">
            ما را در شبکه های اجتماعی دنبال کنید
          </p>
          <div className="w-full flex justify-center items-center gap-8">
            <LiquidGlass
              theme="light"
              className="flex-1 p-2 hover:scale-110 hover:p-3 transition-all"
            >
              <a
                href={`https://wa.me/${userInfo.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Logo src="/logo/whatsapp.svg" alt="WhatsApp" width={50} />
              </a>
            </LiquidGlass>
            <LiquidGlass
              theme="light"
              className="flex-1 p-2 hover:scale-110 hover:p-3 transition-all"
            >
              <a
                href={`https://t.me/${userInfo.telegram}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Logo src="/logo/telegram.svg" alt="Telegram" width={50} />
              </a>
            </LiquidGlass>

            <LiquidGlass
              theme="light"
              className="flex-1 p-2 hover:scale-110 hover:p-3 transition-all"
            >
              <a
                href={`https://instagram.com/${userInfo.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Logo src="/logo/instagram.svg" alt="Instagram" width={50} />
              </a>
            </LiquidGlass>
          </div>
        </div>
        <div
          id="location"
          className="flex flex-col justify-center items-center gap-3"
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

          <div className="flex justify-center items-center gap-10 my-5">
            <LiquidGlass
              theme="light"
              className="flex-2 p-2 hover:scale-110 hover:p-3 transition-all"
            >
              <a
                href={`https://nshn.ir/?lat=${userInfo.lat}&lng=${userInfo.lng}`}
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
              className="flex-1 p-2 hover:scale-110 hover:p-3 transition-all"
            >
              <a
                href={`${userInfo.balad_loc}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Logo src="/logo/Balad-Logo.svg" alt="Balad" width={50} />
              </a>
            </LiquidGlass>
          </div>
          <GoogleMapCard {...userInfo.map} className="mx-auto max-w-3xl" />
        </div>
      </div>
    </section>
  );
}
