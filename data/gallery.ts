import { GalleryItem } from "@/components/gallery/gallery";

export const galleryItems: GalleryItem[] = [
  {
    id: "bcard-basic-plan",
    title: "کارت ویزیت هوشمند طرح پایه",
    description: " نمونه کارت ویزیت دیجیتال - نسخه پایه",
    cover: "/images/gallery/bcard1/img1.jpg",
    href: "/catalog/bcard-basic-plan",
    images: [
      {
        src: "/images/gallery/bcard1/img1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/img2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/img3.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
    ],
    caption: "شامل اطلاعات کامل کسب و کار  و شغل شما عزیزان مانند:",
    listItems: [
      "نام برند و فروشگاه",
      "شماره تماس و پیامک",
      "لینک مستقیم سوشیال مدیا و شبکه های اجتماعی",
      "آدرس به همراه مسیریابی در برنامه نشان و بلد",
      "ثبت برند و نام فروشگاه در گوگل مپ، نشان و بلد",
      "قابل نصب روی موبایل (PWA)",
      "شعار و برندسازی",
      "قابل طراحی مجدد",
      "لوگو اختصاصی",
      "کارت NFC و فایل QR Code هدیه",
      "قابل اتصال به استندهای تبلیغاتی رومیزی و دیواری و جاسویچی و ...",
      "هاست و دامنه رایگان"
    ],
    fkPrice: 8_800_000,
    price: 5_900_000,
  },
  {
    id: "bcard-plan-special",
    title: "کارت ویزیت هوشمند - نسخه ویژه",
    caption: "شامل تمام امکانات نسخه - پایه به همراه :",
    description: " نمونه کارت ویزیت دیجیتال -نسخه ویژه",
    cover: "/images/gallery/bcard1/img1.jpg",
    href: "/catalog/bcard-plan-special",
    images: [
      {
        src: "/images/gallery/bcard1/img1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/img2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/img3.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
    ],
    listItems: [
      "تعداد صفحات متعدد",
      "کاتالوگ و البوم محصولات و خدمات با قابلیت اضافه نمودن لیست قیمت",
      "ارسال پیام تبلیغی،اطلاع رسانی و یا مناسبتی برای تمامی مشتری ها و نمایش ازنوتیفیکشن",
      "صفحه چت اختصاصی بین شما و کاربر",
      "منو انلاین (کافه و رستوران) بهمراه صفحه مختص مشتریان",
      "بخش گفت و گو وکامنت برای تمام مشتریان",
      "پنل مدیریت",
      "باشگاه مشتریان",
      "پنل پیامکی به همراه پیامک منطقه ای",
      "صفحه جذب مشتری",
    ],
    price: 10_900_000,
    fkPrice: 13_900_000,
  },
  {
    id: "bcard-plan-pro",
    title: "پلن - پرو(حرفه ای)",
    description: "شامل تمام امکانات نسخه - ویژه به همراه :",
    caption: " نمونه کارت ویزیت هوشمند - نسخه پرو",
    cover: "/images/gallery/bcard1/img1.jpg",
    href: "/catalog/bcard-plan-pro",
    images: [
      {
        src: "/images/gallery/bcard1/img1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/img2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/img3.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
    ],
    listItems: [
      "راه اندازی سامانه نوبت دهی",
      "ثبت سفارش لحظه ای(سفارش ایتم منو و اطلاع رسانی در لحظه به سوپروایزر)",
      "رزرو مکان ، خدمات و یا پیش خرید محصول با درج زمان دقیق",
      "قابل اتصال درگاه بانکی جهت خرید اینترنتی",
    ],
    price: 14_900_000,
    fkPrice: 17_900_000,
  },
  {
    id: "webdesign",
    title: "وب سایت",
    description: "مشاهده نمونه‌کارهای طراحی وبسایت",
    cover: "/images/gallery/website/web1.png",
    href: "/catalog/webdesign",
    images: [
      {
        src: "/images/gallery/website/web1.png",
        alt: "نمونه‌کارهای طراحی وبسایت",
      },
      {
        src: "/images/gallery/website/web3.png",
        alt: "نمونه‌کارهای طراحی وبسایت",
      },
    ],
    caption: "شامل اطلاعات کامل کسب و کار  و شغل شما عزیزان مانند:",
    listItems: [
      "","","","","",
    ],
    fkPrice: 28_800_000,
    price: 20_900_000,
  },
  {
    id: "customer-agent",
    title: "ایجنت هوش مصنوعی",
    description: "مشاهده نمونه‌کارهای ساخت ایجنت هوش مصنوعی",
    cover: "/images/gallery/agent/agent1.png",
    href: "/catalog/customer-agent",
    images: [
      {
        src: "/images/gallery/agent/agent1.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
      {
        src: "/images/gallery/agent/agent2.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
      {
        src: "/images/gallery/agent/agent3.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
      {
        src: "/images/gallery/agent/agent4.png",
        alt: "نمونه‌کارهای ساخت ایجنت",
      },
    ],
    caption: "",
    listItems: ["", "", "", "", "", "", "", "", "", ""],
    fkPrice: 14_800_000,
    price: 10_900_000,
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
