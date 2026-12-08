// Claude modeli nomi kodda yozilmaydi — Render → Environment'da beriladi:
//   AI_MODEL       — AI studiya va admin agenti (eng aqlli model)
//   AI_MODEL_FAST  — saytdagi chat va Telegram bot (tez va arzon). Bo'lmasa AI_MODEL ishlatiladi.
// Ikkalasi ham bo'lmasa — AI funksiyalari o'chiq turadi (sayt ishlayveradi).
function aiModel(fast = false) {
  const v = (fast && process.env.AI_MODEL_FAST) || process.env.AI_MODEL || "";
  return String(v).trim();
}
module.exports = { aiModel };
