# زیرساخت سفارش و پرداخت BitPay برای پروژه basic_code

این بسته برای پروژه Next.js 16 + MongoDB فعلی آماده شده است. اتصال فعال فعلی BitPay.ir است. زرین‌پال هنوز فعال نشده و عمداً در انتخاب درگاه قابل استفاده نیست؛ بعد از فعال‌شدن Merchant ID، Provider جداگانه آن اضافه می‌شود.

## نکته درباره MongoDB و فایل mongodb.ts

در پروژه لازم نیست فایل یا دیتابیس جداگانه‌ای با نام `orders` یا `payments` بسازید.

- `lib/mongodb.ts` فایل اتصال موجود پروژه به MongoDB است.
- کد این بسته همین فایل موجود را با دو Collection جدید و ایندکس‌های آن‌ها تکمیل می‌کند.
- MongoDB Collectionهای `orders` و `payments` را هنگام اجرای `createIndex` به‌صورت خودکار ایجاد می‌کند.
- `mongodb.ts.patch` دیتابیس نیست؛ فایل Diff برای تغییر فایل موجود بود. برای جلوگیری از ابهام، در این نسخه فایل کامل ادغام‌شده `lib/mongodb.ts` داخل ZIP قرار گرفته است.

## نصب

از ریشه پروژه اجرا کنید. ابتدا از فایل MongoDB فعلی نسخه پشتیبان بگیرید:

```bash
cp lib/mongodb.ts lib/mongodb.ts.before-payment.bak
```

سپس ZIP را با حفظ ساختار پوشه‌ها در ریشه پروژه استخراج کنید. اگر فایل را در Downloads ذخیره کرده‌اید:

```bash
unzip -o ~/Downloads/payment-bitpay-integration.zip -d .
```

این ZIP شامل نسخه تکمیل‌شده `lib/mongodb.ts` است و آن را جایگزین نسخه فعلی می‌کند. نسخه پشتیبان برای بازگشت یا مقایسه باقی می‌ماند. این فایل بر اساس نسخه‌ای ساخته شده که در گفت‌وگو از پروژه ارائه شده بود؛ اگر بعد از آن، بخش‌های دیگری به `lib/mongodb.ts` اضافه کرده‌اید، قبل از جایگزینی آن تغییرات را با نسخه بسته ادغام کنید.

## متغیرهای محیطی

مقادیر زیر را به `.env.local` اضافه کنید:

```env
PAYMENT_GATEWAY=bitpay
BITPAY_API_KEY=کلید_API_بیت_پی
PAYMENT_CALLBACK_URL=https://دامنه-اصلی-سایت/api/payments/callback
```

- کلید API را در چت، Git یا کد سمت مرورگر قرار ندهید.
- از پیشوند `NEXT_PUBLIC_` استفاده نکنید.
- Callback در محیط عملیاتی باید HTTPS و روی دامنه ثبت‌شده در پنل بیت‌پی باشد.
- بعد از تغییر `.env.local` سرور توسعه را Restart کنید.
- در Vercel همین متغیرها را در Project Settings → Environment Variables ثبت و دوباره Deploy کنید.

## واحد مبلغ

در این پیاده‌سازی نام فیلد مبلغ `amountRial` است. نمونه‌کدهای عمومی BitPay.ir مسیرهای `gateway-send`، `gateway-{id_get}-get` و `gateway-result-second` را نشان می‌دهند. پیکربندی درگاه BitPay در بسته Shetabit نیز واحد را `IRR` تعریف کرده است. قبل از دریافت وجه واقعی، واحد مبلغ را با پنل یا پشتیبانی پذیرنده خود تطبیق دهید؛ تبدیل ریال/تومان فقط در یک محل انجام شود.

## تنظیم قیمت پلن‌ها

فایل زیر کاتالوگ سمت سرور است:

`lib/payment/catalog.ts`

شناسه‌های تعریف‌شده:

- `bcard-base`
- `bcard-special`
- `bcard-pro`

قیمت‌ها عمداً صفر و `enabled: false` هستند؛ چون قیمت نهایی پلن‌ها در اطلاعات موجود پروژه تعیین نشده بود. بعد از تعیین قیمت، مقدار `priceRial` را به عدد صحیح ریال و `enabled` را `true` کنید. API قیمت ارسالی مرورگر را قبول نمی‌کند.

## استفاده از دکمه پرداخت

کامپوننت آماده زیر در بسته قرار دارد:

`components/payment/CheckoutButton.tsx`

نمونه استفاده در کامپوننت Client:

```tsx
import CheckoutButton from "@/components/payment/CheckoutButton";

<CheckoutButton
  productId="bcard-base"
  className="w-full rounded-full bg-olive-300 px-6 py-3 font-bold text-black disabled:opacity-50"
>
  خرید طرح پایه
</CheckoutButton>
```

با کلیک روی دکمه:

1. سفارش در سرور ساخته می‌شود.
2. مبلغ بر اساس `catalog.ts` محاسبه می‌شود.
3. تلاش پرداخت در MongoDB ثبت می‌شود.
4. بیت‌پی درخواست پرداخت می‌گیرد.
5. مرورگر به URL پرداخت برمی‌گردد.

برای استفاده در فایل Server Component، دکمه را در یک Client Component قرار دهید.

## APIها

- `POST /api/orders`: ساخت سفارش با `items: [{ productId, quantity }]`.
- `GET /api/orders`: فهرست سفارش‌های کاربر واردشده.
- `GET /api/orders/:id`: جزئیات سفارش و تلاش‌های پرداخت متعلق به همان کاربر.
- `POST /api/payments/request`: ایجاد/بازیابی تلاش پرداخت برای یک سفارش.
- `GET|POST /api/payments/callback`: دریافت Callback بیت‌پی و Verify سمت سرور.
- `/payment/result?orderId=...`: صفحه نتیجه؛ وضعیت واقعی را از API سفارش می‌خواند، نه از query string.

## جریان BitPay.ir

1. سرور `POST` فرم URL-encoded را به `https://bitpay.ir/payment/gateway-send` می‌فرستد.
2. فیلدها شامل `api`، `amount`، `redirect`، `factorId`، `name`، `email` و `description` هستند.
3. پاسخ موفق شناسه عددی `id_get` است.
4. کاربر به `https://bitpay.ir/payment/gateway-{id_get}-get` منتقل می‌شود.
5. Callback با `trans_id` و `id_get` دریافت می‌شود.
6. سرور `gateway-result-second` را با `api`، `id_get`، `trans_id` و `json=1` صدا می‌زند.
7. فقط پاسخ موفق Verify به‌همراه تطبیق مبلغ و `factorId` می‌تواند سفارش را Paid کند.

پارامتر Callback به‌تنهایی معتبر نیست. اگر Verify ناموفق یا ناقص باشد، سفارش Paid نمی‌شود. پردازش Callback برای تراکنش Paid به‌صورت idempotent انجام می‌شود.

## زرین‌پال

زرین‌پال هنوز فعال نیست. در این نسخه `PAYMENT_GATEWAY=zarinpal` عمداً خطای «هنوز فعال و پیکربندی نشده» می‌دهد. درگاه فعال فعلی را روی `bitpay` نگه دارید. پس از فعال‌شدن حساب و دریافت Merchant ID، Provider زرین‌پال را با API نسخه جاری آن اضافه می‌کنیم؛ نیازی به بازطراحی سفارش‌ها یا دیتابیس نیست.

## کنترل نهایی

```bash
npx tsc --noEmit
npm run lint
npm run build
```

پرداخت واقعی را فقط پس از تعیین قیمت‌ها، ثبت Callback در پنل بیت‌پی و تست تراکنش با مبلغ کنترل‌شده فعال کنید.
