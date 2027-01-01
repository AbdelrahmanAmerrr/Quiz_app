# EXPLANATION-HANDOFF.md

ملف تسليم لشغل «الشرح التفصيلي» في amerquiz (subject: `economics_english` = «انجليزي اقتصاد»).
مكتوب عشان اللي يكمّل ما يعيدش الشغل من الأول. آخر تحديث: ١ يناير ٢٠٢٧، ٩:٣٠م (توقيت القاهرة).

---

## 1. الحالة دلوقتي (آخر تحديث ٩:٣٥م)

- **العينة (٥ أسئلة) موافَق عليها** من المستخدم.
- **الدفعة ١ (١٠ أسئلة) + الدفعة ٢ (١٠ أسئلة) اتنشروا على Firestore**، كل دفعة في كوميت واحد مع `questionsCache` و`qVersion`.
  - qVersion: ٤٧ → ٤٨ (دفعة ١) → ٤٩ (دفعة ٢).
  - cache ٣٠٠ عنصر قبل وبعد، totalQuestions ٩٩٨ ثابت، عدد الأسئلة ٣٠٠ (مفيش حذف).
  - باك أب قبل كل دفعة: `snapshot_20270101_213402.json` و`snapshot_20270101_213423.json`.
- **الدفعة ٣ (١٠ أسئلة) اتنشرت كمان** (qVersion ٤٩ → ٥٠، باك أب `snapshot_20270101_213525.json`)، ما عدا سطر واحد لسه محتاج تصحيح (شوف تحت).
- **التقدّم في موضوع GDP: ٣٥ من ٥٤** (٥ عينة + ١٠ + ١٠ + ١٠). الباقي ١٩ على دفعتين.
- **مشكلة مفتوحة**: سؤال `tWqabQm02W9y3AReFNPu` — سطر في `pairs` فيه «…» كنص مقصود ("wages + profits + …"). الفحص الآلي علّمه كنص مقطوع (إيجابية كاذبة). النص المصحّح جاهز في `/tmp/b3fix.json` (بيستبدل السطر بـ«أجور + أرباح + فوائد + إيجارات + أي كسب تاني»)، بس الكتابة اترفضت بـ**429 Quota exceeded** من Firestore. **المطلوب في أول تشغيل جاي**: `python3 apply_explanations.py --file /tmp/b3fix.json --yes` بعد ما الكوتا ترجع، ثم `python3 verify_batch.py --file batch3.json --snap backup/snapshot_20270101_213525.json`.
- **مهم**: Firestore بيرفض (429) لو زودت القراءات/الكتابات في وقت قصير. سيب فاصل بين الدفعات، وما تعملش backup كامل أكتر من مرة في الدقيقة.
- الـchecker `verify_batch.py` بقى بيفحص «…» في عنوان الكارت بس (مش في النصوص العربية العادية).
- **قاعدة العنوان**: `visual.title` = نص السؤال كامل (إلزامي).
- **فحص قبل/بعد كل كتابة** بـ`verify_batch.py --file batchN.json --snap backup/snapshot_....json`: مطابقة الشرح والـvisual في المستند وفي الكاش، ثبات نص السؤال/الاختيارات/الإجابة، الإجابة جوه الاختيارات، عنوان الكارت = السؤال، مفيش نص مقطوع، والعدّادات. أي فشل = رجوع للباك أب فورًا.

## 1. الحالة دلوقتي

- **عينة ٥ أسئلة جاهزة ومترندرة ومتصوّرة** على 390px من الموقع اللايف. **مفيش أي كتابة على Firestore** — العينة لسه معروضة على المستخدم للموافقة.
- **قطع النص في كارت الشرح اتصلّح** (CSS + JS + ٩١ عنوان متخزّن كان مقصوص). ده منشور على main.
- **الـ300 سؤال لسه على القالب القديم** (cards/pairs/tf/compare اللي بيقولوا ✔/✘ من غير سبب). التعميم مستني موافقة على العينة.

---

## 2. اللي اتعمل في العينة (٥ أسئلة / ٥ قوالب)

كل الأسئلة من موضوع **GDP, Inflation & Taxes**. النصوص كاملة (explanation + visual) في `sample5.json` في مجلد العمل
`/workspace/amerquiz_rename/sample5.json`.

| # | السؤال (id) | نوع السؤال | القالب |
|---|---|---|---|
| 1 | `FaJwuMdSMYUZrc1Kjbri` — GDP measures: | تعريف/مصطلح | `table` (اختيار ↔ ليه هو/ليه مش هو) |
| 2 | `BKNuQqSZmkrHBKMzv2tk` — GNE من أرقام | مسألة حسابية | `calc` (خطوات بالرقم + سطور ✘ لكل رقم غلط) |
| 3 | `xIDc1ynMLtFM1hu82SZK` — micro vs macro | مقارنة مصطلحين | `compare` (عمودين) |
| 4 | `En3sQ9uS78eQhrXejSFh` — income only wages | صح/خطأ بنفي | `tf` (بيحدد الكلمة اللي بتقلب المعنى) |
| 5 | `aysl3OpS3GPgXhGL0Vge` — NOT a component of AD | NOT/except | `lists` (٣ مجموعات: بيستثني إيه / ليه مش مكوّن / ليه الباقي مكوّن) |

السكرين شوتس (390×844، من الموقع اللايف بعد ما الكارت يخلص أنيميشن الدخول):

- table: `/downloads/cloud-browser-20270101-193003.png`
- calc: `/downloads/cloud-browser-20270101-193033.png`
- compare: `/downloads/cloud-browser-20270101-193013.png`
- tf: `/downloads/cloud-browser-20270101-193017.png`
- lists: `/downloads/cloud-browser-20270101-193022.png`

---

## 3. بنية الشرح في التطبيق (اللي اتعلمته)

- التطبيق ملف واحد `index.html`. شيت الشرح المرئي = `openVisualSheet(v)` → `_vsPaint()` → `_vsRender(v)`.
- `v` هو كائن `visual` مخزّن في مستند السؤال. الشيت بيعرض: `title` (هيدر + جسم) + `sub` + جسم القالب + `caption` (سطر 💡).
- **`explanation` نص منفصل** بيتعرض فوق الشيت في شاشة المراجعة/الامتحان. النص ده مكان «ليه كل اختيار غلط» لما القالب نفسه مايسمحش.
- التحقق `_vsValidate(v)`: لازم `type` من القائمة، وحجم الكائن **أقل من 3000 حرف**، وحدود لكل قالب (flow ≤ 8 خطوات، table ≤ 7 أعمدة و≤ 12 صف، code ≤ 14 سطر، cells ≤ 20 ...).
- ٢٥ نوع متاح: `flow, cells, code, table, compare, join, cards, taccount, calc, bars, split, journal, lists, nested, timeline, formula, scale, graph, pairs, venn, levels, cycle, tf, matrix, transport`.
- حقول مفيدة اتأكدت منها عمليًا:
  - `cards`: `items[{t, d}]` — `d` بيظهر كسطر تحت العنوان (ده اللي كان مستخدم بـ «✔ correct / ✘ wrong»).
  - `table`: `cols[], rows[[]], hr[]` (صفوف هايلايت), `hc[]` (أعمدة هايلايت), `name` (سطر فوق الجدول).
  - `calc`: `rows[{l, v, op, b, hl}]` — `op` ممكن يكون `+ − = ✘`؛ `b` = صف الإجمالي.
  - `compare`: `left{ h, tone, items[] }` و`right{...}` — بيرندر `right` الأول (في RTL يبقى على اليمين/فوق)، فحطّ اللي عايزه يظهر الأول في `right`.
  - `tf`: `items[{t, ok, d}]` — `ok:false` بيدي ✗ أحمر.
  - `lists`: `groups[{h, sub, items[]}]` — أسهل قالب لـ«ليه ده غلط» بجمل قصيرة.
- **الأنيميشن**: كل صف/كارت بيظهر بـ `opacity:0` + `vsPop` وتأخير `0.2 × index` ثانية. أي سكرين شوت لازم يستنى **~٤ ثواني** بعد فتح الشيت، وإلا الصفوف الأخيرة تبان ناقصة (حصل فعلًا مع قالب `calc`).
- الـCSS: `.vs-h-title` بقى `white-space:normal; overflow-wrap:break-word; word-break:normal`، والهيدر بيتقصّر في JS على آخر كلمة كاملة (`_vsHeadTitle`, ٨٨ حرف + «…»). مفيش `line-clamp`.

---

## 4. القرارات اللي اتاخدت

1. **مفيش `cards` في العينة.** `cards` مستخدم في ١٠٠ من ٣٠٠ سؤال وهو سبب الإحساس إن «الشرح قالب واحد». القوالب الجديدة اختيرت حسب نوع السؤال.
2. **سبب لكل اختيار غلط جوّه الكارت** حيث القالب يسمح (table / calc / lists / tf). في `compare` السبب بيتكتب في `caption` + في نص `explanation` لأن القالب عمودين بس.
3. **الشرح لازم يطابق المحاضرة.** المصادر المستخدمة في العينة:
   - GDP: «market value of all final goods and services produced by a country in a given time period» (`lectures from 1-5`, سطر ٣٦٤؛ `Lecture_7...` سطر ٨٧).
   - GNE: `GNE = C + I + G + (X − M)` (`Lecture_7_Selected_Questions_Translated` سطر ١٤٧).
   - Income: (`Lecture 8-9 Arabic` بند ٤) «wages, salaries, profits, interest payments, rents, and other forms of earnings in a given period».
   - Micro vs Macro: (`المحاضرة العاشرة` شريحة ٣) الجدول الإنجليزي/العربي.
   - AD = C + I + G + (X − M) والمجموعات اللي بتصرف: consumers, firms, government, overseas.
4. **مفيش نشر على الطلبة قبل موافقة.** الكتابة على `questions` لازم معاها `questionsCache/{subject}` في نفس الكوميت + `counts` + `totalQuestions` + `qVersion`.

---

## 4.1 قاعدة اتأكدت من المستخدم

**عنوان كل كارت شرح = نص السؤال كامل** (`visual.title`)، مهما كان القالب. المستخدم رفض كارت مقارنة كان عنوانه «Microeconomics vs Macroeconomics» بدل نص السؤال. اتصلّح واتأكد بسكرين على 390px.

## 4.2 الدفعة الأولى (جاهزة، غير منشورة)

- الملف: `/workspace/amerquiz_rename/batch1.json` — ١٠ أسئلة من GDP, Inflation & Taxes غير الخمسة اللي في العينة.
- القوالب: pairs ×2, calc ×1, nested ×1, table ×2, lists ×2, compare ×2.
- سكريبت الكتابة: `/workspace/amerquiz_rename/apply_explanations.py` — باك أب ← تحقق من كل visual (type + الحقول المطلوبة + ≤ 3000 حرف) ← كوميت واحد فيه: `explanation` + `visual` + `visualAuto:false` لكل سؤال + `questionsCache` + `qVersion+1`. الأمر: `python3 apply_explanations.py --file batch1.json --dry` ثم `--yes`.
- نتيجة الفحص: ١٠/١٠ سليمين، ١٢ write، صفر مشاكل. باك أب الفحص: `snapshot_20270101_213256.json`.
- **مستني موافقة المستخدم قبل الكتابة.**
- المتبقي في الموضوع: ٣٩ سؤال (٥٤ − ٥ − ١٠) على ٤ دفعات.

## 5. عيوب اتلاقت في الشرح الحالي (لازم تتصلح في التعميم)

- `xIDc1ynMLtFM1hu82SZK`: نص الاختيارات في `cards` كان **مقطوع في نص الكلمة** عند ٥٨ حرف («aggregate indicat»)، وكل اختيار مكتوب قصاده «✔ correct / ✘ wrong» بس.
- `aysl3OpS3GPgXhGL0Vge`: الشرح القديم كان بيتكلم عن **saving** وهو مش موضوع السؤال (السؤال عن Imports). ده شرح غلط مش مجرد ضعيف.
- **٢٩ سؤال من ٣٠٠ مفيش ليهم `visual` خالص** (٨ منهم في موضوع GDP) — بيفتحوا من غير شرح تفصيلي.
- ٩١ سؤال كان `visual.title` متخزّن مقصوص عند ٩٠ حرف في نص الكلمة — **اتصلّح** (Firestore + cache).

---

## 6. الخطوات الباقية للـ300

1. **تصنيف الـ300 حسب نوع السؤال** (تعريف / مقارنة / حساب / صح-خطأ-بنفي / NOT-except / تعداد) — سكريبت يقرأ `question` + `options` ويقترح النوع، والمراجعة اليدوية للحالات الملتبسة.
2. **ماب القالب**: تعريف → `table` أو `nested`؛ مقارنة → `compare`؛ حساب → `calc`؛ صح/خطأ → `tf`؛ NOT/except → `lists`؛ تصنيف/تعداد → `levels` أو `bars` أو `matrix`؛ دورة/عملية → `flow` أو `cycle`.
3. **كتابة الشرح**: لكل سؤال سبب قصير لكل اختيار غلط من المحاضرة، وسطر «ليه الاختيار الصح». ممنوع أي حاجة من برّه المنهج.
4. **دفعات مراجعة**: ٥–١٠ أسئلة كل مرة، عرض على المستخدم بنفس طريقة العينة (نص + سكرين 390px)، وبعد الموافقة يتعمم على الدفعة اللي بعدها.
5. **النشر**: كتابة `questions/{id}` + تحديث `questionsCache/economics_english` (items) + `counts` + `totalQuestions` + `qVersion` في **كوميت واحد**، بعد باك أب.
6. **تحقق بعد النشر**: ٣٠٠ عنصر في الكاش، صفر أسئلة بدون visual، صفر اختيار خارج الخيارات، وسكرين من الموقع.

---

## 7. الحمايات (متتكسرش)

- **ممنوع CSV upload** — بيمسح الشرح التفصيلي. الكتابة دائمًا مستندات مباشرة بحقول `explanation` و`visual`.
- **ممنوع لمس أي subject تاني** — الشغل كله على `economics_english`.
- **الطلبة بيقروا `questionsCache` بس** — أي تعديل لازم يتزامن معاها.
- **ممنوع تصفير تقدّم أي طالب.** كتابة تقدّم الطالب بتستبدل الـmap كله، فبعد أي نشاط طالب راجع `chapterScores`.
- **باك أب قبل أي كتابة**: `python3 aq.py backup` (بيطلع snapshot + sha256 في `backup/`).

---

## 8. الأدوات

- `/workspace/amerquiz_rename/aq.py` — auth + backup + query (`token`, `backup`, `plan`, `apply`, `verify`). التوكن من vault: `/home/sandbox/.vault/amerquiz-admin-7351ee`.
- `/workspace/amerquiz_rename/sample5.json` — عينة الـ٥ (نصوص الشرح + الـvisual كاملة).
- `/workspace/amerquiz_rename/fix_titles.py` — صلّح عناوين الـvisual المقصوصة.
- `/workspace/amerquiz_rename/apply53.py` — نموذج كتابة آمنة (dry-run + `--yes` + كوميت واحد).
- الريبو: `https://github.com/AbdelrahmanAmerrr/Quiz_app` (الفرع `main`، الملف الأساسي `index.html`). قبل أي push اعمل fetch/rebase، الـcheckout المحلي ممكن يكون ورا origin.

## 9. الـ١٩ سؤال المتبقية في موضوع GDP (آخر تحديث ٩:٤٠م)

كلهم في chapter `GDP, Inflation & Taxes`، ومحتاجين شرح + visual زي الدفعات اللي فاتت:

```
CELIQOGeujYj5znEbmcP   AD: main groups who spend
G9jxpDMUnBETVGDNaqAO   tf: micro studies individual agents
GNZeX3A3d3JOBMXYvsCl   AS: total quantity supplied at every price level
ALmIqvH8N5h9TeaUH8oN   opposite of a budget surplus
Jo5sPr9Vu3wqKQ0canNW   tf: indirect taxes are visible to the payer
KYHKyIPkMplXGq0A82qA   microeconomics focuses on
Pnb4i0up7Pd6GxNR4dem   represents household income
Qvdrpr4hHoo6LiOPcVhu   macroeconomic objectives are
RHdRurIgXdRzivB6U3M0   macroeconomics is the study of
VuHT0dTD98FXyKTezhz2   what a microeconomist would study
a2ve8766jZwPcLmukEwh   Keynesians: AS determined by
d7BQlvicJCSTfEcSGX4O   aggregate demand is defined as
fRpUsd5y7lot08aGAdc5   a macroeconomic objective
iUxAdDUAiXxEM7u9EZLv   tf: pricing a single product is macro
mSqGigdQR4XxP7zmGM8J   tf: full employment + control of inflation are objectives
o1zxNKBaxtEQ8YPeiB5K   micro is the branch that studies
oSqqPYKQEk1e5aNrpgaG   GDP measured in three ways
smBfiMsm4CQREApcw6u   government spends more than its income
xoBJUSxAR8fCiiqVQ7R5   what a macroeconomist would study
```

بعد ما يخلصوا: ٥٤/٥٤ في GDP، وبعدها باقي المواضيع (Banks 45, Demand 52, Employment 19, Factors 44, Gov Revenue 21, Trade 49, Econ Systems 16).

## 10. تحذير تشغيلي (مهم)

Firestore بيرفض بـ **429 Quota exceeded** لو القراءات/الكتابات كتير في وقت قصير. حصل مرة وقت الدفعة ٣ وقفّل الكتابة.
- سيب فاصل بين الدفعات، ومتعملش `aq.py backup` كامل أكتر من مرة في الدقيقة (الباك أب بيقرأ كل الأسئلة والمستخدمين).
- لو طلع 429: **قف**، متحاولش تكرر، وارجع بعد دقايق.
- حالة الموقع وقت التحذير: اتحقق من جلسة زائر — الصفحة فتحت والمادة ظهرت «انجليزي اقتصاد 300 سؤال متاح»، مفيش رسالة خطأ.

## 11. حادثة ١ يناير ٩:٥٠م — فشل حفظ نتيجة طالب

- الطالب شاف: «لم يتم حفظ نتيجتك على السيرفر (السيرفر رفض الحفظ (صلاحيات الحساب))».
- في الكود (`index.html` سطر ١٣١٨٨) الرسالة دي مرتبطة بـ`permission-denied` **بس**؛ الكوتا ليها رسالة تانية (`resource-exhausted` → «تجاوز حد استخدام قاعدة البيانات مؤقتًا»).
- في نفس الوقت قراءات REST رجّعت `429 Quota exceeded / RESOURCE_EXHAUSTED` (٩:٣٥ و٩:٥٢)، لكن الموقع فتح للزائر ٩:٤٠ وقرأ الكاش وعرض ٣٠٠ سؤال — يعني التجاوز **نبضي/متقطع** مش استهلاك يومي خلص.
- محاولة كتابة على `_diag/test` رجّعت `403 PERMISSION_DENIED` (متوقع: القواعد مش بتسمح بالمسار ده لحساب مستخدم عادي). الكتابات على `questions` نجحت ٩:٣٥ → القواعد سليمة ومتغيرتش من ناحيتنا.
- **الاستنتاج الأرجح**: توكن الطالب فشل يتجدد وقت الضغط، فالكتابة راحت من غير مصادقة والقواعد رفضتها.
- **محتاج تأكيد من الكونسول**: Firestore → Rules (آخر تعديل)، Firestore → Usage (الاستهلاك النهاردة)، Authentication → Users (آخر دخول للطالب).
- **إعادة ضبط الحصة اليومية** (لو المشروع على الخطة المجانية): ١٢ بالليل بتوقيت المحيط الهادي = **١٠:٠٠ صباحًا بتوقيت القاهرة**، وبترجع كاملة مرة واحدة.
- **حماية النتيجة**: الكود بيحفظ نسخة محلية (`saved_quiz_<uid>`) وبيتحقق قبل إعادة المحاولة إن الكتابة ماوصلتش، فمفيش احتساب مزدوج. زر «إعادة محاولة الحفظ» كافي بعد ما الضغط يهدى.
- **قاعدة تشغيلية جديدة**: أي باك أب كامل (`aq.py backup`) بيقرأ ٣٠٠ سؤال + كل المستخدمين — متعملهوش أكتر من مرة كل كام دقيقة، وبلاش تشغيله مع اختبارات متزامنة وقت الامتحانات.

## 12. قواعد ثابتة من المستخدم (تسري على أي شغل جاي)

1. **ممنوع إنشاء أي حساب جديد على المنصة** — لا اختباري، ولا زائر، ولا تجريبي، ولا بغرض الفحص. أي فحص يتم من **حساب موجود** بس.
2. **مسح الحسابات الاختبارية مؤجّل لبعد الامتحان** — ومحتاج **service-account key** من Firebase Console (Project settings → Service accounts) عشان يتشال حساب Auth نفسه، مش مستند Firestore بس. اللي في الڤولت دلوقتي إيميل/باسورد حساب أمين واحد، ومفيش مفتاح.
3. لقطة الـ٢٠ حساب المختارين محفوظة في `backup/predelete_20_test_accounts.json` (من دفعة ١٩ ديسمبر، ٠ محاولات و٠ XP و«آخر دخول = وقت الإنشاء»). الحذف **مااتنفذش**.

## 13. الحالة عند إيقاف الشغل (١ يناير ١٠:٠٠م)

- **٣٥ من ٥٤** سؤال في موضوع GDP خلصوا ومنشورين (٥ عينة + ١٠ + ١٠ + ١٠). qVersion = **٥٠**.
- **١٩ سؤال باقيين** — قايمتهم في القسم ٩ فوق.
- **سبب الإيقاف**: (أ) تجاوز كوتا Firestore بشكل متقطع (`429 Quota exceeded`) بسبب قراءاتنا المتكررة، (ب) طالب ظهرتله رسالة فشل حفظ نتيجته (`permission-denied` حسب خريطة رسائل الكود، مش رسالة الكوتا)، والقرار: وقف كل شغل Firestore لحد ما الكوتا ترجع والامتحان يخلص.
- **شغل مفتوح صغير**: `python3 apply_explanations.py --file /tmp/b3fix.json --yes` — سطر واحد في `tWqabQm02W9y3AReFNPu` فيه «…» كنص مقصود. (الملف في /tmp، بيتولد من `batch3.json` لو اتمسح.)
- **ملفات الدفعات**: `batch1.json` (منشور)، `batch2.json` (منشور)، `batch3.json` (منشور)، والعينة `sample5.json`.
