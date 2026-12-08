// AHdigital loyiha botlari — har biri alohida Telegram bot (admin botdan ajratilgan):
//   • Navbat boti      — NAVBAT_BOT_TOKEN  (navbat.js)  → webhook /telegram/navbat
//   • Oila kitobi boti — KITOB_BOT_TOKEN   (kitob.js)   → webhook /telegram/kitob
// Egasi (TELEGRAM_CHAT_ID) har bir botda yangi joy / kitob yaratadi. Egasi avval botni o'zi bir marta ochishi kerak (Start).
// Token bo'lmasa — bot o'chiq, sahifalar ishlayveradi (QR esa sahifaga olib boradi).

const { createMiniBot } = require("./minibot");
const { createNavbat } = require("./navbat");
const { createKitob } = require("./kitob");

const isOwnerOf = (ownerId, chatId) => ownerId && String(chatId) === String(ownerId);
const detect = from => { const c = String((from && from.language_code) || ""); return c.startsWith("ru") ? "ru" : c.startsWith("en") ? "en" : "uz"; };

// Til: Telegram tilidan aniqlanadi, /til bilan o'zgartiriladi (store → "loyiha-tillar" = { "<bot>:<chat>": "ru" })
const TIL_KB = { inline_keyboard: [[{ text: "🇺🇿 O'zbekcha", callback_data: "til:uz" }, { text: "🇷🇺 Русский", callback_data: "til:ru" }, { text: "🇬🇧 English", callback_data: "til:en" }]] };
const TIL_ASK = "🌐 Tilni tanlang · Выберите язык · Choose a language";
const TIL_OK = { uz: "✅ Til: O'zbekcha", ru: "✅ Язык: русский", en: "✅ Language: English" };
function langs(store, name) {
  const k = chat => `${name}:${chat}`;
  return {
    of: (chat, from) => (store.get("loyiha-tillar", {}) || {})[k(chat)] || detect(from),
    chosen: chat => (store.get("loyiha-tillar", {}) || {})[k(chat)] || null,     // faqat /til bilan tanlangan
    set: (chat, l) => store.set("loyiha-tillar", { ...(store.get("loyiha-tillar", {}) || {}), [k(chat)]: l })
  };
}
/** /til tugmasi bosildi → true (qayta ishlandi) */
async function onLangButton(bot, tl, q) {
  const m = /^til:(uz|ru|en)$/.exec(q.data || "");
  if (!m) return false;
  tl.set(q.message.chat.id, m[1]);
  await bot.api("answerCallbackQuery", { callback_query_id: q.id, text: TIL_OK[m[1]] });
  await bot.send(q.message.chat.id, TIL_OK[m[1]]);
  return true;
}

function createNavbatBot({ store, token = process.env.NAVBAT_BOT_TOKEN, ownerId, publicUrl, tolovLink = () => "" }) {
  let bot = null;
  const navbat = createNavbat({ store, send: (c, t) => (bot ? bot.send(c, t, { parse_mode: "HTML" }) : Promise.resolve()), botUsername: () => (bot ? bot.username() : ""), tolovLink });
  const HELP_OWNER = "🎫 <b>AHdigital Navbat</b> — siz egasisiz.\n\n/yangi Sartaroshxona «Ali» — yangi navbat joyi (1 oy bepul sinov)\n/joylar — barcha joylar va muddatlari\n/uzaytir &lt;id&gt; [oy] — to'lovdan keyin muddatni uzaytirish";
  const fmt = d => (d ? d.split("-").reverse().join(".") : "cheklovsiz");
  const warned = new Map();   // muddati tugagan joy → egasiga bugun xabar berilganmi
  const HELP = {
    uz: "🎫 <b>AHdigital Navbat</b>\n\nNavbat olish uchun joydagi QR kodni telefoningiz kamerasi bilan skanerlang.\n\n🌐 Til — /til",
    ru: "🎫 <b>AHdigital Navbat</b>\n\nЧтобы встать в очередь, отсканируйте QR-код на месте камерой телефона.\n\n🌐 Язык — /til",
    en: "🎫 <b>AHdigital Navbat</b>\n\nTo join the queue, scan the QR code on site with your phone camera.\n\n🌐 Language — /til"
  };
  const tl = langs(store, "navbat");

  async function onUpdate(u) {
    if (u.callback_query) {
      const q = u.callback_query;
      if (await onLangButton(bot, tl, q)) return;
      const m = /^nv([hx]):([a-z0-9]+)$/.exec(q.data || "");
      await bot.api("answerCallbackQuery", { callback_query_id: q.id });
      if (!m) return;
      const chat = q.message.chat.id, lang = tl.of(chat, q.from);
      await bot.send(chat, m[1] === "x" ? navbat.leave(m[2], chat, lang) : navbat.status(m[2], chat, lang), { parse_mode: "HTML" });
      return;
    }
    const msg = u.message;
    if (!msg || msg.chat.type !== "private") return;
    const chat = msg.chat.id, text = String(msg.text || "").trim(), owner = isOwnerOf(ownerId, chat);
    if (text === "/til") return bot.send(chat, TIL_ASK, { reply_markup: TIL_KB });
    const nv = text.match(/^\/start nv_([a-z0-9]{6,12})$/);
    if (nv) {
      const r = navbat.take(nv[1], chat, msg.from && msg.from.first_name, tl.of(chat, msg.from));
      const day = new Date().toISOString().slice(0, 10);
      if (r.expired && ownerId && warned.get(nv[1]) !== day) {
        warned.set(nv[1], day);
        bot.send(ownerId, `⚠️ «${r.nomi}» — obuna muddati tugagan, mijoz raqam ololmadi.\nTo'lovdan keyin: /uzaytir ${nv[1]}`).catch(() => {});
      }
      return bot.send(chat, r.text, { parse_mode: "HTML", ...(r.reply_markup ? { reply_markup: r.reply_markup } : {}) });
    }
    if (owner && /^\/yangi(\s|$)/.test(text)) {
      const name = text.replace(/^\/yangi\s*/, "");
      try {
        const { id, links } = navbat.create(name);
        return bot.send(chat, `✅ Navbat joyi yaratildi: ${name}\n🎁 Bepul sinov: ${fmt(navbat.get(id).muddat)} gacha, keyin ${navbat.PRICE}.\n\n🔑 Boshqaruv (faqat biznes egasiga bering — bu parol o'rnida):\n${links.boshqaruv}\n\n🖨 QR plakat (A4, eshikka yopishtiriladi):\n${links.plakat}\n\n📺 Katta ekran (TV yoki planshet):\n${links.ekran}\n\n📱 Mijoz havolasi: ${links.telegram}\n\nKalit qayta ko'rsatilmaydi — bu xabarni saqlab qo'ying.`);
      } catch (e) { return bot.send(chat, "⚠️ " + e.message); }
    }
    if (owner && text === "/joylar") {
      const l = navbat.list();
      return bot.send(chat, l.length ? "🎫 Navbat joylari:\n" + l.map(x => `• ${x.nomi} (id: ${x.id})${x.manba === "studio" ? " · AI studiyadan" : ""} — ${x.ochiq ? "ochiq" : "yopiq"}, jami ${x.jami} ta raqam\n  ${!x.faol ? "⚠️ muddati tugagan: " : x.sinov ? "🎁 sinov: " : "✅ obuna: "}${fmt(x.muddat)} gacha\n  📺 ${navbat.links(x.id).ekran}\n  🖨 ${navbat.links(x.id).plakat}`).join("\n") : "Hali navbat joyi yo'q.\n/yangi Sartaroshxona «Ali»");
    }
    const uz = owner && text.match(/^\/uzaytir(?:\s+([a-z0-9]{6,12}))?(?:\s+(\d{1,2}))?$/);
    if (uz) {
      if (!uz[1]) return bot.send(chat, "Masalan: /uzaytir ab12cd34 1  (id — /joylar ro'yxatida, oxirgi son — necha oy)");
      const j = navbat.extend(uz[1], uz[2] || 1);
      return bot.send(chat, j ? `✅ «${j.nomi}» — obuna ${fmt(j.muddat)} gacha uzaytirildi.` : "Bu id bilan joy topilmadi. /joylar");
    }
    return bot.send(chat, owner ? HELP_OWNER : HELP[tl.of(chat, msg.from)], { parse_mode: "HTML" });
  }

  bot = createMiniBot({ token, name: "navbat", publicUrl, onUpdate, ownerId,
    commands: [{ command: "start", description: "Navbat haqida" }, { command: "til", description: "Tilni o'zgartirish" }],
    commandsByLang: { ru: [{ command: "start", description: "Об очереди" }, { command: "til", description: "Сменить язык" }], en: [{ command: "start", description: "About the queue" }, { command: "til", description: "Change language" }] },
    ownerCommands: [{ command: "yangi", description: "Yangi navbat joyi: /yangi Nomi" }, { command: "joylar", description: "Barcha joylar va muddatlari" }, { command: "uzaytir", description: "To'lovdan keyin: /uzaytir id oy" }] });
  return { navbat, bot };
}

function createKitobBot({ store, token = process.env.KITOB_BOT_TOKEN, ownerId, publicUrl, tolovLink = () => "" }) {
  let bot = null;
  const kitob = createKitob({ store,
    send: (c, t) => (bot ? bot.send(c, t) : Promise.resolve()),
    notifyOwner: t => (bot && ownerId ? bot.send(ownerId, t) : Promise.resolve()),
    downloadFile: id => (bot ? bot.downloadFile(id) : Promise.resolve(null)),
    botUsername: () => (bot ? bot.username() : ""), tolovLink });
  const HELP_OWNER = "📖 Oila xotira kitobi — siz egasisiz.\n\n/yangi Xamidullayevlar oilasi — yangi kitob (havolalar keladi)\n/kitoblar — barcha kitoblar va holati\n/tolandi <id> — to'lovdan keyin kitobni ochish (3 ta hikoyadan keyin)\n/kalit <id> — kitob sahifasi havolasi yo'qolsa, yangisini olish\n/ochir <id> — kitobni butunlay o'chirish (tasdiq so'raladi)\n\nO'zingiz ham kitobga taklif havolasi orqali qo'shilib, ovozli hikoya yuborib sinashingiz mumkin (/chiqish — chiqish).";
  const HELP = {
    uz: "📖 Oila xotira kitobi\n\nBu bot oilaviy hikoyalarni yig'adi. Qo'shilish uchun oilangizdan kelgan taklif havolasini oching.\n\n🌐 Til — /til",
    ru: "📖 Семейная книга воспоминаний\n\nЭтот бот собирает семейные истории. Чтобы присоединиться, откройте ссылку-приглашение от вашей семьи.\n\n🌐 Язык — /til",
    en: "📖 Family memory book\n\nThis bot collects family stories. To join, open the invitation link from your family.\n\n🌐 Language — /til"
  };
  const tl = langs(store, "kitob");

  async function onUpdate(u) {
    if (u.callback_query) {
      if (!(await onLangButton(bot, tl, u.callback_query))) await bot.api("answerCallbackQuery", { callback_query_id: u.callback_query.id });
      return;
    }
    const msg = u.message;
    if (!msg || msg.chat.type !== "private") return;
    const chat = msg.chat.id, text = String(msg.text || "").trim(), owner = isOwnerOf(ownerId, chat);
    if (text === "/til") return bot.send(chat, TIL_ASK, { reply_markup: TIL_KB });
    if (owner && /^\/yangi(\s|$)/.test(text)) {
      const name = text.replace(/^\/yangi\s*/, "");
      try {
        const { links } = kitob.create(name);
        return bot.send(chat, `✅ Oilaviy kitob yaratildi: ${name}\n🎁 Dastlabki ${kitob.FREE_STORIES} ta hikoya bepul, keyin ${kitob.PRICE} (5 soatgacha ovoz).\n\n📨 Taklif havolasi (buvi-buvalar va qarindoshlarga yuboring):\n${links.taklif}\n\n🔑 Kitob sahifasi (o'qish, tuzatish, chop etish — faqat oilaga):\n${links.kitob}\n\nKalit qayta ko'rsatilmaydi — bu xabarni saqlab qo'ying.`);
      } catch (e) { return bot.send(chat, "⚠️ " + e.message); }
    }
    if (owner && text === "/kitoblar") {
      const l = kitob.list();
      return bot.send(chat, l.length ? "📖 Oilaviy kitoblar:\n" + l.map(x => `• ${x.nomi} (id: ${x.id}) — ${x.azolar} a'zo, ${x.hikoyalar} hikoya\n  ${x.tolangan ? `✅ to'langan, ovoz: ${x.ovozDaq} daq / 300 daq` : `🎁 sinov: ${Math.min(x.qoshilgan, kitob.FREE_STORIES)}/${kitob.FREE_STORIES} hikoya`}`).join("\n") : "Hali kitob yo'q.\n/yangi Xamidullayevlar oilasi");
    }
    const tp = owner && text.match(/^\/tolandi(?:\s+([a-z0-9]{6,12}))?$/);
    if (tp) {
      if (!tp[1]) return bot.send(chat, "Masalan: /tolandi ab12cd34  (id — /kitoblar ro'yxatida)");
      const b = kitob.markPaid(tp[1]);
      return bot.send(chat, b ? `✅ «${b.nomi}» — to'langan deb belgilandi. Endi 5 soatgacha ovozli hikoya qabul qiladi.` : "Bu id bilan kitob topilmadi. /kitoblar");
    }
    const ko = owner && text.match(/^\/ochir(?:\s+([a-z0-9]{6,12}))?(\s+ha)?$/i);
    if (ko) {
      if (!ko[1]) return bot.send(chat, "Masalan: /ochir ab12cd34  (id — /kitoblar ro'yxatida)");
      const b = kitob.get(ko[1]);
      if (!b) return bot.send(chat, "Bu id bilan kitob topilmadi. /kitoblar");
      if (!ko[2]) return bot.send(chat, `⚠️ «${b.nomi}» kitobi butunlay o'chiriladi: ${b.hikoyalar.length} ta hikoya, ${Object.keys(b.azolar || {}).length} ta a'zo. Buni qaytarib bo'lmaydi.\n\nTasdiqlash uchun yozing: /ochir ${b.id} ha`);
      const r = kitob.removeBook(ko[1]);
      return bot.send(chat, `🗑 «${r.nomi}» kitobi o'chirildi.`);
    }
    const kk = owner && text.match(/^\/kalit(?:\s+([a-z0-9]{6,12}))?$/);
    if (kk) {
      if (!kk[1]) return bot.send(chat, "Masalan: /kalit ab12cd34  (id — /kitoblar ro'yxatida)\nKitob sahifasining yangi havolasini beradi, eskisi ishlamay qoladi.");
      const r = kitob.newKey(kk[1]);
      return bot.send(chat, r ? `🔑 «${r.nomi}» — kitob sahifasining yangi havolasi (faqat oilaga):\n${r.links.kitob}\n\nEski havola endi ochilmaydi. Bu xabarni saqlab qo'ying.` : "Bu id bilan kitob topilmadi. /kitoblar");
    }
    const lang = tl.of(chat, msg.from);
    const out = await kitob.onMessage(msg, { lang, sttLang: tl.chosen(chat) });
    if (out) return bot.send(chat, out);
    return bot.send(chat, owner ? HELP_OWNER : HELP[lang]);
  }

  bot = createMiniBot({ token, name: "kitob", publicUrl, onUpdate, ownerId,
    commands: [{ command: "savol", description: "Hikoya uchun savol" }, { command: "til", description: "Tilni o'zgartirish" }, { command: "chiqish", description: "Kitobdan chiqish" }],
    commandsByLang: {
      ru: [{ command: "savol", description: "Вопрос для истории" }, { command: "til", description: "Сменить язык" }, { command: "chiqish", description: "Выйти из книги" }],
      en: [{ command: "savol", description: "A question for your story" }, { command: "til", description: "Change language" }, { command: "chiqish", description: "Leave the book" }]
    },
    ownerCommands: [{ command: "yangi", description: "Yangi kitob: /yangi Oila nomi" }, { command: "kitoblar", description: "Barcha kitoblar va holati" }, { command: "tolandi", description: "To'lovdan keyin: /tolandi id" }, { command: "kalit", description: "Kitob sahifasi havolasi: /kalit id" }, { command: "ochir", description: "Kitobni o'chirish: /ochir id" }, { command: "savol", description: "Hikoya uchun savol" }, { command: "chiqish", description: "Kitobdan chiqish" }] });
  return { kitob, bot };
}

module.exports = { createNavbatBot, createKitobBot };
