// Oila xotira kitobi: taklif, ovozli hikoya → matn, kitob sahifasi
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const { createKitob, QUESTIONS } = require("../kitob");
const { startServer, OWNER_ID } = require("./helpers");

function makeStore() { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }; }
function make({ stt = "Men 1950-yilda Toshkentda tug'ilganman." } = {}) {
  const sent = [], owner = [], stCalls = [];
  const fetchFn = async (url, opt) => { stCalls.push({ url, model: opt.body.get("model_id"), lang: opt.body.get("language_code") }); return new Response(JSON.stringify({ text: stt }), { headers: { "content-type": "application/json" } }); };
  const kb = createKitob({ store: makeStore(), send: async (c, t) => sent.push({ c, t }), notifyOwner: async t => owner.push(t),
    downloadFile: async id => ({ buf: Buffer.from("OggS-" + id), name: "voice.oga", type: "audio/ogg" }), botUsername: () => "ahd_bot", fetchFn });
  return { kb, sent, owner, stCalls };
}
const msg = (chat, extra) => ({ chat: { id: chat, type: "private" }, from: { id: chat, first_name: "Buvijon" }, ...extra });

test("kitob yaratiladi, qarindosh taklif havolasi bilan qo'shiladi", async () => {
  const { kb, owner } = make();
  const { id, key, links } = kb.create("Xamidullayevlar oilasi");
  assert.strictEqual(links.taklif, `https://t.me/ahd_bot?start=kt_${id}`);
  assert.match(links.kitob, new RegExp(`/kitob/${id}#${key}$`));
  assert.ok(!JSON.stringify(kb.get(id)).includes(key));
  assert.match(await kb.onMessage(msg(7, { text: "/start kt_" + id })), /Xamidullayevlar oilasi[\s\S]*\/savol/);
  assert.match(owner[0], /qo'shildi: Buvijon/);
  assert.strictEqual(await kb.onMessage(msg(8, { text: "salom" })), null, "kitobda bo'lmagan odam — oddiy bot oqimi");
  assert.match(await kb.onMessage(msg(7, { text: "/start kt_yoqkitob" })), /topilmadi/);
});

test("ovozli hikoya: savol sarlavha bo'ladi, matnga aylantiriladi, ElevenLabs'ga to'g'ri so'rov", async () => {
  process.env.ELEVENLABS_API_KEY = "test-xi";
  try {
    const { kb, sent, stCalls } = make();
    const { id } = kb.create("Oila");
    await kb.onMessage(msg(7, { text: "/start kt_" + id }));
    assert.match(await kb.onMessage(msg(7, { text: "/savol" })), new RegExp(QUESTIONS[0].slice(0, 20)));
    const out = await kb.onMessage(msg(7, { voice: { file_id: "F1", duration: 95 } }));
    assert.match(out, /Yozib oldim:[\s\S]*1950-yilda Toshkentda/);
    assert.match(sent[0].t, /matnga aylantiryapman/);
    assert.deepStrictEqual(stCalls[0], { url: "https://api.elevenlabs.io/v1/speech-to-text", model: "scribe_v1", lang: "uz" });
    const s = kb.view(kb.get(id)).hikoyalar[0];
    assert.deepStrictEqual({ sarlavha: s.sarlavha, holat: s.holat, ovoz: s.ovoz, kim: s.kim }, { sarlavha: QUESTIONS[0], holat: "matn", ovoz: true, kim: "Buvijon" });
    assert.match(await kb.onMessage(msg(7, { voice: { file_id: "F2", duration: 20 * 60 } })), /juda uzun/);
  } finally { delete process.env.ELEVENLABS_API_KEY; }
});

test("kalitsiz: ovoz saqlanadi, matn qo'lda; yozma hikoya; tahrir, surish, o'chirish; /chiqish", async () => {
  const { kb, stCalls } = make();
  const { id } = kb.create("Oila");
  await kb.onMessage(msg(7, { text: "/start kt_" + id }));
  assert.match(await kb.onMessage(msg(7, { voice: { file_id: "F1", duration: 30 } })), /saqlandi/);
  assert.strictEqual(stCalls.length, 0, "kalit yo'q — pullik so'rov yuborilmaydi");
  assert.match(await kb.onMessage(msg(7, { text: "Bir kuni bobongiz bilan bozorga borganimizda shunday voqea bo'lgan edi..." })), /Yozma hikoyangiz/);
  assert.match(await kb.onMessage(msg(7, { text: "qisqa" })), /ovozli xabarda yuboring/);
  assert.strictEqual(await kb.onMessage(msg(7, { text: "/til" })), null, "boshqa buyruqlar botning o'ziga");
  const b = kb.get(id);
  assert.strictEqual(kb.view(b).hikoyalar[0].holat, "qolda");
  kb.edit(kb.get(id), 1, { sarlavha: "Bolaligim", matn: "Qo'lda yozilgan matn" });
  assert.strictEqual(kb.view(kb.get(id)).hikoyalar[0].holat, "matn");
  kb.move(kb.get(id), 2, -1);
  assert.deepStrictEqual(kb.view(kb.get(id)).hikoyalar.map(s => s.n), [2, 1]);
  kb.remove(kb.get(id), 2);
  assert.deepStrictEqual(kb.view(kb.get(id)).hikoyalar.map(s => s.n), [1]);
  assert.match(await kb.onMessage(msg(7, { text: "/chiqish" })), /chiqdingiz/);
  assert.strictEqual(await kb.onMessage(msg(7, { voice: { file_id: "F3", duration: 5 } })), null);
});

test("egasi kitobda bo'lsa ham oddiy matni agentga ketadi, ovozi kitobga", async () => {
  const { kb } = make();
  const { id } = kb.create("Oila");
  await kb.onMessage(msg(1, { text: "/start kt_" + id }), { isOwner: true });
  assert.strictEqual(await kb.onMessage(msg(1, { text: "Bugungi buyurtmalarni ko'rsat, iltimos, batafsil qilib" }), { isOwner: true }), null);
  assert.match(await kb.onMessage(msg(1, { voice: { file_id: "F", duration: 10 } }), { isOwner: true }), /saqlandi/);
});

test("alohida Kitob boti: /yangi, taklif, ovozli xabar, sahifa kalit bilan, ovozni eshitish", async () => {
  const TOKEN = "333:KITOB-TEST";
  const srv = await startServer({ KITOB_BOT_TOKEN: TOKEN });
  try {
    const { base } = srv;
    const secret = crypto.createHash("sha256").update(TOKEN).digest("hex").slice(0, 32);
    const hook = body => fetch(base + "/telegram/kitob", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify(body) });
    const waitMsg = async pred => { for (let i = 0; i < 40; i++) { const m = srv.telegram().filter(pred).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
    await hook({ update_id: 1, message: { message_id: 1, chat: { id: Number(OWNER_ID), type: "private" }, from: { id: Number(OWNER_ID) }, text: "/yangi Xamidullayevlar oilasi" } });
    const made = await waitMsg(m => m.method === "sendMessage" && /kitob yaratildi/.test(m.body.text || ""));
    assert.ok(made);
    assert.ok(made.bot === TOKEN, "xabar Kitob botidan ketishi kerak");
    const [, id, key] = made.body.text.match(/\/kitob\/([a-z0-9]+)#([A-Za-z0-9_-]+)/);
    assert.match(made.body.text, new RegExp(`start=kt_${id}`));
    const gran = { id: 6601, type: "private" };
    await hook({ update_id: 2, message: { message_id: 2, chat: gran, from: { id: 6601, first_name: "Buvijon" }, text: "/start kt_" + id } });
    assert.ok(await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 6601 && /qo'shildingiz/.test(m.body.text)));
    await hook({ update_id: 3, message: { message_id: 3, chat: gran, from: { id: 6601, first_name: "Buvijon" }, voice: { file_id: "VOICE1", duration: 40 } } });
    assert.ok(await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 6601 && /saqlandi/.test(m.body.text)));
    assert.ok(!srv.telegram().some(m => m.method === "copyMessage" && m.body.from_chat_id === 6601), "hikoya AHdigital'ga mijoz xabari bo'lib ketmasin");

    const post = (p, body) => fetch(`${base}/api/kitob/${id}/${p}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    assert.strictEqual((await post("holat", { k: "xato" })).status, 403);
    const d = await (await post("holat", { k: key })).json();
    assert.deepStrictEqual(d.azolar, ["Buvijon"]);
    assert.strictEqual(d.hikoyalar[0].holat, "qolda");
    const ed = await (await post("saqla", { k: key, n: 1, sarlavha: "Bolaligim", matn: "Men qishloqda o'sganman." })).json();
    assert.strictEqual(ed.hikoyalar[0].sarlavha, "Bolaligim");
    assert.strictEqual((await fetch(`${base}/kitob/${id}`)).status, 200);
    assert.match(await (await fetch(`${base}/kitob/${id}/kitob`)).text(), /PDF qilib saqlash/);
    const au = await post("ovoz", { k: key, n: 1 });               // test Telegram'i getFile'ga fayl yo'lini bermaydi
    assert.ok([200, 502].includes(au.status));
  } finally { await srv.stop(); }
});
