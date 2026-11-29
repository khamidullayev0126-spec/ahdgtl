// Forward qilingan xabar: yuboruvchi shaxsiy akkaunt «Click Yordam», @uzum_support kabi bo'lsa — soxta «yordam» belgisi.
const test = require("node:test");
const assert = require("node:assert");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
delete process.env.VIRUSTOTAL_KEY; delete process.env.SAFE_BROWSING_KEY;
process.env.HASH_SALT = "test-salt";
const { openDb } = require("../src/db");
const { createBot } = require("../src/bot");
const { fakeSupportName } = require("../src/checkers/text");

const botInfo = { id: 1, is_bot: true, first_name: "T", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: true };
function fakeBot() {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  const calls = [];
  const bot = createBot("123:TEST", { botInfo }, { db });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 1, date: 0, chat: { id: 7, type: "private" } } }; });
  return { bot, answer: () => calls.filter(c => c.method === "sendMessage" && !String(c.payload.text).startsWith("🏅")).pop().payload.text };
}
let uid = 1;
const fwd = (text, origin) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: 7, type: "private" }, from: { id: 7, is_bot: false, first_name: "A" }, text, forward_origin: { date: 0, ...origin } } });
const user = (first_name, username, extra = {}) => ({ type: "user", sender_user: { id: 55, is_bot: false, first_name, ...(username ? { username } : {}), ...extra } });

test("ism bo'yicha: brend + «yordam/support» so'zlari; tasodifiy harflar hisoblanmaydi", () => {
  assert.strictEqual(fakeSupportName("Click Yordam"), "Click Yordam");
  assert.strictEqual(fakeSupportName("Kapital Bank Operator"), "Kapital Bank Operator");
  assert.strictEqual(fakeSupportName("HUMO rasmiy"), "HUMO rasmiy");
  for (const n of ["Abdunbur Admin", "Click", "Ali Help", "Payme", ""]) assert.strictEqual(fakeSupportName(n), null, n);
});

test("«Click Yordam» ismli akkauntdan forward + SMS kod → 🔴 va sababda ism", async () => {
  const { bot, answer } = fakeBot();
  await bot.handleUpdate(fwd("Kartangizni tasdiqlash uchun SMS kodni yuboring", user("Click Yordam")));
  const a = answer();
  assert.match(a, /XAVFLI/);
  assert.match(a, /Click Yordam/);
});

test("@uzum_support akkauntidan forward → kamida 🟡, oddiy matn bo'lsa ham", async () => {
  const { bot, answer } = fakeBot();
  await bot.handleUpdate(fwd("Assalomu alaykum, sizga yozdik", user("Uzum", "uzum_support")));
  assert.doesNotMatch(answer(), /Xavf topilmadi/);
});

test("yashirin akkaunt (hidden_user) ismi ham tekshiriladi", async () => {
  const { bot, answer } = fakeBot();
  await bot.handleUpdate(fwd("Hisobingiz bloklandi, darhol yozing", { type: "hidden_user", sender_user_name: "Payme Support" }));
  assert.match(answer(), /Payme Support/);
});

test("oddiy odam va kanaldan forward — belgi yo'q", async () => {
  for (const origin of [user("Ali Valiyev", "ali_v"), { type: "channel", chat: { id: -100, type: "channel", title: "Click Yordam", username: "click_yordam" }, message_id: 1 }]) {
    const { bot, answer } = fakeBot();
    await bot.handleUpdate(fwd("Ertaga soat 10 da uchrashamiz", origin));
    assert.match(answer(), /Xavf topilmadi/, origin.type);
  }
});
