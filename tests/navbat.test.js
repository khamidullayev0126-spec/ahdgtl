// AHdigital Navbat: QR orqali elektron navbat
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const { createNavbat } = require("../navbat");
const { startServer, OWNER_ID, login } = require("./helpers");

function makeStore() { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }; }
function make(t0 = Date.UTC(2026, 11, 4, 5)) {
  let t = t0; const sent = [];
  const nb = createNavbat({ store: makeStore(), send: async (c, text) => sent.push({ c, text }), botUsername: () => "ahd_bot", now: () => t });
  return { nb, sent, tick: ms => (t += ms) };
}

test("joy yaratiladi: kalit faqat hash, havolalar to'g'ri", () => {
  const { nb } = make();
  const { id, key, links } = nb.create("Sartaroshxona «Ali»");
  assert.match(id, /^[a-z0-9]{8}$/);
  assert.ok(nb.keyOk(nb.get(id), key));
  assert.ok(!nb.keyOk(nb.get(id), key + "x"));
  assert.ok(!JSON.stringify(nb.get(id)).includes(key), "kalit ochiq saqlanmasin");
  assert.strictEqual(links.telegram, `https://t.me/ahd_bot?start=nv_${id}`);
  assert.match(links.boshqaruv, new RegExp(`/navbat/${id}/boshqaruv#${key}$`));
  assert.throws(() => nb.create(" "), /nomi kerak/);
});

test("raqam olish: ketma-ket raqam, oldidagilar soni, takror olmaydi, chiqish", () => {
  const { nb } = make();
  const { id } = nb.create("Usta");
  assert.match(nb.take(id, 1, "Ali", "uz").text, /raqamingiz: <b>1<\/b>[\s\S]*navbatingiz keyingi/);
  assert.match(nb.take(id, 2, "Vali", "uz").text, /raqamingiz: <b>2<\/b>[\s\S]*Oldingizda: <b>1<\/b>/);
  assert.match(nb.take(id, 2, "Vali", "uz").text, /allaqachon navbatdasiz: <b>2<\/b>/);
  assert.match(nb.take(id, 3, "Иван", "ru").text, /Ваш номер: <b>3<\/b>/);
  assert.match(nb.leave(id, 2, "uz"), /Navbatdan chiqdingiz \(raqam 2\)/);
  assert.match(nb.status(id, 3, "uz"), /raqamingiz <b>3<\/b>, oldingizda 1 kishi/);
  assert.match(nb.take("yoqjoy1", 1, "A", "uz").text, /topilmadi/);
  assert.match(nb.take(id, 9, "<b>x</b>", "uz").reply_markup.inline_keyboard[0][1].callback_data, new RegExp(`^nvx:${id}$`));
});

test("Keyingisi: chaqiriladi, 2 kishi qolganga ogohlantirish bir marta, qo'lda raqam xabarsiz", async () => {
  const { nb, sent } = make();
  const { id } = nb.create("Sartaroshxona");
  for (let i = 1; i <= 5; i++) nb.take(id, 100 + i, "Mijoz" + i, "uz");
  const v = await nb.next(id);
  assert.strictEqual(v.joriy, 1);
  assert.deepStrictEqual(sent.map(s => s.c), [101, 104]);                 // 1 chaqirildi; 4-raqam oldida 2 kishi (2, 3)
  assert.match(sent[0].text, /Navbatingiz keldi[\s\S]*<b>1<\/b>/);
  assert.match(sent[1].text, /oldingizda <b>2<\/b> kishi qoldi \(raqamingiz 4\)/);
  await nb.next(id);                                                      // 2 chaqiriladi, 5-raqam ogohlantiriladi
  assert.deepStrictEqual(sent.map(s => s.c), [101, 104, 102, 105]);
  const m = nb.manual(id);
  assert.strictEqual(m.n, 6);
  await nb.next(id); await nb.next(id); await nb.next(id);                // 3, 4, 5
  const last = await nb.next(id);                                          // 6 — qo'lda, xabar yo'q
  assert.strictEqual(last.joriy, 6);
  assert.strictEqual(sent.filter(s => s.c === 104).length, 2, "4-raqamga: ogohlantirish + chaqiruv, takror yo'q");
  const empty = await nb.next(id);
  assert.strictEqual(empty.kutmoqda, 0);
});

test("yopiq navbat raqam bermaydi; ertasi kuni navbat noldan", () => {
  const { nb, tick } = make();
  const { id } = nb.create("Poliklinika");
  nb.setOpen(id, false);
  assert.match(nb.take(id, 1, "A", "uz").text, /hozir navbat olmayapti/);
  nb.setOpen(id, true);
  nb.take(id, 1, "A", "uz"); nb.take(id, 2, "B", "uz");
  tick(24 * 3600 * 1000);
  assert.strictEqual(nb.get(id).raqam, 0);
  assert.match(nb.take(id, 3, "C", "uz").text, /raqamingiz: <b>1<\/b>/);
  assert.strictEqual(nb.list()[0].jami, 3);
});

test("alohida Navbat boti: /yangi yaratadi, QR'dan raqam, boshqaruv kalit bilan, chaqiruv xabari", async () => {
  const TOKEN = "222:NAVBAT-TEST";
  const srv = await startServer({ NAVBAT_BOT_TOKEN: TOKEN, STUDIO_FAKE: "1", STUDIO_PAUSED: "0" });
  try {
    const { base } = srv;
    const secret = crypto.createHash("sha256").update(TOKEN).digest("hex").slice(0, 32);
    const hook = body => fetch(base + "/telegram/navbat", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify(body) });
    const waitMsg = async pred => { for (let i = 0; i < 40; i++) { const m = srv.telegram().filter(pred).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
    const owner = { id: Number(OWNER_ID), type: "private" };
    await hook({ update_id: 1, message: { message_id: 1, chat: owner, from: { id: Number(OWNER_ID) }, text: "/yangi Sartaroshxona Ali" } });
    const made = await waitMsg(m => m.method === "sendMessage" && /Navbat joyi yaratildi/.test(m.body.text || ""));
    assert.ok(made, "egasiga havolalar kelishi kerak");
    assert.ok(made.bot === TOKEN, "xabar Navbat botidan ketishi kerak");
    const [, id, key] = made.body.text.match(/\/navbat\/([a-z0-9]+)\/boshqaruv#([A-Za-z0-9_-]+)/);

    // Mijoz QR'dan keldi
    const cust = { id: 5501, type: "private" };
    await hook({ update_id: 2, message: { message_id: 2, chat: cust, from: { id: 5501, first_name: "Dilnoza", language_code: "uz" }, text: "/start nv_" + id } });
    const ticket = await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 5501);
    assert.match(ticket.body.text, /Sizning raqamingiz: <b>1<\/b>/);
    assert.strictEqual(ticket.body.parse_mode, "HTML");

    // Sahifalar
    const pubRes = await fetch(`${base}/api/navbat/${id}`);
    assert.strictEqual(pubRes.headers.get("access-control-allow-origin"), "*", "studiya saytlari boshqa domendan o'qiydi");
    const pub = await pubRes.json();
    assert.deepStrictEqual({ nomi: pub.nomi, kutmoqda: pub.kutmoqda, joriy: pub.joriy }, { nomi: "Sartaroshxona Ali", kutmoqda: 1, joriy: 0 });
    assert.ok(!("kutayotganlar" in pub), "ochiq API'da ismlar bo'lmasin");
    // AI studiya: sartaroshxona sayti shu joyga ulanadi; boshqaruv kaliti saytga tushmaydi
    const u = await login(base, 9450, { first_name: "Usta" });
    const studio = body => fetch(base + "/api/studio/sartarosh", { method: "POST", headers: { "Content-Type": "application/json", cookie: u }, body: JSON.stringify({ prompt: "Chilonzordagi erkaklar sartaroshxonasi", services: "Soch olish — 60 000 so'm", ...body }) }).then(async r => ({ status: r.status, body: await r.json() }));
    const site = await studio({ navbat: `${base}/navbat/${id}/boshqaruv#${key}` });
    assert.strictEqual(site.status, 200, JSON.stringify(site.body));
    assert.strictEqual(site.body.contacts.navbat.id, id);
    assert.ok(site.body.html.includes(`"${base}/api/navbat/${id}"`), "jonli raqam shu joydan o'qiladi");
    assert.match(site.body.html, /id="navbat"[\s\S]*Navbat olish/);
    assert.ok(!site.body.html.includes(key) && !JSON.stringify(site.body).includes(key), "boshqaruv kaliti saytga tushmasin");
    const bad = await studio({ navbat: "https://t.me/x?start=nv_zzzzzzzz" });
    assert.strictEqual(bad.status, 400); assert.match(bad.body.error, /Navbat havolasi topilmadi/);
    assert.strictEqual(site.body.left, 2, "topilmagan havola imkoniyatni sarflamaydi");
    assert.strictEqual((await (await fetch(base + "/api/studio", { headers: { cookie: u } })).json()).kinds.sartarosh.left, 2);

    const poster = await (await fetch(`${base}/navbat/${id}/plakat`)).text();
    assert.match(poster, /NAVBATDA TURMANG[\s\S]*<svg/);
    assert.strictEqual((await fetch(`${base}/navbat/${id}`)).status, 200);
    assert.strictEqual((await fetch(`${base}/navbat/zzzzzzzz`)).status, 404);

    // Boshqaruv: kalitsiz — 403, kalit bilan — chaqiradi
    const post = (path, k) => fetch(`${base}/api/navbat/${id}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k }) });
    assert.strictEqual((await post("keyingi", "xato")).status, 403);
    const v = await (await post("keyingi", key)).json();
    assert.strictEqual(v.joriy, 1);
    const call = await waitMsg(m => m.method === "sendMessage" && m.body.chat_id === 5501 && /Navbatingiz keldi/.test(m.body.text));
    assert.ok(call, "mijozga «Navbatingiz keldi» borishi kerak");
    assert.ok(call.bot === TOKEN);
    const adminHook = await fetch(base + "/telegram/webhook", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret }, body: "{}" });
    assert.strictEqual(adminHook.status, 401, "Navbat sekreti admin botga yaramasin");
    const h = await (await post("holat", key)).json();
    assert.deepStrictEqual(h.kutayotganlar, []);
  } finally { await srv.stop(); }
});

test("AI studiya: navbat tizimi yo'q sartaroshxonaga joy avtomatik ochiladi, kalit saytga tushmaydi", async () => {
  const TOKEN = "777:navbat-test";
  const srv = await startServer({ NAVBAT_BOT_TOKEN: TOKEN, STUDIO_FAKE: "1", STUDIO_PAUSED: "0" });
  try {
    const base = srv.base;
    const u = await login(base, 9461, { first_name: "Usta" });
    const api = (path, body, cookie = u) => fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", cookie }, body: JSON.stringify(body || {}) }).then(async r => ({ status: r.status, body: await r.json() }));
    const studio = body => api("/api/studio/sartarosh", { prompt: "Chilonzordagi erkaklar sartaroshxonasi", services: "Soch olish — 60 000 so'm", ...body });

    // Belgilanmasa — joy ochilmaydi
    const plain = await studio({});
    assert.strictEqual(plain.status, 200); assert.ok(!plain.body.navbatNew); assert.ok(!plain.body.contacts.navbat);

    const site = await studio({ navbatNew: "1" });
    assert.strictEqual(site.status, 200, JSON.stringify(site.body));
    const n = site.body.navbatNew;
    assert.ok(n && n.yangi && /^[a-z0-9]{6,12}$/.test(n.id), "yangi joy ochilishi kerak");
    const key = n.boshqaruv.split("#")[1];
    assert.ok(key && key.length >= 12, "boshqaruv havolasi faqat shu javobda");
    assert.ok(n.sinov && n.faol && /^\d{4}-\d{2}-\d{2}$/.test(n.muddat), "30 kun bepul sinov");
    assert.strictEqual(site.body.contacts.navbat.id, n.id);
    assert.match(site.body.html, /id="navbat"[\s\S]*Navbat olish/);
    assert.ok(!site.body.html.includes(key), "kalit saytga tushmasin");
    assert.ok(!JSON.stringify(site.body.contacts).includes(key));
    assert.strictEqual((await fetch(`${base}/api/navbat/${n.id}`)).status, 200);

    // Kalit ishlaydi; holatda faqat ID va muddat, kalit yo'q
    const ctl = k => fetch(`${base}/api/navbat/${n.id}/holat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k }) });
    assert.strictEqual((await ctl(key)).status, 200);
    const info = await (await fetch(base + "/api/studio", { headers: { cookie: u } })).json();
    assert.strictEqual(info.navbat.id, n.id); assert.ok(!("boshqaruv" in info.navbat)); assert.ok(!JSON.stringify(info).includes(key));

    // Qayta yasash — o'sha joy, kalit o'zgarmaydi, havola qaytarilmaydi
    const again = await studio({ navbatNew: "1" });
    assert.strictEqual(again.body.navbatNew.id, n.id); assert.strictEqual(again.body.navbatNew.yangi, false);
    assert.ok(!("boshqaruv" in again.body.navbatNew));
    assert.strictEqual((await ctl(key)).status, 200, "eski kalit ishlayveradi");

    // Havola yo'qolsa — yangisi; eskisi ishlamaydi
    const rk = await api("/api/studio/navbat-kalit");
    assert.strictEqual(rk.status, 200); const key2 = rk.body.boshqaruv.split("#")[1];
    assert.notStrictEqual(key2, key);
    assert.strictEqual((await ctl(key)).status, 403); assert.strictEqual((await ctl(key2)).status, 200);

    // Boshqa foydalanuvchi — o'z joyi yo'q, kalit ololmaydi
    const other = await login(base, 9462, { first_name: "Boshqa" });
    assert.strictEqual((await api("/api/studio/navbat-kalit", {}, other)).status, 404);
    assert.strictEqual((await fetch(base + "/api/studio/navbat-kalit", { method: "POST" })).status, 401);

    // Havola yozilgan bo'lsa — o'sha ulanadi, yangi joy ochilmaydi
    const withLink = await api("/api/studio/sartarosh", { prompt: "Yunusoboddagi sartaroshxona", navbat: n.id, navbatNew: "1" }, other);
    assert.strictEqual(withLink.status, 200); assert.ok(!withLink.body.navbatNew); assert.strictEqual(withLink.body.contacts.navbat.id, n.id);

    // Egaga xabar ketadi, unda kalit yo'q
    const owner = srv.telegram().filter(m => m.method === "sendMessage" && /AI studiyadan yangi Navbat joyi/.test(m.body.text || ""));
    assert.strictEqual(owner.length, 1, "faqat birinchi ochilishda");
    assert.ok(!owner[0].body.text.includes(key));
  } finally { await srv.stop(); }
});
