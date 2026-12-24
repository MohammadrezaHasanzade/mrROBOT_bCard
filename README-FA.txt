افزودن پنجره انتخاب درگاه به CheckoutButton

این بسته فقط فایل زیر را جایگزین می‌کند:
components/payment/CheckoutButton.tsx

رفتار جدید:
۱. کلیک روی دکمه اصلی فقط پنجره انتخاب درگاه را باز می‌کند.
۲. درگاه‌های فعال از /api/payments/methods خوانده می‌شوند.
۳. مشتری یکی از درگاه‌های موجود را انتخاب می‌کند.
۴. با زدن «ادامه و پرداخت»، سفارش ثبت و درخواست پرداخت با کد درگاه انتخابی ارسال می‌شود.
۵. خطا هم داخل پنجره و هم زیر دکمه اصلی قابل مشاهده است.
۶. پنجره با دکمه بستن، انصراف، کلیک روی پس‌زمینه یا کلید Escape بسته می‌شود؛ هنگام پردازش پرداخت بسته نمی‌شود.

نصب در ریشه پروژه:

  cp components/payment/CheckoutButton.tsx components/payment/CheckoutButton.tsx.before-gateway-modal.bak
  unzip -o ~/Downloads/payment-gateway-modal-addon.zip -d .

نیازی به تغییر API یا دیتابیس نیست؛ این کامپوننت از APIهای موجود /api/payments/methods و /api/payments/request استفاده می‌کند.

تست:

  npx tsc --noEmit
  npm run lint
  npm run build
