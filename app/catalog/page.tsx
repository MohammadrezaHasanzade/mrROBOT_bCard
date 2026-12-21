import PhoneMockup from "@/components/PhoneMockup/PhoneMockup";
import SectionsScroll, {
  SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";
import Gallery, { type GalleryItem } from "@/components/gallery/gallery";
import BCardText from "@/components/bCard/bCardText";
import BCardsPlan from "@/components/bCardsPlan/bCardsPlan";

const galleryItems: GalleryItem[] = [
  {
    id: "bcard",
    title: "کارت ویزیت طرح پایه",
    description: "مشاهده نمونه کارت ویزیت دیجیتال طرح پایه",
    cover: "/images/gallery/bcard1/img1.jpg",
    href: "/catalog",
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
    href: "/catalog",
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
    href: "/catalog",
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
  // {
  //   id: "QR-codeStand",
  //   title: "استندهای QR Code و NFC",
  //   description: "مشاهده نمونه استندها",
  //   cover: "/images/gallery/QRStand/stand1.jpg",
  //   href: "/cart",
  //   images: [
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand1.jpg",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand2.png",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand3.jpeg",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand4.jpeg",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand5.png",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand6.jpeg",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand7.webp",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //     {
  //       title: "",
  //       src: "/images/gallery/QRStand/stand8.webp",
  //       alt: "نمونه استند کیوآرکد",
  //     },
  //   ],
  // },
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
  {
    id: "b-card",
    title: "معرفی کارت ویزیت هوشمند ",
    description: (
      <Reveal delay={1000}>
        <BCardText />
      </Reveal>
    ),
  },
  {
    id: "productPriceList",
    title: "امکانات کارت ویزیت هوشمند",
    description: (
      <Reveal delay={500}>
        <BCardsPlan />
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
