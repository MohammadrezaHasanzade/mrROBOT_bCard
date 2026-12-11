import AboutText from "@/components/aboutText/aboutText";
import ContactUs from "@/components/contactUS/contactUs";
import GoogleMapCard from "@/components/google-map-card/google-map-card";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";
import { userInfo } from "@/config/conf";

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
];
export default function About() {
  return (
    <section className="w-full mb-10">
      <SectionsScroll sectionData={sectionData} />
    </section>
  );
}
