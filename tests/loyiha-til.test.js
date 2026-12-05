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
    assert.strictEqual(calls[0], null, "til tanlanmagan (Telegram tili ru) — nutq tili avtomatik aniqlanadi");
    assert.match(await kb.onMessage({ ...ru, voice: { file_id: "F2", duration: 30 } }, { lang: "ru", sttLang: "ru" }), /Записал/);
    assert.strictEqual(calls[1], "ru", "/til bilan tanlangan til ishlatiladi");
    const en = { chat: { id: 6, type: "private" }, from: { id: 6, first_name: "Grandpa", language_code: "en" } };
    assert.match(await kb.onMessage({ ...en, text: "/start kt_" + id }), /You have joined/);
    assert.match(await kb.onMessage({ ...en, text: "/savol" }), /Where did you grow up/);
  } finally { delete process.env.ELEVENLABS_API_KEY; }
});

test("Kitob: o'zbek tili — uz; matnga aylanmasa egasiga sababi yoziladi", async () => {
  process.env.ELEVENLABS_API_KEY = "test-xi";
  try {
    const calls = [], owner = [];
    let fail = false;
    const fetchFn = async (url, opt) => { calls.push(opt.body.get("language_code")); return fail ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ text: "Matn" }), { headers: { "content-type": "application/json" } }); };
    const kb = createKitob({ store: makeStore(), fetchFn, notifyOwner: async x => owner.push(x), downloadFile: async () => ({ buf: Buffer.from("x"), name: "v.oga" }) });
    const { id } = kb.create("Oila");
    const uz = { chat: { id: 8, type: "private" }, from: { id: 8, first_name: "Buvi", language_code: "uz" } };
    await kb.onMessage({ ...uz, text: "/start kt_" + id });
    assert.match(await kb.onMessage({ ...uz, voice: { file_id: "A", duration: 20 } }), /Yozib oldim/);
    assert.strictEqual(calls[0], "uz");
    fail = true;
    assert.match(await kb.onMessage({ ...uz, voice: { file_id: "B", duration: 20 } }), /keyinroq yozib qo'yamiz/);
    await new Promise(r => setImmediate(r));
    assert.ok(owner.some(x => /matnga aylantirib bo'lmadi[\s\S]*HTTP 401/.test(x)), "egasiga sabab yuborildi");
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

test("Sahifalar 3 tilda: ?til= va brauzer tili", async () => {
  const NB = "222:NAVBAT-TEST", KB = "333:KITOB-TEST";
  const srv = await startServer({ NAVBAT_BOT_TOKEN: NB, KITOB_BOT_TOKEN: KB });
  try {
    const sec = t => crypto.createHash("sha256").update(t).digest("hex").slice(0, 32);
    const hook = (name, token, text) => fetch(srv.base + "/telegram/" + name, { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": sec(token) }, body: JSON.stringify({ update_id: 1, message: { message_id: 1, chat: { id: 111, type: "private" }, from: { id: 111 }, text } }) });
    const waitMsg = async re => { for (let i = 0; i < 40; i++) { const m = srv.telegram().filter(x => x.method === "sendMessage" && re.test(x.body.text || "")).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
    await hook("navbat", NB, "/yangi Barber");
    const nid = (await waitMsg(/Navbat joyi yaratildi/)).body.text.match(/\/navbat\/([a-z0-9]+)\/boshqaruv/)[1];
    const get = (p, h = {}) => fetch(srv.base + p, { headers: h }).then(r => r.text());
    assert.match(await get(`/navbat/${nid}/plakat`), /NAVBATDA TURMANG/);
    assert.match(await get(`/navbat/${nid}/plakat?til=ru`), /НЕ СТОЙТЕ В ОЧЕРЕДИ/);
    assert.match(await get(`/navbat/${nid}/plakat`, { "Accept-Language": "en-US,en;q=0.9" }), /SKIP THE LINE/);
    assert.match(await get(`/navbat/${nid}/boshqaruv?til=en`), /Close the queue/);
    assert.match(await get(`/navbat/${nid}?til=ru`), /Сейчас вызывается номер/);
    assert.match(await get(`/navbat/zzzzzzzz?til=en`), /Queue not found/);
    await hook("kitob", KB, "/yangi Family");
    const kid = (await waitMsg(/kitob yaratildi/)).body.text.match(/\/kitob\/([a-z0-9]+)#/)[1];
    assert.match(await get(`/kitob/${kid}?til=en`), /Invite relatives/);
    assert.match(await get(`/kitob/${kid}/kitob?til=ru`), /Сохранить в PDF/);
    assert.match(await get(`/kitob/${kid}`), /Qarindoshlarni taklif qilish/);
  } finally { await srv.stop(); }
});

test("Sahifalardagi skriptlar har uch tilda sintaktik to'g'ri", () => {
  const vm = require("vm");
  const store = makeStore(), nb = createNavbat({ store }), kb = createKitob({ store });
  const nid = nb.create("Usta").id, kid = kb.create("Oila").id;
  const routes = {}; const app = { get: (p, f) => (routes[p] = f), post: () => {} };
  nb.mount(app); kb.mount(app);
  let n = 0;
  for (const [r, id] of [["/navbat/:id/boshqaruv", nid], ["/navbat/:id/plakat", nid], ["/navbat/:id", nid], ["/kitob/:id", kid], ["/kitob/:id/kitob", kid]])
    for (const til of ["uz", "ru", "en"]) {
      let html = "";
      const res = { status() { return this; }, set() { return this; }, type() { return this; }, send(h) { html = h; } };
      routes[r]({ params: { id }, query: { til }, get: () => "" }, res);
      if (!html) continue;                                    // QR bilan sahifalar async — quyida kutiladi
      for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) { new vm.Script(m[1]); n++; }
    }
  assert.ok(n >= 6);
});
