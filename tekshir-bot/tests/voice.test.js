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

// ---------- Kalit bo'lsa: ovoz matnga aylantiriladi va tekshiriladi ----------
function sttBot(db, said, downloads = { n: 0 }) {
  const calls = [];
  const bot = createBot("123:TEST", { botInfo }, { db, download: async () => { downloads.n++; return Buffer.from("ovoz"); }, transcribe: async () => { if (said instanceof Error) throw said; return said; } });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 1, date: 0, chat: { id: 7, type: "private" } } }; });
  return { bot, calls, downloads };
}

test("STT yoqilgan: ovozdagi firibgarlik matni tekshiriladi va 🔴 chiqadi", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  const { bot, calls, downloads } = sttBot(db, "Hurmatli mijoz! Kartangiz bloklandi. SMS kodni yuboring");
  await bot.handleUpdate(upd(voice));
  const sent = calls.filter(c => c.method === "sendMessage");
  assert.strictEqual(downloads.n, 1);
  assert.match(sent[0].payload.text, /Ovozli xabardan matn/);
  assert.match(sent[0].payload.text, /SMS kodni yuboring/);
  assert.ok(sent.length >= 2, "keyin tekshiruv natijasi");
  assert.match(sent[1].payload.text, /🔴/);
});

test("STT: juda uzun ovoz yuklab olinmaydi; xato yoki bo'sh matn — yo'riqnoma", async () => {
  const db = openDb(":memory:"); db.setLang(7, "uz-latn");
  const long = { voice: { file_id: "v2", file_unique_id: "u2", duration: 600, mime_type: "audio/ogg" } };
  let r = sttBot(db, "salom");
  await r.bot.handleUpdate(upd(long));
  assert.strictEqual(r.downloads.n, 0);
  assert.match(r.calls[0].payload.text, /juda uzun/);
  r = sttBot(db, new Error("tarmoq"));
  await r.bot.handleUpdate(upd(voice));
  assert.match(r.calls.filter(c => c.method === "sendMessage")[0].payload.text, /maxfiy so'z/);
  r = sttBot(db, "");
  await r.bot.handleUpdate(upd(voice));
  assert.match(r.calls.filter(c => c.method === "sendMessage")[0].payload.text, /maxfiy so'z/);
});

test("STT: matndagi < > belgilari HTML'ni buzmaydi; ovoz ham, matn ham bazaga yozilmaydi", async () => {
  const db = openDb(":memory:"); db.setLang(7, "ru");
  const { bot, calls } = sttBot(db, "<b>salom</b> & hammaga");
  await bot.handleUpdate(upd(voice));
  const first = calls.find(c => c.method === "sendMessage").payload.text;
  assert.match(first, /&lt;b&gt;salom&lt;\/b&gt; &amp; hammaga/);
  assert.match(first, /Текст из голосового/);
  const dump = JSON.stringify(db.raw.prepare("SELECT * FROM checks").all());
  assert.ok(!/salom|hammaga/.test(dump));
});

test("transcribe: kalit va model faqat muhitdan; so'rov to'g'ri tuziladi", async () => {
  const vc = require("../src/checkers/voice");
  delete process.env.STT_API_KEY; delete process.env.STT_MODEL;
  assert.strictEqual(vc.enabled(), false);
  process.env.STT_API_KEY = "k"; process.env.STT_MODEL = "m";
  assert.strictEqual(vc.enabled(), true);
  let seen;
  const text = await vc.transcribe(Buffer.from("abc"), "audio/ogg", { fetchImpl: async (url, opt) => { seen = { url, opt }; return { ok: true, json: async () => ({ text: "  salom   dunyo " }) }; } });
  assert.strictEqual(text, "salom dunyo");
  assert.match(seen.url, /speech-to-text/);
  assert.strictEqual(seen.opt.headers["xi-api-key"], "k");
  assert.strictEqual(seen.opt.body.get("model_id"), "m");
  await assert.rejects(vc.transcribe(Buffer.from("a"), "audio/ogg", { fetchImpl: async () => ({ ok: false, status: 401 }) }));
  delete process.env.STT_API_KEY; delete process.env.STT_MODEL;
});
