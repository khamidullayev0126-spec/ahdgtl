// /viktorina — "Firibgarlikni top" o'yini: savollar, javob, ball, nishon, tillar va soxta tugmalar
const test = require("node:test");
const assert = require("node:assert");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
process.env.HASH_SALT = process.env.HASH_SALT || "test-salt";
const { createBot } = require("../src/bot");
const { openDb } = require("../src/db");
const quiz = require("../src/quiz");

const db = openDb(":memory:");
function fakeBot() {
  const calls = [];
  const bot = createBot("123:TEST", { botInfo: { id: 1, is_bot: true, first_name: "Tekshir", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false } }, { db });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: method === "sendMessage" ? { message_id: 1, date: 0, chat: { id: payload.chat_id, type: "private" } } : true }; });
  return { bot, calls };
}
const user = { id: 4242, is_bot: false, first_name: "Q" };
let uid = 1;
const msg = text => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: user.id, type: "private" }, from: user, text, entities: [{ type: "bot_command", offset: 0, length: text.length }] } });
const click = data => ({ update_id: uid++, callback_query: { id: "cb" + uid, from: user, chat_instance: "1", data, message: { message_id: 5, date: 0, chat: { id: user.id, type: "private" }, text: "..." } } });
const lastText = calls => { const c = [...calls].reverse().find(x => x.method === "sendMessage" || x.method === "editMessageText"); return c && c.payload; };
const buttons = p => p.reply_markup.inline_keyboard.flat().map(b => b.callback_data);

test("10 ta savol; javoblar to'g'ri belgilangan; firibgarlik ham, xavfsiz ham bor", () => {
  assert.strictEqual(quiz.Q.length, 10);
  for (const q of quiz.Q) { assert.match(q.a, /^[sf]$/); assert.ok(q.uz.m && q.uz.x && q.ru.m && q.ru.x); }
  const scams = quiz.Q.filter(q => q.a === "f").length;
  assert.ok(scams >= 4 && scams <= 7, "aralash bo'lsin");
});

test("hammasi to'g'ri — 10/10 va oltin nishon; hammasi xato — 0/10", async () => {
  const { bot, calls } = fakeBot();
  db.setLang(user.id, "uz-latn");
  await bot.handleUpdate(msg("/viktorina"));
  assert.match(lastText(calls).text, /Viktorina/);
  assert.deepStrictEqual(buttons(lastText(calls)), ["qzn:0:0"]);
  let score = 0;
  for (let i = 0; i < 10; i++) {
    await bot.handleUpdate(click(`qzn:${i}:${score}`));
    assert.match(lastText(calls).text, new RegExp(`Savol ${i + 1}/10`));
    await bot.handleUpdate(click(`qz:${i}:${score}:${quiz.Q[i].a}`));
    assert.match(lastText(calls).text, /To'g'ri!/);
    score++;
  }
  await bot.handleUpdate(click(`qze:${score}`));
  assert.match(lastText(calls).text, /10\/10/);
  assert.match(lastText(calls).text, /Firibgar ovchisi/);
  assert.strictEqual(quiz.badge("uz-latn", 0), "🌱 O'rganyapman");
  const wrong = quiz.answer("uz-latn", 0, 0, quiz.Q[0].a === "f" ? "s" : "f");
  assert.strictEqual(wrong.ok, false); assert.strictEqual(wrong.score, 0);
  assert.match(wrong.text, /Noto'g'ri/);
});

test("oxirgi savoldan keyin natija tugmasi; ruscha va kirillcha", () => {
  const r = quiz.answer("ru", 9, 5, "s");
  assert.match(r.text, /(Верно|Неверно)/);
  assert.strictEqual(r.markup.inline_keyboard[0][0].callback_data, `qze:${r.score}`);
  const c = quiz.question("uz-cyrl", 0, 0);
  assert.match(c.text, /Савол 1\/10/);
  assert.match(c.text, /SMS/, "SMS lotincha qoladi");
  assert.match(quiz.intro("uz-cyrl").text, /<b>/, "HTML teglar buzilmaydi");
});

test("soxta tugmalar e'tiborsiz: ball qadamdan katta yoki savol yo'q", async () => {
  const { bot, calls } = fakeBot();
  await bot.handleUpdate(click("qz:3:9:s"));
  await bot.handleUpdate(click("qzn:42:0"));
  await bot.handleUpdate(click("qze:99"));
  assert.ok(!calls.some(c => c.method === "sendMessage" || c.method === "editMessageText"));
  assert.strictEqual(quiz.valid(3, 3), true);
  assert.strictEqual(quiz.valid(3, 4), false);
});

test("namuna matnidagi < > belgilar HTML'ni buzmaydi", () => {
  for (const q of quiz.Q) assert.ok(!/[<>]/.test(q.uz.m + q.ru.m), "namunada < > bo'lmasin yoki esc qilinsin");
  assert.ok(quiz.question("uz-latn", 5, 0).text.includes("Rasmlar.apk"));
});
