import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { galleryItems } from "@/data/gallery";
import DepthCarousel from "@/components/depth-carousel/depthCarousel";
import { SheenPillDiv } from "@/components/ui/liquidGlassC";
import { RgbSheenPillButton } from "@/components/ui/rgbGlassBtn";
import CheckoutButton from "@/components/payment/CheckoutButton";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export function generateStaticParams() {
  return galleryItems.map((item) => ({
    id: item.id,
  }));
}

export default function CatalogDetailPage({ params }: Props) {
  return (
    <main
      dir="rtl"
      className="min-h-full w-full overflow-y-auto px-4 py-8 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <Suspense fallback={<CatalogDetailFallback />}>
          <ProductDetails params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function ProductDetails({ params }: Props) {
  const { id } = await params;

  const product = galleryItems.find((item) => item.id === id);

  if (!product) {
    notFound();
  }

  return (
    <section className="w-full flex flex-col justify-start items-center gap-5">
      {/* Header */}
      <div className="flex flex-col items-center justify-center gap-5">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {product.title}
          </h1>

          <p className="mt-3 text-sm leading-7 text-white/60 sm:text-base">
            {product.description}
          </p>
        </div>
        <div className="flex items-center justify-center gap-5">
          <RgbSheenPillButton height={40} width={180} className="text-green-100/80 mx-auto hover:text-green-50 bgshineSlow">
            <CheckoutButton productId={product.id}>
              <span className="font-semibold"> همین حالا سفارش بده</span>
            </CheckoutButton>
          </RgbSheenPillButton>
          <SheenPillDiv
            height={43}
            width={43}
            className="flex justify-center items-center w-full"
          >
            <Link
              href={"/catalog"}
              className="inline-flex items-center justify-center gap-2 text-sm text-olive-300 transition hover:text-olive-100"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-7"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Link>
          </SheenPillDiv>
        </div>
      </div>

      {/* Gallery */}
      <SheenPillDiv height={450} width={320}>
        <div className="size-full flex flex-col justify-center items-center gap-5 py-3">
          <h2 className="text-lg font-bold text-white">
            تصاویر و جزئیات نمونه‌کار
          </h2>
          <DepthCarousel
            items={product.images}
            cardWidth={300}
            cardHeight={400}
            className=""
          />
        </div>
      </SheenPillDiv>

      {/* caption */}
      <div className="mx-auto">
        <SheenPillDiv height={450} width={320}>
          <div className="size-full flex flex-col justify-start items-start gap-5 py-5">
            <p>{product.caption}</p>
            <ul>
              {product.listItems?.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </SheenPillDiv>
      </div>
      {/* Footer */}
      <div>
        <SheenPillDiv height={200} width={320}>
          <div className="w-full flex flex-col justify-center items-center gap-2">
            <div className="w-full flex flex-col justify-center items-center gap-3">
              <div className="w-full flex justify-center items-center gap-3">
                <span className="text-olive-100/80">قیمت</span>
                <div className="relative flex justify-center items-center gap-2">
                  <span className="w-full h-1 bg-red-600/60 absolute left-0 top-3/5 -translate-y-2/5 z-30"></span>
                  <span className="text-olive-100/70">{product.fkPrice}</span>
                </div>
              </div>
              <div className="flex flex-col justify-center items-center gap-3">
                <span className="text-lg font-semibold text-olive-50 shine-text">
                  قیمت با تخفیف ویژه
                </span>
                <span className="text-lg font-semibold text-olive-50 shine-text">
                  {product.price}
                </span>
              </div>
            </div>
            <div>
              <RgbSheenPillButton
                width={160}
                height={40}
                className="text-green-100/80 mx-auto hover:text-green-50 bgshineSlow"
              >
                <CheckoutButton productId={product.id}>
                  <span className="font-semibold text-base shine-text">
                    ثبت سفارش
                  </span>
                </CheckoutButton>
              </RgbSheenPillButton>
            </div>
          </div>
        </SheenPillDiv>
      </div>
    </section>
  );
}

function CatalogDetailFallback() {
  return (
    <div className="animate-pulse">
      <div className="mb-8 space-y-4">
        <div className="h-4 w-36 rounded-full bg-white/10" />
        <div className="h-8 w-48 rounded-lg bg-white/10" />
        <div className="h-4 w-3/4 rounded-lg bg-white/10" />
      </div>

      <div className="mb-8 aspect-video w-full rounded-3xl bg-white/10" />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="aspect-4/5 rounded-2xl bg-white/10" />
        ))}
      </div>
    </div>
  );
}
