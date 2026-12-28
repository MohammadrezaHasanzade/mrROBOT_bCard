import AboutText from "@/components/aboutText/aboutText";
import ContactUs from "@/components/contactUS/contactUs";
import GoogleMapCard from "@/components/google-map-card/google-map-card";
import Icon from "@/components/icon/icon";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import LiquidGlass from "@/components/ui/LiquidGlass";
import Reveal from "@/components/ui/Reveal";
import { userInfo } from "@/config/conf";

const eNAMAD = `<a referrerpolicy='origin' target='_blank' href='https://trustseal.enamad.ir/?id=9257603&Code=4DeQGxjBE5lZGfBIiyZ9JAs8mrlCJ5Za'><img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=9257603&Code=4DeQGxjBE5lZGfBIiyZ9JAs8mrlCJ5Za' alt='' style='cursor:pointer' code='4DeQGxjBE5lZGfBIiyZ9JAs8mrlCJ5Za'></a>`;
const bitPay = `<a href="https://bitpay.ir/certificate-842612-mrrobot-bcard.vercel.app" target="_blank"><img src="https://bitpay.ir/theme/public/images/trusted-logo.svg"/></a>`;
const emalls = `<a href='https://emalls.ir/Shop/106355/' target='_blank'><img width='75' height='112' style='margin:3px;' alt='نشان اعتباری ایمالز' referrerpolicy='origin' src='https://service.emalls.ir/neshan?id=106355' /></a>`;

const sectionData: SectionProps[] = [
  {
    id: "aboutUs",
    title: "درباره آقای ربات",
    description: (
      <Reveal delay={1000}>
        <AboutText />
      </Reveal>
    ),
  },
  {
    id: "contactus",
    title: "با آقای ربات در ارتباط باشید ...",
    description: (
      <Reveal delay={1000}>
        <ContactUs />
      </Reveal>
    ),
  },
  {
    id: "call-us",
    title: "جهت تماس مستقیم با مدیریت",
    description: (
      <Reveal delay={1000}>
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
      </Reveal>
    ),
  },
  {
    id: "map",
    title: "نمایش روی نقشه",
    description: (
      <Reveal delay={1000}>
        <GoogleMapCard {...userInfo.map} className="mx-auto max-w-3xl" />
      </Reveal>
    ),
  },
  {
    id: "NAMAD",
    title: "نمادهای اعتماد تجارت الکترونیک",
    description: (
      <Reveal delay={1000}>
        <section className="size-full flex justify-center items-center gap-8 flex-wrap ">
          <div dangerouslySetInnerHTML={{ __html: eNAMAD }} />
          <div dangerouslySetInnerHTML={{ __html: bitPay }} />
          <div dangerouslySetInnerHTML={{ __html: emalls }} />
        </section>
      </Reveal>
    ),
  },
];

export default function About() {
  return (
    <footer className="w-full mb-10">
      <SectionsScroll sectionData={sectionData} />
    </footer>
  );
}
