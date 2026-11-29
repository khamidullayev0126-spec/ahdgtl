// Ovozli xabar: bot ovozni yuklab olmaydi, AI bilan soxta ovoz firibgarligidan himoya yo'riqnomasini beradi.
const test = require("node:test");
const assert = require("node:assert");
const { openDb } = require("../src/db");
const { createBot } = require("../src/bot");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
process.env.HASH_SALT = "test-salt";

const botInfo = { id: 1, is_bot: true, first_name: "T", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: true };
function fakeBot(db, downloads) {
  const calls = [];
  const bot = createBot("123:TEST", { botInfo }, { db, download: async () => { downloads.n++; return Buffer.alloc(0); } });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 1, date: 0, chat: { id: 7, type: "private" } } }; });
  return { bot, calls };
}
let uid = 1;
const upd = (extra, chat = { id: 7, type: "private" }) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat, from: { id: 7, is_bot: false, first_name: "A" }, ...extra } });
const voice = { voice: { file_id: "v1", file_unique_id: "u1", duration: 12, mime_type: "audio/ogg" } };

for (const [lang, re] of [["uz-latn", /maxfiy so'z/], ["uz-cyrl", /махфий сўз/], ["ru", /секретное слово/]]) {
  test(`ovozli xabar (${lang}) → yo'riqnoma, fayl yuklab olinmaydi`, async () => {
    const db = openDb(":memory:"); db.setLang(7, lang);
    const downloads = { n: 0 };
    const { bot, calls } = fakeBot(db, downloads);
    await bot.handleUpdate(upd(voice));
    const sent = calls.filter(c => c.method === "sendMessage");
    assert.strictEqual(sent.length, 1);
    assert.match(sent[0].payload.text, re);
    assert.strictEqual(downloads.n, 0);
  });
}

test("dumaloq video va audio fayl ham xuddi shunday", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  const { bot, calls } = fakeBot(db, { n: 0 });
  await bot.handleUpdate(upd({ video_note: { file_id: "n", file_unique_id: "n", length: 240, duration: 5 } }));
  await bot.handleUpdate(upd({ audio: { file_id: "a", file_unique_id: "a", duration: 30 } }));
  const sent = calls.filter(c => c.method === "sendMessage");
  assert.strictEqual(sent.length, 2);
  sent.forEach(s => assert.match(s.payload.text, /maxfiy so'z/));
});

test("guruhdagi ovozli xabarga bot jim turadi", async () => {
  const db = openDb(":memory:");
  const { bot, calls } = fakeBot(db, { n: 0 });
  await bot.handleUpdate(upd(voice, { id: -100555, type: "supergroup", title: "Oila" }));
  assert.strictEqual(calls.filter(c => c.method === "sendMessage").length, 0);
});
