// /api/generate-questions.js
// Vercel Serverless Function — يستقبل صورة/صور منهج + مادة، ويرجّع أسئلة مقترحة من Gemini.
// ✅ تحديث: يدعم الآن مصفوفة صور (imagesBase64) لدعم دفعات صفحات PDF بجانب الصورة المفردة القديمة (imageBase64).
// ✅ تحديث: يدعم customNote — ملاحظة نصية اختيارية من الأدمن تُضاف لتعليمات الذكاء الاصطناعي (مثال: تنويع طول الخيارات).
// ✅ تحديث: لو السؤال يعتمد على جدول/شكل ظاهر في الصورة (زي جدول مسألة النقل) بيرجّع معاه حقل figure
//    بيعيد بناء الجدول كبيانات منظمة (مش صورة)، والمنصة هي اللي بتعرضه وتحسب الحل.
// ✅ تحديث: بدائل تلقائية للموديلات (لكل موديل حصة مجانية مستقلة) وتخطّي أي موديل اتشال من Google.
// الأمان: يتحقق من Firebase ID Token ومن وجود الـ uid داخل مجموعة admins قبل أي نداء لـ Gemini،
// حتى لا يقدر أي زائر يكتشف رابط الـ API ويستهلك حصتك المجانية.

const admin = require('firebase-admin');

if (!admin.apps.length) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

// نفس أسماء المواد المستخدمة في AmerQuiz.html (fixedSubjects) — للعرض داخل الـ prompt فقط
const SUBJECT_LABELS = {
    databases: "قواعد البيانات",
    structured_programming: "البرمجة الهيكلية",
    corporate_accounting: "محاسبة شركات",
    operations_management: "إدارة الانتاج والعمليات",
    economics_english: "انجليزي اقتصاد"
};

// حماية إضافية بجانب حد الدفعة المضبوط بالفرونت (لو حد استدعى الـ API مباشرة)
const MAX_IMAGES_PER_REQUEST = 4;
const MAX_QUESTIONS_PER_REQUEST = 15;
const MAX_NOTE_LENGTH = 300;
const MAX_FIGURE_JSON_LENGTH = 3000;

// الموديلات بالترتيب (الأفضل جودة أولاً). أسماء Gemini بتتغيّر كتير: الموديل اللي اتشال بيتتخطّى لوحده،
// وتقدر تغيّر القايمة بمتغير البيئة GEMINI_QUESTION_MODELS (أسماء مفصولة بفاصلة) من غير تعديل الكود.
const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'];
function getModels() {
    const env = String(process.env.GEMINI_QUESTION_MODELS || '').split(',').map(x => x.trim()).filter(Boolean);
    return env.length ? env : DEFAULT_MODELS;
}
const deadUntil = new Map();
const isDead = (m) => (deadUntil.get(m) || 0) > Date.now();
const markDead = (m, sec) => deadUntil.set(m, Date.now() + sec * 1000);

// فحص الشكل/الجدول المرفق: نقبل نوعين بس (مسألة نقل / جدول عادي) بنفس قواعد المنصة
function validateFigure(f) {
    if (!f || typeof f !== 'object' || Array.isArray(f)) return false;
    if (JSON.stringify(f).length > MAX_FIGURE_JSON_LENGTH) return false;
    if (f.type === 'table') {
        return Array.isArray(f.cols) && f.cols.length >= 1 && f.cols.length <= 7 &&
            Array.isArray(f.rows) && f.rows.length >= 1 && f.rows.length <= 12 &&
            f.rows.every(r => Array.isArray(r) && r.length <= 7);
    }
    if (f.type === 'transport') {
        const r = f.rows, c = f.cols;
        if (!Array.isArray(r) || !Array.isArray(c) || r.length < 2 || r.length > 6 || c.length < 2 || c.length > 6) return false;
        const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(x => typeof x === 'number' && isFinite(x) && x >= 0);
        if (!nums(f.costs, r.length * c.length) || !nums(f.supply, r.length) || !nums(f.demand, c.length)) return false;
        if (f.supply.reduce((a, b) => a + b, 0) !== f.demand.reduce((a, b) => a + b, 0)) return false; // غير متوازنة = غالباً قراءة غلط
        if (f.method && !['least_cost', 'nw_corner', 'vogel'].includes(f.method)) return false;
        if (f.labels && (!Array.isArray(f.labels) || f.labels.length !== r.length * c.length)) return false;
        return true;
    }
    return false;
}

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        // ── ١) التحقق من هوية الأدمن ──
        const authHeader = req.headers.authorization || '';
        const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
        if (!idToken) {
            return res.status(401).json({ error: 'مفقود رمز الدخول (يرجى تسجيل الدخول من جديد)' });
        }

        let decoded;
        try {
            decoded = await admin.auth().verifyIdToken(idToken);
        } catch (e) {
            return res.status(401).json({ error: 'رمز الدخول غير صالح أو منتهي' });
        }

        const db = admin.firestore();
        const adminDoc = await db.collection('admins').doc(decoded.uid).get();
        if (!adminDoc.exists) {
            return res.status(403).json({ error: 'هذا الحساب لا يملك صلاحية أدمن' });
        }

        // ── ٢) قراءة وتحقق أساسي من المدخلات ──
        // دعم الشكل القديم (imageBase64 مفرد) والجديد (imagesBase64 مصفوفة) معاً للتوافق العكسي
        const { imageBase64, imagesBase64, subject, count, customNote } = req.body || {};
        const imagesList = Array.isArray(imagesBase64) && imagesBase64.length
            ? imagesBase64
            : (imageBase64 ? [imageBase64] : []);

        if (!imagesList.length || !subject || !SUBJECT_LABELS[subject]) {
            return res.status(400).json({ error: 'صورة واحدة على الأقل والمادة مطلوبتان (مادة غير معروفة؟)' });
        }
        if (imagesList.length > MAX_IMAGES_PER_REQUEST) {
            return res.status(400).json({ error: `الحد الأقصى ${MAX_IMAGES_PER_REQUEST} صور/صفحات بالنداء الواحد` });
        }

        const questionCount = Math.min(Math.max(parseInt(count, 10) || 5, 1), MAX_QUESTIONS_PER_REQUEST);

        const imageParts = [];
        for (const img of imagesList) {
            const match = String(img).match(/^data:(image\/\w+);base64,(.+)$/);
            if (!match) {
                return res.status(400).json({ error: 'صيغة إحدى الصور غير صالحة' });
            }
            imageParts.push({ inline_data: { mime_type: match[1], data: match[2] } });
        }

        const safeNote = typeof customNote === 'string' ? customNote.trim().slice(0, MAX_NOTE_LENGTH) : '';

        // ── ٣) بناء الطلب لـ Gemini ──
        const subjectLabel = SUBJECT_LABELS[subject];
        const pagesNote = imageParts.length > 1
            ? `مرفق ${imageParts.length} صور تمثل صفحات متتالية من نفس المصدر — اعتبرها محتوى واحد متصل.`
            : '';

        const prompt = `أنت مساعد متخصص في إعداد أسئلة اختبارات جامعية باللغة العربية من محتوى صورة/صفحات منهج دراسي.
المادة: ${subjectLabel}
${pagesNote}
المطلوب: استخرج حتى ${questionCount} سؤال بناءً فقط على المحتوى الفعلي الموجود في الصور المرفقة.

القواعد الإلزامية:
- لكل سؤال اختيار من متعدد: أعطِ بالضبط 4 خيارات (options)، واحد منها صحيح فقط.
- لكل سؤال صح/خطأ: أعطِ خيارين فقط بالضبط: ["صح", "خطأ"].
- answer يجب أن يطابق نص أحد الخيارات حرفياً تماماً (نفس الحروف والمسافات تماماً).
- مهم جداً: نوّع طول الخيارات الأربعة بشكل عشوائي وواقعي — لا تجعل الخيار الصحيح هو الأطول دائماً ولا في نفس الترتيب دائماً (وزّع مكانه عشوائياً بين الخيارات). اجعل الخيارات الخاطئة معقولة وقريبة بالطول من الخيار الصحيح.
- ممنوع اختراع معلومات غير موجودة في الصور. لو المحتوى غير كافٍ لعدد الأسئلة المطلوب، أرجع عدد أقل بدل الاختلاق.
- لو السؤال يعتمد على جدول أو شكل ظاهر في الصورة (مثل جدول مسألة نقل أو جدول بيانات)، لا تكتب الجدول داخل نص السؤال: اكتب نص السؤال فقط (مع الإشارة للخلية أو البند المطلوب)، وأضف حقل figure يعيد بناء الجدول بدقة من الصورة بإحدى الصيغتين فقط:
  أ) مسألة النقل (جدول تكاليف نقل بين مصانع ومناطق تسويق، والسؤال بطريقة أقل التكاليف أو الركن الشمالي الغربي أو فوجل):
  {"type":"transport","title":"مسألة النقل","method":"least_cost","rows":["A1","A2","A3"],"cols":["B1","B2","B3"],"corner":"المصانع / المناطق","costs":[14,9,5,10,8,12,13,7,3],"labels":["C","D","E","F","G","H","I","J","K"],"supply":[90,130,180],"demand":[150,120,130],"hl":["F"]}
  - costs: أرقام التكاليف داخل الخلايا صفاً صفاً بنفس ترتيب ظهورها من اليسار لليمين (عددها = الصفوف × الأعمدة). النقل أرقام فقط بدون حروف.
  - labels: الحروف المكتوبة تحت أرقام الخلايا (إن وُجدت) بنفس ترتيب costs، وإلا احذف الحقل.
  - supply: طاقة كل مصنع (العمود الأخير "الإجمالي")، وdemand: طاقة كل منطقة (الصف الأخير). لازم مجموع supply = مجموع demand، ولو لم يتساويا فأعد قراءة الأرقام بعناية.
  - method: least_cost لو السؤال بطريقة أقل التكاليف، وnw_corner لو الركن الشمالي الغربي، وvogel لو طريقة فوجل (VAM / تقريب فوجل). لو الطريقة المطلوبة غير ذلك استخدم الصيغة (ب).
  - hl: الخلية التي يسأل عنها السؤال (حرفها من labels، أو رقمها من 0).
  - لا تضع الحل ولا الكميات المشحونة داخل figure: هو بيانات المسألة فقط، والمنصة تحسب الحل بنفسها.
  ب) جدول عادي: {"type":"table","title":"عنوان","name":"اسم الجدول","cols":["..."],"rows":[["..."]],"hr":[أرقام الصفوف المطلوب تمييزها]}
  - الجدول بحد أقصى 7 أعمدة و12 صفاً. اكتب الأرقام والنصوص كما هي في الصورة.
  - احسب الإجابة الصحيحة (answer) بخطوات دقيقة من بيانات الجدول؛ الأدمن سيراجعها مع الحل المحسوب.
  - لا تضف figure لأي سؤال لا يعتمد على جدول أو شكل.${safeNote ? `\n- ملاحظة إضافية من الأدمن يجب مراعاتها بدقة: "${safeNote}"` : ''}
- أعد الإجابة بصيغة JSON فقط، بدون أي نص أو شرح قبله أو بعده، وبدون علامات backticks أو كلمة json، بالضبط بهذا الشكل (figure اختياري):
[{"question":"...","options":["...","...","...","..."],"answer":"...","explanation":"...","figure":{...}}]`;

        // ── ٤) نداء Gemini مع بدائل تلقائية ──
        const models = getModels();
        let geminiResponse = null;
        let sawQuota = false;
        let lastHardError = null;

        for (const model of models) {
            if (isDead(model)) { sawQuota = true; continue; }
            const r = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                { text: prompt },
                                ...imageParts
                            ]
                        }],
                        generationConfig: { temperature: 0.4 }
                    })
                }
            );
            if (r.ok) { geminiResponse = r; break; }

            let errJson = null;
            try { errJson = await r.json(); } catch (e) { /* الرد مش JSON صالح */ }
            const errMsg = String(errJson?.error?.message || '');
            const status = errJson?.error?.status;

            if (r.status === 429 || status === 'RESOURCE_EXHAUSTED' || r.status === 503) {
                sawQuota = true;
                markDead(model, 60);
                continue;
            }
            if (r.status === 404 || /no longer available|not found|is not supported|deprecated/i.test(errMsg)) {
                markDead(model, 6 * 3600); // موديل اتشال أو اسمه غلط: نتخطّاه ونكمل بالباقي
                continue;
            }
            // نكتفي بأول 150 حرف من رسالة جوجل الحقيقية بدل تفريغها كاملة (كانت تملأ الشاشة)
            lastHardError = 'فشل الاتصال بخدمة الذكاء الاصطناعي' + (errMsg ? ': ' + errMsg.slice(0, 150) : ` (رمز الخطأ: ${r.status})`);
            break;
        }

        if (!geminiResponse) {
            if (lastHardError) return res.status(502).json({ error: lastHardError });
            return res.status(502).json({
                error: sawQuota
                    ? '⏳ تم تجاوز الحد المجاني المسموح من Gemini مؤقتاً. انتظر دقيقة وحاول مرة أخرى.'
                    : 'لا يوجد موديل Gemini متاح حالياً. حدّث قايمة الموديلات في GEMINI_QUESTION_MODELS.'
            });
        }

        const geminiData = await geminiResponse.json();
        let rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        rawText = rawText.replace(/```json|```/g, '').trim();

        let questions;
        try {
            questions = JSON.parse(rawText);
        } catch (e) {
            return res.status(502).json({ error: 'رد غير قابل للقراءة من الذكاء الاصطناعي، جرّب مرة أخرى أو بصورة أوضح' });
        }

        if (!Array.isArray(questions)) {
            return res.status(502).json({ error: 'صيغة غير متوقعة من الذكاء الاصطناعي' });
        }

        // ── ٤) تحقق أساسي: نتجاهل أي سؤال ناقص أو answer لا يطابق أحد الخيارات ──
        const validQuestions = questions
            .filter(q =>
                q && typeof q.question === 'string' && q.question.trim() &&
                Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4 &&
                typeof q.answer === 'string' &&
                q.options.map(o => String(o).trim()).includes(q.answer.trim())
            )
            .map(q => {
                const item = {
                    question: q.question.trim(),
                    options: q.options.map(o => String(o).trim()),
                    answer: q.answer.trim(),
                    explanation: typeof q.explanation === 'string' ? q.explanation.trim() : ''
                };
                // الشكل المرفق: لو غير صالح (جدول غير متوازن مثلاً) نشيله بدل ما نرجّع بيانات غلط، والسؤال نفسه يفضل
                if (q.figure && validateFigure(q.figure)) item.figure = q.figure;
                else if (q.figure) item.figureFailed = true; // حاول يستخرج جدول بس القراءة غير صالحة: الأدمن لازم يعرف
                return item;
            });

        return res.status(200).json({ questions: validQuestions, subject });

    } catch (err) {
        return res.status(500).json({ error: 'خطأ داخلي في الخادم: ' + err.message });
    }
};
