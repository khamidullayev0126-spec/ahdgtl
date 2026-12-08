// Xato bo'lsa — adminning Telegram'iga qisqa xabar (Sentry o'rniga: bepul, yangi akkaunt kerak emas,
// ma'lumot Telegram'dan boshqa joyga chiqmaydi).
//
// MAXFIYLIK: xabarda foydalanuvchi yozgan matn YO'Q. Faqat xato turi, qisqartirilgan xato matni
// (havolalar, uzun raqamlar va emaillar yashiriladi) va kodning qaysi faylining qaysi qatorida bo'lgani.
//
// Spam bo'lmasin: bir xil xato 30 daqiqada bir martadan ko'p yozilmaydi, umuman soatiga 10 tadan oshmaydi.
//
// Ishlatish:  const xato = require("./xato-xabar");
//             xato.configure({ token, chatIds: [123], name: "Tekshir bot" });   // bir marta, ishga tushganda
//             xato.report(err, "bot.catch");                                     // xato bo'lgan joyda
// configure qilinmagan bo'lsa (masalan testlarda) — report hech narsa qilmaydi.

const path = require("path");

const WINDOW = 30 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const HOUR_LIMIT = 10;

/** Xato matnidan shaxsiy bo'lishi mumkin bo'lgan narsalarni olib tashlaydi. */
function scrub(text) {
  return String(text == null ? "" : text)
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[havola]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\+?\d[\d\s-]{6,}\d/g, "[raqam]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

/** Stack'dan loyiha fayllaridagi 3 ta qatorni oladi: «bot.js:123». node_modules va Node ichki fayllari tashlanadi. */
function frames(stack) {
  const out = [];
  for (const line of String(stack || "").split("\n").slice(1)) {
    const m = line.match(/\(?([^()\s]+):(\d+):\d+\)?\s*$/);
    if (!m || m[1].includes("node_modules") || m[1].startsWith("node:")) continue;
    out.push(path.basename(m[1]) + ":" + m[2]);
    if (out.length === 3) break;
  }
  return out;
}

function createAlerter({ token, chatIds = [], name = "Server", fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  const ids = chatIds.map(String).filter(Boolean);
  const seen = new Map();   // kalit -> { at, skipped }
  let sent = [];            // oxirgi soatdagi yuborilganlar vaqti

  /** Xabar matnini tuzadi yoki null (bu safar yozmaslik kerak bo'lsa). */
  function compose(err, where) {
    const e = err instanceof Error ? err : new Error(typeof err === "string" ? err : "Noma'lum xato");
    const type = e.name || "Error";
    const msg = scrub(e.message);
    const at = frames(e.stack);
    const key = [type, msg, at[0] || "", where].join("|");
    const t = now();
    const prev = seen.get(key);
    if (prev && t - prev.at < WINDOW) { prev.skipped++; return null; }
    sent = sent.filter(x => t - x < HOUR);
    if (sent.length >= HOUR_LIMIT) return null;
    const skipped = prev ? prev.skipped : 0;
    seen.set(key, { at: t, skipped: 0 });
    if (seen.size > 200) seen.delete(seen.keys().next().value);
    sent.push(t);
    return [
      `⚠️ ${name}: xato`,
      `Joy: ${where || "-"}`,
      `Turi: ${type}`,
      `Xabar: ${msg || "-"}`,
      at.length ? `Kod: ${at.join(" ← ")}` : null,
      `Vaqt: ${new Date(t).toISOString().slice(0, 16).replace("T", " ")} UTC`,
      skipped ? `Oldingi xabardan beri yana ${skipped} marta takrorlandi.` : null,
      "Bir xil xato 30 daqiqada bir marta yoziladi. Batafsil — Render → Logs."
    ].filter(Boolean).join("\n");
  }

  /** Xatoni adminlarga yuboradi. Hech qachon xato tashlamaydi. Natija: yuborildimi. */
  async function report(err, where) {
    try {
      if (!token || !ids.length || typeof fetchImpl !== "function") return false;
      const text = compose(err, where);
      if (!text) return false;
      await Promise.all(ids.map(chat_id => fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(10000)
      }).catch(() => null)));
      return true;
    } catch { return false; }
  }

  return { report, compose };
}

// Butun jarayon uchun bitta nusxa
let current = null;
module.exports = {
  configure: opts => { current = createAlerter(opts); return current; },
  report: (err, where) => (current ? current.report(err, where) : Promise.resolve(false)),
  createAlerter, scrub, frames
};
