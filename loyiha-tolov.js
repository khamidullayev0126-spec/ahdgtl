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

// Mijozga boradigan xabarlar (uz / ru / en)
const M = {
  uz: {
    nv: "AHdigital Navbat — 1 oylik obuna", kt: "Oila xotira kitobi (5 soatgacha ovoz)", nvSum: "99 000 so'm", ktSum: "149 000 so'm",
    bad: "Bu to'lov havolasi eskirgan yoki noto'g'ri. Iltimos, shu yerga yozing — yordam beramiz.",
    sum: "Summa", oneCard: "Shu kartaga o'tkazing", manyCards: "Quyidagi kartalardan biriga o'tkazing", noCard: "Karta raqamini hozir shu yerga yozib yuboramiz.",
    send: "✅ To'lovdan keyin chek (skrinshot) rasmini shu yerga yuboring — tekshirib, tasdiqlaymiz.",
    got: "🧾 Chek qabul qilindi. Pul tushganini tekshirib, tez orada tasdiqlaymiz.",
    no: "To'lov hali tasdiqlanmadi — pul tushmagan ko'rinadi. Savolingiz bo'lsa, shu yerga yozing.",
    okNv: (nomi, d) => `✅ To'lov tasdiqlandi. Rahmat!\n\n«${nomi}» — elektron navbat ${d} gacha ishlaydi.`,
    okKt: nomi => `✅ To'lov tasdiqlandi. Rahmat!\n\n«${nomi}» — kitob ochildi, oila a'zolari yana hikoya yuborishi mumkin (5 soatgacha ovoz).`
  },
  ru: {
    nv: "AHdigital Navbat — подписка на 1 месяц", kt: "Семейная книга воспоминаний (до 5 часов голоса)", nvSum: "99 000 сум", ktSum: "149 000 сум",
    bad: "Эта ссылка на оплату устарела или неверна. Пожалуйста, напишите сюда — поможем.",
    sum: "Сумма", oneCard: "Переведите на эту карту", manyCards: "Переведите на одну из карт", noCard: "Номер карты сейчас пришлём сюда.",
    send: "✅ После оплаты отправьте сюда фото чека (скриншот) — проверим и подтвердим.",
    got: "🧾 Чек получен. Проверим поступление и скоро подтвердим.",
    no: "Оплата пока не подтверждена — деньги, похоже, не поступили. Если есть вопросы, напишите сюда.",
    okNv: (nomi, d) => `✅ Оплата подтверждена. Спасибо!\n\n«${nomi}» — электронная очередь работает до ${d}.`,
    okKt: nomi => `✅ Оплата подтверждена. Спасибо!\n\n«${nomi}» — книга открыта, члены семьи снова могут присылать истории (до 5 часов голоса).`
  },
  en: {
    nv: "AHdigital Navbat — 1-month subscription", kt: "Family memory book (up to 5 hours of voice)", nvSum: "99,000 UZS", ktSum: "149,000 UZS",
    bad: "This payment link is outdated or invalid. Please write here — we'll help.",
    sum: "Amount", oneCard: "Transfer to this card", manyCards: "Transfer to one of these cards", noCard: "We'll send the card number here shortly.",
    send: "✅ After paying, send a photo (screenshot) of the receipt here — we'll check and confirm.",
    got: "🧾 Receipt received. We'll check the payment and confirm soon.",
    no: "The payment hasn't been confirmed yet — it looks like the money hasn't arrived. If you have questions, write here.",
    okNv: (nomi, d) => `✅ Payment confirmed. Thank you!\n\n«${nomi}» — the electronic queue works until ${d}.`,
    okKt: nomi => `✅ Payment confirmed. Thank you!\n\n«${nomi}» — the book is open again, family members can send stories (up to 5 hours of voice).`
  }
};
const lg = l => (M[l] ? l : "uz");

function createLoyihaTolov({ navbat, kitob, now = () => Date.now() }) {
  const pending = new Map();                 // chatId -> { kind, id, t } — chek kutilmoqda

  function item(kind, id, lang = "uz") {
    const L = M[lg(lang)], add = it => it && { ...it, nima: L[kind], summa: L[kind + "Sum"], owner: M.uz[kind] + " — " + M.uz[kind + "Sum"] };
    return add(raw(kind, id));
  }
  function raw(kind, id) {
    if (kind === "nv") { const j = navbat && navbat.get(id); return j && { kind, id, nomi: j.nomi }; }
    if (kind === "kt") { const b = kitob && kitob.get(id); return b && { kind, id, nomi: b.nomi }; }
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
  function start(payload, chatId, lang = "uz") {
    const m = /^tl_(nv|kt)_([a-z0-9]{6,12})$/.exec(String(payload || ""));
    if (!m) return null;
    const L = M[lg(lang)], it = item(m[1], m[2], lang);
    if (!it) return { text: L.bad };
    pending.set(String(chatId), { kind: it.kind, id: it.id, t: now(), lang: lg(lang) });
    const c = card();
    return {
      text: `🧾 <b>${esc(it.nima)}</b>\n«${esc(it.nomi)}»\n\n${L.sum}: <b>${it.summa}</b>\n\n` +
        (c ? `${c.includes("2) ") ? L.manyCards : L.oneCard}:\n${c}\n\n` : L.noCard + "\n\n") + L.send,
      owner: `💳 To'lov boshlandi: ${it.owner} — «${it.nomi}».${c ? "" : "\n⚠️ Render'da KARTA_RAQAM yo'q — mijozga karta raqamini o'zingiz yozing."}`
    };
  }

  /** Mijoz rasm/fayl yubordi — chek kutilayotgan bo'lsa, egasiga tasdiqlash tugmasi bilan */
  function receipt(chatId) {
    const p = pending.get(String(chatId));
    if (!p || now() - p.t > WAIT_MS) { pending.delete(String(chatId)); return null; }
    const it = item(p.kind, p.id, p.lang);
    if (!it) return null;
    return {
      text: M[lg(p.lang)].got,
      owner: `🧾 Chek keldi: ${it.owner} — «${it.nomi}».\nBank ilovasida pul tushganini tekshiring, keyin tasdiqlang:`,
      buttons: { inline_keyboard: [[{ text: "✅ To'lovni tasdiqlash", callback_data: `lt:${p.kind}:${p.id}:${chatId}:${lg(p.lang)}` }, { text: "❌ Yo'q", callback_data: `lt:x:${p.id}:${chatId}:${lg(p.lang)}` }]] }
    };
  }

  /** Egasi tugmani bosdi → { owner, customer, chatId } */
  function decide(data) {
    const m = /^lt:(nv|kt|x):([a-z0-9]{6,12}):(-?\d+)(?::(uz|ru|en))?$/.exec(String(data || ""));
    if (!m) return null;
    const [, kind, id, chatId] = m, L = M[lg(m[4])];
    if (kind === "x") return { chatId, owner: "❌ To'lov tasdiqlanmadi.", customer: L.no };
    pending.delete(chatId);
    if (kind === "nv") {
      const j = navbat.extend(id, 1);
      if (!j) return { chatId, owner: "Joy topilmadi.", customer: null };
      const d = j.muddat.split("-").reverse().join(".");
      return { chatId, owner: `✅ Tasdiqlandi: «${j.nomi}» — obuna ${d} gacha.`, customer: L.okNv(j.nomi, d) };
    }
    const b = kitob.markPaid(id);
    if (!b) return { chatId, owner: "Kitob topilmadi.", customer: null };
    return { chatId, owner: `✅ Tasdiqlandi: «${b.nomi}» kitobi ochildi.`, customer: L.okKt(b.nomi) };
  }

  return { start, receipt, decide };
}

module.exports = { createLoyihaTolov };
