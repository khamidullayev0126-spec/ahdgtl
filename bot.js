// AHdigital Telegram bot
// - Yangi buyurtma: egasiga (sizga) darhol xabar
// - Mijoz botni buyurtma kodi bilan ochsa: buyurtmadan 1 daqiqa o'tib tasdiq so'raydi (✅ / ❌)
// - Mijoz savol yozsa: Claude javob beradi (ANTHROPIC_API_KEY bo'lsa), savol egasiga ham boradi
// - Egasi botdagi xabarga "reply" qilsa — javob mijozga yetkaziladi
// Telegram qoidasi: bot odamga birinchi bo'lib yoza olmaydi — mijoz avval botni ochishi (Start) kerak.

const crypto = require("crypto");
const { studioInfo } = require("./studio");
const Anthropic = require("@anthropic-ai/sdk");
const aiUsage = require("./ai-usage");
const path = require("path");
const { createAgent } = require("./agent");
const { createCaller } = require("./call");
const { createChannelMembers } = require("./kanal-azolar");

const CONFIRM_DELAY_MS = Number(process.env.BOT_CONFIRM_DELAY_MS) || 60_000;   // buyurtmadan keyin 1 daqiqa
const MAX_TURNS = 20;
// Notanish odamlar uchun kunlik chegara (API pulini va sizning chatingizni spamdan himoya qiladi)
const AI_DAILY_PER_CHAT = Number(process.env.BOT_AI_DAILY) || 20;      // bitta odamga kuniga AI javoblari
const FWD_DAILY_PER_CHAT = Number(process.env.BOT_FWD_DAILY) || 40;    // bitta odamdan sizga kuniga yuboriladigan xabarlar
const ALLOWED = ["message", "callback_query", "business_connection", "business_message", "channel_post", "chat_member"];   // chat_member — kanalga kim kirdi/chiqdi

function createBot({ token, ownerChatId, publicUrl, services, readOrders, writeOrders, store, tz, kp, navbat, kitob }) {
  if (!token) return null;

  const api = async (method, body = {}) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!data.ok) console.error(`Telegram ${method} xatosi:`, data.description);
    return data;
  };
  const send = (chatId, text, extra = {}) => api("sendMessage", { chat_id: chatId, text, ...extra });
  // Rasm yuborish (multipart): png — Buffer
  const sendPhoto = async (chatId, png, caption = "", reply_markup) => {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("photo", new Blob([png], { type: "image/png" }), "ahdigital.png");
    if (caption) form.append("caption", caption);
    if (reply_markup) form.append("reply_markup", JSON.stringify(reply_markup));
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: "POST", body: form });
    const data = await res.json();
    if (!data.ok) console.error("Telegram sendPhoto xatosi:", data.description);
    return data;
  };

  // Fayl yuborish (zaxira nusxa uchun): buf — Buffer yoki matn
  const sendDocument = async (chatId, filename, buf, caption = "") => {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("document", new Blob([buf], { type: "application/json" }), filename);
    if (caption) form.append("caption", caption);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: form });
    const data = await res.json().catch(() => ({ ok: false, description: "javob o'qilmadi" }));
    if (!data.ok) console.error("Telegram sendDocument xatosi:", data.description);
    return data;
  };
  // Telegram'dagi rasmni xotiraga yuklab olish (AI ko'rishi uchun). 5 MB dan katta bo'lsa — null.
  const IMG_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };
  async function downloadImage(fileId) {
    try {
      const f = await api("getFile", { file_id: fileId });
      if (!f.ok || (f.result.file_size || 0) > 5 * 1024 * 1024) return null;
      const ext = String(f.result.file_path || "").split(".").pop().toLowerCase();
      const type = IMG_TYPES[ext] || "image/jpeg";
      const res = await fetch(`https://api.telegram.org/file/bot${token}/${f.result.file_path}`);
      if (!res.ok) return null;
      return { type, data: Buffer.from(await res.arrayBuffer()).toString("base64") };
    } catch (e) { console.error("Rasmni yuklab bo'lmadi:", e.message); return null; }
  }
  // Telegram'dagi istalgan faylni (ovoz, audio) yuklab olish — oila kitobi uchun. 20 MB gacha (Bot API chegarasi).
  const AUDIO_TYPES = { oga: "audio/ogg", ogg: "audio/ogg", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", opus: "audio/ogg" };
  async function downloadFile(fileId) {
    try {
      const f = await api("getFile", { file_id: fileId });
      if (!f.ok || (f.result.file_size || 0) > 20 * 1024 * 1024) return null;
      const name = String(f.result.file_path || "fayl").split("/").pop(), ext = name.split(".").pop().toLowerCase();
      const res = await fetch(`https://api.telegram.org/file/bot${token}/${f.result.file_path}`);
      if (!res.ok) return null;
      return { buf: Buffer.from(await res.arrayBuffer()), name, type: AUDIO_TYPES[ext] || "application/octet-stream" };
    } catch (e) { console.error("Faylni yuklab bo'lmadi:", e.message); return null; }
  }
  // Xabardagi rasm (oddiy rasm yoki rasm-fayl) — file_id, aks holda null
  function imageId(m) {
    if (m.photo && m.photo.length) { const ok = m.photo.filter(p => !p.file_size || p.file_size <= 5 * 1024 * 1024); return (ok.length ? ok : m.photo).pop().file_id; }
    if (m.document && /^image\/(jpeg|png|webp|gif)$/.test(m.document.mime_type || "") && (m.document.file_size || 0) <= 5 * 1024 * 1024) return m.document.file_id;
    return null;
  }
  const mediaLabel = m => m.photo ? "🖼 rasm" : m.video ? "🎬 video" : m.video_note ? "⏺ dumaloq video" : m.voice ? "🎙 ovozli xabar"
    : m.audio ? "🎵 audio" : m.animation ? "🎞 GIF" : m.sticker ? "😀 stiker" : m.document ? "📎 fayl" : null;

  // Egasiga zaxira faylini yuborish
  async function sendBackup(reason = "") {
    if (!ownerChatId) return { ok: false };
    const snap = store.snapshot();
    const day = snap.olingan.slice(0, 10);
    const n = k => { const v = snap.data[k]; return Array.isArray(v) ? v.length : v ? Object.keys(v).length : 0; };
    return sendDocument(ownerChatId, `ahdigital-zaxira-${day}.json`, Buffer.from(JSON.stringify(snap, null, 1)),
      `🗄 Zaxira nusxa${reason ? " · " + reason : ""}\nBuyurtmalar: ${n("orders")}, foydalanuvchilar: ${n("foydalanuvchilar")}, o'quvchilar: ${n("legends-oquvchilar")}\nFaylni saqlab qo'ying — ichida mijozlar ma'lumoti bor, hech kimga bermang.`);
  }

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET || crypto.createHash("sha256").update(token).digest("hex").slice(0, 32);
  let username = "";
  const timers = new Map();      // buyurtma kodi -> setTimeout
  // Egasiga yuborilgan xabar id -> { c: mijoz chat id, w: ismi }. Bazada saqlanadi — server qayta ishga tushsa ham
  // eski xabarga reply ishlayveradi. Faqat oxirgi 500 tasi saqlanadi.
  const FWD_KEEP = 500;
  const forwards = {
    get: id => { const v = store.get("bot-forwardlar", {})[id]; return v ? v.c : undefined; },
    set: (id, chatId, who) => {
      const all = { ...store.get("bot-forwardlar", {}), [id]: { c: chatId, w: who || "" } };
      const keys = Object.keys(all);
      if (keys.length > FWD_KEEP) keys.sort((a, b) => a - b).slice(0, keys.length - FWD_KEEP).forEach(k => delete all[k]);
      store.set("bot-forwardlar", all);
    }
  };
  const chats = new Map();       // mijoz chat id -> Claude suhbat tarixi
  // Kunlik hisoblagichlar: "YYYY-MM-DD:chatId" -> son (xotirada; har kuni yangilanadi)
  const daily = new Map();
  function bump(kind, chatId) {
    const day = new Date().toISOString().slice(0, 10), k = `${kind}:${day}:${chatId}`;
    if (daily.size > 5000) for (const key of daily.keys()) if (!key.includes(day)) daily.delete(key);
    const n = (daily.get(k) || 0) + 1; daily.set(k, n); return n;
  }
  // Bloklanganlar: chatId -> { who, at }. Bloklangan odamning xabari na sizga, na AI'ga boradi.
  const blocked = () => store.get("bot-bloklar", {});
  const setBlocked = (chatId, info) => { const all = { ...blocked() }; if (info) all[chatId] = info; else delete all[chatId]; store.set("bot-bloklar", all); };
  // Mijoz chat id -> ko'rinadigan ism (bloklash xabari uchun). Xotirada yo'q bo'lsa — saqlangan forwardlardan olinadi.
  const whoMem = new Map();
  const whoOf = {
    set: (id, w) => whoMem.set(String(id), w),
    get: id => whoMem.get(String(id)) || (Object.values(store.get("bot-forwardlar", {})).find(v => String(v.c) === String(id)) || {}).w
  };

  // ---------- Claude ----------
  const claude = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
  const priceList = services.filter(s => !s.hidden).map(s => `- ${s.name}: ${s.price.toLocaleString("ru-RU")} so'm / ${s.period}. ${s.desc}`).join("\n");
  const SYSTEM = `Sen Claude — Anthropic yaratgan AI yordamchisan. AHdigital (Abdulhamid Xamidullayevning AI kontent va web sayt xizmatlari) Telegram botida mijozlar bilan gaplashyapsan.
Qoidalar:
- Mijoz qaysi tilda yozsa (o'zbek, rus yoki ingliz), o'sha tilda qisqa (1–4 gap), samimiy javob ber. Markdown ishlatma, oddiy matn yoz.
- O'zingni odam deb ko'rsatma. So'rashsa, AI ekaningni ayt.
- Narx va xizmatlarni faqat quyidagi ro'yxatdan ayt. Ro'yxatda yo'q narx, chegirma, muddat yoki va'da o'ylab topma — bunday savollarga "Abdulhamid o'zi aniq javob beradi" de.
- Buyurtma berish uchun saytdagi formani yoki Abdulhamidga yozishni taklif qil: Telegram @Abdulkhamid_2905, telefon +998 95 632 29 05.
Xizmatlar:
${priceList}
${studioInfo(services)}`;

  // image: { data (base64), type } — mijoz yuborgan rasm. Rasm faqat shu so'rovga qo'shiladi, tarixda esa «[rasm]» belgisi qoladi
  // (har keyingi javobda rasmni qayta yuborib, pul sarflamaslik uchun).
  async function askClaude(chatId, text, image) {
    let history = chats.get(chatId) || [];
    if (history.length >= MAX_TURNS * 2) history = [];       // tarixni qirqmaymiz — yangi suhbat boshlaymiz
    history.push({ role: "user", content: image ? `[mijoz rasm yubordi] ${text}`.trim() : text });
    const messages = image ? [...history.slice(0, -1), { role: "user", content: [
      { type: "image", source: { type: "base64", media_type: image.type, data: image.data } },
      { type: "text", text: text || "Mijoz shu rasmni yubordi. Rasmda nima borligini qisqa ayt va AHdigital qanday yordam bera olishini taklif qil." }
    ] }] : history;
    try {
      const response = await claude.beta.messages.create({
        model: "claude-sonnet-5-5",                           // mijozlar bilan bot suhbati: tez va Opus'dan 2 baravar arzon
        max_tokens: 2000,
        output_config: { effort: "low" },                    // oddiy chat uchun tez va arzon
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",                                 // rad etilsa, boshqa model javob beradi
        system: SYSTEM,
        messages
      });
      aiUsage.record("bot", response);
      if (response.stop_reason === "refusal") {
        history.pop();
        return "Bu savolga javob bera olmayman. Abdulhamid sizga o'zi javob beradi.";
      }
      history.push({ role: "assistant", content: response.content });   // to'liq javobni saqlaymiz
      chats.set(chatId, history);
      return response.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim()
        || "Abdulhamid sizga tez orada javob beradi.";
    } catch (err) {
      history.pop();
      if (err instanceof Anthropic.RateLimitError) console.error("Claude: limit, keyinroq urinib ko'ring");
      else if (err instanceof Anthropic.APIError) console.error(`Claude xatosi ${err.status}:`, err.message);
      else console.error("Claude bilan bog'lanib bo'lmadi:", err.message);
      return "Hozir javob bera olmayapman. Xabaringiz Abdulhamidga yetkazildi, u tez orada yozadi.";
    }
  }

  // ---------- Yordamchilar ----------
  const fmt = n => n.toLocaleString("ru-RU");
  const findOrder = code => readOrders().find(o => o.code === code);
  function updateOrder(code, patch) {
    const orders = readOrders();
    const order = orders.find(o => o.code === code);
    if (!order) return null;
    Object.assign(order, patch);
    writeOrders(orders);
    return order;
  }
  const contactKind = contact => /^@|t\.me\//i.test(contact) ? "telegram" : (contact.replace(/\D/g, "").length >= 9 ? "phone" : "other");
  // Shaxsiy AI agent — faqat egasi (siz) uchun
  const caller = createCaller({ publicUrl });   // telefon qo'ng'irog'i (Twilio sozlangan bo'lsa)
  // ---------- Shaxsiy chatlar (Telegram Business) ----------
  // Bot sizning shaxsiy chatlaringizdagi xabarlarni eslab qoladi, agent ularni o'qiydi va siz ✅ bossangiz sizning nomingizdan yozadi.
  const MAX_CHATS = 100, MAX_MSGS = 40;
  const chatsDb = () => store.get("biznes-chatlar", {});
  const settings = () => ({ avto: true, bildirish: true, ...store.get("biznes-sozlama", {}) });
  function remember(msg, who, connId) {
    const all = chatsDb();
    const c = msg.chat;
    const rec = all[c.id] || { id: c.id, msgs: [] };
    rec.name = [c.first_name, c.last_name].filter(Boolean).join(" ") || rec.name || String(c.id);
    rec.username = c.username || rec.username || "";
    rec.conn = connId || rec.conn;
    const text = msg.text || msg.caption || (msg.photo ? "[rasm]" : msg.voice ? "[ovozli xabar]" : msg.video ? "[video]" : msg.document ? "[fayl]" : msg.sticker ? "[stiker]" : "[xabar]");
    rec.msgs.push({ who, text: String(text).slice(0, 2000), t: Date.now() });
    rec.msgs = rec.msgs.slice(-MAX_MSGS);
    if (who === "u") rec.lastIn = Date.now();
    rec.last = Date.now();
    all[c.id] = rec;
    const ids = Object.keys(all).sort((a, z) => all[z].last - all[a].last);
    ids.slice(MAX_CHATS).forEach(k => delete all[k]);
    store.set("biznes-chatlar", all);
  }
  const business = {
    list: (n = 15) => Object.values(chatsDb()).sort((a, z) => z.last - a.last).slice(0, n),
    find(q) {
      const s = String(q || "").trim().toLowerCase().replace(/^@/, "");
      const list = Object.values(chatsDb());
      return list.find(c => String(c.id) === s) || list.find(c => c.username && c.username.toLowerCase() === s)
        || list.find(c => c.name.toLowerCase() === s) || list.find(c => c.name.toLowerCase().includes(s) || (c.username || "").toLowerCase().includes(s));
    },
    async send(chatId, text) {
      const c = chatsDb()[chatId];
      if (!c || !c.conn) return { ok: false, description: "bu chat uchun Business ulanishi topilmadi" };
      const r = await send(chatId, text, { business_connection_id: c.conn });
      if (r.ok) remember({ chat: { id: chatId, first_name: c.name, username: c.username }, text }, "men", c.conn);
      return r;
    },
    settings,
    setSettings: patch => store.set("biznes-sozlama", { ...settings(), ...patch })
  };

  // ---------- Buyurtma holati o'zgarsa — mijozga avtomatik xabar ----------
  // Kimga: botni ochgan mijoz (tgChatId) yoki saytga Telegram bilan kirgan mijoz (Telegram ID — kirishda "xabar yozish" ruxsatini bergan)
  const STATUS_MSG = {
    tasdiqlandi: { uz: "✅ Buyurtmangiz tasdiqlandi! Tez orada ishni boshlayman.", ru: "✅ Ваш заказ подтверждён! Скоро начну работу.", en: "✅ Your order is confirmed! I'll start working on it soon." },
    jarayonda: { uz: "🛠 Buyurtmangiz ustida ishlayapman.", ru: "🛠 Работаю над вашим заказом.", en: "🛠 I'm working on your order." },
    bajarildi: { uz: "🎉 Buyurtmangiz tayyor! Natijani shu yerda yuboraman — ko'rib chiqing. Tuzatish kerak bo'lsa, yozing.", ru: "🎉 Ваш заказ готов! Отправлю результат здесь — посмотрите. Если нужны правки, напишите.", en: "🎉 Your order is ready! I'll send the result here — take a look. If you need any changes, just write." },
    bekor: { uz: "❌ Buyurtmangiz bekor qilindi. Savol bo'lsa, shu yerga yozing.", ru: "❌ Ваш заказ отменён. Если есть вопросы, напишите сюда.", en: "❌ Your order was cancelled. If you have questions, write here." }
  };
  // Google'da sharh: ish tayyor bo'lganda yumshoq iltimos (majburiy emas)
  const REVIEW_URL = process.env.GOOGLE_REVIEW_URL || "https://g.page/r/Ca3yI6-zmsG4ECE/review";
  const REVIEW = { uz: "Ish yoqqan bo'lsa, Google'da qisqa fikr qoldirsangiz, menga katta yordam bo'ladi 🙏", ru: "Если работа понравилась, оставьте, пожалуйста, короткий отзыв в Google — это очень помогает 🙏", en: "If you liked the work, a short Google review would help me a lot 🙏" };
  const ORDER_WORD = { uz: "Buyurtma", ru: "Заказ", en: "Order" };
  const CABINET = { uz: "Holatini kabinetda kuzating", ru: "Статус — в личном кабинете", en: "Track it in your account" };
  let payInfo = null;                            // payments.js ulanadi: holat xabariga to'lov havolasini qo'shadi
  const customerChat = order => order.tgChatId || (/^\d+$/.test(String(order.tgUserId || "")) ? order.tgUserId : null);
  const langOf = order => (["uz", "ru", "en"].includes(order.lang) ? order.lang : "uz");
  async function notifyStatus(order) {
    const msg = STATUS_MSG[order.status];
    if (!msg) return null;                       // "yangi" holatida mijozga yozilmaydi
    const chatId = customerChat(order);
    if (!chatId) return { ok: false, reason: "mijoz Telegram orqali bog'lanmagan" };
    const lang = langOf(order);
    const pay = payInfo ? payInfo(order, lang) : "";
    const site = publicUrl ? `\n${CABINET[lang]}: ${publicUrl.replace(/\/$/, "")}/kabinet.html?lang=${lang}` : "";
    const review = order.status === "bajarildi" && REVIEW_URL ? `\n\n${REVIEW[lang]}\n${REVIEW_URL}` : "";
    const r = await send(chatId, `${ORDER_WORD[lang]} #${order.code} · ${order.serviceName}\n\n${msg[lang]}${pay}${site}${review}`);
    return r.ok ? { ok: true } : { ok: false, reason: r.description || "Telegram xatosi" };
  }
  // Mijozga uning tilida xabar: texts = { uz, ru, en }
  async function notifyCustomer(order, texts) {
    const chatId = customerChat(order);
    if (!chatId) return { ok: false };
    return send(chatId, `${ORDER_WORD[langOf(order)]} #${order.code} · ${order.serviceName}\n\n${texts[langOf(order)] || texts.uz}`);
  }

  const agent = ownerChatId ? createAgent({
    api, send, ownerChatId, services, readOrders, writeOrders, store, business, notifyStatus, tz, kp,
    channel: process.env.TELEGRAM_CHANNEL || "",
    caller, sendPhoto
  }) : null;

  // ---------- Mijoz tili (o'zbek, rus, ingliz) ----------
  const LANGS = ["uz", "ru", "en"];
  const T = {
    intro: claude
      ? { uz: "Salom! 👋 Men Claude — AHdigital'ning AI yordamchisiman (sun'iy intellekt, odam emasman).",
          ru: "Здравствуйте! 👋 Я Claude — AI-помощник AHdigital (искусственный интеллект, не человек).",
          en: "Hi! 👋 I'm Claude — AHdigital's AI assistant (artificial intelligence, not a human)." }
      : { uz: "Salom! 👋 Men AHdigital'ning avtomatik yordamchi botiman (odam emasman).",
          ru: "Здравствуйте! 👋 Я автоматический бот-помощник AHdigital (не человек).",
          en: "Hi! 👋 I'm AHdigital's automatic assistant bot (not a human)." },
    welcome: { uz: "AHdigital xizmatlari haqida savolingiz bo'lsa, shu yerga yozing. Buyurtma berish va holatini kuzatish — pastdagi «📱 Ilova» tugmasida.",
               ru: "Если есть вопросы об услугах AHdigital, пишите сюда. Заказать и следить за статусом — кнопка «📱 Приложение» ниже.",
               en: "If you have questions about AHdigital's services, write here. To order and track status, tap “📱 App” below." },
    found: { uz: c => `Buyurtmangiz #${c} topildi. Bir daqiqada tasdiqlash uchun yozaman.`,
             ru: c => `Ваш заказ #${c} найден. Через минуту напишу для подтверждения.`,
             en: c => `Your order #${c} was found. I'll message you in a minute to confirm.` },
    app: { uz: "📱 Ilova", ru: "📱 Приложение", en: "📱 App" },
    appOpen: { uz: "Ilovani shu yerning o'zida ochish uchun tugmani bosing 👇", ru: "Нажмите кнопку, чтобы открыть приложение прямо здесь 👇", en: "Tap the button to open the app right here 👇" },
    langAsk: { uz: "🌐 Tilni tanlang:", ru: "🌐 Выберите язык:", en: "🌐 Choose a language:" },
    langSet: { uz: "✅ Til: o'zbekcha", ru: "✅ Язык: русский", en: "✅ Language: English" },
    confirmQ: { uz: (o, f) => `Siz AHdigital saytida buyurtma qoldirdingiz:\n📦 ${o.serviceName} — ${f} so'm\n👤 ${o.name}\n\nRostdan ham shu buyurtmani olasizmi?`,
                ru: (o, f) => `Вы оставили заказ на сайте AHdigital:\n📦 ${o.serviceName} — ${f} сум\n👤 ${o.name}\n\nПодтверждаете этот заказ?`,
                en: (o, f) => `You placed an order on the AHdigital website:\n📦 ${o.serviceName} — ${f} UZS\n👤 ${o.name}\n\nDo you confirm this order?` },
    yes: { uz: "✅ Ha, buyurtma beraman", ru: "✅ Да, заказываю", en: "✅ Yes, I confirm" },
    no: { uz: "❌ Yo'q, bekor qilaman", ru: "❌ Нет, отменить", en: "❌ No, cancel" },
    okShort: { uz: "Tasdiqlandi!", ru: "Подтверждено!", en: "Confirmed!" },
    noShort: { uz: "Bekor qilindi", ru: "Отменено", en: "Cancelled" },
    okLong: { uz: n => `✅ Rahmat! Buyurtmangiz tasdiqlandi: ${n}.\nAbdulhamid tez orada siz bilan bog'lanadi.`,
              ru: n => `✅ Спасибо! Ваш заказ подтверждён: ${n}.\nАбдулхамид скоро свяжется с вами.`,
              en: n => `✅ Thank you! Your order is confirmed: ${n}.\nAbdulhamid will contact you soon.` },
    noLong: { uz: "❌ Buyurtma bekor qilindi. Savollaringiz bo'lsa, shu yerga yozing.",
              ru: "❌ Заказ отменён. Если есть вопросы, пишите сюда.",
              en: "❌ The order was cancelled. If you have questions, write here." },
    notFound: { uz: "Buyurtma topilmadi.", ru: "Заказ не найден.", en: "Order not found." },
    already: { uz: "Javobingiz allaqachon qabul qilingan.", ru: "Ваш ответ уже принят.", en: "Your answer was already received." },
    mediaOk: { uz: "✅ Qabul qilindi. Abdulhamid ko'rib chiqib, javob beradi.",
               ru: "✅ Получено. Абдулхамид посмотрит и ответит.",
               en: "✅ Received. Abdulhamid will take a look and reply." },
    delivered: { uz: "Xabaringiz Abdulhamidga yetkazildi ✅ U tez orada javob beradi.",
                 ru: "Ваше сообщение передано Абдулхамиду ✅ Он скоро ответит.",
                 en: "Your message was passed to Abdulhamid ✅ He'll reply soon." },
    busy: { uz: (url) => `Abdulhamid hozir band, xabaringizni ko'rishi bilan javob beradi.\nXizmatlar va narxlar: ${url || "saytimizda"}\nKanal: t.me/ahdigital_01`,
            ru: (url) => `Абдулхамид сейчас занят и ответит, как только увидит сообщение.\nУслуги и цены: ${url || "на нашем сайте"}\nКанал: t.me/ahdigital_01`,
            en: (url) => `Abdulhamid is busy right now and will reply as soon as he sees your message.\nServices and prices: ${url || "on our website"}\nChannel: t.me/ahdigital_01` },
    instead: { uz: "Abdulhamid o'rniga javob beryapman, u ham bu chatni ko'radi.",
               ru: "Отвечаю вместо Абдулхамида, он тоже видит этот чат.",
               en: "I'm replying on Abdulhamid's behalf — he sees this chat too." }
  };
  const tgLang = code => { const c = String(code || "").slice(0, 2).toLowerCase(); return c === "ru" ? "ru" : c === "en" ? "en" : "uz"; };
  // Saqlangan tanlov > Telegram tili > o'zbekcha
  const chatLang = (chatId, from) => store.get("bot-tillar", {})[chatId] || tgLang(from && from.language_code);
  const setChatLang = (chatId, lang) => { const all = store.get("bot-tillar", {}); all[chatId] = lang; store.set("bot-tillar", all); };
  const appUrl = lang => (/^https:\/\//.test(publicUrl || "") ? `${publicUrl.replace(/\/$/, "")}/app.html?lang=${lang}&tg=1` : "");
  const LANG_ROW = [{ text: "🇺🇿 O'zbekcha", callback_data: "til:uz" }, { text: "🇷🇺 Русский", callback_data: "til:ru" }, { text: "🇬🇧 English", callback_data: "til:en" }];
  const startKeyboard = lang => ({ inline_keyboard: [...(appUrl(lang) ? [[{ text: T.app[lang], web_app: { url: appUrl(lang) } }]] : []), LANG_ROW] });

  // ---------- Yangi buyurtma (server.js chaqiradi) ----------
  function deepLink(order) {
    return username ? `https://t.me/${username}?start=${order.code}` : "";
  }

  async function onNewOrder(order) {
    if (!ownerChatId) return;
    const kind = contactKind(order.contact);
    const note = kind === "phone"
      ? "📞 Mijoz telefon qoldirgan — bot qo'ng'iroq qila olmaydi, o'zingiz qo'ng'iroq qiling."
      : "🤖 Mijoz saytdagi tugma orqali botni ochsa, 1 daqiqadan keyin bot undan tasdiq so'raydi.";
    await send(ownerChatId,
      `🆕 Yangi buyurtma #${order.code}\n\n` +
      `👤 ${order.name}\n📞 ${order.contact}\n📦 ${order.serviceName} — ${fmt(order.price)} so'm` +
      (order.promo ? `\n🎟 Promokod: ${order.promo.code} (−${order.promo.percent}%, asl narx ${fmt(order.promo.full)} so'm)` : "") +
      (order.src ? `\n📍 Manba: ${order.src}` : "") +
      `\n💬 ${order.message || "—"}\n\n${note}`);
    // Yangi buyurtmada telefon qo'ng'irog'i (Render'da CALL_ON_NEW_ORDER=1 bo'lsa)
    if (caller && process.env.CALL_ON_NEW_ORDER === "1") {
      const c = await caller.call(`Yangi buyurtma! ${order.name}, ${order.serviceName}, ${fmt(order.price)} so'm. Telegramni tekshiring.`);
      if (!c.ok) await send(ownerChatId, `📵 ${c.text}`);
    }
  }

  // Buyurtmadan 1 daqiqa o'tgach mijozdan tasdiq so'raymiz
  function scheduleConfirm(order) {
    if (timers.has(order.code)) return;
    const wait = Math.max(0, new Date(order.createdAt).getTime() + CONFIRM_DELAY_MS - Date.now());
    timers.set(order.code, setTimeout(async () => {
      timers.delete(order.code);
      const fresh = findOrder(order.code);
      if (!fresh || !fresh.tgChatId || fresh.status !== "yangi") return;
      const lang = langOf(fresh);
      await send(fresh.tgChatId, T.confirmQ[lang](fresh, fmt(fresh.price)),
        { reply_markup: { inline_keyboard: [[
          { text: T.yes[lang], callback_data: `ok:${fresh.code}` },
          { text: T.no[lang], callback_data: `no:${fresh.code}` }
        ]] } });
    }, wait));
  }

  // ---------- Telegram Business: bot sizning shaxsiy chatlaringizda javob beradi ----------
  // Sozlamalar → Telegram Business → Chatbots orqali ulanadi (Premium kerak).
  const BUSINESS_PAUSE_MS = 6 * 60 * 60 * 1000;   // siz chatga yozsangiz, bot 6 soat jim turadi
  const AWAY_REPEAT_MS = 12 * 60 * 60 * 1000;     // Claude bo'lmasa: bitta chatga 12 soatda 1 marta javob
  const connections = new Map();                  // business_connection_id -> ulanish ma'lumoti
  const paused = new Map();                       // chat id -> qachongacha jim turadi
  const greeted = new Map();                      // chat id -> oxirgi avtomatik javob vaqti

  async function getConnection(id) {
    if (!connections.has(id)) {
      const r = await api("getBusinessConnection", { business_connection_id: id });
      if (r.ok) connections.set(id, r.result);
    }
    return connections.get(id);
  }

  async function handleBusiness(msg) {
    const conn = await getConnection(msg.business_connection_id);
    // Faqat sizning akkauntingiz uchun ishlaymiz (boshqalar botni o'z akkauntiga ulab, Claude kreditingizni ishlata olmasin)
    if (!conn) return console.log("Business: ulanish ma'lumotini olib bo'lmadi");
    if (!conn.is_enabled) return console.log("Business: ulanish o'chirilgan");
    if (!ownerChatId || String(conn.user_chat_id) !== String(ownerChatId)) {
      return console.log(`Business: begona akkaunt (${conn.user_chat_id}). TELEGRAM_CHAT_ID = ${ownerChatId || "yo'q"} — ular bir xil bo'lishi kerak`);
    }
    const chatId = msg.chat.id;
    console.log(`Business: xabar keldi (chat ${chatId})`);
    const mine = msg.from && msg.from.id === conn.user.id;
    remember(msg, mine ? "men" : "u", msg.business_connection_id);

    // Avtomatik javob o'chiq: faqat sizga bildiramiz, javobni siz aytganda agent yozadi
    const cfg = settings();
    if (!mine && !cfg.avto) {
      if (cfg.bildirish) {
        const who = [msg.chat.first_name, msg.chat.last_name].filter(Boolean).join(" ") + (msg.chat.username ? ` (@${msg.chat.username})` : "");
        await send(ownerChatId, `💬 ${who} sizga yozdi:
${(msg.text || msg.caption || "[media]").slice(0, 1500)}

Javob uchun menga yozing, masalan: "${msg.chat.first_name || "unga"}ga yoz: ..."`);
      }
      return;
    }

    // Siz o'zingiz chatga yozdingiz — bot shu chatda jim turadi
    if (mine) {
      paused.set(chatId, Date.now() + BUSINESS_PAUSE_MS);
      return console.log("Business: siz o'zingiz yozdingiz — bot bu chatda 6 soat jim turadi");
    }
    if ((paused.get(chatId) || 0) > Date.now()) return console.log("Business: bu chatda bot jim turibdi (siz yaqinda yozgansiz)");
    if (!msg.text) return;

    const opts = { business_connection_id: msg.business_connection_id };
    const first = !greeted.has(chatId);
    const lang = tgLang(msg.from && msg.from.language_code);
    if (claude) {
      await api("sendChatAction", { chat_id: chatId, action: "typing", ...opts });
      const answer = await askClaude(`b${chatId}`, msg.text);
      const out = first ? `${T.intro[lang]} ${T.instead[lang]}\n\n${answer}` : answer;
      const sent = await send(chatId, out, opts);
      if (sent.ok) remember({ chat: msg.chat, text: out }, "bot", msg.business_connection_id);
      greeted.set(chatId, Date.now());
    } else if (first || Date.now() - greeted.get(chatId) > AWAY_REPEAT_MS) {
      await send(chatId, `${T.intro[lang]}\n\n${T.busy[lang](publicUrl)}`, opts);
      greeted.set(chatId, Date.now());
    }
  }

  // Kanal obunachilari (kanal-azolar.js): kim kirdi / kim chiqdi
  const members = createChannelMembers(store);
  const channelCount = async () => { const ch = String(process.env.TELEGRAM_CHANNEL || "").trim(); if (!ch) return null;
    const r = await api("getChatMemberCount", { chat_id: /^-?\d+$/.test(ch) ? ch : "@" + ch.replace(/^@/, "") }).catch(() => null);
    return r && r.ok ? r.result : null; };

  // ---------- Telegram'dan kelgan yangilanishlar ----------
  async function handleUpdate(update) {
    // Kanalga kimdir obuna bo'ldi yoki chiqib ketdi — egasiga xabar
    if (update.chat_member) {
      const text = members.onUpdate(update.chat_member, process.env.TELEGRAM_CHANNEL, await channelCount());
      if (text && ownerChatId && process.env.KANAL_XABAR !== "0") await send(ownerChatId, text, { parse_mode: "HTML" });
      return;
    }
    // Kanalga chiqqan post (qo'lda yoki agent orqali) — agent tarixiga, takrorlanmasligi uchun
    if (update.channel_post) {
      const p = update.channel_post, ch = String(process.env.TELEGRAM_CHANNEL || "").replace(/^@/, "").toLowerCase();
      if (agent && ch && (String(p.chat.username || "").toLowerCase() === ch || String(p.chat.id) === ch)) agent.onChannelPost(p.text || p.caption || "");
      return;
    }
    // Business ulanishi yoqildi yoki o'chirildi
    if (update.business_connection) {
      const c = update.business_connection;
      connections.set(c.id, c);
      console.log(`Business ulanish: ${c.is_enabled ? "yoqildi" : "o'chirildi"}, akkaunt ${c.user_chat_id}, javob yozish ruxsati: ${c.can_reply ?? (c.rights && c.rights.can_reply)}`);
      if (ownerChatId && String(c.user_chat_id) === String(ownerChatId)) {
        await send(ownerChatId, c.is_enabled
          ? "✅ Bot Telegram Business'ga ulandi.\n\nEndi menga ayting, masalan:\n• Kimlar yozdi?\n• Dilnozaning chatini o'qib ber\n• Dilnozaga yoz: buyurtmangiz ertaga tayyor\n• Avto javobni o'chir (faqat sizga bildiraman)\n\nHar bir xabarni avval sizga ko'rsataman — ✅ bossangizgina sizning nomingizdan ketadi."
          : "⏸ Bot Telegram Business'dan uzildi.");
      }
      return;
    }
    if (update.business_message) return handleBusiness(update.business_message);

    // Tugma bosildi
    if (update.callback_query) {
      const q = update.callback_query;
      // Navbat (navbat.js): «Holatim» va «Navbatdan chiqish» — har kim uchun, egasi ham
      if (navbat && /^nv[hx]:[a-z0-9]+$/.test(q.data || "")) {
        const [a, id] = q.data.split(":"), lang = chatLang(q.message.chat.id, q.from);
        const text = a === "nvx" ? navbat.leave(id, q.message.chat.id, lang) : navbat.status(id, q.message.chat.id, lang);
        await api("answerCallbackQuery", { callback_query_id: q.id });
        await send(q.message.chat.id, text, { parse_mode: "HTML" });
        return;
      }
      if (agent && String(q.from.id) === String(ownerChatId) && await agent.onCallback(q)) return;
      const [action, code] = (q.data || "").split(":");
      // Til tanlandi
      if (action === "til" && LANGS.includes(code)) {
        setChatLang(q.message.chat.id, code);
        await api("answerCallbackQuery", { callback_query_id: q.id, text: T.langSet[code] });
        await send(q.message.chat.id, `${T.intro[code]}\n\n${T.welcome[code]}`, { reply_markup: startKeyboard(code) });
        return;
      }
      const order = findOrder(code);
      const cl = order ? langOf(order) : chatLang(q.message.chat.id, q.from);
      if (!order || String(order.tgChatId) !== String(q.message.chat.id)) {
        return api("answerCallbackQuery", { callback_query_id: q.id, text: T.notFound[cl] });
      }
      if (order.status !== "yangi") {
        return api("answerCallbackQuery", { callback_query_id: q.id, text: T.already[cl] });
      }
      const ok = action === "ok";
      updateOrder(code, { status: ok ? "tasdiqlandi" : "bekor", answeredAt: new Date().toISOString() });
      await api("answerCallbackQuery", { callback_query_id: q.id, text: ok ? T.okShort[cl] : T.noShort[cl] });
      await api("editMessageText", {
        chat_id: q.message.chat.id, message_id: q.message.message_id,
        text: ok ? T.okLong[cl](order.serviceName) : T.noLong[cl]
      });
      if (ownerChatId) await send(ownerChatId, `${ok ? "✅ TASDIQLANDI" : "❌ BEKOR QILINDI"} — buyurtma #${code}\n👤 ${order.name} · 📦 ${order.serviceName}`);
      return;
    }

    const msg = update.message;
    if (!msg) return;
    const media = !msg.text && mediaLabel(msg);              // rasm, video, fayl, ovoz, stiker…
    if (!msg.text && !media) return;
    const chatId = msg.chat.id, text = (msg.text || msg.caption || "").trim();
    const isOwner = ownerChatId && String(chatId) === String(ownerChatId);

    // /til va /ilova — hamma uchun (egasi ham mijoz ko'rinishini sinab ko'ra oladi)
    if (["/til", "/lang", "/language"].includes(text)) {
      const lang = chatLang(chatId, msg.from);
      await send(chatId, T.langAsk[lang], { reply_markup: { inline_keyboard: [LANG_ROW] } });
      return;
    }
    if (text === "/ilova" || text === "/app") {
      const lang = chatLang(chatId, msg.from);
      const url = appUrl(lang);
      await send(chatId, url ? T.appOpen[lang] : T.welcome[lang], url ? { reply_markup: { inline_keyboard: [[{ text: T.app[lang], web_app: { url } }]] } } : {});
      return;
    }
    // Oila xotira kitobi (kitob.js): taklif havolasi, ovozli hikoyalar, /savol, /chiqish
    if (kitob && !(blocked()[chatId] && !isOwner)) {
      const out = await kitob.onMessage(msg, { isOwner });
      if (out) { await send(chatId, out); return; }
    }
    // Navbat: QR'dan kelgan odam raqam oladi (egasi ham sinab ko'ra olishi uchun — egasi blokidan oldin)
    const nv = navbat && !media && text.match(/^\/start nv_([a-z0-9]{6,12})$/);
    if (nv) {
      if (!isOwner && blocked()[chatId]) return;
      const r = navbat.take(nv[1], chatId, msg.from && msg.from.first_name, chatLang(chatId, msg.from));
      await send(chatId, r.text, { parse_mode: "HTML", ...(r.reply_markup ? { reply_markup: r.reply_markup } : {}) });
      return;
    }
    if (isOwner && text === "/start") {
      const lang = chatLang(chatId, msg.from);
      await send(chatId, `${T.intro[lang]}\n\n${T.welcome[lang]}\n\n(👑 Siz egasisiz: mijozlar shuni ko'radi. Boshqa xabarlaringiz AI agentga boradi.)`, { reply_markup: startKeyboard(lang) });
      return;
    }

    // Egasi mijoz xabariga "reply" qildi — javobni mijozga yuboramiz
    if (isOwner) {
      const target = msg.reply_to_message && forwards.get(msg.reply_to_message.message_id);
      if (media) {
        if (target) {
          const r = await api("copyMessage", { chat_id: target, from_chat_id: chatId, message_id: msg.message_id });
          await send(chatId, r.ok ? `✔ ${media} mijozga yuborildi.` : "⚠️ Yuborib bo'lmadi: " + (r.description || "xato"));
        } else {
          await send(chatId, "ℹ️ Rasm, video yoki fayl mijozga borishi uchun uni mijoz xabariga reply qilib yuboring.");
        }
        return;
      }
      if (target && (text === "/blok" || text === "/block")) {
        setBlocked(target, { who: whoOf.get(target) || "?", at: new Date().toISOString() });
        await send(chatId, `🚫 Bloklandi: ${whoOf.get(target) || target}. Endi uning xabarlari sizga ham, AI'ga ham bormaydi.\nQaytarish: shu xabarga reply qilib /blokdan`);
      } else if (target && (text === "/blokdan" || text === "/unblock")) {
        setBlocked(target, null);
        await send(chatId, `✅ Blokdan chiqarildi: ${whoOf.get(target) || target}`);
      } else if (text === "/bloklar") {
        const list = Object.entries(blocked());
        await send(chatId, list.length ? "🚫 Bloklanganlar:\n" + list.map(([id, b]) => `• ${b.who} (${id}) — ${String(b.at).slice(0, 10)}`).join("\n") + "\n\nBlokdan chiqarish: /blokdan_ID (masalan /blokdan_" + list[0][0] + ")" : "Bloklangan odam yo'q.");
      } else if (/^\/blok_-?\d+$/.test(text)) {
        const id = text.slice(6); setBlocked(id, { who: whoOf.get(id) || "?", at: new Date().toISOString() });
        await send(chatId, `🚫 Bloklandi: ${id}`);
      } else if (text.startsWith("/blokdan_")) {
        const id = text.slice(9); setBlocked(id, null);
        await send(chatId, `✅ Blokdan chiqarildi: ${id}`);
      } else if (target) {
        await send(target, `Abdulhamid: ${text}`);
        await send(chatId, "✔ Javobingiz mijozga yuborildi.");
      } else if (/^\/kanal(\s+\d+)?$/.test(text)) {
        const n = Math.min(90, Math.max(1, parseInt(text.split(/\s+/)[1], 10) || 7));
        await send(chatId, process.env.TELEGRAM_CHANNEL ? members.report(n, await channelCount()) : "Kanal ko'rsatilmagan: Render → Environment → TELEGRAM_CHANNEL=@kanal_nomi", { parse_mode: "HTML" });
      } else if (kitob && /^\/kitob(\s|$)/.test(text)) {
        // /kitob <oila nomi> — yangi oilaviy kitob; /kitob — ro'yxat
        const name = text.replace(/^\/kitob\s*/, "");
        if (!name) {
          const l = kitob.list();
          await send(chatId, l.length ? "📖 Oilaviy kitoblar:\n" + l.map(x => `• ${x.nomi} — ${x.azolar} a'zo, ${x.hikoyalar} hikoya`).join("\n") + "\n\nYangi kitob: /kitob Xamidullayevlar oilasi" : "Hali kitob yo'q.\nYangi kitob: /kitob Xamidullayevlar oilasi");
        } else {
          try {
            const { links } = kitob.create(name);
            await send(chatId, `✅ Oilaviy kitob yaratildi: ${name}\n\n📨 Taklif havolasi (buvi-buvalar va qarindoshlarga yuboring):\n${links.taklif || "(bot nomi hali aniqlanmagan)"}\n\n🔑 Kitob sahifasi (o'qish, tuzatish, chop etish — faqat oilaga):\n${links.kitob}\n\nKalit qayta ko'rsatilmaydi — bu xabarni saqlab qo'ying.`, { disable_web_page_preview: true });
          } catch (e) { await send(chatId, "⚠️ " + e.message); }
        }
      } else if (navbat && /^\/navbat(\s|$)/.test(text)) {
        // /navbat <joy nomi> — yangi navbat joyi; /navbat — ro'yxat
        const name = text.replace(/^\/navbat\s*/, "");
        if (!name) {
          const l = navbat.list();
          await send(chatId, l.length ? "🎫 Navbat joylari:\n" + l.map(x => `• ${x.nomi} — ${x.ochiq ? "ochiq" : "yopiq"}, jami ${x.jami} ta raqam\n  📺 ${navbat.links(x.id).ekran}\n  🖨 ${navbat.links(x.id).plakat}`).join("\n") + "\n\nYangi joy: /navbat Sartaroshxona «Ali»" : "Hali navbat joyi yo'q.\nYangi joy: /navbat Sartaroshxona «Ali»");
        } else {
          try {
            const { links } = navbat.create(name);
            await send(chatId, `✅ Navbat joyi yaratildi: ${name}\n\n🔑 Boshqaruv (faqat biznes egasiga bering — bu parol o'rnida):\n${links.boshqaruv}\n\n🖨 QR plakat (A4, eshikka yopishtiriladi):\n${links.plakat}\n\n📺 Katta ekran (TV yoki planshet):\n${links.ekran}\n\n📱 Mijoz havolasi: ${links.telegram || "(bot nomi hali aniqlanmagan)"}\n\nKalit qayta ko'rsatilmaydi — bu xabarni saqlab qo'ying.`, { disable_web_page_preview: true });
          } catch (e) { await send(chatId, "⚠️ " + e.message); }
        }
      } else if (text === "/zaxira") {
        const r = await sendBackup("so'rov bo'yicha");
        if (!r.ok) await send(chatId, "⚠️ Zaxira faylini yuborib bo'lmadi: " + (r.description || "xato"));
      } else if (agent) {
        agent.onOwnerMessage(text);          // siz yozgan har bir xabar — shaxsiy AI agentga
      } else if (text === "/start") {
        await send(chatId, "Bot ishlayapti ✅ Yangi buyurtmalar shu yerga keladi. Mijoz xabariga reply qilsangiz, javobingiz unga yetadi.\n(AI agent uchun Render'da ANTHROPIC_API_KEY kerak.)");
      }
      return;
    }

    // Bloklangan odam — hech qanday javob yo'q (pul ham sarflanmaydi)
    if (blocked()[chatId]) return;

    // /start <kod> — mijoz saytdagi tugmani bosdi
    if (!media && text.startsWith("/start")) {
      const code = text.split(" ")[1];
      const order = code && findOrder(code);
      if (order) {
        const lang = langOf(order);
        setChatLang(chatId, lang);
        updateOrder(code, { tgChatId: chatId });
        await send(chatId, `${T.intro[lang]}\n\n${T.found[lang](code)}`, { reply_markup: startKeyboard(lang) });
        scheduleConfirm(order);
      } else {
        const lang = chatLang(chatId, msg.from);
        await send(chatId, `${T.intro[lang]}\n\n${T.welcome[lang]}`, { reply_markup: startKeyboard(lang) });
      }
      return;
    }

    // Oddiy xabar: egasiga yuboramiz va javob beramiz
    const who = [msg.from.first_name, msg.from.username && "@" + msg.from.username].filter(Boolean).join(" ");
    whoOf.set(chatId, who);
    const nf = bump("fwd", chatId);
    if (ownerChatId && nf <= FWD_DAILY_PER_CHAT) {
      if (media) {
        const cp = await api("copyMessage", { chat_id: ownerChatId, from_chat_id: chatId, message_id: msg.message_id });
        if (cp.ok) forwards.set(cp.result.message_id, chatId, who);
      }
      const body = media ? `[${media}]${text ? " " + text : ""}` : text;
      const fwd = await send(ownerChatId, `💬 ${who}:\n${body}\n\n↩️ Javob berish uchun shu xabarga reply qiling.\n🚫 Bloklash: reply qilib /blok yoki /blok_${chatId}`);
      if (fwd.ok) forwards.set(fwd.result.message_id, chatId, who);
    } else if (ownerChatId && nf === FWD_DAILY_PER_CHAT + 1) {
      const fwd = await send(ownerChatId, `⚠️ ${who} bugun ${FWD_DAILY_PER_CHAT} tadan ko'p xabar yozdi — qolganlarini ertagacha sizga yubormayman.\n🚫 Bloklash: shu xabarga reply qilib /blok`);
      if (fwd.ok) forwards.set(fwd.result.message_id, chatId, who);
    }
    const imgId = media && imageId(msg);
    if (media && !imgId) {                                     // video, ovoz, fayl… — AI ishlatilmaydi
      await send(chatId, T.mediaOk[chatLang(chatId, msg.from)]);
    } else if (claude && bump("ai", chatId) <= AI_DAILY_PER_CHAT) {
      await api("sendChatAction", { chat_id: chatId, action: "typing" });
      const image = imgId ? await downloadImage(imgId) : null;
      if (imgId && !image) await send(chatId, T.mediaOk[chatLang(chatId, msg.from)]);
      else await send(chatId, await askClaude(chatId, text, image));
    } else if (media) {
      await send(chatId, T.mediaOk[chatLang(chatId, msg.from)]);
    } else {
      await send(chatId, T.delivered[chatLang(chatId, msg.from)]);
    }
  }

  // ---------- Ishga tushirish ----------
  async function start(app) {
    const me = await api("getMe");
    if (!me.ok) return console.error("❌ TELEGRAM_BOT_TOKEN noto'g'ri — bot ishlamaydi.");
    username = me.result.username;
    if (caller) { caller.mount(app); console.log(`📞 Qo'ng'iroq yoqildi: ${caller.kind}`); }

    // Telegram shu manzilga xabarlarni yuboradi (Render'da)
    app.post("/telegram/webhook", (req, res) => {
      if (req.get("x-telegram-bot-api-secret-token") !== secret) return res.sendStatus(401);
      res.sendStatus(200);
      handleUpdate(req.body).catch(err => console.error("Bot xatosi:", err.message));
    });

    if (publicUrl) {
      await api("setWebhook", { url: `${publicUrl}/telegram/webhook`, secret_token: secret, allowed_updates: ALLOWED });
      console.log(`🤖 Bot @${username} ishlayapti (webhook)`);
    } else {
      // Kompyuterda: webhook o'rniga Telegram'dan o'zimiz so'rab turamiz
      await api("deleteWebhook");
      console.log(`🤖 Bot @${username} ishlayapti (polling)`);
      let offset = 0;
      (async function poll() {
        while (true) {
          try {
            const r = await api("getUpdates", { offset, timeout: 30, allowed_updates: ALLOWED });
            for (const u of r.result || []) {
              offset = u.update_id + 1;
              await handleUpdate(u).catch(err => console.error("Bot xatosi:", err.message));
            }
          } catch {
            await new Promise(r => setTimeout(r, 3000));
          }
        }
      })();
    }

    // Bot ichida ilova (Telegram Mini App): chap pastdagi menyu tugmasi + mijozlar uchun buyruqlar
    await api("setChatMenuButton", { menu_button: { type: "commands" } });   // «Menu» tugmasida buyruqlar ro'yxati
    for (const [lc, cmds] of [["", [["start", "Boshlash"], ["til", "🌐 Tilni o'zgartirish"], ["ilova", "📱 Ilovani ochish"]]], ["ru", [["start", "Начать"], ["til", "🌐 Сменить язык"], ["ilova", "📱 Открыть приложение"]]], ["en", [["start", "Start"], ["til", "🌐 Change language"], ["ilova", "📱 Open the app"]]]]) {
      await api("setMyCommands", { commands: cmds.map(([command, description]) => ({ command, description })), ...(lc ? { language_code: lc } : {}) });
    }

    // Server qayta ishga tushsa — kutilayotgan tasdiqlarni tiklaymiz
    readOrders().filter(o => o.tgChatId && o.status === "yangi").forEach(scheduleConfirm);
    if (!claude) console.log("ℹ️  ANTHROPIC_API_KEY yo'q — bot savollarga Claude bilan javob bermaydi.");
    if (agent) {
      agent.start();                       // xotira va eslatmalarni ombordan yuklaydi
      console.log("🧠 Shaxsiy AI agent yoqildi (egasi uchun)");
      await api("setMyCommands", { commands: [
        { command: "yordam", description: "Agent nimalar qila oladi" },
        { command: "til", description: "🌐 Tilni o'zgartirish (mijoz ko'rinishi)" },
        { command: "ilova", description: "📱 Ilovani ochish" },
        { command: "yangi", description: "Suhbatni yangidan boshlash" },
        { command: "zaxira", description: "Barcha ma'lumotlarning zaxira faylini olish" },
        { command: "kanal", description: "📢 Kanalga kim qo'shildi / kim chiqdi (7 kun)" },
        { command: "navbat", description: "🎫 Navbat joylari (yangi: /navbat Nomi)" },
        { command: "kitob", description: "📖 Oilaviy kitoblar (yangi: /kitob Oila nomi)" }
      ], scope: { type: "chat", chat_id: Number(ownerChatId) } });
    }
  }

  return { start, onNewOrder, deepLink, handleUpdate, notifyStatus, notifyCustomer, setPayInfo: fn => (payInfo = fn), sendBackup, sendOwner: text => (ownerChatId ? send(ownerChatId, text) : null), sendTo: (chatId, text, html = true) => send(chatId, text, html ? { parse_mode: "HTML" } : {}), downloadFile, username: () => username };
}

module.exports = { createBot };
