// Navbat, Oila kitobi va to'lov xabarlari: o'zbek, rus, ingliz tillari
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const { createNavbat } = require("../navbat");
const { createKitob } = require("../kitob");
const { createLoyihaTolov } = require("../loyiha-tolov");
const { startServer } = require("./helpers");

function makeStore() { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }; }

test("Navbat: ingliz tilida raqam va chaqiruv", async () => {
  const sent = [];
  const nb = createNavbat({ store: makeStore(), send: async (c, t) => sent.push(t) });
  const { id } = nb.create("Barber");
  assert.match(nb.take(id, 1, "John", "en").text, /Your number: <b>1<\/b>/);
  await nb.next(id);
  assert.match(sent[0], /It's your turn/);
});

test("Kitob: rus va ingliz tilida xabarlar, savollar va STT tili", async () => {
  process.env.ELEVENLABS_API_KEY = "test-xi";
  try {
    const calls = [];
    const fetchFn = async (url, opt) => { calls.push(opt.body.get("language_code")); return new Response(JSON.stringify({ text: "Текст" }), { headers: { "content-type": "application/json" } }); };
    const kb = createKitob({ store: makeStore(), fetchFn, downloadFile: async () => ({ buf: Buffer.from("x"), name: "v.oga" }) });
    const { id } = kb.create("Семья");
    const ru = { chat: { id: 5, type: "private" }, from: { id: 5, first_name: "Бабушка" } };
    assert.match(await kb.onMessage({ ...ru, text: "/start kt_" + id }, { lang: "ru" }), /Вы присоединились/);
    assert.match(await kb.onMessage({ ...ru, text: "/savol" }, { lang: "ru" }), /Где прошло ваше детство/);
    assert.match(await kb.onMessage({ ...ru, voice: { file_id: "F", duration: 30 } }, { lang: "ru" }), /Записал/);
    assert.strictEqual(calls[0], "ru");
    const en = { chat: { id: 6, type: "private" }, from: { id: 6, first_name: "Grandpa", language_code: "en" } };
    assert.match(await kb.onMessage({ ...en, text: "/start kt_" + id }), /You have joined/);
    assert.match(await kb.onMessage({ ...en, text: "/savol" }), /Where did you grow up/);
  } finally { delete process.env.ELEVENLABS_API_KEY; }
});

test("To'lov: rus tilida karta xabari va tasdiq", () => {
  process.env.KARTA_RAQAM = "8600 0000 0000 0000";
  try {
    const store = makeStore(), navbat = createNavbat({ store }), kitob = createKitob({ store });
    const { id } = navbat.create("Usta");
    const lt = createLoyihaTolov({ navbat, kitob });
    assert.match(lt.start("tl_nv_" + id, 9, "ru").text, /подписка на 1 месяц[\s\S]*99 000 сум[\s\S]*Переведите на эту карту/);
    const rc = lt.receipt(9);
    assert.match(rc.text, /Чек получен/);
    assert.match(lt.decide(rc.buttons.inline_keyboard[0][0].callback_data).customer, /Оплата подтверждена/);
  } finally { delete process.env.KARTA_RAQAM; }
});

test("Kitob boti: /til tugmasi tilni saqlaydi", async () => {
  const TOKEN = "333:KITOB-TEST";
  const srv = await startServer({ KITOB_BOT_TOKEN: TOKEN });
  try {
    const sec = crypto.createHash("sha256").update(TOKEN).digest("hex").slice(0, 32);
    const hook = body => fetch(srv.base + "/telegram/kitob", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": sec }, body: JSON.stringify(body) });
    const waitMsg = async pred => { for (let i = 0; i < 40; i++) { const m = srv.telegram().filter(pred).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
    const chat = { id: 8801, type: "private" };
    await hook({ update_id: 1, message: { message_id: 1, chat, from: { id: 8801 }, text: "/til" } });
    assert.ok(await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 8801 && m.body.reply_markup));
    await hook({ update_id: 2, callback_query: { id: "c1", from: { id: 8801 }, data: "til:en", message: { message_id: 5, chat } } });
    assert.ok(await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 8801 && /Language: English/.test(m.body.text)));
    await hook({ update_id: 3, message: { message_id: 3, chat, from: { id: 8801 }, text: "hello" } });
    assert.ok(await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 8801 && /This bot collects family stories/.test(m.body.text)));
  } finally { await srv.stop(); }
});
