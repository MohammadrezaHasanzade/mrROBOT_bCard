import AboutText from "@/components/aboutText/aboutText";
import ContactUs from "@/components/contactUS/contactUs";
import GoogleMapCard from "@/components/google-map-card/google-map-card";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";
import { userInfo } from "@/config/conf";

const eNAMAD = `<a referrerpolicy='origin' target='_blank' href='https://trustseal.enamad.ir/?id=9257603&Code=4DeQGxjBE5lZGfBIiyZ9JAs8mrlCJ5Za'><img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=9257603&Code=4DeQGxjBE5lZGfBIiyZ9JAs8mrlCJ5Za' alt='' style='cursor:pointer' code='4DeQGxjBE5lZGfBIiyZ9JAs8mrlCJ5Za'></a>`;
const bitPay = `<a href="https://bitpay.ir/certificate-842612-mrrobot-bcard.vercel.app" target="_blank"><img src="https://bitpay.ir/theme/public/images/trusted-logo.svg"/></a>`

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
    id: "map",
    title: "نمایش روی نقشه",
    description: (
      <Reveal delay={1000}>
        <GoogleMapCard {...userInfo.map} className="mx-auto max-w-3xl" />
      </Reveal>
    ),
  },
  {
    id: "eNAMAD",
    title: "نماد اعتماد تجارت الکترونیک",
    description: (
      <Reveal delay={1000}>
        <div dangerouslySetInnerHTML={{ __html: eNAMAD }} />
      </Reveal>
    ),
  },
  {
    id: "bitpay",
    title: "نماد اعتماد بیت پی ",
    description: (
      <Reveal delay={1000}>
        <div dangerouslySetInnerHTML={{__html: bitPay}}></div>
      </Reveal>
    )
  }
];


export default function About() {
  return (
    <section className="w-full mb-10">
      <SectionsScroll sectionData={sectionData} />
    </section>
  );
}
