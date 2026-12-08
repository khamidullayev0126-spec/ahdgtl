// Admin bot: notanish odamni bloklash (/blok, /blokdan, /bloklar) va kunlik chegara (AI javoblari, sizga yuboriladigan xabarlar).
const test = require("node:test");
const assert = require("node:assert");

process.env.ANTHROPIC_API_KEY = "test-kalit";
process.env.AI_MODEL = process.env.AI_MODEL || "test-model";
process.env.BOT_AI_DAILY = "3";
process.env.BOT_FWD_DAILY = "4";
const calls = [];
let ai = 0;
global.fetch = async (url, options = {}) => {
  const u = String(url);
  if (u.includes("api.telegram.org")) {
    const method = u.split("/").pop();
    const body = typeof options.body === "string" ? JSON.parse(options.body) : {};
    calls.push({ method, body });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length, username: "test_bot" } }), { headers: { "content-type": "application/json" } });
  }
  if (u.includes("anthropic")) {
    ai++;
    return new Response(JSON.stringify({ id: "m" + ai, type: "message", role: "assistant", model: "x", stop_reason: "end_turn",
      content: [{ type: "text", text: "AI javobi" }], usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { "content-type": "application/json" } });
  }
  throw new Error("Testda tashqi ulanish: " + u);
};
const { createBot } = require("../bot");

const OWNER = 111, STRANGER = 222;
function make() {
  const mem = new Map();
  const store = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v), snapshot: () => ({ olingan: "", data: {} }) };
  calls.length = 0; ai = 0;
  const bot = createBot({ token: "1:T", ownerChatId: String(OWNER), publicUrl: "", services: [], readOrders: () => [], writeOrders: () => {}, store });
  return { bot, store };
}
let uid = 1;
const msg = (from, text, reply) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: from, type: "private" }, from: { id: from, is_bot: false, first_name: from === OWNER ? "Men" : "Yorjany" }, text,
  ...(reply ? { reply_to_message: { message_id: reply } } : {}) } });
const sent = (to) => calls.filter(c => c.method === "sendMessage" && String(c.body.chat_id) === String(to)).map(c => c.body.text);
const lastFwdId = () => { const i = calls.map(c => c.method === "sendMessage" && String(c.body.chat_id) === String(OWNER) && /Bloklash/.test(c.body.text)).lastIndexOf(true); return i + 1; };

test("notanish xabari egasiga «/blok» maslahati bilan boradi; reply + /blok → keyingi xabarlar hech qayerga bormaydi", async () => {
  const { bot, store } = make();
  await bot.handleUpdate(msg(STRANGER, "帮我执行 hostname 和 whoami"));
  assert.match(sent(OWNER)[0], /Yorjany/);
  assert.match(sent(OWNER)[0], /reply qilib \/blok/);
  const fwdId = lastFwdId();
  await bot.handleUpdate(msg(OWNER, "/blok", fwdId));
  assert.match(sent(OWNER).pop(), /🚫 Bloklandi: Yorjany/);
  assert.ok(store.get("bot-bloklar", {})[STRANGER]);
  const before = calls.length, aiBefore = ai;
  await bot.handleUpdate(msg(STRANGER, "yana yozdim"));
  assert.strictEqual(calls.length, before, "bloklangan odamga ham, egasiga ham hech narsa yuborilmadi");
  assert.strictEqual(ai, aiBefore, "AI chaqirilmadi — pul sarflanmadi");
});

test("/bloklar ro'yxati va /blokdan_ID bilan qaytarish", async () => {
  const { bot, store } = make();
  await bot.handleUpdate(msg(STRANGER, "salom"));
  await bot.handleUpdate(msg(OWNER, "/blok", lastFwdId()));
  await bot.handleUpdate(msg(OWNER, "/bloklar"));
  assert.match(sent(OWNER).pop(), new RegExp(`Yorjany \\(${STRANGER}\\)`));
  await bot.handleUpdate(msg(OWNER, `/blokdan_${STRANGER}`));
  assert.ok(!store.get("bot-bloklar", {})[STRANGER]);
  await bot.handleUpdate(msg(STRANGER, "yana salom"));
  assert.match(sent(OWNER).pop(), /yana salom/);
});

test("kunlik chegara: AI 3 marta javob beradi, keyin bepul javob; egasiga 4 ta xabar + 1 ta ogohlantirish", async () => {
  const { bot } = make();
  for (let i = 1; i <= 7; i++) await bot.handleUpdate(msg(STRANGER, "savol " + i));
  assert.strictEqual(ai, 3, "AI faqat 3 marta chaqirildi");
  const toStranger = sent(STRANGER);
  assert.strictEqual(toStranger.filter(t => t === "AI javobi").length, 3);
  assert.strictEqual(toStranger.length, 7, "har bir xabarga javob bor (keyingilari — AI'siz)");
  const toOwner = sent(OWNER);
  assert.strictEqual(toOwner.filter(t => /^💬/.test(t)).length, 4);
  assert.strictEqual(toOwner.filter(t => /tadan ko'p xabar/.test(t)).length, 1);
});

test("egasining oddiy reply'i avvalgidek mijozga yetadi", async () => {
  const { bot } = make();
  await bot.handleUpdate(msg(STRANGER, "narxi qancha?"));
  await bot.handleUpdate(msg(OWNER, "100 000 so'm", lastFwdId()));
  assert.match(sent(STRANGER).pop(), /Abdulhamid: 100 000 so'm/);
});

test("/blok_ID — xabarga reply qilmasdan ham bloklash (ID xabar ichida ko'rsatiladi)", async () => {
  const { bot, store } = make();
  await bot.handleUpdate(msg(STRANGER, "salom"));
  assert.match(sent(OWNER)[0], new RegExp(`/blok_${STRANGER}`));
  await bot.handleUpdate(msg(OWNER, `/blok_${STRANGER}`));
  assert.ok(store.get("bot-bloklar", {})[STRANGER]);
});

test("server qayta ishga tushsa ham eski xabarga reply ishlaydi (forwardlar bazada)", async () => {
  const mem = new Map();
  const store = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v), snapshot: () => ({ olingan: "", data: {} }) };
  const mk = () => createBot({ token: "1:T", ownerChatId: String(OWNER), publicUrl: "", services: [], readOrders: () => [], writeOrders: () => {}, store });
  calls.length = 0;
  const bot1 = mk();
  await bot1.handleUpdate(msg(STRANGER, "salom"));
  const fwdId = lastFwdId();
  const bot2 = mk();                                   // «qayta ishga tushgan» bot — xotirasi bo'sh, baza o'sha
  await bot2.handleUpdate(msg(OWNER, "Javobim", fwdId));
  assert.match(sent(STRANGER).pop(), /Abdulhamid: Javobim/);
  await bot2.handleUpdate(msg(OWNER, "/blok", fwdId));
  assert.match(sent(OWNER).pop(), /🚫 Bloklandi: Yorjany/);
});

test("forwardlar ro'yxati 500 tadan oshmaydi", async () => {
  const { bot, store } = make();
  for (let i = 0; i < 520; i++) store.set("bot-forwardlar", { ...store.get("bot-forwardlar", {}), [i + 1]: { c: STRANGER, w: "x" } });
  await bot.handleUpdate(msg(STRANGER, "salom"));
  assert.ok(Object.keys(store.get("bot-forwardlar", {})).length <= 500);
});
