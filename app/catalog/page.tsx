import PhoneMockup from "@/components/PhoneMockup/PhoneMockup";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";
import Gallery from "@/components/gallery/gallery";
import BCardText from "@/components/bCard/bCardText";
import { galleryItems } from "@/data/gallery";

const sections: SectionProps[] = [
  {
    id: "gallery",
    title: "گالری محصولات و خدمات",
    description: (
      <PhoneMockup>
        <Gallery items={galleryItems} />
      </PhoneMockup>
    ),
  },
  {
    id: "b-card",
    title: "معرفی کارت ویزیت هوشمند ",
    description: (
      <Reveal delay={1000}>
        <BCardText />
      </Reveal>
    ),
  },

  // {
  //   id: "menuList",
  //   title: "",
  //   description: "",
  // },
];

export default function Catalog() {
  return (
    <section className="size-full">
      <Reveal delay={1000} className="size-full">
        <SectionsScroll sectionData={sections} />
      </Reveal>
    </section>
  );
}

{
  /* <Gallery images={userInfo.gallery}/> */
}
