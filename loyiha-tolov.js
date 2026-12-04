// Navbat va Oila kitobi uchun to'lov — admin bot orqali (karta raqamiga o'tkazma).
//
//  1. Mijoz «💳 To'lash» havolasini bosadi (boshqaruv sahifasida yoki Kitob botidagi xabarda):
//       t.me/<admin bot>?start=tl_nv_<id>   yoki   ?start=tl_kt_<id>
//  2. Admin bot summa va karta raqamini yuboradi, chek rasmini so'raydi.
//  3. Mijoz chek yuboradi → egasiga «✅ To'lovni tasdiqlash» tugmasi bilan keladi.
//  4. Egasi bank ilovasida pul tushganini tekshirib tasdiqlaydi → Navbat muddati 1 oyga uzayadi /
//     kitob ochiladi, mijozga xabar boradi.
//
// Karta ma'lumoti kodda ham, GitHub'da ham yo'q — faqat Render → Environment:
//   KARTA_RAQAM  (masalan: 8600 1234 5678 9012),  KARTA_EGASI (karta egasining ismi)
//   Bir nechta karta — nuqta-vergul bilan: KARTA_RAQAM="8600 ...; 9860 ...", KARTA_EGASI="Ism 1; Ism 2"

const WAIT_MS = 48 * 3600 * 1000;           // chek kutish muddati

function createLoyihaTolov({ navbat, kitob, now = () => Date.now() }) {
  const pending = new Map();                 // chatId -> { kind, id, t } — chek kutilmoqda

  function item(kind, id) {
    if (kind === "nv") { const j = navbat && navbat.get(id); return j && { kind, id, nomi: j.nomi, nima: "AHdigital Navbat — 1 oylik obuna", summa: "99 000 so'm" }; }
    if (kind === "kt") { const b = kitob && kitob.get(id); return b && { kind, id, nomi: b.nomi, nima: "Oila xotira kitobi (5 soatgacha ovoz)", summa: kitob.PRICE }; }
    return null;
  }
  // Bir nechta karta: KARTA_RAQAM="8600 ...; 9860 ...", KARTA_EGASI="Ism 1; Ism 2" (tartibi bir xil)
  const card = () => {
    const clean = x => x.replace(/[<>&]/g, "").trim();
    const nums = String(process.env.KARTA_RAQAM || "").split(";").map(clean).filter(Boolean).slice(0, 5);
    const who = String(process.env.KARTA_EGASI || "").split(";").map(clean);
    const one = (n, i) => `💳 <code>${n}</code>${who[i] || (who.length === 1 && who[0]) ? `\n👤 ${who[i] || who[0]}` : ""}`;
    return nums.length > 1 ? nums.map((n, i) => `${i + 1}) ` + one(n, i)).join("\n\n") : nums.length ? one(nums[0], 0) : "";
  };
  const esc = s => String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /** /start tl_<kind>_<id> → { text, owner } yoki null (bu to'lov havolasi emas) */
  function start(payload, chatId) {
    const m = /^tl_(nv|kt)_([a-z0-9]{6,12})$/.exec(String(payload || ""));
    if (!m) return null;
    const it = item(m[1], m[2]);
    if (!it) return { text: "Bu to'lov havolasi eskirgan yoki noto'g'ri. Iltimos, shu yerga yozing — yordam beramiz." };
    pending.set(String(chatId), { kind: it.kind, id: it.id, t: now() });
    const c = card();
    return {
      text: `🧾 <b>${esc(it.nima)}</b>\n«${esc(it.nomi)}»\n\nSumma: <b>${it.summa}</b>\n\n` +
        (c ? `${c.includes("2) ") ? "Quyidagi kartalardan biriga o'tkazing" : "Shu kartaga o'tkazing"}:\n${c}\n\n` : "Karta raqamini hozir shu yerga yozib yuboramiz.\n\n") +
        "✅ To'lovdan keyin chek (skrinshot) rasmini shu yerga yuboring — tekshirib, tasdiqlaymiz.",
      owner: `💳 To'lov boshlandi: ${it.nima} — «${it.nomi}» (${it.summa}).${c ? "" : "\n⚠️ Render'da KARTA_RAQAM yo'q — mijozga karta raqamini o'zingiz yozing."}`
    };
  }

  /** Mijoz rasm/fayl yubordi — chek kutilayotgan bo'lsa, egasiga tasdiqlash tugmasi bilan */
  function receipt(chatId) {
    const p = pending.get(String(chatId));
    if (!p || now() - p.t > WAIT_MS) { pending.delete(String(chatId)); return null; }
    const it = item(p.kind, p.id);
    if (!it) return null;
    return {
      text: "🧾 Chek qabul qilindi. Pul tushganini tekshirib, tez orada tasdiqlaymiz.",
      owner: `🧾 Chek keldi: ${it.nima} — «${it.nomi}» (${it.summa}).\nBank ilovasida pul tushganini tekshiring, keyin tasdiqlang:`,
      buttons: { inline_keyboard: [[{ text: "✅ To'lovni tasdiqlash", callback_data: `lt:${p.kind}:${p.id}:${chatId}` }, { text: "❌ Yo'q", callback_data: `lt:x:${p.id}:${chatId}` }]] }
    };
  }

  /** Egasi tugmani bosdi → { owner, customer, chatId } */
  function decide(data) {
    const m = /^lt:(nv|kt|x):([a-z0-9]{6,12}):(-?\d+)$/.exec(String(data || ""));
    if (!m) return null;
    const [, kind, id, chatId] = m;
    if (kind === "x") return { chatId, owner: "❌ To'lov tasdiqlanmadi.", customer: "To'lov hali tasdiqlanmadi — pul tushmagan ko'rinadi. Savolingiz bo'lsa, shu yerga yozing." };
    pending.delete(chatId);
    if (kind === "nv") {
      const j = navbat.extend(id, 1);
      if (!j) return { chatId, owner: "Joy topilmadi.", customer: null };
      const d = j.muddat.split("-").reverse().join(".");
      return { chatId, owner: `✅ Tasdiqlandi: «${j.nomi}» — obuna ${d} gacha.`, customer: `✅ To'lov tasdiqlandi. Rahmat!\n\n«${j.nomi}» — elektron navbat ${d} gacha ishlaydi.` };
    }
    const b = kitob.markPaid(id);
    if (!b) return { chatId, owner: "Kitob topilmadi.", customer: null };
    return { chatId, owner: `✅ Tasdiqlandi: «${b.nomi}» kitobi ochildi.`, customer: `✅ To'lov tasdiqlandi. Rahmat!\n\n«${b.nomi}» — kitob ochildi, oila a'zolari yana hikoya yuborishi mumkin (5 soatgacha ovoz).` };
  }

  return { start, receipt, decide };
}

module.exports = { createLoyihaTolov };
