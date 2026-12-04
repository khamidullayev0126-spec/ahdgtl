// Kanal obunachilari: kim qo'shildi / kim chiqdi (KANAL_ID). Internetsiz.
const test = require("node:test");
const assert = require("node:assert");
const { openDb } = require("../src/db");
const { createBot } = require("../src/bot");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
process.env.HASH_SALT = "test-salt"; process.env.ADMIN_IDS = "777"; process.env.KANAL_ID = "-100555";
const botInfo = { id: 1, is_bot: true, first_name: "T", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false };
function fakeBot(db) {
  const calls = [];
  const bot = createBot("123:TEST", { botInfo }, { db });
  bot.api.config.use(async (prev, method, payload) => {
    calls.push({ method, payload });
    if (method === "getChatMemberCount") return { ok: true, result: 28 };
    return { ok: true, result: method === "sendMessage" ? { message_id: 1, date: 0, chat: { id: 777, type: "private" } } : true };
  });
  return { bot, calls };
}
let uid = 1;
const cm = (chatId, user, from, to) => ({ update_id: uid++, chat_member: { chat: { id: chatId, type: "channel", title: "AHdigital" }, from: user, date: 0,
  old_chat_member: { status: from, user }, new_chat_member: { status: to, user } } });
const ali = { id: 42, is_bot: false, first_name: "Ali", username: "ali_<b>" };
const sent = calls => calls.filter(c => c.method === "sendMessage");

test("kanalga qo'shilish va chiqish yoziladi, egaga xabar boradi", async () => {
  const db = openDb(":memory:"); const { bot, calls } = fakeBot(db);
  await bot.handleUpdate(cm(-100555, ali, "left", "member"));
  await bot.handleUpdate(cm(-100555, ali, "member", "left"));
  const m = sent(calls);
  assert.strictEqual(m.length, 2);
  assert.strictEqual(m[0].payload.chat_id, 777);
  assert.match(m[0].payload.text, /qo'shildi: Ali \(@ali_&lt;b&gt;\)/);   // ism HTML sifatida emas, matn sifatida
  assert.match(m[1].payload.text, /chiqdi: Ali[\s\S]*0 kun obuna[\s\S]*Endi: 28/);
  assert.deepStrictEqual(db.kanalSince(0).map(r => r.kind), ["join", "leave"]);
});

test("boshqa kanal va admin huquqi o'zgarishi yozilmaydi", async () => {
  const db = openDb(":memory:"); const { bot, calls } = fakeBot(db);
  await bot.handleUpdate(cm(-100999, ali, "left", "member"));
  await bot.handleUpdate(cm(-100555, ali, "member", "administrator"));
  assert.strictEqual(sent(calls).length, 0);
  assert.strictEqual(db.kanalSince(0).length, 0);
});

test("/kanal faqat admin uchun, hisobotda ro'yxat bor", async () => {
  const db = openDb(":memory:"); const { bot, calls } = fakeBot(db);
  db.kanalLog({ userId: 5, name: "Vali", username: null, kind: "leave" });
  const cmd = from => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: from, type: "private" }, from: { id: from, is_bot: false, first_name: "X" }, text: "/kanal", entities: [{ type: "bot_command", offset: 0, length: 6 }] } });
  await bot.handleUpdate(cmd(123));
  assert.ok(!sent(calls).some(c => /Kanal — oxirgi/.test(c.payload.text)));
  await bot.handleUpdate(cmd(777));
  const r = sent(calls).find(c => /Kanal — oxirgi 7 kun/.test(c.payload.text));
  assert.ok(r); assert.match(r.payload.text, /Hozir obunachilar: <b>28<\/b>/); assert.match(r.payload.text, /Chiqib ketganlar[\s\S]*Vali/);
});
