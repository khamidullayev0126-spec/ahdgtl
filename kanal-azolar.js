// AHdigital kanali: kim obuna bo'ldi, kim chiqib ketdi — egasiga (siz) xabar va /kanal hisoboti.
// Telegram «chat_member» yangilanishini faqat bot kanalda ADMIN bo'lsa va allowed_updates da so'ralsa yuboradi.
// Kanal: TELEGRAM_CHANNEL (@username yoki -100... ID). Faqat bot admin bo'lgandan KEYINGI kirish-chiqishlar ko'rinadi.
// Saqlanadi: store → "kanal-azolar" = [{ id, ism, user, tur: "join"|"leave", t }] — 90 kun, ko'pi bilan 3000 ta.
// Ro'yxat faqat egasiga ko'rinadi. KANAL_XABAR=0 bo'lsa — har biriga xabar yo'q, faqat /kanal.

const KEY = "kanal-azolar";
const DAY = 24 * 60 * 60 * 1000;
const MAX = 3000;
const inside = st => ["member", "administrator", "creator", "restricted"].includes(st);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const who = r => `${esc(r.ism) || "Ismsiz"}${r.user ? " (@" + esc(r.user) + ")" : ""}`;
// Toshkent vaqti (UTC+5): "04.12 18:30"
const vaqt = t => { const d = new Date(t + 5 * 3600 * 1000).toISOString(); return `${d.slice(8, 10)}.${d.slice(5, 7)} ${d.slice(11, 16)}`; };

// Bu yangilanish bizning kanalimizdanmi? channel: "@ahdigital_01", "ahdigital_01" yoki "-100123"
function isOurChannel(chat, channel) {
  const ch = String(channel || "").trim().replace(/^@/, "").toLowerCase();
  if (!ch || !chat) return false;
  return String(chat.id) === ch || String(chat.username || "").toLowerCase() === ch;
}

function createChannelMembers(store, now = () => Date.now()) {
  const all = () => store.get(KEY, []) || [];

  /** chat_member yangilanishi → egasiga yuboriladigan matn (yoki null: bizniki emas / kirish-chiqish emas) */
  function onUpdate(cm, channel, total = null) {
    if (!cm || !isOurChannel(cm.chat, channel)) return null;
    const u = cm.new_chat_member && cm.new_chat_member.user;
    if (!u || u.is_bot) return null;
    const was = inside(cm.old_chat_member.status), is = inside(cm.new_chat_member.status);
    if (was === is) return null;                     // admin huquqi o'zgardi va h.k.
    const t = now(), tur = is ? "join" : "leave";
    const rec = { id: u.id, ism: [u.first_name, u.last_name].filter(Boolean).join(" "), user: u.username || null, tur, t };
    const joined = tur === "leave" ? all().filter(r => r.id === u.id && r.tur === "join").pop() : null;
    store.set(KEY, [...all().filter(r => r.t >= t - 90 * DAY), rec].slice(-MAX));
    return (is ? "➕ Kanalga qo'shildi: " : "➖ Kanaldan chiqdi: ") + who(rec) +
      (joined ? `\n⏱ ${Math.round((t - joined.t) / DAY)} kun obuna bo'lgan edi` : "") +
      (total != null ? `\n👥 Endi: ${total}` : "");
  }

  /** /kanal hisoboti: oxirgi n kun */
  function report(n = 7, total = null) {
    const rows = all().filter(r => r.t >= now() - n * DAY);
    const joins = rows.filter(r => r.tur === "join"), leaves = rows.filter(r => r.tur === "leave");
    const d = joins.length - leaves.length;
    const lines = [`📢 <b>Kanal — oxirgi ${n} kun</b>`];
    if (total != null) lines.push(`Hozir obunachilar: <b>${total}</b>`);
    lines.push(`➕ Qo'shildi: ${joins.length} · ➖ Chiqdi: ${leaves.length} · Farq: ${d >= 0 ? "+" : ""}${d}`);
    const list = (title, arr) => {
      if (!arr.length) return;
      lines.push("", title);
      arr.slice(-30).forEach(r => lines.push(`• ${who(r)} — ${vaqt(r.t)}`));
      if (arr.length > 30) lines.push(`… va yana ${arr.length - 30} ta (eskiroqlari)`);
    };
    list("➕ <b>Qo'shilganlar</b>", joins);
    list("➖ <b>Chiqib ketganlar</b>", leaves);
    if (!rows.length) lines.push("", all().length ? "Bu davrda hech kim kirmagan ham, chiqmagan ham." :
      "Hali ma'lumot yo'q. Bot kanalda admin bo'lgandan keyingi kirish-chiqishlar shu yerda ko'rinadi.");
    return lines.join("\n");
  }

  return { onUpdate, report, all };
}

module.exports = { createChannelMembers, isOurChannel };
