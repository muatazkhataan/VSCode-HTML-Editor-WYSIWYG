# البنية المعمارية

الإضافة لوحة Webview بجانب محرر النص في VS Code و Cursor، وليست Custom Editor. المحرر المرئي يستخدم `contentEditable` بدون مكتبة محرر خارجية، حتى يبقى HTML الناتج تحت سيطرة الإضافة.

## المكونات

- [`src/extension.ts`](src/extension.ts): تسجيل الأمر `wysiwyg.open` ومستمعي تغيير الملف والمحرر النشط.
- [`src/panel/HtmlEditorPanel.ts`](src/panel/HtmlEditorPanel.ts): دورة حياة لوحة `htmlWysiwyg` ومعالجة الرسائل.
- [`src/webview/htmlTemplate.ts`](src/webview/htmlTemplate.ts): قالب الـ Webview وCSP وحقن CSS المستند.
- [`src/document/direction.ts`](src/document/direction.ts): اكتشاف `dir` و`lang`.
- [`src/document/htmlRebuild.ts`](src/document/htmlRebuild.ts): استبدال محتوى `<body>` وتحديث اتجاه المستند مع الإبقاء على `<head>`.
- [`src/sync/documentSync.ts`](src/sync/documentSync.ts) و[`src/sync/cursorSync.ts`](src/sync/cursorSync.ts): كتابة الملف ومزامنة المؤشر.
- [`src/assets/saveAsset.ts`](src/assets/saveAsset.ts): حفظ الصور في `assets/`.
- [`media/src/`](media/src/): واجهة المحرر، تُحزَّم إلى `media/dist/webview.js`.

اتجاه الواجهة يتبع لغة VS Code. اتجاه المستند يتبع `dir` أو `lang` في الملف، مع الإعداد `wysiwyg.defaultDirection`.

## الرسائل

من Webview إلى المضيف: `requestInit`، `updateHtml`، `saveAsset`، `cursorPosition`.

من المضيف إلى Webview: `init`، `externalChange`، `assetSaved`. حقلا `locale` و`direction` إضافيان على `init` و`externalChange`.

الكتابة إلى الملف تتم عبر `WorkspaceEdit` مع أعلام تمنع حلقة التحديث بين اللوحة والمحرر النصي. إعادة البناء تستبدل داخل `<body>` فقط.
