import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { galleryItems } from "@/data/gallery";
import DepthCarousel from "@/components/depth-carousel/depthCarousel";
import { SheenPillDiv } from "@/components/ui/liquidGlassC";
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
          {product.warning && (
            <p className="text-amber-400 font-bold text-center text-xs my-3">
              {product.warning}
            </p>
          )}
        </div>
        <div className="flex items-center justify-center gap-5">
          {product.isActive ? (
            <CheckoutButton productId={product.id} className={``}>
              <span className="font-semibold text-green-50/80">
                {" "}
                همین حالا سفارش بده
              </span>
            </CheckoutButton>
          ) : (
            <span className="border-2 border-red-600 bg-linear-60 from-red-800/70 via-red-500/60 to-fuchsia-700/60 font-bold text-red-50 text-center rounded-xl w-44 h-10 py-1 px-3">
              ناموجود
            </span>
          )}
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
        <SheenPillDiv height={270} width={320}>
          <div className="w-full flex flex-col justify-center items-center gap-2 py-3">
            <div className="w-full flex flex-col justify-center items-center gap-3">
              <div className="w-full flex justify-center items-center gap-3">
                <span className="text-olive-100/80">قیمت</span>
                <div className="relative flex justify-center items-center gap-2">
                  <span className="w-full h-1 bg-red-600/60 absolute left-0 top-3/5 -translate-y-2/5 z-30"></span>
                  <span className="text-olive-100/70">{product.fkPrice}</span>
                  <span className="text-olive-100/70">تومان</span>
                </div>
              </div>
              <div className="flex flex-col justify-center items-center gap-3">
                <span className="text-lg font-semibold text-olive-50 shine-text">
                  قیمت با تخفیف ویژه
                </span>
                <div className="flex justify-center items-center gap-3">
                  <span>{product.price}</span>
                  <span>تومان</span>
                </div>
              </div>
            </div>
            <div>
              {product.isActive ? (
                <CheckoutButton productId={product.id} className={``}>
                  <span className="font-semibold text-lg text-green-50 shine-text">
                    ثبت سفارش
                  </span>
                </CheckoutButton>
              ) : (
                <span className="border-2 border-red-600 bg-linear-60 from-red-800/70 via-red-500/60 to-fuchsia-700/60 font-bold text-red-50 text-center rounded-xl w-44 h-10 py-1 px-3 shrink-0">
                  ناموجود
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center items-center gap-3 text-olive-100">
              <span>ارتباط مسقیم با پشتیبانی :</span>
              <a
                href="tel:+989301968800"
                target="_blank"
                rel="noopener noreferrer"
              >
                09301968800
              </a>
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
