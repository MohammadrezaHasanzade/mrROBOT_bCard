import PhoneMockup from "@/components/PhoneMockup/PhoneMockup";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";
import Gallery, { type GalleryItem } from "@/components/gallery/gallery";

const galleryItems: GalleryItem[] = [
  {
    id: "bcard",
    title: "کارت ویزیت طرح پایه",
    description: "مشاهده نمونه کارت ویزیت دیجیتال طرح پایه",
    cover: "/images/gallery/bcard1/img1.jpg",
    images: [
      {
        title: "",
        src: "/images/gallery/bcard1/img1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        title: "",
        src: "/images/gallery/bcard1/img2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        title: "",
        src: "/images/gallery/bcard1/img3.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
    ],
  },
  {
    id: "webdesign",
    title: "وب سایت",
    description: "مشاهده نمونه‌کارهای طراحی وبسایت",
    cover: "/images/gallery/website/web1.png",
    images: [
      {
        title: "",
        src: "/images/gallery/website/web1.png",
        alt: "نمونه‌کارهای طراحی وبسایت",
      },
      {
        title: "",
        src: "/images/gallery/website/web3.png",
        alt: "نمونه‌کارهای طراحی وبسایت",
      },
    ],
  },
  {
    id: "agent",
    title: "ایجنت هوش مصنوعی",
    description: "مشاهده نمونه‌کارهای ساخت ایجنت هوش مصنوعی",
    cover: "/images/gallery/agent/agent1.png",
    images: [
      {
        title: "",
        src: "/images/gallery/agent/agent1.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
      {
        title: "",
        src: "/images/gallery/agent/agent2.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
      {
        title: "",
        src: "/images/gallery/agent/agent3.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
      {
        title: "",
        src: "/images/gallery/agent/agent4.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
    ],
  },
];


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
