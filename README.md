# EduProduct Store Demo

واجهة متجر عربية RTL ثابتة ومتوافقة مع **GitHub Pages** لعرض ثلاثة منتجات تعليمية حقيقية فقط.

## حدود النسخة الحالية

- هذه **نسخة اختبار آمنة**: لا تقبل أموالًا ولا تجمع اسمًا أو بريدًا أو بيانات بطاقة.
- زر «تجربة الدفع» ينشئ طلبًا تجريبيًا في المتصفح فقط.
- الأسعار الأساسية بالدرهم الإماراتي. عروض SAR وUSD **تقريبية** بمعاملات ثابتة: `AED × 1.02` للريال و`AED × 0.27` للدولار.
- `checkoutAdapter` مضبوط على `mode: test` و`enabled: false`. لا يوجد مفتاح Stripe أو endpoint وهمي داخل المشروع.
- عند تفعيل الدفع مستقبلًا يجب إنشاء Stripe Checkout Session من خادم آمن، لا من GitHub Pages ولا من JavaScript العام.
- ملفات المنتجات النهائية لا توضع في المستودع العام. المتاح للعامة لاحقًا هو الغلاف ومعاينة PDF فقط.

## ملفات المعاينة المنشورة

يحتوي المستودع العام على الأغلفة والمعاينات فقط، مع إبقاء المنتجات الكاملة خارج المستودع:

```text
previews/product-01-cover.png
previews/product-01-preview.pdf
previews/product-02-cover.png
previews/product-02-preview.pdf
previews/product-03-cover.png
previews/product-03-preview.pdf
```

توجد بدائل بصرية تلقائية إذا تعذر تحميل أي غلاف.

## التشغيل محليًا

```bash
python3 -m http.server 8000
```

ثم افتح `http://localhost:8000`.

## الاختبارات

```bash
node --test tests/store.test.mjs
python3 tests/security_check.py
python3 tests/browser_smoke.py
```

اختبار المتصفح يستخدم Playwright Chromium ويتحقق من المنتجات الثلاثة، المعاينة، السلة، الإجماليات، الطلب التجريبي، عرض 390px، reduced motion، وعدم وجود أخطاء JavaScript أو حقول دفع حساسة.
