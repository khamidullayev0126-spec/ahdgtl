// Kanal obunachilari: kim qo'shildi / kim chiqdi
const test = require("node:test");
const assert = require("node:assert");
const { createChannelMembers, isOurChannel } = require("../kanal-azolar");

function makeStore() { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, v) }; }
const chat = { id: -100555, type: "channel", username: "ahdigital_01" };
const ali = { id: 42, is_bot: false, first_name: "Ali", username: "ali_<b>" };
const cm = (user, from, to, c = chat) => ({ chat: c, from: user, date: 0, old_chat_member: { status: from, user }, new_chat_member: { status: to, user } });
const DAY = 864e5;

test("kanal nomi @ bilan, @siz yoki ID bilan taniladi", () => {
  assert.ok(isOurChannel(chat, "@ahdigital_01"));
  assert.ok(isOurChannel(chat, "AHdigital_01"));
  assert.ok(isOurChannel(chat, "-100555"));
  assert.ok(!isOurChannel(chat, "@boshqa"));
  assert.ok(!isOurChannel(chat, ""));
});

test("qo'shilish va chiqish: xabar, necha kun obuna bo'lgani, ism HTML emas", () => {
  let t = Date.UTC(2026, 11, 1, 10);
  const m = createChannelMembers(makeStore(), () => t);
  assert.match(m.onUpdate(cm(ali, "left", "member"), "@ahdigital_01", 29), /^➕ Kanalga qo'shildi: Ali \(@ali_&lt;b&gt;\)\n👥 Endi: 29$/);
  t += 3 * DAY;
  assert.match(m.onUpdate(cm(ali, "member", "left"), "@ahdigital_01", 28), /➖ Kanaldan chiqdi: Ali[\s\S]*3 kun obuna bo'lgan edi[\s\S]*Endi: 28/);
  const r = m.report(7, 28);
  assert.match(r, /Qo'shildi: 1 · ➖ Chiqdi: 1 · Farq: \+0/);
  assert.match(r, /Chiqib ketganlar<\/b>\n• Ali \(@ali_&lt;b&gt;\) — 04\.12 15:00/);
});

test("boshqa kanal, bot va admin huquqi o'zgarishi yozilmaydi; 90 kundan eskisi o'chadi", () => {
  let t = Date.UTC(2026, 0, 1);
  const store = makeStore(), m = createChannelMembers(store, () => t);
  assert.strictEqual(m.onUpdate(cm(ali, "left", "member", { id: -1009, username: "boshqa" }), "@ahdigital_01"), null);
  assert.strictEqual(m.onUpdate(cm(ali, "member", "administrator"), "@ahdigital_01"), null);
  assert.strictEqual(m.onUpdate(cm({ ...ali, is_bot: true }, "left", "member"), "@ahdigital_01"), null);
  assert.strictEqual(m.all().length, 0);
  m.onUpdate(cm(ali, "left", "member"), "@ahdigital_01");
  t += 91 * DAY;
  m.onUpdate(cm({ id: 7, first_name: "Vali" }, "left", "member"), "@ahdigital_01");
  assert.deepStrictEqual(m.all().map(r => r.ism), ["Vali"]);
  assert.match(createChannelMembers(makeStore()).report(), /Hali ma'lumot yo'q/);
});

test("admin bot: kanalga qo'shilgan odam haqida egasiga yozadi, /kanal hisobot beradi", async () => {
  const calls = [], realFetch = global.fetch;
  global.fetch = async (url, options = {}) => {
    const method = String(url).split("/").pop(), body = JSON.parse(options.body || "{}");
    calls.push({ method, body });
    return new Response(JSON.stringify({ ok: true, result: method === "getChatMemberCount" ? 29 : { message_id: 1 } }), { headers: { "content-type": "application/json" } });
  };
  const env = { ...process.env };
  delete process.env.ANTHROPIC_API_KEY; process.env.TELEGRAM_CHANNEL = "@ahdigital_01"; delete process.env.KANAL_XABAR;
  try {
    delete require.cache[require.resolve("../bot")];
    const { createBot } = require("../bot");
    const bot = createBot({ token: "1:T", ownerChatId: "111", publicUrl: "", services: [], readOrders: () => [], writeOrders: () => {}, store: { ...makeStore(), snapshot: () => ({ olingan: "", data: {} }) } });
    await bot.handleUpdate({ update_id: 1, chat_member: cm(ali, "left", "member") });
    const toOwner = calls.filter(c => c.method === "sendMessage" && c.body.chat_id === "111");
    assert.match(toOwner[0].body.text, /➕ Kanalga qo'shildi: Ali[\s\S]*Endi: 29/);
    assert.strictEqual(toOwner[0].body.parse_mode, "HTML");
    assert.strictEqual(calls.find(c => c.method === "getChatMemberCount").body.chat_id, "@ahdigital_01");
    await bot.handleUpdate({ update_id: 2, message: { message_id: 5, date: 0, chat: { id: 111, type: "private" }, from: { id: 111, is_bot: false, first_name: "Men" }, text: "/kanal" } });
    assert.match(calls.filter(c => c.method === "sendMessage").pop().body.text, /Kanal — oxirgi 7 kun[\s\S]*Hozir obunachilar: <b>29<\/b>[\s\S]*Qo'shilganlar/);
  } finally { global.fetch = realFetch; process.env = env; }
});
