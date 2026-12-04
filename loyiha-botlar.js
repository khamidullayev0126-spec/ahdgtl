// AHdigital loyiha botlari — har biri alohida Telegram bot (admin botdan ajratilgan):
//   • Navbat boti      — NAVBAT_BOT_TOKEN  (navbat.js)  → webhook /telegram/navbat
//   • Oila kitobi boti — KITOB_BOT_TOKEN   (kitob.js)   → webhook /telegram/kitob
// Egasi (TELEGRAM_CHAT_ID) har bir botda yangi joy / kitob yaratadi. Egasi avval botni o'zi bir marta ochishi kerak (Start).
// Token bo'lmasa — bot o'chiq, sahifalar ishlayveradi (QR esa sahifaga olib boradi).

const { createMiniBot } = require("./minibot");
const { createNavbat } = require("./navbat");
const { createKitob } = require("./kitob");

const isOwnerOf = (ownerId, chatId) => ownerId && String(chatId) === String(ownerId);
const userLang = from => (String((from && from.language_code) || "").startsWith("ru") ? "ru" : "uz");

function createNavbatBot({ store, token = process.env.NAVBAT_BOT_TOKEN, ownerId, publicUrl, tolovLink = () => "" }) {
  let bot = null;
  const navbat = createNavbat({ store, send: (c, t) => (bot ? bot.send(c, t, { parse_mode: "HTML" }) : Promise.resolve()), botUsername: () => (bot ? bot.username() : ""), tolovLink });
  const HELP_OWNER = "🎫 <b>AHdigital Navbat</b> — siz egasisiz.\n\n/yangi Sartaroshxona «Ali» — yangi navbat joyi (1 oy bepul sinov)\n/joylar — barcha joylar va muddatlari\n/uzaytir &lt;id&gt; [oy] — to'lovdan keyin muddatni uzaytirish";
  const fmt = d => (d ? d.split("-").reverse().join(".") : "cheklovsiz");
  const warned = new Map();   // muddati tugagan joy → egasiga bugun xabar berilganmi
  const HELP = { uz: "🎫 <b>AHdigital Navbat</b>\n\nNavbat olish uchun joydagi QR kodni telefoningiz kamerasi bilan skanerlang.", ru: "🎫 <b>AHdigital Navbat</b>\n\nЧтобы встать в очередь, отсканируйте QR-код на месте камерой телефона." };

  async function onUpdate(u) {
    if (u.callback_query) {
      const q = u.callback_query, m = /^nv([hx]):([a-z0-9]+)$/.exec(q.data || "");
      await bot.api("answerCallbackQuery", { callback_query_id: q.id });
      if (!m) return;
      const lang = userLang(q.from), chat = q.message.chat.id;
      await bot.send(chat, m[1] === "x" ? navbat.leave(m[2], chat, lang) : navbat.status(m[2], chat, lang), { parse_mode: "HTML" });
      return;
    }
    const msg = u.message;
    if (!msg || msg.chat.type !== "private") return;
    const chat = msg.chat.id, text = String(msg.text || "").trim(), owner = isOwnerOf(ownerId, chat);
    const nv = text.match(/^\/start nv_([a-z0-9]{6,12})$/);
    if (nv) {
      const r = navbat.take(nv[1], chat, msg.from && msg.from.first_name, userLang(msg.from));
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
      return bot.send(chat, l.length ? "🎫 Navbat joylari:\n" + l.map(x => `• ${x.nomi} (id: ${x.id}) — ${x.ochiq ? "ochiq" : "yopiq"}, jami ${x.jami} ta raqam\n  ${!x.faol ? "⚠️ muddati tugagan: " : x.sinov ? "🎁 sinov: " : "✅ obuna: "}${fmt(x.muddat)} gacha\n  📺 ${navbat.links(x.id).ekran}\n  🖨 ${navbat.links(x.id).plakat}`).join("\n") : "Hali navbat joyi yo'q.\n/yangi Sartaroshxona «Ali»");
    }
    const uz = owner && text.match(/^\/uzaytir(?:\s+([a-z0-9]{6,12}))?(?:\s+(\d{1,2}))?$/);
    if (uz) {
      if (!uz[1]) return bot.send(chat, "Masalan: /uzaytir ab12cd34 1  (id — /joylar ro'yxatida, oxirgi son — necha oy)");
      const j = navbat.extend(uz[1], uz[2] || 1);
      return bot.send(chat, j ? `✅ «${j.nomi}» — obuna ${fmt(j.muddat)} gacha uzaytirildi.` : "Bu id bilan joy topilmadi. /joylar");
    }
    return bot.send(chat, owner ? HELP_OWNER : HELP[userLang(msg.from)], { parse_mode: "HTML" });
  }

  bot = createMiniBot({ token, name: "navbat", publicUrl, onUpdate, ownerId,
    commands: [{ command: "start", description: "Navbat haqida" }],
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
  const HELP_OWNER = "📖 Oila xotira kitobi — siz egasisiz.\n\n/yangi Xamidullayevlar oilasi — yangi kitob (havolalar keladi)\n/kitoblar — barcha kitoblar va holati\n/tolandi <id> — to'lovdan keyin kitobni ochish (3 ta hikoyadan keyin)\n\nO'zingiz ham kitobga taklif havolasi orqali qo'shilib, ovozli hikoya yuborib sinashingiz mumkin (/chiqish — chiqish).";
  const HELP = "📖 Oila xotira kitobi\n\nBu bot oilaviy hikoyalarni yig'adi. Qo'shilish uchun oilangizdan kelgan taklif havolasini oching.";

  async function onUpdate(u) {
    const msg = u.message;
    if (!msg || msg.chat.type !== "private") return;
    const chat = msg.chat.id, text = String(msg.text || "").trim(), owner = isOwnerOf(ownerId, chat);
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
    const out = await kitob.onMessage(msg);
    if (out) return bot.send(chat, out);
    return bot.send(chat, owner ? HELP_OWNER : HELP);
  }

  bot = createMiniBot({ token, name: "kitob", publicUrl, onUpdate, ownerId,
    commands: [{ command: "savol", description: "Hikoya uchun savol" }, { command: "chiqish", description: "Kitobdan chiqish" }],
    ownerCommands: [{ command: "yangi", description: "Yangi kitob: /yangi Oila nomi" }, { command: "kitoblar", description: "Barcha kitoblar va holati" }, { command: "tolandi", description: "To'lovdan keyin: /tolandi id" }, { command: "savol", description: "Hikoya uchun savol" }, { command: "chiqish", description: "Kitobdan chiqish" }] });
  return { kitob, bot };
}

module.exports = { createNavbatBot, createKitobBot };
