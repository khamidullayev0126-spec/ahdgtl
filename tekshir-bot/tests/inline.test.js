// Inline rejim: istalgan chatda «@tekshirbot_bot <havola yoki xabar>» → bot ochilmasdan natija. Internetsiz.
const test = require("node:test");
const assert = require("node:assert");
const { openDb } = require("../src/db");
const { createBot } = require("../src/bot");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
delete process.env.VIRUSTOTAL_KEY; delete process.env.SAFE_BROWSING_KEY;
process.env.HASH_SALT = "test-salt";

const botInfo = { id: 1, is_bot: true, first_name: "T", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: true };
function fakeBot(db) {
  const calls = [];
  const bot = createBot("123:TEST", { botInfo }, { db });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: true }; });
  return { bot, calls };
}
let uid = 1;
const iq = (query, lang = "uz") => ({ update_id: uid++, inline_query: { id: "q" + uid, from: { id: 7, is_bot: false, first_name: "Ali", language_code: lang }, query, offset: "" } });
const answers = calls => calls.filter(c => c.method === "answerInlineQuery").map(c => c.payload);

test("inline: xavfli havola → 🔴 natija, chatga yuboriladigan matn bilan", async () => {
  const { bot, calls } = fakeBot(openDb(":memory:"));
  await bot.handleUpdate(iq("Tabriklaymiz! Yutuq oling: https://c1ick-uz.com/bonus"));
  const a = answers(calls)[0];
  assert.ok(a, "answerInlineQuery chaqirildi");
  const r = a.results[0];
  assert.strictEqual(r.type, "article");
  assert.match(r.title, /XAVFLI/);
  assert.ok(r.description && r.description.length > 5, "qisqa sabab ko'rinadi");
  assert.match(r.input_message_content.message_text, /XAVFLI/);
  assert.match(r.input_message_content.message_text, /@tekshir_test_bot/);
  assert.strictEqual(r.input_message_content.parse_mode, "HTML");
  assert.strictEqual(a.is_personal, true);
});

test("inline: oddiy xabar → ✅", async () => {
  const { bot, calls } = fakeBot(openDb(":memory:"));
  await bot.handleUpdate(iq("Ertaga soat 10 da uchrashamiz"));
  assert.match(answers(calls)[0].results[0].title, /Xavf topilmadi/);
});

test("inline: bo'sh so'rov → yo'riqnoma", async () => {
  const { bot, calls } = fakeBot(openDb(":memory:"));
  await bot.handleUpdate(iq(""));
  const r = answers(calls)[0].results[0];
  assert.match(r.title + r.description, /havola|xabar/i);
});

test("inline: rus tilidagi foydalanuvchiga rus tilida javob", async () => {
  const { bot, calls } = fakeBot(openDb(":memory:"));
  await bot.handleUpdate(iq("Ertaga uchrashamiz", "ru"));
  assert.match(answers(calls)[0].results[0].title, /Опасност|не найден/i);
});

test("inline: matn bazaga yozilmaydi va har bir harf uchun statistika ko'paymaydi", async () => {
  const db = openDb(":memory:");
  const { bot } = fakeBot(db);
  for (const q of ["Tab", "Tabrik", "Tabriklaymiz! Yutuq: https://c1ick-uz.com"]) await bot.handleUpdate(iq(q));
  const rows = db.raw.prepare("SELECT COUNT(*) n FROM checks").get().n;
  assert.strictEqual(rows, 0);
});
