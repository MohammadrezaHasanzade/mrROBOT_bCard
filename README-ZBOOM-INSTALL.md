# ZBoom integration patch

این بسته APIهای موجود در مستندات ارسالی را به پروژه متصل می‌کند:

- دریافت انبارها با `GET /api/ecommerce/Warehouse/Choices` همراه `Api-Key` و `EID`.
- دریافت دسته‌بندی‌ها با `GET /api/system/Category/Choices`.
- دریافت استان‌ها با `GET /api/system/Province/Choices`.
- دریافت شهرها با `GET /api/system/City/Choices/{ProvinceId}`.
- ثبت مرسوله با `POST /api/ecommerce/Parcel/DirectBulkCreate` همراه `Api-Key` و `EID`.

## Environment Variables

به `.env.local` اضافه کنید. مقادیر کلید و EID را از پنل ZBoom وارد کنید و Base URL باید با محیط صادرکننده کلیدها مطابقت داشته باشد.

```env
ZBOOM_BASE_URL=https://apiz-dev.zboom.ir
ZBOOM_API_KEY=YOUR_API_KEY
ZBOOM_EID=YOUR_EID
```

برای محیط عملیاتی، فقط پس از تست موفق Sandbox و با اعتبارنامه Production، مقدار Base URL را به `https://apiz.zboom.ir` تغییر دهید.

## Admin workflow

1. سفارش درگاه پرداخت را با موفقیت طی می‌کند و `status` آن در MongoDB برابر `paid` می‌شود.
2. برای سفارش‌های شامل `desk-stand` یا `wall-stand` در بخش `/notifications` → «سفارش‌های مشتریان»، دکمه «ثبت مرسوله در زی‌بوم» ظاهر می‌شود.
3. مدیر انبار، دسته‌بندی و مشخصات گیرنده را انتخاب/وارد می‌کند.
4. سامانه مقدار کالاهای فیزیکی را از Snapshot سفارش و به ریال محاسبه می‌کند؛ مقدار ارسالی از مرورگر پذیرفته نمی‌شود.
5. پاسخ شامل `orderCode` و `barcode` در سند سفارش ذخیره می‌شود و به مشتری نیز در سوابق خرید نمایش داده می‌شود.

## Receiver information

مستندات فیلدهای `fullName`, `mobile`, `address`, `no`, `unit`, `postalCode`, `latitude`, `longitude`, `provinceId`, `cityId` را برای گیرنده لازم می‌داند. مختصات باید برای نشانی واقعی وارد شود. `boxSizeId` مطابق نمونه مستندات با مقدار `1` ارسال می‌شود؛ تعداد بارکد از فرم مدیریت دریافت می‌شود و حداقل آن `1` است.

## Duplicate protection

قبل از فراخوانی ZBoom، درخواست در سند سفارش به‌صورت اتمیک claim می‌شود. در صورت پاسخ موفق، شناسه و بارکد ذخیره خواهد شد. اگر ارتباط قطع شود یا پاسخ نامشخص باشد، وضعیت `unknown` ثبت می‌شود و دکمه ارسال مجدد غیرفعال می‌ماند تا مرسوله از پنل ZBoom بررسی شود. این کار از ثبت تصادفی مرسوله تکراری جلوگیری می‌کند.

## Not included yet

نسخه PDF ضمیمه‌شده جزئیات Endpoint استعلام هزینه حمل و رهگیری زنده را ندارد. برای پیاده‌سازی این دو قابلیت، مشخصات دقیق هر Endpoint شامل Method، Path، headers، پارامترهای درخواست و نمونه پاسخ لازم است. این بسته عمداً URL یا payload حدسی برای آن‌ها نمی‌سازد.

## Validation

فایل‌های TS/TSX با TypeScript `transpileModule` از نظر syntax بررسی شده‌اند. پوشه ارسالی `package.json` و `tsconfig.json` نداشت؛ بنابراین type-check کامل، ESLint و Next build در این محیط اجرا نشده‌اند. این تست‌ها باید پس از نصب روی پروژه اجرا شوند:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
