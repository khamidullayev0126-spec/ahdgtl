// /men — foydalanuvchining nishonlari. Faqat sonlarga qaraydi (xabar matni hech qachon kerak emas).
// Darajalar (🌱 → 🥉 → 🥈 → 🥇) tekshiruvlar soniga bog'liq; qolganlari — alohida yutuqlar.

const LEVELS = [
  { id: "first", need: 1 },
  { id: "bronze", need: 5 },
  { id: "silver", need: 20 },
  { id: "gold", need: 50 }
];
const EXTRA = [
  { id: "hunter", has: s => s.danger >= 3 },        // 3 ta xavfli xabarni o'z vaqtida aniqlagan
  { id: "reporter", has: s => s.reports >= 1 },     // shikoyat qilib, boshqalarni ogohlantirgan
  { id: "family", has: s => s.family >= 1 },        // oila himoyasini ulagan
  { id: "regular", has: s => s.days >= 7 }          // 7 xil kunda tekshirgan
];

// Natija: { earned: ["first", "bronze", "hunter"], next: { id: "silver", left: 12 } | null }
function badges(s) {
  const earned = LEVELS.filter(l => s.total >= l.need).map(l => l.id);
  for (const e of EXTRA) if (e.has(s)) earned.push(e.id);
  const n = LEVELS.find(l => s.total < l.need);
  return { earned, next: n ? { id: n.id, left: n.need - s.total } : null };
}

module.exports = { badges, LEVELS, EXTRA };
