// AHdigital — Oila xotira kitobi (sinov versiyasi: faqat Abdulhamid yaratgan oilalar uchun)
//
// Qanday ishlaydi:
//  1. Abdulhamid Kitob botiga yozadi: /yangi Xamidullayevlar oilasi  → kitob yaratiladi, 2 ta havola:
//       • taklif havolasi (t.me/<bot>?start=kt_<id>) — buvi-buvalar va qarindoshlarga yuboriladi;
//       • kitob sahifasi (maxfiy kalit bilan) — hikoyalarni o'qish, tuzatish, chop etish.
//  2. Buvijon havolani ochadi → botga ovozli xabarda hikoya aytadi. /savol — bot hikoya uchun savol beradi.
//  3. Ovoz matnga aylantiriladi (ELEVENLABS_API_KEY bo'lsa — ElevenLabs Speech-to-Text). Kalit bo'lmasa —
//     ovoz saqlanadi, matnni sahifada qo'lda yozish mumkin.
//  4. Sahifada «Kitobni ko'rish» — muqova, mundarija va boblar; brauzerdan PDF qilib chop etiladi.
//
// Maxfiylik: ovozning o'zi Telegram'da qoladi (bizda faqat file_id). Matnlar va ismlar faqat kalit egasiga ko'rinadi.
// Saqlanadi: store → "kitoblar" = { <id>: kitob }. Kalit faqat SHA-256 ko'rinishida.

const crypto = require("crypto");

const KEY = "kitoblar";
const MAX_STORIES = 300;
// Tarif: dastlabki 3 ta hikoya bepul; to'langandan keyin (149 000 so'm) — jami 5 soatgacha ovoz
const FREE_STORIES = 3;
const PAID_VOICE_SEC = 5 * 3600;
const PRICE = "149 000 so'm";
const MAX_VOICE_SEC = 15 * 60;          // 15 daqiqadan uzun ovoz qabul qilinmaydi (matnga aylantirish pullik)
const SITE = () => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || process.env.SITE_URL || "https://www.ah-digital.uz").replace(/\/$/, "");
const sha = s => crypto.createHash("sha256").update(String(s)).digest("hex");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const validId = id => /^[a-z0-9]{6,12}$/.test(String(id || ""));
const today = (t = Date.now()) => new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10);

// Hikoya uchun savollar (/savol). Javob — keyingi ovozli xabar, savol esa bobning sarlavhasi bo'ladi.
const QUESTIONS = [
  "Bolaligingiz qayerda o'tgan? O'sha uy va hovli qanday edi?",
  "Bolaligingizdagi eng sevimli o'yiningiz qaysi edi?",
  "Maktabdagi eng esda qolgan kuningiz haqida aytib bering.",
  "Ota-onangiz qanday odamlar edi? Ulardan nimani o'rgangansiz?",
  "Birinchi ishingiz qanday bo'lgan?",
  "Turmush o'rtog'ingiz bilan qanday tanishgansiz?",
  "To'yingiz qanday o'tgan?",
  "Farzandlaringiz kichikligidagi bir kulgili voqeani eslang.",
  "Hayotingizdagi eng qiyin payt qaysi edi va undan qanday o'tdingiz?",
  "Eng katta quvonchingiz nima bo'lgan?",
  "Oilamizda qaysi taom yoki an'ana sizdan qolgan?",
  "Siz yoshligingizda hayot hozirgidan nimasi bilan farq qilardi?",
  "Qaysi joyga sayohat qilgansiz yoki borishni orzu qilgansiz?",
  "Nevaralaringizga qanday maslahat berasiz?",
  "Bizning oilamiz haqida nevaralar albatta bilishi kerak bo'lgan bir narsa."
];
const QUESTIONS_I18N = {
  uz: QUESTIONS,
  ru: [
    "Где прошло ваше детство? Каким был тот дом и двор?",
    "Какая была ваша любимая игра в детстве?",
    "Расскажите о самом запоминающемся дне в школе.",
    "Какими людьми были ваши родители? Чему вы у них научились?",
    "Какой была ваша первая работа?",
    "Как вы познакомились со своим супругом (супругой)?",
    "Как прошла ваша свадьба?",
    "Вспомните смешной случай, когда ваши дети были маленькими.",
    "Какой момент в жизни был самым трудным и как вы его пережили?",
    "Какая была ваша самая большая радость?",
    "Какое блюдо или традиция в нашей семье пошли от вас?",
    "Чем жизнь в вашей молодости отличалась от сегодняшней?",
    "Где вы путешествовали или куда мечтали поехать?",
    "Какой совет вы дадите внукам?",
    "Что о нашей семье внуки обязательно должны знать?"
  ],
  en: [
    "Where did you grow up? What was that house and yard like?",
    "What was your favourite game as a child?",
    "Tell us about your most memorable day at school.",
    "What kind of people were your parents? What did you learn from them?",
    "What was your first job like?",
    "How did you meet your husband or wife?",
    "What was your wedding like?",
    "Remember a funny moment from when your children were little.",
    "What was the hardest time in your life, and how did you get through it?",
    "What was your greatest joy?",
    "Which dish or tradition in our family comes from you?",
    "How was life different when you were young?",
    "Where have you travelled, or where did you dream of going?",
    "What advice would you give your grandchildren?",
    "One thing about our family that the grandchildren must know."
  ]
};

// Qarindoshlarga boradigan xabarlar (uz / ru / en)
const KT = {
  uz: {
    notFound: "Bu kitob topilmadi. Havolani tekshiring.",
    welcome: (ism, nomi) => `Assalomu alaykum, ${ism}! 📖\n\nSiz «${nomi}» — oilaviy xotira kitobiga qo'shildingiz.\n\n🎙 Menga ovozli xabarda hayotingizdan bir voqeani aytib bering. Har bir hikoya kitobning bir bobi bo'ladi.\n\n❓ Nima haqida gapirishni bilmasangiz — /savol bosing, men savol beraman.\n🌐 Til — /til\n🚪 Chiqish — /chiqish`,
    left: nomi => `Siz «${nomi}» kitobidan chiqdingiz. Hikoyalaringiz kitobda qoladi. Rahmat!`,
    question: q => `❓ ${q}\n\n🎙 Javobni ovozli xabarda ayting — shoshilmang, qancha uzun bo'lsa ham bo'ladi (15 daqiqagacha).`,
    full: "Kitob to'ldi. Abdulhamidga yozing.",
    tooLong: "Bu xabar juda uzun (15 daqiqadan ko'p). Iltimos, bo'lib-bo'lib yuboring.",
    trialEnd: (n, price, link) => `🎁 Bepul sinov tugadi: kitobga ${n} ta hikoya yozildi, ular saqlangan.\n\nKitobni davom ettirish uchun uni ochgan oila a'zosi to'lovni amalga oshirishi kerak — ${price} (5 soatgacha ovozli hikoya).${link ? `\n\n💳 To'lash: ${link}` : ""}\n\nTo'lovdan keyin shu yerda davom etasiz.`,
    voiceCap: "Kitobning ovoz chegarasi (5 soat) tugadi. Hikoyani yozma ko'rinishda yuborishingiz mumkin yoki Abdulhamidga yozing.",
    savedManual: "✅ Hikoyangiz saqlandi. Rahmat!\n\nMatnini keyinroq kitobga yozib qo'yamiz. Yana hikoya aytsangiz bo'ladi — /savol",
    working: "⏳ Qabul qilindi — matnga aylantiryapman, biroz kuting…",
    wrote: t => `✅ Yozib oldim:\n\n«${t}»\n\nXato joylari bo'lsa, kitob sahifasida tuzatiladi. Yana hikoya — /savol`,
    saved: "✅ Hikoyangiz saqlandi. Rahmat!",
    savedLater: "✅ Hikoyangiz saqlandi. Matnini keyinroq yozib qo'yamiz. Rahmat!",
    written: "✅ Yozma hikoyangiz kitobga qo'shildi. Rahmat!",
    help: nomi => `📖 «${nomi}»\n\n🎙 Hikoyani ovozli xabarda yuboring (yoki uzunroq qilib yozing).\n❓ /savol — men savol beraman\n🌐 /til — tilni o'zgartirish\n🚪 /chiqish — kitobdan chiqish`
  },
  ru: {
    notFound: "Книга не найдена. Проверьте ссылку.",
    welcome: (ism, nomi) => `Здравствуйте, ${ism}! 📖\n\nВы присоединились к семейной книге воспоминаний «${nomi}».\n\n🎙 Расскажите мне голосовым сообщением какой-нибудь случай из вашей жизни. Каждая история станет главой книги.\n\n❓ Не знаете, о чём рассказать — нажмите /savol, я задам вопрос.\n🌐 Язык — /til\n🚪 Выйти — /chiqish`,
    left: nomi => `Вы вышли из книги «${nomi}». Ваши истории остаются в книге. Спасибо!`,
    question: q => `❓ ${q}\n\n🎙 Ответьте голосовым сообщением — не торопитесь, можно сколько угодно долго (до 15 минут).`,
    full: "Книга заполнена. Напишите Абдулхамиду.",
    tooLong: "Сообщение слишком длинное (больше 15 минут). Пожалуйста, отправьте по частям.",
    trialEnd: (n, price, link) => `🎁 Бесплатный период закончился: в книгу записано ${n} истории, они сохранены.\n\nЧтобы продолжить, член семьи, который создал книгу, должен оплатить — ${price} (до 5 часов голосовых историй).${link ? `\n\n💳 Оплатить: ${link}` : ""}\n\nПосле оплаты продолжите здесь же.`,
    voiceCap: "Лимит голоса в книге (5 часов) исчерпан. Можно отправить историю текстом или написать Абдулхамиду.",
    savedManual: "✅ Ваша история сохранена. Спасибо!\n\nТекст добавим в книгу позже. Можете рассказать ещё — /savol",
    working: "⏳ Принято — перевожу в текст, подождите немного…",
    wrote: t => `✅ Записал:\n\n«${t}»\n\nОшибки можно исправить на странице книги. Ещё история — /savol`,
    saved: "✅ Ваша история сохранена. Спасибо!",
    savedLater: "✅ Ваша история сохранена. Текст запишем позже. Спасибо!",
    written: "✅ Ваша письменная история добавлена в книгу. Спасибо!",
    help: nomi => `📖 «${nomi}»\n\n🎙 Отправьте историю голосовым сообщением (или напишите подробно).\n❓ /savol — я задам вопрос\n🌐 /til — сменить язык\n🚪 /chiqish — выйти из книги`
  },
  en: {
    notFound: "This book was not found. Please check the link.",
    welcome: (ism, nomi) => `Hello, ${ism}! 📖\n\nYou have joined «${nomi}», a family memory book.\n\n🎙 Tell me a story from your life in a voice message. Each story becomes a chapter of the book.\n\n❓ Not sure what to talk about? Tap /savol and I'll ask you a question.\n🌐 Language — /til\n🚪 Leave — /chiqish`,
    left: nomi => `You have left «${nomi}». Your stories stay in the book. Thank you!`,
    question: q => `❓ ${q}\n\n🎙 Answer in a voice message — take your time, it can be as long as you like (up to 15 minutes).`,
    full: "The book is full. Please contact Abdulhamid.",
    tooLong: "This message is too long (over 15 minutes). Please send it in parts.",
    trialEnd: (n, price, link) => `🎁 The free trial has ended: ${n} stories were added to the book and they are saved.\n\nTo continue, the family member who created the book needs to pay — ${price} (up to 5 hours of voice stories).${link ? `\n\n💳 Pay: ${link}` : ""}\n\nAfter payment you can continue right here.`,
    voiceCap: "The book's voice limit (5 hours) has been reached. You can send the story as text or contact Abdulhamid.",
    savedManual: "✅ Your story has been saved. Thank you!\n\nWe will add the text to the book later. You can tell another story — /savol",
    working: "⏳ Received — turning it into text, please wait…",
    wrote: t => `✅ Here is what I wrote down:\n\n«${t}»\n\nAny mistakes can be fixed on the book page. Another story — /savol`,
    saved: "✅ Your story has been saved. Thank you!",
    savedLater: "✅ Your story has been saved. We will add the text later. Thank you!",
    written: "✅ Your written story has been added to the book. Thank you!",
    help: nomi => `📖 «${nomi}»\n\n🎙 Send your story as a voice message (or write it out in detail).\n❓ /savol — I'll ask a question\n🌐 /til — change language\n🚪 /chiqish — leave the book`
  }
};
const LANGS = ["uz", "ru", "en"];
const langOf = from => { const c = String((from && from.language_code) || ""); return c.startsWith("ru") ? "ru" : c.startsWith("en") ? "en" : "uz"; };
const PRICES = { uz: "149 000 so'm", ru: "149 000 сум", en: "149,000 UZS" };

// Sahifalar matni (kitob tahrirlash sahifasi va kitobning o'zi) — uz / ru / en
const KP = {
  uz: {
    family: "oilaviy kitob", brand: "AHdigital · Oila xotira kitobi", invite: "Qarindoshlarni taklif qilish", inviteSub: "Bu havolani buvi-buvalar va qarindoshlarga yuboring — ular botga ovozli xabarda hikoya aytadi:",
    view: "📖 Kitobni ko'rish va chop etish", badKey: "Kalit noto'g'ri: botdan kelgan to'liq havolani oching.", err: "Xato", noKey: "Kalit yo'q: botdan kelgan to'liq havolani oching.",
    st_kutilmoqda: "⏳ matnga aylantirilmoqda", st_qolda: "✍️ matnini yozing", st_matn: "✅ matn bor", noBot: "(bot nomi aniqlanmagan)", joined: "Qo'shilganlar: ", noone: "Hali hech kim qo'shilmagan.",
    noStories: "Hali hikoya yo'q. Taklif havolasini yuboring.", chapter: "{n}-bob", min: "daq", titlePh: "Sarlavha (masalan: Bolaligim)", textPh: "Hikoya matni", save: "Saqlash", saved: "{n}-bob saqlandi.",
    listen: "▶ Ovozini eshitish", del: "O'chirish", delSure: "O'chirish uchun «O'chirish»ni yana bir marta bosing.",
    print: "🖨 PDF qilib saqlash / chop etish", loading: "Yuklanmoqda…", badKeyShort: "Kalit noto'g'ri.", errShort: "Xato.", memories: "Oilamiz xotiralari", told: "{n} aytib bergan hikoyalar",
    toc: "Mundarija", story: "{n}-hikoya", noText: "Hali matnli hikoya yo'q.", nf: "Kitob topilmadi"
  },
  ru: {
    family: "семейная книга", brand: "AHdigital · Семейная книга воспоминаний", invite: "Пригласить родственников", inviteSub: "Отправьте эту ссылку бабушкам, дедушкам и родственникам — они расскажут боту истории голосовыми сообщениями:",
    view: "📖 Посмотреть и распечатать книгу", badKey: "Неверный ключ: откройте полную ссылку из бота.", err: "Ошибка", noKey: "Нет ключа: откройте полную ссылку из бота.",
    st_kutilmoqda: "⏳ переводится в текст", st_qolda: "✍️ впишите текст", st_matn: "✅ текст есть", noBot: "(имя бота не определено)", joined: "Присоединились: ", noone: "Пока никто не присоединился.",
    noStories: "Историй пока нет. Отправьте ссылку-приглашение.", chapter: "Глава {n}", min: "мин", titlePh: "Заголовок (например: Моё детство)", textPh: "Текст истории", save: "Сохранить", saved: "Глава {n} сохранена.",
    listen: "▶ Послушать голос", del: "Удалить", delSure: "Чтобы удалить, нажмите «Удалить» ещё раз.",
    print: "🖨 Сохранить в PDF / распечатать", loading: "Загрузка…", badKeyShort: "Неверный ключ.", errShort: "Ошибка.", memories: "Воспоминания нашей семьи", told: "Истории, которые рассказали: {n}",
    toc: "Содержание", story: "История {n}", noText: "Пока нет историй с текстом.", nf: "Книга не найдена"
  },
  en: {
    family: "family book", brand: "AHdigital · Family memory book", invite: "Invite relatives", inviteSub: "Send this link to grandparents and relatives — they'll tell the bot their stories in voice messages:",
    view: "📖 View and print the book", badKey: "Wrong key: open the full link from the bot.", err: "Error", noKey: "No key: open the full link from the bot.",
    st_kutilmoqda: "⏳ being transcribed", st_qolda: "✍️ type the text", st_matn: "✅ has text", noBot: "(bot name unknown)", joined: "Joined: ", noone: "Nobody has joined yet.",
    noStories: "No stories yet. Send the invitation link.", chapter: "Chapter {n}", min: "min", titlePh: "Title (for example: My childhood)", textPh: "Story text", save: "Save", saved: "Chapter {n} saved.",
    listen: "▶ Listen to the voice", del: "Delete", delSure: "Tap «Delete» once more to delete.",
    print: "🖨 Save as PDF / print", loading: "Loading…", badKeyShort: "Wrong key.", errShort: "Error.", memories: "Our family's memories", told: "Stories told by {n}",
    toc: "Contents", story: "Story {n}", noText: "No stories with text yet.", nf: "Book not found"
  }
};
const pageLang = req => { const q = String((req.query && req.query.til) || ""); if (KP[q]) return q; const a = String(req.get("accept-language") || "").toLowerCase(); return a.startsWith("ru") ? "ru" : a.startsWith("en") ? "en" : "uz"; };
const LANG_NAV = (lang, style = "") => `<p class="lng" style="${style}">${LANGS.map(l => `<a data-til="${l}" href="?til=${l}" style="color:inherit${l === lang ? ";font-weight:800;text-decoration:none" : ""}">${l.toUpperCase()}</a>`).join(" · ")}</p>
<script>document.querySelectorAll("[data-til]").forEach(a=>a.href=location.pathname+"?til="+a.dataset.til+location.hash);</script>`;

function createKitob({ store, send = async () => {}, notifyOwner = async () => {}, downloadFile = async () => null, botUsername = () => "", tolovLink = () => "", fetchFn = (...a) => fetch(...a), now = () => Date.now() }) {
  const all = () => store.get(KEY, {}) || {};
  const save = b => store.set(KEY, { ...all(), [b.id]: b });
  const get = id => (validId(id) && all()[id]) || null;
  const bookOf = chat => Object.values(all()).find(b => b.azolar && b.azolar[String(chat)]);

  function links(id, key) {
    const u = botUsername();
    return { kitob: key ? `${SITE()}/kitob/${id}#${key}` : null, taklif: u ? `https://t.me/${u}?start=kt_${id}` : null };
  }
  function create(nomi) {
    const name = String(nomi || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (name.length < 2) throw new Error("Kitob nomi kerak, masalan: /yangi Xamidullayevlar oilasi");
    let id; do id = crypto.randomBytes(5).toString("hex").slice(0, 8); while (all()[id]);
    const key = crypto.randomBytes(12).toString("base64url");
    save({ id, nomi: name, kalit: sha(key), yaratildi: new Date(now()).toISOString(), azolar: {}, hikoyalar: [], keyingiN: 1, tolangan: false, ovozSek: 0 });
    return { id, key, links: links(id, key) };
  }
  const added = b => (b.keyingiN || 1) - 1;                                              // o'chirilganlari ham sanaladi
  const voiceSec = b => b.ovozSek ?? b.hikoyalar.reduce((a, x) => a + (x.file ? x.sek || 0 : 0), 0);
  const list = () => Object.values(all()).map(b => ({ id: b.id, nomi: b.nomi, azolar: Object.keys(b.azolar || {}).length, hikoyalar: b.hikoyalar.length, tolangan: !!b.tolangan, qoshilgan: added(b), ovozDaq: Math.round(voiceSec(b) / 60) }));
  /** To'lov qilindi — kitob cheklovsiz hikoya qabul qiladi (ovoz jami 5 soatgacha) */
  /** Kitobni butunlay o'chirish (a'zolik ham ketadi). Qaytarib bo'lmaydi. */
  function removeBook(id) {
    const b = get(id); if (!b) return null;
    const m = { ...all() }; delete m[id]; store.set(KEY, m);
    return { nomi: b.nomi, hikoyalar: b.hikoyalar.length, azolar: Object.keys(b.azolar || {}).length };
  }
  /** Kitob sahifasi havolasi yo'qolsa — yangi kalit (eski havola endi ochilmaydi). Bazada faqat sha256 saqlanadi. */
  function newKey(id) {
    const b = get(id); if (!b) return null;
    const key = crypto.randomBytes(12).toString("base64url");
    b.kalit = sha(key); save(b);
    return { nomi: b.nomi, links: links(id, key) };
  }
  function markPaid(id) { const b = get(id); if (!b) return null; b.tolangan = true; b.sinovXabar = false; save(b); return b; }
  /** Yangi hikoya qabul qilinmasa — sababini qaytaradi (va egasiga bir marta xabar beradi) */
  function limitMsg(b, sec = 0, L = KT.uz) {
    if (!b.tolangan && added(b) >= FREE_STORIES) {
      if (!b.sinovXabar) { b.sinovXabar = true; save(b); notifyOwner(`📖 «${b.nomi}» — bepul sinov tugadi (${FREE_STORIES} ta hikoya). To'lovdan keyin: /tolandi ${b.id}`).catch(() => {}); }
      return L.trialEnd(FREE_STORIES, PRICES[LANGS.find(l => KT[l] === L) || "uz"], tolovLink(b.id));
    }
    if (b.tolangan && sec && voiceSec(b) + sec > PAID_VOICE_SEC) {
      notifyOwner(`📖 «${b.nomi}» — 5 soatlik ovoz chegarasi tugadi.`).catch(() => {});
      return L.voiceCap;
    }
    return null;
  }
  const keyOk = (b, key) => { if (!b || !key) return false; const x = Buffer.from(sha(key)), y = Buffer.from(b.kalit); return x.length === y.length && crypto.timingSafeEqual(x, y); };

  // ---- Ovozni matnga aylantirish (ElevenLabs Speech-to-Text) ----
  async function transcribe(buf, name = "ovoz.ogg", lang = "uz") {
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key || !buf) return null;
    const fd = new FormData();
    fd.append("model_id", process.env.KITOB_STT_MODEL || "scribe_v1");
    // lang yo'q (null) — ElevenLabs tilni o'zi aniqlaydi
    if (lang) fd.append("language_code", lang === "uz" ? process.env.KITOB_STT_LANG || "uz" : lang);
    fd.append("tag_audio_events", "false");
    fd.append("file", new Blob([buf]), name);
    const r = await fetchFn("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: fd, signal: AbortSignal.timeout(180_000) });
    if (!r.ok) {
      // Xato sababi (masalan, model yoki til noto'g'ri) — ElevenLabs javobidan, kalitsiz
      let d = "";
      try { const j = await r.json(); d = (j.detail && (j.detail.message || j.detail.status || (typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail)))) || j.message || ""; } catch {}
      throw new Error("ElevenLabs STT: HTTP " + r.status + (d ? " — " + String(d).slice(0, 160) : ""));
    }
    const j = await r.json();
    return String(j.text || "").trim();
  }

  async function addVoice(b, chat, member, file, L = KT.uz, lang = "uz") {
    const st = { n: b.keyingiN++, kim: member.ism, chat: String(chat), file: file.file_id, sek: file.duration || 0, matn: "", sarlavha: member.savol || "", sana: today(now()), holat: "kutilmoqda" };
    member.savol = "";
    b.ovozSek = voiceSec(b) + (file.duration || 0);
    b.hikoyalar.push(st); save(b);
    if (!process.env.ELEVENLABS_API_KEY) {
      st.holat = "qolda"; save(b);
      notifyOwner(`📖 Yangi hikoya (ovoz): ${member.ism} — «${b.nomi}»`).catch(() => {});
      return L.savedManual;
    }
    notifyOwner(`📖 Yangi hikoya: ${member.ism} — «${b.nomi}»`).catch(() => {});
    await send(chat, L.working).catch(() => {});
    try {
      const f = await downloadFile(file.file_id);
      const text = await transcribe(f && f.buf, f && f.name, lang);
      const cur = get(b.id), s = cur && cur.hikoyalar.find(x => x.n === st.n);
      if (!s) return null;                                                     // shu orada o'chirilgan
      s.matn = text || ""; s.holat = text ? "matn" : "qolda"; save(cur);
      return text ? L.wrote(text.length > 700 ? text.slice(0, 700) + "…" : text) : L.saved;
    } catch (e) {
      console.error("Kitob: matnga aylantirib bo'lmadi:", e.message);
      notifyOwner(`⚠️ Ovozni matnga aylantirib bo'lmadi: ${member.ism} — «${b.nomi}».\nSabab: ${String(e.message).slice(0, 200)}\nMatnni kitob sahifasida qo'lda yozish mumkin.`).catch(() => {});
      const cur = get(b.id), s = cur && cur.hikoyalar.find(x => x.n === st.n);
      if (s) { s.holat = "qolda"; save(cur); }
      return L.savedLater;
    }
  }

  /**
   * Bot xabari. Kitobga tegishli bo'lsa — javob matnini qaytaradi (bot o'zi yuboradi), aks holda null.
   * Kitob a'zosining barcha xabarlari shu yerda qoladi (AHdigital'ga yuborilmaydi), /chiqish bilan chiqadi.
   */
  // sttLang: a'zo /til bilan o'zi tanlagan til (bo'lmasa null). Telegram tili ingliz/rus bo'lsa-yu,
  // odam o'zbekcha gapirishi mumkin — shuning uchun tanlanmagan ru/en uchun nutq tili avtomatik aniqlanadi.
  async function onMessage(msg, { isOwner = false, lang: forced = null, sttLang = null } = {}) {
    const chat = msg.chat.id, text = String(msg.text || "").trim(), ism = (msg.from && msg.from.first_name) || "Qarindosh";
    const lang = LANGS.includes(forced) ? forced : langOf(msg.from), L = KT[lang];
    const m = text.match(/^\/start kt_([a-z0-9]{6,12})$/);
    if (m) {
      const b = get(m[1]);
      if (!b) return L.notFound;
      const old = bookOf(chat);
      if (old && old.id !== b.id) { delete old.azolar[String(chat)]; save(old); }
      b.azolar[String(chat)] = b.azolar[String(chat)] || { ism, savol: "", qi: 0 };
      b.azolar[String(chat)].lang = lang;
      save(b);
      notifyOwner(`📖 «${b.nomi}» kitobiga qo'shildi: ${ism}`).catch(() => {});
      return L.welcome(ism, b.nomi);
    }
    const b = bookOf(chat);
    if (!b) return null;
    // Boshqa buyruqlar (/til, /navbat...) kitobga tegishli emas. Egasining oddiy matni — AI agentiga.
    if (text.startsWith("/") && !["/chiqish", "/savol"].includes(text)) return null;
    if (isOwner && !msg.voice && !msg.audio && !text.startsWith("/")) return null;
    const member = b.azolar[String(chat)];
    if (member.lang !== lang) { member.lang = lang; save(b); }
    if (text === "/chiqish") { delete b.azolar[String(chat)]; save(b); return L.left(b.nomi); }
    if (text === "/savol") {
      const lim = limitMsg(b, 0, L);
      if (lim) return lim;
      const qs = QUESTIONS_I18N[lang], q = qs[(member.qi || 0) % qs.length];
      member.qi = (member.qi || 0) + 1; member.savol = q; save(b);
      return L.question(q);
    }
    if (b.hikoyalar.length >= MAX_STORIES) return L.full;
    const file = msg.voice || msg.audio;
    if (file) {
      if ((file.duration || 0) > MAX_VOICE_SEC) return L.tooLong;
      const lim = limitMsg(b, file.duration || 1, L);
      if (lim) return lim;
      return addVoice(b, chat, member, file, L, LANGS.includes(sttLang) ? sttLang : lang === "uz" ? "uz" : null);
    }
    if (text && !text.startsWith("/") && text.length >= 30) {
      const lim = limitMsg(b, 0, L);
      if (lim) return lim;
      b.hikoyalar.push({ n: b.keyingiN++, kim: member.ism, chat: String(chat), file: null, sek: 0, matn: text.slice(0, 20000), sarlavha: member.savol || "", sana: today(now()), holat: "matn" });
      member.savol = ""; save(b);
      notifyOwner(`📖 Yangi hikoya (yozma): ${member.ism} — «${b.nomi}»`).catch(() => {});
      return L.written;
    }
    return L.help(b.nomi);
  }

  // ---- Kitob sahifasi uchun ma'lumot ----
  const view = b => ({
    nomi: b.nomi, azolar: Object.values(b.azolar || {}).map(a => a.ism), taklif: links(b.id).taklif,
    hikoyalar: b.hikoyalar.map(s => ({ n: s.n, kim: s.kim, sarlavha: s.sarlavha, matn: s.matn, sana: s.sana, holat: s.holat, ovoz: !!s.file, sek: s.sek }))
  });
  function edit(b, n, { sarlavha, matn }) {
    const s = b.hikoyalar.find(x => x.n === Number(n));
    if (!s) return null;
    if (typeof sarlavha === "string") s.sarlavha = sarlavha.slice(0, 200);
    if (typeof matn === "string") { s.matn = matn.slice(0, 20000); if (s.matn.trim()) s.holat = "matn"; }
    save(b); return view(b);
  }
  function remove(b, n) { const before = b.hikoyalar.length; b.hikoyalar = b.hikoyalar.filter(x => x.n !== Number(n)); if (b.hikoyalar.length === before) return null; save(b); return view(b); }
  function move(b, n, dir) {
    const i = b.hikoyalar.findIndex(x => x.n === Number(n)), j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= b.hikoyalar.length) return view(b);
    [b.hikoyalar[i], b.hikoyalar[j]] = [b.hikoyalar[j], b.hikoyalar[i]]; save(b); return view(b);
  }

  // ---- Sahifalar ----
  const HEAD = (title, lang = "uz") => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>@font-face{font-family:Figtree;src:url(/Figtree-800.ttf);font-weight:800}@font-face{font-family:Figtree;src:url(/Figtree-600.ttf);font-weight:600}@font-face{font-family:Capra;src:url(/Caprasimo.ttf)}
:root{--bg:#f5ead8;--card:#fffaf2;--ink:#201e1d;--mut:#645c50;--acc:#c67139;--line:#e2d4bd}
@media (prefers-color-scheme:dark){:root{--bg:#1f1c18;--card:#2c2822;--ink:#f3e9d9;--mut:#b9ae9c;--line:#3d372f;--acc:#e08a52}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:600 16px/1.5 Figtree,system-ui,sans-serif}`;
  const notFound = (lang = "uz") => `${HEAD(KP[lang].nf, lang)}</style></head><body style="padding:24px"><h1>${KP[lang].nf}</h1></body></html>`;

  function editorPage(b, lang = "uz") {
    const t = KP[lang];
    return `${HEAD(b.nomi + " — " + t.family, lang)}
.w{max-width:760px;margin:0 auto;padding:24px max(5vw,16px) 48px}h1{font:400 clamp(30px,6vw,44px)/1.05 Capra,serif;margin:4px 0 6px;color:var(--acc)}
.mut{color:var(--mut)}.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px;margin-top:14px}
input,textarea{width:100%;font:600 16px/1.5 Figtree,system-ui,sans-serif;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
textarea{min-height:140px;resize:vertical}input{font-weight:800}.meta{font-size:13px;color:var(--mut);margin:0 0 8px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}button,.btn{font:800 14px Figtree,system-ui,sans-serif;border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:8px 12px;cursor:pointer;text-decoration:none}
.pri{background:var(--acc);border-color:var(--acc);color:#fff}.tag{display:inline-block;font-size:12px;border-radius:999px;padding:2px 10px;background:var(--bg);border:1px solid var(--line)}
code{word-break:break-all;font-size:13px}audio{width:100%;margin-top:8px}</style></head><body><div class="w">
${LANG_NAV(lang, "float:right;margin:0;font-size:14px;color:var(--mut)")}<p class="mut">${t.brand}</p><h1>${esc(b.nomi)}</h1>
<div class="card"><b>${t.invite}</b><p class="mut" style="margin:4px 0">${t.inviteSub}</p><code id="taklif">—</code>
<p class="mut" id="azolar" style="margin:8px 0 0"></p><div class="bar"><a class="btn pri" id="kitobBtn" href="#">${t.view}</a></div></div>
<div id="list"></div><p class="mut" id="msg"></p></div>
<script>
const id=${JSON.stringify(b.id)},k=location.hash.slice(1),$=x=>document.getElementById(x),T=${JSON.stringify(t)},f=(s,n)=>s.replace("{n}",n);
$("kitobBtn").href="/kitob/"+id+"/kitob?til=${lang}#"+k;
async function call(p,body){const r=await fetch("/api/kitob/"+id+p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k,...body})});if(!r.ok){$("msg").textContent=r.status===403?T.badKey:T.err+" ("+r.status+")";return null;}return r;}
const H={kutilmoqda:T.st_kutilmoqda,qolda:T.st_qolda,matn:T.st_matn};
function render(d){if(!d)return;$("taklif").textContent=d.taklif||T.noBot;$("azolar").textContent=d.azolar.length?T.joined+d.azolar.join(", "):T.noone;
const L=$("list");L.textContent="";if(!d.hikoyalar.length){const c=document.createElement("div");c.className="card mut";c.textContent=T.noStories;L.appendChild(c);}
d.hikoyalar.forEach((s,i)=>{const c=document.createElement("div");c.className="card";
const meta=document.createElement("p");meta.className="meta";meta.textContent=f(T.chapter,i+1)+" · "+s.kim+" · "+s.sana+(s.sek?" · "+Math.round(s.sek/60*10)/10+" "+T.min:"")+"  ";const tag=document.createElement("span");tag.className="tag";tag.textContent=H[s.holat]||s.holat;meta.appendChild(tag);
const t=document.createElement("input");t.placeholder=T.titlePh;t.value=s.sarlavha||"";
const m=document.createElement("textarea");m.placeholder=T.textPh;m.value=s.matn||"";m.style.marginTop="8px";
const bar=document.createElement("div");bar.className="bar";
const b=(txt,fn,cls)=>{const e=document.createElement("button");e.textContent=txt;if(cls)e.className=cls;e.onclick=fn;bar.appendChild(e);};
b(T.save,async()=>{const r=await call("/saqla",{n:s.n,sarlavha:t.value,matn:m.value});if(r){$("msg").textContent=f(T.saved,i+1);render(await r.json());}},"pri");
if(s.ovoz)b(T.listen,async e=>{e.target.disabled=true;const r=await call("/ovoz",{n:s.n});e.target.disabled=false;if(!r)return;const a=document.createElement("audio");a.controls=true;a.src=URL.createObjectURL(await r.blob());c.appendChild(a);a.play().catch(()=>{});});
b("↑",async()=>{const r=await call("/surish",{n:s.n,dir:-1});if(r)render(await r.json());});b("↓",async()=>{const r=await call("/surish",{n:s.n,dir:1});if(r)render(await r.json());});
b(T.del,async()=>{if(!confirmDel(c))return;const r=await call("/ochir",{n:s.n});if(r)render(await r.json());});
c.append(meta,t,m,bar);L.appendChild(c);});}
function confirmDel(c){if(c.dataset.sure)return true;c.dataset.sure=1;$("msg").textContent=T.delSure;setTimeout(()=>delete c.dataset.sure,4000);return false;}
(async()=>{if(!k){$("msg").textContent=T.noKey;return;}const r=await call("/holat",{});if(r)render(await r.json());})();
</script></body></html>`;
  }

  function bookPage(b, lang = "uz") {
    const t = KP[lang];
    return `${HEAD(b.nomi, lang)}
body{background:#e9e2d6}@page{size:A5;margin:16mm 14mm}.pg{max-width:148mm;margin:20px auto;background:#fffdf8;color:#201e1d;padding:18mm 14mm;box-shadow:0 6px 30px rgba(0,0,0,.12)}
.cover{min-height:170mm;display:flex;flex-direction:column;justify-content:center;text-align:center}.cover h1{font:400 34px/1.1 Capra,serif;color:#c67139;margin:0}
.cover p{color:#645c50}h2{font:400 24px/1.15 Capra,serif;color:#c67139;margin:0 0 4px}.by{color:#645c50;font-size:13px;margin:0 0 14px}
.story p{font:500 15px/1.65 Georgia,serif;margin:0 0 10px;text-align:justify}ol{padding-left:20px}ol li{margin:4px 0}
.tools{text-align:center;margin:16px}.tools button{font:800 16px Figtree,system-ui,sans-serif;background:#c67139;color:#fff;border:0;border-radius:12px;padding:12px 20px;cursor:pointer}
@media print{body{background:#fff}.pg{background:#fff;box-shadow:none;margin:0;max-width:none;padding:0;page-break-after:always}.tools,.lng{display:none}}.lng{text-align:center;margin:0;font:600 13px Figtree,system-ui,sans-serif;color:#645c50}</style></head><body>
<div class="tools"><button onclick="print()">${t.print}</button></div>${LANG_NAV(lang)}<div id="book"><p style="text-align:center">${t.loading}</p></div>
<script>
const T=${JSON.stringify({ badKeyShort: t.badKeyShort, errShort: t.errShort, memories: t.memories, told: t.told, toc: t.toc, story: t.story, noText: t.noText })},f=(s,n)=>s.replace("{n}",n);
const id=${JSON.stringify(b.id)},k=location.hash.slice(1),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
(async()=>{const r=await fetch("/api/kitob/"+id+"/holat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k})});
const B=document.getElementById("book");B.textContent="";if(!r.ok){B.appendChild(el("p","",r.status===403?T.badKeyShort:T.errShort));return;}
const d=await r.json(),st=d.hikoyalar.filter(s=>(s.matn||"").trim());
const cv=el("div","pg cover");cv.append(el("h1","",d.nomi),el("p","",T.memories),el("p","",(d.azolar.length?f(T.told,d.azolar.join(", ")):"")));B.appendChild(cv);
const tc=el("div","pg");tc.appendChild(el("h2","",T.toc));const ol=el("ol");st.forEach((s,i)=>ol.appendChild(el("li","",s.sarlavha||f(T.story,i+1))));tc.appendChild(ol);B.appendChild(tc);
st.forEach((s,i)=>{const p=el("div","pg story");p.append(el("h2","",s.sarlavha||f(T.story,i+1)),el("p","by",s.kim+" · "+s.sana));String(s.matn).split(/\\n\\s*\\n|\\n/).filter(x=>x.trim()).forEach(x=>p.appendChild(el("p","",x.trim())));B.appendChild(p);});
if(!st.length)B.appendChild(el("p","",T.noText));})();
</script></body></html>`;
  }

  // ---- Marshrutlar ----
  const hits = new Map();
  const limited = id => { const t = now(), l = (hits.get(id) || []).filter(x => t - x < 60_000); l.push(t); hits.set(id, l); return l.length > 120; };
  function mount(app) {
    const page = (res, html) => res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" }).type("html").send(html);
    const nf = (req, res) => res.status(404).type("html").send(notFound(pageLang(req)));
    app.get("/kitob/:id", (req, res) => { const b = get(req.params.id); if (!b) return nf(req, res); page(res, editorPage(b, pageLang(req))); });
    app.get("/kitob/:id/kitob", (req, res) => { const b = get(req.params.id); if (!b) return nf(req, res); page(res, bookPage(b, pageLang(req))); });
    const owner = fn => async (req, res) => {
      const b = get(req.params.id);
      if (!b) return res.sendStatus(404);
      if (limited(b.id)) return res.sendStatus(429);
      if (!keyOk(b, req.body && req.body.k)) return res.sendStatus(403);
      return fn(b, req.body || {}, res);
    };
    const json = fn => owner((b, body, res) => { const out = fn(b, body); return out ? res.set("Cache-Control", "no-store").json(out) : res.sendStatus(404); });
    app.post("/api/kitob/:id/holat", json(b => view(b)));
    app.post("/api/kitob/:id/saqla", json((b, x) => edit(b, x.n, x)));
    app.post("/api/kitob/:id/ochir", json((b, x) => remove(b, x.n)));
    app.post("/api/kitob/:id/surish", json((b, x) => move(b, x.n, x.dir)));
    app.post("/api/kitob/:id/ovoz", owner(async (b, x, res) => {
      const s = b.hikoyalar.find(h => h.n === Number(x.n));
      if (!s || !s.file) return res.sendStatus(404);
      const f = await downloadFile(s.file).catch(() => null);
      if (!f) return res.sendStatus(502);
      res.set({ "Cache-Control": "no-store", "Content-Type": f.type || "audio/ogg" }).send(f.buf);
    }));
  }

  return { create, list, markPaid, newKey, removeBook, PRICE, FREE_STORIES, LANGS, links, get, onMessage, transcribe, view, edit, remove, move, mount, keyOk, QUESTIONS };
}

module.exports = { createKitob, QUESTIONS };
