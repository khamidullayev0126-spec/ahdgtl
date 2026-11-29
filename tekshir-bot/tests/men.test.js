// /men — foydalanuvchining o'z statistikasi va nishonlari. Faqat sonlar, faqat shaxsiy chat.
const test = require("node:test");
const assert = require("node:assert");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
delete process.env.VIRUSTOTAL_KEY; delete process.env.SAFE_BROWSING_KEY;
process.env.HASH_SALT = "test-salt";
const { openDb } = require("../src/db");
const { createBot } = require("../src/bot");
const { badges } = require("../src/badges");
const { buildMe } = require("../src/reply");

const botInfo = { id: 1, is_bot: true, first_name: "T", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: true };
function fakeBot(db) {
  const calls = [];
  const bot = createBot("123:TEST", { botInfo }, { db });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 1, date: 0, chat: { id: payload.chat_id || 7, type: "private" } } }; });
  return { bot, calls };
}
let uid = 1;
const upd = (text, chat = { id: 7, type: "private" }, from = 7) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat, from: { id: from, is_bot: false, first_name: "A" }, text,
  ...(text.startsWith("/") ? { entities: [{ type: "bot_command", offset: 0, length: text.split(" ")[0].length }] } : {}) } });
const sent = calls => calls.filter(c => c.method === "sendMessage").map(c => c.payload);
const log = (db, userId, level, chatType = "private") => db.logCheck({ userId, chatType, result: { level, score: 0, reasons: [] }, hasText: true });
const S = o => ({ total: 0, danger: 0, suspicious: 0, days: 0, reports: 0, family: 0, since: null, ...o });

test("nishonlar: darajalar va keyingi nishongacha qancha qolgani", () => {
  assert.deepStrictEqual(badges(S({ total: 0 })), { earned: [], next: { id: "first", left: 1 } });
  assert.deepStrictEqual(badges(S({ total: 1 })), { earned: ["first"], next: { id: "bronze", left: 4 } });
  assert.deepStrictEqual(badges(S({ total: 8 })).next, { id: "silver", left: 12 });
  const top = badges(S({ total: 60, danger: 5, reports: 2, family: 1, days: 9 }));
  assert.deepStrictEqual(top.earned, ["first", "bronze", "silver", "gold", "hunter", "reporter", "family", "regular"]);
  assert.strictEqual(top.next, null);
});

test("/men: tekshiruvsiz — birinchi nishonga taklif", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  const { bot, calls } = fakeBot(db);
  await bot.handleUpdate(upd("/men"));
  assert.match(sent(calls)[0].text, /hali hech narsa tekshirmadingiz/);
});

test("/men: sonlar, nishonlar va ulashish tugmasi; guruhdagi tekshiruvlar va boshqa odam hisoblanmaydi", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  for (let i = 0; i < 4; i++) log(db, 7, "safe");
  for (let i = 0; i < 3; i++) log(db, 7, "danger");
  log(db, 7, "suspicious");
  log(db, 7, "danger", "group");                   // guruhda u YUBORGAN xabar — uning tekshiruvi emas
  log(db, 8, "danger");                            // boshqa odam
  db.addReport("hash1", "phone", 7);
  const { bot, calls } = fakeBot(db);
  await bot.handleUpdate(upd("/men"));
  const m = sent(calls)[0];
  assert.match(m.text, /Tekshirilgan: <b>8<\/b>/);
  assert.match(m.text, /Xavfli: <b>3<\/b>/);
  assert.match(m.text, /Shubhali: <b>1<\/b>/);
  assert.match(m.text, /Shikoyatlarim: <b>1<\/b>/);
  assert.match(m.text, /🥉 Ehtiyotkor/);
  assert.match(m.text, /🎯 Tuzoq topuvchi/);
  assert.match(m.text, /📣/);
  assert.match(m.text, /yana <b>12<\/b> ta tekshiruv/);
  const btn = m.reply_markup.inline_keyboard[0][0];
  assert.match(btn.url, /^https:\/\/t\.me\/share\/url\?/);
  assert.match(decodeURIComponent(btn.url), /8 ta xabarni tekshirdim, 3 tasi firibgarlik/);
});

test("/men guruhda — statistikani ko'rsatmaydi, shaxsiy chatga tugma beradi; /start men → statistika", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  log(db, 7, "safe");
  const { bot, calls } = fakeBot(db);
  await bot.handleUpdate(upd("/men", { id: -100999, type: "supergroup", title: "Oila" }));
  const g = sent(calls)[0];
  assert.doesNotMatch(g.text, /Tekshirilgan/);
  assert.strictEqual(g.reply_markup.inline_keyboard[0][0].url, "https://t.me/tekshir_test_bot?start=men");
  await bot.handleUpdate(upd("/start men"));
  assert.match(sent(calls)[1].text, /Tekshirilgan: <b>1<\/b>/);
});

test("/men rus tilida", () => {
  const r = buildMe("ru", S({ total: 2, danger: 1, days: 1, since: Date.now() - 3 * 86400000 }), "b");
  assert.match(r.text, /Проверено: <b>2<\/b>/);
  assert.match(r.text, /С Tekshir уже <b>3<\/b> дн\./);
  assert.match(r.text, /🌱 Первый шаг/);
});

test("birinchi tekshiruvdan keyin — «🏅 Yangi nishon: 🌱 Birinchi qadam», ikkinchisidan keyin — yo'q", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  const { bot, calls } = fakeBot(db);
  await bot.handleUpdate(upd("Ertaga soat 10 da uchrashamiz"));
  const first = sent(calls).map(m => m.text);
  assert.ok(first.some(x => /Yangi nishon:<\/b> 🌱 Birinchi qadam/.test(x)), first.join("\n---\n"));
  const n = sent(calls).length;
  await bot.handleUpdate(upd("Rahmat, ko'rishguncha"));
  assert.strictEqual(sent(calls).slice(n).filter(m => /Yangi nishon/.test(m.text)).length, 0);
});
