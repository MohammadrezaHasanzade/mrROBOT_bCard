اصلاحات پرداخت و اعلان‌ها

۱) نصب
در ریشه پروژه اجرا کنید:

  cd ~/Documents/web_project/business_card/special/basic_code
  mkdir -p .backup/payment-notifications-fix

سپس از فایل‌های فعلی نسخه پشتیبان بگیرید:

  cp components/payment/CheckoutButton.tsx .backup/payment-notifications-fix/
  cp components/sectionScroll/sectionScroll.tsx .backup/payment-notifications-fix/
  cp components/notifications/PurchaseHistory.tsx .backup/payment-notifications-fix/
  cp components/notifications/notifications-with-purchase-history.tsx .backup/payment-notifications-fix/
  cp app/api/payments/callback/route.ts .backup/payment-notifications-fix/
  cp app/payment/result/PaymentResultClient.tsx .backup/payment-notifications-fix/
  cp app/payment/result/page.tsx .backup/payment-notifications-fix/

فایل ZIP را در پوشه Downloads قرار دهید و اجرا کنید:

  unzip -o ~/Downloads/payment-notifications-debug-fix.zip -d .

۲) نکته مهم درباره CheckoutButton
در محل استفاده، CheckoutButton را دیگر داخل RgbSheenPillButton نگذارید؛ خود CheckoutButton اکنون RgbSheenPillButton را در داخلش استفاده می‌کند و خطا را بیرون دکمه نشان می‌دهد.

نمونه صحیح:

  <CheckoutButton productId="PRODUCT_ID" />

نمونه نادرست:

  <RgbSheenPillButton>
    <CheckoutButton productId="PRODUCT_ID" />
  </RgbSheenPillButton>

در صورت نیاز به تغییر اندازه دکمه، مقادیر width و height در فایل CheckoutButton.tsx تغییر کنند.

۳) تست پس از نصب

  npx tsc --noEmit
  npm run lint
  npm run build

این بسته فقط فایل‌های اصلاح‌شده را جایگزین می‌کند. فایل‌های provider درگاه و فایل صفحه‌ای که CheckoutButton را فراخوانی می‌کند در ZIP اولیه وجود نداشتند؛ بنابراین آن دو بخش در این بسته تغییر داده نشده‌اند.

۴) مسیر صفحه اعلان‌ها
بررسی کنید app/notifications/page.tsx کامپوننت زیر را import کرده باشد؛ در ZIP اولیه این route وجود نداشت و امکان تأییدش نبود:

  import Notifications from "@/components/notifications/notifications-with-purchase-history";

اگر route هنوز notifications.tsx قدیمی را وارد می‌کند، بخش سفارش‌ها و اصلاح اسکرول در این فایل اجرا نمی‌شود.
