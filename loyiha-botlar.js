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

function createNavbatBot({ store, token = process.env.NAVBAT_BOT_TOKEN, ownerId, publicUrl }) {
  let bot = null;
  const navbat = createNavbat({ store, send: (c, t) => (bot ? bot.send(c, t, { parse_mode: "HTML" }) : Promise.resolve()), botUsername: () => (bot ? bot.username() : "") });
  const HELP_OWNER = "🎫 <b>AHdigital Navbat</b> — siz egasisiz.\n\n/yangi Sartaroshxona «Ali» — yangi navbat joyi (havolalar keladi)\n/joylar — barcha joylar";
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
      return bot.send(chat, r.text, { parse_mode: "HTML", ...(r.reply_markup ? { reply_markup: r.reply_markup } : {}) });
    }
    if (owner && /^\/yangi(\s|$)/.test(text)) {
      const name = text.replace(/^\/yangi\s*/, "");
      try {
        const { links } = navbat.create(name);
        return bot.send(chat, `✅ Navbat joyi yaratildi: ${name}\n\n🔑 Boshqaruv (faqat biznes egasiga bering — bu parol o'rnida):\n${links.boshqaruv}\n\n🖨 QR plakat (A4, eshikka yopishtiriladi):\n${links.plakat}\n\n📺 Katta ekran (TV yoki planshet):\n${links.ekran}\n\n📱 Mijoz havolasi: ${links.telegram}\n\nKalit qayta ko'rsatilmaydi — bu xabarni saqlab qo'ying.`);
      } catch (e) { return bot.send(chat, "⚠️ " + e.message); }
    }
    if (owner && text === "/joylar") {
      const l = navbat.list();
      return bot.send(chat, l.length ? "🎫 Navbat joylari:\n" + l.map(x => `• ${x.nomi} — ${x.ochiq ? "ochiq" : "yopiq"}, jami ${x.jami} ta raqam\n  📺 ${navbat.links(x.id).ekran}\n  🖨 ${navbat.links(x.id).plakat}`).join("\n") : "Hali navbat joyi yo'q.\n/yangi Sartaroshxona «Ali»");
    }
    return bot.send(chat, owner ? HELP_OWNER : HELP[userLang(msg.from)], { parse_mode: "HTML" });
  }

  bot = createMiniBot({ token, name: "navbat", publicUrl, onUpdate, ownerId,
    commands: [{ command: "start", description: "Navbat haqida" }],
    ownerCommands: [{ command: "yangi", description: "Yangi navbat joyi: /yangi Nomi" }, { command: "joylar", description: "Barcha joylar" }] });
  return { navbat, bot };
}

function createKitobBot({ store, token = process.env.KITOB_BOT_TOKEN, ownerId, publicUrl }) {
  let bot = null;
  const kitob = createKitob({ store,
    send: (c, t) => (bot ? bot.send(c, t) : Promise.resolve()),
    notifyOwner: t => (bot && ownerId ? bot.send(ownerId, t) : Promise.resolve()),
    downloadFile: id => (bot ? bot.downloadFile(id) : Promise.resolve(null)),
    botUsername: () => (bot ? bot.username() : "") });
  const HELP_OWNER = "📖 Oila xotira kitobi — siz egasisiz.\n\n/yangi Xamidullayevlar oilasi — yangi kitob (havolalar keladi)\n/kitoblar — barcha kitoblar\n\nO'zingiz ham kitobga taklif havolasi orqali qo'shilib, ovozli hikoya yuborib sinashingiz mumkin (/chiqish — chiqish).";
  const HELP = "📖 Oila xotira kitobi\n\nBu bot oilaviy hikoyalarni yig'adi. Qo'shilish uchun oilangizdan kelgan taklif havolasini oching.";

  async function onUpdate(u) {
    const msg = u.message;
    if (!msg || msg.chat.type !== "private") return;
    const chat = msg.chat.id, text = String(msg.text || "").trim(), owner = isOwnerOf(ownerId, chat);
    if (owner && /^\/yangi(\s|$)/.test(text)) {
      const name = text.replace(/^\/yangi\s*/, "");
      try {
        const { links } = kitob.create(name);
        return bot.send(chat, `✅ Oilaviy kitob yaratildi: ${name}\n\n📨 Taklif havolasi (buvi-buvalar va qarindoshlarga yuboring):\n${links.taklif}\n\n🔑 Kitob sahifasi (o'qish, tuzatish, chop etish — faqat oilaga):\n${links.kitob}\n\nKalit qayta ko'rsatilmaydi — bu xabarni saqlab qo'ying.`);
      } catch (e) { return bot.send(chat, "⚠️ " + e.message); }
    }
    if (owner && text === "/kitoblar") {
      const l = kitob.list();
      return bot.send(chat, l.length ? "📖 Oilaviy kitoblar:\n" + l.map(x => `• ${x.nomi} — ${x.azolar} a'zo, ${x.hikoyalar} hikoya`).join("\n") : "Hali kitob yo'q.\n/yangi Xamidullayevlar oilasi");
    }
    const out = await kitob.onMessage(msg);
    if (out) return bot.send(chat, out);
    return bot.send(chat, owner ? HELP_OWNER : HELP);
  }

  bot = createMiniBot({ token, name: "kitob", publicUrl, onUpdate, ownerId,
    commands: [{ command: "savol", description: "Hikoya uchun savol" }, { command: "chiqish", description: "Kitobdan chiqish" }],
    ownerCommands: [{ command: "yangi", description: "Yangi kitob: /yangi Oila nomi" }, { command: "kitoblar", description: "Barcha kitoblar" }, { command: "savol", description: "Hikoya uchun savol" }, { command: "chiqish", description: "Kitobdan chiqish" }] });
  return { kitob, bot };
}

module.exports = { createNavbatBot, createKitobBot };
