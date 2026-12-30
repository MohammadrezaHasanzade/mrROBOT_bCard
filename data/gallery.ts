import { GalleryItem } from "@/components/gallery/gallery";

export const galleryItems: GalleryItem[] = [
  {
    id: "bcard-base",
    title: "کارت ویزیت هوشمند طرح پایه",
    description: " نمونه کارت ویزیت دیجیتال - نسخه پایه",
    cover: "/images/gallery/bcard1/bcard-base/base-4.jpg",
    href: "/catalog/bcard-base",
    images: [
      {
        src: "/images/gallery/bcard1/bcard-base/base-1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-base/base-2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-base/base-3.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-base/base-4.jpg",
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
      "هاست و دامنه رایگان",
      " 7 روز مهلت تست "
    ],
    fkPrice: 8_800_000,
    price: 5_900_000,
    isActive: true
  },
  {
    id: "bcard-special",
    title: "کارت ویزیت هوشمند - نسخه ویژه",
    caption: "شامل تمام امکانات نسخه - پایه به همراه :",
    description: " نمونه کارت ویزیت دیجیتال -نسخه ویژه",
    cover: "/images/gallery/bcard1/bcard-spesial/img2.jpg",
    href: "/catalog/bcard-special",
    images: [
      {
        src: "/images/gallery/bcard1/bcard-spesial/img1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-spesial/img2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-spesial/img3.jpg",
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
      " 7 روز مهلت تست "
    ],
    price: 10_900_000,
    fkPrice: 13_900_000,
    isActive: true
  },
  {
    id: "bcard-pro",
    title: "کارت ویزیت هوشمند نسخه - پرو(حرفه ای)",
    description: "شامل تمام امکانات نسخه - ویژه به همراه :",
    caption: " نمونه کارت ویزیت هوشمند - نسخه پرو",
    cover: "/images/gallery/bcard1/bcard-pro/pro-1.jpg",
    href: "/catalog/bcard-pro",
    images: [
      {
        src: "/images/gallery/bcard1/bcard-pro/pro-1.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-pro/pro-2.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-pro/pro-4.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-pro/pro-5.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-pro/pro-6.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
      {
        src: "/images/gallery/bcard1/bcard-pro/pro-7.jpg",
        alt: "کارت ویزیت طرح پایه",
      },
    ],
    listItems: [
      "راه اندازی سامانه نوبت دهی",
      "ثبت سفارش لحظه ای(سفارش ایتم منو و اطلاع رسانی در لحظه به سوپروایزر)",
      "رزرو مکان ، خدمات و یا پیش خرید محصول با درج زمان دقیق",
      "قابل اتصال درگاه بانکی جهت خرید اینترنتی",
      " 7 روز مهلت تست "
    ],
    price: 14_900_000,
    fkPrice: 17_900_000,
    isActive: true
  },
  {
    id: "logo-design",
    title: "طراحی اختصاصی لوگو تجاری",
    description: "نمونه کارهای طراحی اختصاصی لوگو",
    cover: "/images/gallery/logo/logoTemp8.png",
    href: "/catalog/logo-design",
    images: [
      {
        src: "/images/gallery/logo/logoTemp1.png",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp2.png",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp3.png",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp4.png",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp5.png",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp6.svg",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp7.svg",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp8.png",
        alt: "نمونه طراحی لوگو",
      },
      {
        src: "/images/gallery/logo/logoTemp9.png",
        alt: "نمونه طراحی لوگو",
      },
    ],
    caption: "طراحی اختصاصی لوگو متناسب با شغل و فعالیت شما",
    listItems: [
      "با کمترین هزینه ممکن بهترین لوگو را برای تجارت خود بسازید",
      "طراحی اختصاصی",
      "مطابق سلیقه شما",
      "امکان استفاده در هر سایز و اندازه",
      "استایل های متنوع",
      " 7 روز مهلت تست ",
    ],
    fkPrice: 5_900_000,
    price: 2_900_000,
    isActive: true
  },
  {
    id: "ecommerce-website",
    title: "طراحی و ساخت وبسایت",
    description: " نمونه‌کارهای طراحی سایت",
    cover: "/images/gallery/website/web1.png",
    href: "/catalog/ecommerce-website",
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
    caption: "طراحی انواع وبسایت و وب اپلیکیشن ها:",
    listItems: [
      "کدنویسی انواع وبسایت فروشگاهی",
      "کدنویسی و طراحی انواع وبسایت های خدماتی و شرکتی و ...",
      "کدنویسی و طراحی انواع وب اپلیکیشن (PWA قابل نصب روی اندروید و ایفون)",
      "بهینه سازی سرعت ، سئو و جئو",
      "ارتقا امنیت",
      " 7 روز مهلت تست "
    ],
    warning: "مبلغ پرداختی از طریق درگاه های پرداخت بعنوان بیعانه می باشد",
    fkPrice: 49_900_000,
    price: 44_900_000,
    isActive: true
  },
  {
    id: "lead-agent",
    title: "ایجنت هوش مصنوعی",
    description: " نمونه‌کارهای ساخت ایجنت هوش مصنوعی",
    cover: "/images/gallery/agent/agent1.png",
    href: "/catalog/lead-agent",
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
    caption: "کدنویسی و معماری انواع ایجنت هوش مصنوعی :",
    listItems: [
      "مدیریتی",
      "کنترل کننده سوشیال مدیا",
      "بازاریاب و مشتری یاب",
      "و انواع اتوماسیون سازی فعالیت های شما",
      " 7 روز مهلت تست ",
      "",
      "",
      "",
      "",
      "",
    ],
    fkPrice: 19_800_000,
    price: 15_900_000,
    isActive: true
  },
  {
    id: "wall-stand",
    title: "استندهای QR Code و NFC",
    description: " نمونه استندها",
    cover: "/images/gallery/QRStand/stand1.jpg",
    href: "/catalog/wall-stand",
    images: [
      {
        src: "/images/gallery/QRStand/stand1.jpg",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand2.png",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand3.jpeg",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand4.jpeg",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand5.png",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand6.jpeg",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand7.webp",
        alt: "نمونه استند کیوآرکد",
      },
      {
        src: "/images/gallery/QRStand/stand8.webp",
        alt: "نمونه استند کیوآرکد",
      },
    ],
    caption: "ساخت انواع استندهای هوشمند دارای NFC و QR code",
    listItems: [
      "دارای QR code جهت اسکن و انتقال مشتری به صفحه شما",
      "دارای NFC که زمان نزدیک شدن گوشی مشتریان بدون انجام کار خاصی به برنامه شما منتقل می گردد",
      "استندهای با کیفیت دیواری",
      "استندهای جذاب رومیزی بزرگ",
      "استندهای رومیزی کوچک جهت منو آنلاین",
      " 7 روز مهلت تست ",
    ],
    fkPrice: 5_900_000,
    price: 3_900_000,
    isActive: true
  },
  {
    id: "nfc-keytag",
    title: "تگ جاسویچی nfc",
    description: "تگ جاسویچی nfc برای ذخیره اطلاعات و انتقال سریع آن",
    cover: "/images/gallery/QRStand/stand3.jpeg",
    href: "/catalog/nfc-keytag",
    images: [
      {
        src: "/images/gallery/QRStand/stand3.jpeg",
        alt: "جاسویچی nfc",
      },
    ],
    caption: "تگ جاسویچی nfc برای ذخیره اطلاعات و انتقال سریع آن",
    listItems: [
      "قابلیت رایت و ذخیره اطلاعات ",
      "قابل پاکسازی اطلاعات قبلی و رایت اطلاعات جدید",
      "مقاوم در برابر آب",
      "قابل رمزنگاری",
      " 7 روز مهلت تست ",
      "",
      "",
      "",
    ],
    fkPrice: 320_000,
    price: 90_000,
    isActive: false
  },
];
