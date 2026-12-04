// AHdigital Telegram kanali: kim obuna bo'ldi, kim chiqib ketdi.
// Sozlash: bot kanalga ADMIN qilinadi (hech qanday huquq shart emas) va Render → Environment ga:
//   KANAL_ID=-100...   (bot kanalga admin qilinganda ID'ni o'zi yuboradi)
//   KANAL_XABAR=0      (ixtiyoriy: har kirish/chiqishda xabar yubormasin — faqat /kanal hisoboti)
// Telegram faqat bot admin bo'lgandan KEYINGI kirish-chiqishlarni yuboradi; eski tarix ko'rinmaydi.
// Ro'yxat faqat ADMIN_IDS dagilarga ko'rinadi. Ism va username 90 kundan keyin o'chiriladi.

const { isAdmin, adminIds } = require("./admin");

const DAY = 24 * 60 * 60 * 1000;
const inside = st => ["member", "administrator", "creator", "restricted"].includes(st);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const kanalId = () => Number(process.env.KANAL_ID) || null;
const who = r => `${esc(r.name) || "Ismsiz"}${r.username ? " (@" + esc(r.username) + ")" : ""}`;
const fmtTime = ts => new Date(ts + 5 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ").replace(/^(\d\d)-(\d\d)/, "$2.$1");   // Toshkent vaqti: 04.12 18:30
const days = ms => Math.max(0, Math.round(ms / DAY));

/** /kanal hisoboti: oxirgi N kun — kim qo'shildi, kim chiqdi (qaytib kelganlar ham ko'rinadi) */
function report(rows, total, n) {
  const joins = rows.filter(r => r.kind === "join"), leaves = rows.filter(r => r.kind === "leave");
  const lines = [`📢 <b>Kanal — oxirgi ${n} kun</b>`];
  if (total != null) lines.push(`Hozir obunachilar: <b>${total}</b>`);
  lines.push(`➕ Qo'shildi: ${joins.length} · ➖ Chiqdi: ${leaves.length} · Farq: ${joins.length - leaves.length >= 0 ? "+" : ""}${joins.length - leaves.length}`);
  const list = (title, arr) => { if (!arr.length) return; lines.push("", title); arr.slice(-30).forEach(r => lines.push(`• ${who(r)} — ${fmtTime(r.created_at)}`)); if (arr.length > 30) lines.push(`… yana ${arr.length - 30} ta`); };
  list("➕ <b>Qo'shilganlar</b>", joins);
  list("➖ <b>Chiqib ketganlar</b>", leaves);
  if (!rows.length) lines.push("", "Bu davrda hech kim kirmagan ham, chiqmagan ham.");
  return lines.join("\n");
}

function register(bot, db) {
  bot.on("chat_member", async ctx => {
    const id = kanalId();
    if (!id || ctx.chat?.id !== id) return;          // faqat o'zimizning kanal — boshqalarnikini yozmaymiz
    const cm = ctx.chatMember, u = cm.new_chat_member.user;
    if (u.is_bot) return;
    const was = inside(cm.old_chat_member.status), now = inside(cm.new_chat_member.status);
    if (was === now) return;                         // admin huquqi o'zgarishi va h.k. — kirish/chiqish emas
    const kind = now ? "join" : "leave";
    const joinedAt = kind === "leave" ? db.kanalJoinedAt(u.id) : null;
    const rec = { userId: u.id, name: [u.first_name, u.last_name].filter(Boolean).join(" "), username: u.username, kind };
    db.kanalLog(rec);
    if (process.env.KANAL_XABAR === "0") return;
    let total = null; try { total = await ctx.api.getChatMemberCount(id); } catch { /* son kelmasa ham xabar ketadi */ }
    const text = (kind === "join" ? "➕ Kanalga qo'shildi: " : "➖ Kanaldan chiqdi: ") + who(rec) +
      (joinedAt ? `\n⏱ ${days(Date.now() - joinedAt)} kun obuna bo'lgan edi` : "") + (total != null ? `\n👥 Endi: ${total}` : "");
    for (const a of adminIds()) await ctx.api.sendMessage(a, text, { parse_mode: "HTML" }).catch(() => {});
  });

  // /kanal — 7 kunlik hisobot, /kanal 30 — 30 kunlik (90 gacha)
  bot.command("kanal", async ctx => {
    if (ctx.chat.type !== "private" || !isAdmin(ctx.from.id)) return;
    const id = kanalId();
    if (!id) return ctx.reply("Kanal ulanmagan. Botni kanalga admin qiling — u kanal ID'sini yuboradi, keyin Render → Environment ga KANAL_ID qo'shing.");
    const n = Math.min(90, Math.max(1, parseInt(ctx.match, 10) || 7));
    let total = null; try { total = await ctx.api.getChatMemberCount(id); } catch { }
    await ctx.reply(report(db.kanalSince(Date.now() - n * DAY), total, n), { parse_mode: "HTML" });
  });
}

module.exports = { register, report };
