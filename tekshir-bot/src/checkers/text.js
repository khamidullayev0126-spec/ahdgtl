// Matn tekshiruvi (4-bosqich): firibgarlik so'zlari va ball tizimi.
// Xabar matni hech qayerda SAQLANMAYDI — faqat shu yerda tekshiriladi va natija (sabablar) qaytariladi.

const K = require("../../data/scam-keywords.json");

// Matnni bir xil ko'rinishga keltiramiz: kichik harf, har xil apostroflar → ', ё → е, ortiqcha bo'shliqlar → bitta
function normalize(text) {
  return String(text || "").toLowerCase()
    .replace(/[ʻʼ‘’`´]/g, "'")
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

// So'z boshidan qidiramiz: "bonus" topiladi, lekin "sabonus" ichidan emas.
// (?<!\p{L}) — "oldida harf yo'q" degani; u bayrog'i kirill harflari uchun kerak.
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const GROUPS = K.groups.map(g => ({ ...g, re: new RegExp(`(?<![\\p{L}])(${g.p.map(esc).join("|")})`, "iu") }));

// Inkor: "SMS kodni hech kimga aytmang" — bu ogohlantirish, firibgarlik emas.
// Topilgan so'zning atrofidagi 40 belgida inkor so'zi bo'lsa — bu guruh hisoblanmaydi.
function negated(text, index, length) {
  const around = text.slice(Math.max(0, index - 40), index + length + 40);
  return K.negation.some(n => around.includes(n));
}

// Soxta «yordam» akkaunti: Telegram nomi (@nom yoki t.me/nom) ichida brend VA «yordam/support» kabi so'z birga.
// Rasmiy yordam — ilova yoki rasmiy sayt ichida bo'ladi. Birinchi topilgan nom qaytariladi ("@nom"), bo'lmasa null.
const IMP = K.impersonation || { id: "fake_support", points: 30, brands: [], roles: [] };
const HANDLE_RE = /(?:@|(?:t|telegram)\.me\/)([a-z0-9_]{4,32})/g;
function fakeSupport(text) {
  for (const m of text.matchAll(HANDLE_RE)) {
    const h = m[1];
    if (IMP.brands.some(b => h.includes(b)) && IMP.roles.some(r => h.includes(r))) return "@" + h;
  }
  return null;
}

// Forward qilingan xabar YUBORUVCHISI: ko'rinadigan ismi («Click Yordam», «Uzum Bank Support»).
// Ism — so'zlarga bo'linadi va so'z BOSHI solishtiriladi (ism ichidagi tasodifiy harflar — masalan «Abdunbur» ichidagi «nbu» — hisoblanmaydi).
function fakeSupportName(name) {
  const words = normalize(name).split(/[^a-z0-9]+/).filter(Boolean);
  const parts = [...words, ...words.slice(1).map((w, i) => words[i] + w)];      // «Kapital Bank» → «kapitalbank» ham
  const has = list => parts.some(w => list.some(x => w.startsWith(x.replace(/_/g, ""))));
  return words.length >= 2 && has(IMP.brands) && has(IMP.roles) ? String(name).trim().slice(0, 40) : null;
}

// opts.senders — forward qilingan xabar kimdan: [{ username, name }]. Faqat SHAXSIY akkauntlar (kanal emas).
function analyzeText(raw, opts = {}) {
  const text = normalize(raw);
  const found = new Map();                    // guruh id → topilgan so'z
  for (const g of GROUPS) {
    const m = text.match(g.re);
    if (!m) continue;
    if (g.neg && negated(text, m.index, m[0].length)) continue;
    found.set(g.id, { points: g.points, word: m[1] });
  }
  let fake = fakeSupport(text);
  for (const s of opts.senders || []) fake = fake || (s.username && fakeSupport("@" + normalize(s.username))) || (s.name && fakeSupportName(s.name));
  if (fake) found.set(IMP.id, { points: IMP.points, word: fake });
  const reasons = [...found.entries()].map(([id, x]) => ({ code: "txt_" + id, points: x.points, vars: { word: x.word } }));
  // Xavfli birikmalar: masalan "yutdingiz" + "karta raqamingizni yuboring"
  for (const c of K.combos) if (c.need.every(id => found.has(id))) reasons.push({ code: "txt_combo", points: c.points, vars: {} });
  return { host: "", reasons, groups: [...found.keys()] };
}

module.exports = { analyzeText, normalize, fakeSupportName };
