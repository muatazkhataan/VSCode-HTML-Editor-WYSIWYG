---
name: WYSIWYG RTL LTR
overview: إعادة تنظيم الإضافة دون تغيير عقد التكامل مع VS Code وCursor، وجعل اتجاه المستند والواجهة يتبعان الملف ولغة المحرر، ثم إضافة أدوات الجداول والصور والتنسيق على نفس محرك contentEditable.
todos:
  - id: restructure
    content: تقسيم extension.ts وwebview.js إلى وحدات، ونقل الوثائق والعينات وسكربتات البناء، وتحزيم الواجهة بـ esbuild
    status: completed
  - id: bidi-i18n
    content: اكتشاف اتجاه المستند ولغته، واجهة ar/en حسب لغة VS Code، وCSS منطقي بدل الحشو الفيزيائي
    status: completed
  - id: tables-images
    content: أدوات إدراج وتحرير الجداول، وتحكم حجم الصور وموضعها وخصائصها
    status: completed
  - id: format-tools
    content: اقتباس وخط أفقي وكود وألوان وحجم خط ومسح تنسيق، مع الإبقاء على عقد الرسائل والتزامن
    status: completed
  - id: verify
    content: اختبارات الدوال النقية والتحقق من فتح اللوحة وملفات RTL وLTR والتزامن الثنائي
    status: completed
isProject: false
---

# خطة احترافية لمحرر HTML المرئي

## ما هو موجود الآن

الإضافة لوحة Webview بجانب محرر النص، وليست Custom Editor. المنطق كله في ملفين:

- المضيف: [`src/extension.ts`](src/extension.ts) — أمر `wysiwyg.open`، لوحة `htmlWysiwyg`، تزامن عبر `WorkspaceEdit`، حفظ الصور في `assets/`.
- الواجهة: [`media/webview.js`](media/webview.js) (حوالي 1325 سطراً) — `contentEditable` و`document.execCommand`، و[`media/styles.css`](media/styles.css).

الاتجاه ليس ثنائي اللغة فعلياً. قالب الـ Webview ثابت على `lang="ar" dir="rtl"`، والمحرر يُجبر على `editor.dir = 'rtl'`، والقوائم والاقتباس والحوارات تستخدم `padding-right` و`direction: rtl`. أزرار RTL/LTR تغيّر `style.direction` على الفقرة فقط ولا تُحدّث `dir` في `<html>` أو `<body>`. أي ملف LTR يُعرض كأنّه عربي.

[`ARCHITECTURE.md`](ARCHITECTURE.md) يصف CKEditor، بينما التنفيذ الحالي بلا مكتبة محرر. الجذر مزدحم بعشرات ملفات Markdown مكررة بين الجذر ومجلد `_md/`، بينما [`.vscodeignore`](.vscodeignore) يستبعد `_md` فقط.

نبقي محرك `contentEditable` الحالي. استبداله بـ CKEditor أو TipTap يغيّر HTML الناتج وحجم الحزمة وسلوك الحفظ، وهذا أخطر على التوافق من إضافة أدوات فوق المحرك الموجود.

```mermaid
flowchart LR
  vscodeEditor[VSCodeTextEditor]
  extensionHost[ExtensionHost]
  webview[WebviewContentEditable]
  vscodeEditor -->|"externalChange"| extensionHost
  extensionHost -->|"init / externalChange"| webview
  webview -->|"updateHtml / saveAsset"| extensionHost
  extensionHost -->|"WorkspaceEdit"| vscodeEditor
```

## ما لا يتغير حتى لا ينكسر VS Code وCursor

- الأمر `wysiwyg.open`، شرط `resourceLangId == html`، الاختصار `Ctrl+Shift+V`، وأيقونة شريط العنوان.
- معرّف اللوحة `htmlWysiwyg` لأن تعطيل اختصارات VS Code في [`package.json`](package.json) يعتمد على `activeWebviewPanelId`.
- فتح اللوحة في `ViewColumn.Beside` مع `retainContextWhenHidden`، وليس استبدال محرر النص.
- أنواع الرسائل الحالية: `requestInit`، `updateHtml`، `saveAsset`، `cursorPosition`، `init`، `externalChange`، `assetSaved`.
- استبدال محتوى الملف كاملاً عبر `WorkspaceEdit`، وأعلام منع الحلقة، وإعادة بناء الملف باستبدال داخل `<body>` فقط حتى تبقى `<head>` والسكربتات وملفات CSS.
- `engines.vscode`: `^1.90.0`، وبناء esbuild إلى `dist/extension.js` بصيغة CommonJS.
- لوحة واحدة تتبدل مع ملف HTML النشط، كما هو السلوك الحالي.

## 1. إعادة ترتيب الملفات

هيكل مقترح، مع نقل المنطق لا إعادة كتابته:

- [`src/extension.ts`](src/extension.ts) يبقى نقطة `activate` / `deactivate` فقط.
- `src/panel/HtmlEditorPanel.ts` لدورة حياة اللوحة والرسائل.
- `src/webview/htmlTemplate.ts` لقالب الـ Webview وCSP وحقن CSS.
- `src/sync/documentSync.ts` و`src/sync/cursorSync.ts` و`src/assets/saveAsset.ts`.
- `src/document/direction.ts` لاستخراج `lang` و`dir` من الملف (دوال نقية قابلة للاختبار).
- مصادر الواجهة في `media/src/` وتُحزَّم بمدخل esbuild ثانٍ إلى `media/dist/webview.js` بصيغة IIFE، لأن الـ Webview لا يملك `require`. التقسيم: `toolbar`، `direction`، `linkDialog`، `table`، `image`، `paste`، `sync`.
- `l10n/ar.json` و`l10n/en.json` لنصوص الواجهة، و`package.nls.json` مع `package.nls.ar.json` لنصوص `contributes`.
- الإبقاء في الجذر على `README.md` و`CHANGELOG.md` و`LICENSE` و`package.json`. نقل الملاحظات التاريخية من الجذر و`_md/` إلى `docs/archive/`، وتحديث `ARCHITECTURE.md` ليصف `contentEditable` لا CKEditor. نقل ملفات `test-*.html` إلى `samples/`. نقل سكربتات `build-vsix.*` إلى `scripts/`.
- استبدال Font Awesome من CDN بأيقونات SVG محلية داخل الحزمة. اللوحة تعمل اليوم فقط إذا وصل `cdnjs`، وCSP يسمح بـ `https:` لهذا السبب. بعد النقل يمكن تضييق CSP وإبقاء الإضافة تعمل دون شبكة في VS Code وCursor.

## 2. الاتجاهات وجميع اللغات

اتجاه المستند واتجاه الواجهة منفصلان.

- **المستند:** عند `init` نقرأ `dir` و`lang` من `<html>` ثم `<body>`. إن وُجد `dir` نستخدمه. إن غاب وكان `lang` من اللغات المعروفة باتجاه RTL (`ar`, `he`, `fa`, `ur`, …) نستخدم RTL، وإلا LTR. إعداد `wysiwyg.defaultDirection` بقيم `auto` | `ltr` | `rtl` يoverride هذا عند غياب `dir` في الملف.
- **زر اتجاه المستند** يكتب `dir` على وسم `<html>` (وإن وُجد على `<body>`) عبر توسيع `reconstructFullHtml`، لا عبر `style.direction` فقط. أزرار الاتجاه الحالية تبقى للفقرات المختلطة داخل المستند، وتضع السمة `dir` لا خاصية CSS فقط حتى تُحسب المحاذاة والنقاط بشكل صحيح.
- **الواجهة:** شريط الأدوات والحوارات تتبع `vscode.env.language`، مع عربية وإنجليزية كاملتين ورجوع إلى الإنجليزية. لغة VS Code تُمرَّر في رسالة `init` الحالية كحقل إضافي `locale` دون تغيير نوع الرسالة. النصوص عبر مفاتيح في `l10n/`، لا سلاسل عربية ثابتة داخل `webview.js`.
- **محتوى أي لغة:** الإبقاء على Unicode كما هو. استبدال الحشو الفيزيائي (`padding-right`, `border-right`, `text-align: right` على خلايا الجدول) بخصائص منطقية (`padding-inline-start`, `border-inline-start`, `text-align: start`) حتى تنقلب القوائم والاقتباسات والجداول مع `dir` تلقائياً.
- حوار الرابط يفقد `direction: rtl` الثابتة ويتبع لغة الواجهة.

هذا يقبل أي لغة في المحتوى. ترجمة واجهة الإضافة إلى كل لغات العالم غير عملية في هذه الجولة؛ الكتالوج ثنائي اللغة وقابل لإضافة ملف `l10n/<locale>.json` لاحقاً دون لمس المحرر.

## 3. أدوات المحرر

تُبنى بأوامر DOM فوق التحديد الحالي، ثم `handleEditorChange` الموجود حتى يبقى التزامن كما هو. وسوم الجداول مسموحة أصلاً في تنظيف اللصق داخل `cleanElement`.

**الجداول**

- منتقي شبكة صغير (حتى 8×8) يدرج `<table><tbody><tr><td>`.
- عند وجود المؤشر داخل جدول: إدراج صف أعلى/أسفل، إدراج عمود قبل/بعد (حسب `dir`)، حذف صف، حذف عمود، حذف الجدول، تبديل صف ترويسة `<th>`.
- دمج وتقسيم الخلايا عبر `colspan` / `rowspan` على الخلايا المحددة المتجاورة فقط.
- حدود الجدول تبقى في CSS المعاينة (`.editor table`) ولا تُحقن كـ `style` في الملف إلا إذا اختار المستخدم حدوداً صريحة، حتى لا يتلوث HTML.

**الصور**

- تحديد الصورة يظهر مقابض سحب للعرض والارتفاع، مع الإبقاء على النسبة ما لم يُضغط Shift.
- القيم تُحفظ في `width` و`height` (وبالأسلوب `width`/`height` إن لزم) لا في `max-width: 100%` كما يفعل الإدراج الحالي في `handleAssetSaved`.
- محاذاة: ضمن السطر، توسيط (`display:block; margin-inline:auto`)، ومحاذاة لنهاية/بداية السطر حسب اتجاه الفقرة.
- حوار خصائص: `alt` و`title` والعرض والارتفاع. النص البديل الافتراضي لا يبقى الكلمة العربية «صورة»؛ يكون فارغاً أو اسم الملف.

**أدوات صغيرة مناسبة وموجود جزء من بنيتها في التنظيف**

- اقتباس، خط أفقي، كود سطري، كتلة `<pre><code>`.
- لون النص ولون التمييز عبر `<input type="color">`.
- حجم الخط بقائمة قصيرة (لا خطوط ويب خارجية).
- مرتفع/منخفض، ومسح التنسيق.
- تبقى اختصارات `Ctrl/Cmd+B/I/U/Z/Y` كما هي، مع `Ctrl/Cmd+Shift+B` للاقتباس إن لم يتعارض مع اختصار VS Code داخل اللوحة.

خارج هذه الجولة: الفيديو، البحث والاستبدال، ومعاينة الشاشات. موجودة في [`ROADMAP.md`](ROADMAP.md) ويمكن إبقاؤها هناك.

## 4. تحقق لا يكسر التكامل

- بناء `npm run build` ينتج `dist/extension.js` و`media/dist/webview.js`، و`vscode:prepublish` يبني الاثنين.
- اختبارات `node:test` للدوال النقية فقط: اكتشاف الاتجاه، وإعادة بناء HTML مع بقاء `<head>` وتحديث `dir` على `<html>`.
- تشغيل الإضافة من [`.vscode/launch.json`](.vscode/launch.json) على `samples/` لملف `dir="rtl"` وملف `dir="ltr"` وملف بلا `dir`: المعاينة تتبع الملف، التحرير يرجع إلى نفس الملف، وCSS الخارجي ما زال يُحقن.
- التأكد أن فتح الأمر من لوحة الأوامر وأيقونة العنوان والاختصار ما زال يعمل، وأن تبديل ملف HTML النشط يعيد تهيئة اللوحة كما اليوم.

الإصدار يُرفع إلى `0.1.0` مع سطر في `CHANGELOG.md`.
