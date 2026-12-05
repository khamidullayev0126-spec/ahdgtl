// Navbat va Oila kitobi: tarif (bepul sinov, muddat) va admin bot orqali karta to'lovi
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const { createNavbat } = require("../navbat");
const { createKitob } = require("../kitob");
const { createLoyihaTolov } = require("../loyiha-tolov");
const { startServer, OWNER_ID } = require("./helpers");

function makeStore() { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }; }
const DAY = 86400_000;

test("Navbat: 1 oy bepul sinov, muddat tugasa raqam berilmaydi, uzaytirish", () => {
  let t = Date.UTC(2026, 11, 4, 5);
  const nb = createNavbat({ store: makeStore(), botUsername: () => "nb", tolovLink: id => "https://t.me/adm?start=tl_nv_" + id, now: () => t });
  const { id } = nb.create("Sartaroshxona");
  assert.strictEqual(nb.list()[0].muddat, "2027-01-03");
  assert.ok(nb.list()[0].sinov);
  assert.match(nb.take(id, 1, "A", "uz").text, /raqamingiz: <b>1<\/b>/);
  t += 31 * DAY;
  const r = nb.take(id, 2, "B", "uz");
  assert.ok(r.expired);
  assert.match(r.text, /vaqtincha ishlamayapti/);
  assert.strictEqual(nb.manual(id), null);
  const j = nb.extend(id, 1);
  assert.strictEqual(j.muddat, "2027-02-03");                      // tugagan — bugundan 30 kun
  assert.ok(!nb.list()[0].sinov);
  assert.match(nb.take(id, 2, "B", "uz").text, /raqamingiz/);
  assert.strictEqual(nb.extend(id, 2).muddat, "2027-04-04");       // hali tugamagan — muddat ustiga
});

test("Kitob: 3 ta hikoya bepul, keyin to'lov havolasi; to'langach 5 soat ovoz chegarasi", async () => {
  const owner = [];
  const kb = createKitob({ store: makeStore(), notifyOwner: async x => owner.push(x), botUsername: () => "kb", tolovLink: id => "https://t.me/adm?start=tl_kt_" + id });
  const { id } = kb.create("Oila");
  const msg = (extra) => ({ chat: { id: 7, type: "private" }, from: { id: 7, first_name: "Buvi" }, ...extra });
  await kb.onMessage(msg({ text: "/start kt_" + id }));
  for (let i = 0; i < 3; i++) assert.match(await kb.onMessage(msg({ voice: { file_id: "F" + i, duration: 60 } })), /saqlandi/);
  const out = await kb.onMessage(msg({ voice: { file_id: "F4", duration: 60 } }));
  assert.match(out, /Bepul sinov tugadi[\s\S]*149 000 so'm[\s\S]*tl_kt_/);
  assert.match(await kb.onMessage(msg({ text: "/savol" })), /Bepul sinov tugadi/);
  assert.match(await kb.onMessage(msg({ text: "Bu juda uzun yozma hikoya, uni ham kitobga qo'shmoqchiman" })), /Bepul sinov tugadi/);
  assert.strictEqual(owner.filter(x => /sinov tugadi/.test(x)).length, 1, "egasiga bir marta");
  kb.markPaid(id);
  assert.match(await kb.onMessage(msg({ voice: { file_id: "F5", duration: 600 } })), /saqlandi/);
  let last = "";
  for (let i = 0; i < 25 && !/ovoz chegarasi/.test(last); i++) last = await kb.onMessage(msg({ voice: { file_id: "G" + i, duration: 14 * 60 } }));
  assert.match(last, /ovoz chegarasi/);
  assert.ok(kb.list()[0].ovozDaq <= 300);
  assert.deepStrictEqual(kb.list()[0].tolangan, true);
  const before = kb.get(id).kalit, nk = kb.newKey(id);
  const newK = nk.links.kitob.split("#")[1];
  assert.ok(kb.keyOk(kb.get(id), newK), "yangi kalit ishlaydi");
  assert.notStrictEqual(kb.get(id).kalit, before, "eski kalit almashdi");
  assert.strictEqual(kb.newKey("yoqkitob"), null);
  assert.strictEqual(kb.removeBook(id).nomi, "Oila");
  assert.strictEqual(kb.get(id), null);
  assert.strictEqual(kb.list().length, 0);
  assert.strictEqual(await kb.onMessage(msg({ text: "Bu juda uzun yozma hikoya, uni ham kitobga qo'shmoqchiman" })), null, "a'zolik ham o'chdi");
});

test("To'lov: havola → karta raqami, chek → egasiga tugma, tasdiq → uzaytiriladi", () => {
  process.env.KARTA_RAQAM = "8600 0000 0000 0000"; process.env.KARTA_EGASI = "Test Egasi";
  try {
    const store = makeStore();
    const navbat = createNavbat({ store }), kitob = createKitob({ store });
    const { id } = navbat.create("Usta");
    const lt = createLoyihaTolov({ navbat, kitob });
    assert.strictEqual(lt.start("abc123", 5), null, "oddiy buyurtma kodi — boshqa oqim");
    assert.strictEqual(lt.receipt(5), null, "to'lov boshlanmagan — chek kutilmaydi");
    const s = lt.start("tl_nv_" + id, 5);
    assert.match(s.text, /99 000 so'm[\s\S]*8600 0000 0000 0000[\s\S]*Test Egasi/);
    const rc = lt.receipt(5);
    assert.strictEqual(rc.buttons.inline_keyboard[0][0].callback_data, `lt:nv:${id}:5:uz`);
    const d = lt.decide(`lt:nv:${id}:5:uz`);
    assert.match(d.customer, /tasdiqlandi/);
    assert.ok(!navbat.list()[0].sinov);
    assert.strictEqual(lt.receipt(5), null, "tasdiqdan keyin chek kutilmaydi");
    assert.match(lt.start("tl_kt_yoqkitob", 5).text, /eskirgan/);
    process.env.KARTA_RAQAM = "8600 1111 1111 1111; 9860 2222 2222 2222"; process.env.KARTA_EGASI = "Ota; Ona";
    const two = lt.start("tl_nv_" + id, 6).text;
    assert.match(two, /kartalardan biriga[\s\S]*1\) 💳 <code>8600 1111 1111 1111<\/code>\n👤 Ota[\s\S]*2\) 💳 <code>9860 2222 2222 2222<\/code>\n👤 Ona/);
  } finally { delete process.env.KARTA_RAQAM; delete process.env.KARTA_EGASI; }
});

test("Admin bot orqali to'lov: karta yuboriladi, chek egasiga tugma bilan, tasdiq Navbat muddatini uzaytiradi", async () => {
  const NB = "222:NAVBAT-TEST";
  const srv = await startServer({ NAVBAT_BOT_TOKEN: NB, KARTA_RAQAM: "8600 1111 2222 3333" });
  try {
    const { base } = srv;
    const sec = t => crypto.createHash("sha256").update(t).digest("hex").slice(0, 32);
    const post = (path, token, body) => fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": sec(token) }, body: JSON.stringify(body) });
    const waitMsg = async pred => { for (let i = 0; i < 40; i++) { const m = srv.telegram().filter(pred).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
    const ownerChat = { id: Number(OWNER_ID), type: "private" };
    await post("/telegram/navbat", NB, { update_id: 1, message: { message_id: 1, chat: ownerChat, from: { id: Number(OWNER_ID) }, text: "/yangi Usta Ali" } });
    const made = await waitMsg(m => m.method === "sendMessage" && /Navbat joyi yaratildi/.test(m.body.text || ""));
    assert.match(made.body.text, /Bepul sinov: \d\d\.\d\d\.\d{4} gacha, keyin 99.000/);
    const [, id, key] = made.body.text.match(/\/navbat\/([a-z0-9]+)\/boshqaruv#([A-Za-z0-9_-]+)/);
    const h = await (await fetch(`${base}/api/navbat/${id}/holat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: key }) })).json();
    assert.strictEqual(h.tolov, `https://t.me/test_bot?start=tl_nv_${id}`);

    const cust = { id: 7701, type: "private" };
    await post("/telegram/webhook", "123456:TEST-TOKEN", { update_id: 2, message: { message_id: 2, chat: cust, from: { id: 7701, first_name: "Ali" }, text: "/start tl_nv_" + id } });
    const pay = await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 7701 && /99 000/.test(m.body.text || ""));
    assert.match(pay.body.text, /8600 1111 2222 3333/);
    await post("/telegram/webhook", "123456:TEST-TOKEN", { update_id: 3, message: { message_id: 3, chat: cust, from: { id: 7701, first_name: "Ali" }, photo: [{ file_id: "P1", width: 100, height: 100 }] } });
    const ask = await waitMsg(m => m.method === "sendMessage" && /Chek keldi/.test(m.body.text || ""));
    const cb = ask.body.reply_markup.inline_keyboard[0][0].callback_data;
    assert.strictEqual(cb, `lt:nv:${id}:7701:uz`);
    await post("/telegram/webhook", "123456:TEST-TOKEN", { update_id: 4, callback_query: { id: "q1", from: { id: Number(OWNER_ID) }, data: cb, message: { message_id: 9, chat: ownerChat } } });
    assert.ok(await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 7701 && /tasdiqlandi/.test(m.body.text || "")));
    const h2 = await (await fetch(`${base}/api/navbat/${id}/holat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: key }) })).json();
    assert.match(h2.tarif, /Obuna:/);
    assert.strictEqual(h2.tolov, null);
  } finally { await srv.stop(); }
});
