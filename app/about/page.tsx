import GoogleMapCard from "@/components/google-map-card/google-map-card";
import Logo from "@/components/icon/logo";
import SmoothWheelScroll from "@/components/ui/smooth-wheel-scroll";
import { userInfo } from "@/config/conf";

export default function About() {
  return (
    <section className="w-full h-screen ">
      <SmoothWheelScroll />
      <h2 className="text-2xl font-black text-white text-center">ارتباط با ما</h2>
      <div className="w-full flex flex-col justify-center items-center gap-5 text-pretty pb-10">
        <div className="flex flex-col justify-center items-center gap-3">
          <p className="text-gray-200 font-semibold">
            ما را در شبکه های اجتماعی دنبال کنید
          </p>
          <div className="flex justify-center items-center gap-5">
            <a
              href={`https://wa.me/${userInfo.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:scale-110 transition-all"
            >
              <Logo src="/logo/whatsapp.svg" alt="WhatsApp" width={60} />
            </a>
            <a
              href={`https://t.me/${userInfo.telegram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:scale-110 transition-all"
            >
              <Logo src="/logo/telegram.svg" alt="Telegram" width={60} />
            </a>
            <a
              href={`https://instagram.com/${userInfo.instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:scale-110 transition-all"
            >
              <Logo src="/logo/instagram.svg" alt="Instagram" width={60} />
            </a>
          </div>
        </div>
        <div
          id="location"
          className="flex flex-col justify-center items-center gap-3"
        >
          <h5 className="text-gray-50 font-extrabold">آدرس و مسیریابی</h5>
          <p className="text-gray-100 text-md font-bold text-wrap text-center">
            {userInfo.address}
          </p>
          <div className="flex justify-center items-center gap-10">
            <a
              href={`https://nshn.ir/?lat=${userInfo.lat}&lng=${userInfo.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:scale-110 transition-all"
            >
              <Logo
                src="/logo/Neshan-Logo.svg"
                alt="Neshan"
                width={130}
                height={100}
                className="bg-black/80 rounded-xl py-1 px-3"
              />
            </a>
            <a
              href={`${userInfo.balad_loc}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:scale-110 transition-all"
            >
              <Logo src="/logo/Balad-Logo.svg" alt="Balad" width={60} />
            </a>
          </div>
          <GoogleMapCard {...userInfo.map} className="mx-auto max-w-3xl" />
        </div>
      </div>
    </section>
  );
}
