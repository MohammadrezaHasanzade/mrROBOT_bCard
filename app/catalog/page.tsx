import Gallery from "@/components/gallery/gallery";
import PhoneMockup from "@/components/PhoneMockup/PhoneMockup";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";
import { userInfo } from "@/config/conf";

const sections: SectionProps[] = [
  {
    id: "gallery",
    title: "گالری محصولات و خدمات",
    description: (
      <PhoneMockup>
        <Gallery images={userInfo.gallery} />
      </PhoneMockup>
    ),
  },
  // {
  //   id: "productPriceList",
  //   title: "",
  //   description: "",
  // },
  // {
  //   id: "menuList",
  //   title: "",
  //   description: "",
  // },
];

export default function Catalog() {
  return (
    <section className="size-full">
      <Reveal delay={1000}>
        <SectionsScroll sectionData={sections} />
      </Reveal>
    </section>
  );
}

{
  /* <Gallery images={userInfo.gallery}/> */
}
