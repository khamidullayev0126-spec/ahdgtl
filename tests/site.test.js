// AHdigital avtomatik testlari. Ishga tushirish:  npm test
// Har bir test saytning bitta muhim qismini tekshiradi. Biror narsa buzilsa — qaysi joy ekanini shu yerda ko'rasiz.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, telegramLogin, login, OWNER_ID, ADMIN_PASSWORD } = require("./helpers");
const fs = require("node:fs");
const path = require("node:path");

let srv, base;
const JSON_H = { "Content-Type": "application/json" };
const post = (url, body, headers = {}) => fetch(base + url, { method: "POST", headers: { ...JSON_H, ...headers }, body: JSON.stringify(body) });

before(async () => { srv = await startServer(); base = srv.base; });
after(async () => { await srv.stop(); });

// ---------- Sahifalar ----------
test("ochiq sahifalar kirmasdan ochiladi", async () => {
  for (const p of ["/", "/index.html", "/portfolio.html", "/shartlar.html", "/maxfiylik.html", "/ishlar/ahdigital.html", "/blog/", "/blog/ai-bilan-sayt.html", "/blog/landing-page.html", "/blog/menyu-sayt-qr.html", "/blog/claude-15-daqiqada-sayt.html", "/blog/firibgarlik-sms.html", "/blog/techstars-startup-week.html", "/blog/telegram-bot-ichida-kirish.html", "/akkaunt-ochirish.html", "/kabinet.html", "/admin.html"]) {
    const r = await fetch(base + p, { redirect: "manual" });
    assert.equal(r.status, 200, `${p} ochilmadi`);
  }
});

test("saytga kerakli fayllar ochiq (yashirinib qolmagan)", async () => {
  for (const p of ["/images/logo.svg", "/script.js", "/i18n.js", "/legends-app.js", "/services.js", "/style.css", "/manifest.json", "/sw.js"]) {
    assert.equal((await fetch(base + p)).status, 200, `${p} ochilmayapti`);
  }
});

test("bitta bosh sahifa: / xizmatlar va buyurtma formasini ko'rsatadi, eski welcome.html unga yo'naltiriladi", async () => {
  const html = await (await fetch(base + "/")).text();
  assert.match(html, /id="buyurtma"/);
  const old = await fetch(base + "/welcome.html", { redirect: "manual" });
  assert.equal(old.status, 301);
  assert.equal(old.headers.get("location"), "/");
});

test("Google uchun JSON-LD: narxlar services.js bilan, savollar sahifadagi FAQ bilan bir xil", async () => {
  const html = await (await fetch(base + "/")).text();
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m, "bosh sahifada JSON-LD yo'q");
  const graph = JSON.parse(m[1])["@graph"];
  const biz = graph.find(x => x["@type"] === "ProfessionalService");
  const services = require("../services.js");
  assert.deepEqual(biz.hasOfferCatalog.itemListElement.map(o => [o.itemOffered.name, o.price]), services.filter(s => !s.hidden).map(s => [s.name, s.price]));
  const faq = graph.find(x => x["@type"] === "FAQPage");
  const visible = [...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map(x => x[1].trim());
  assert.deepEqual(faq.mainEntity.map(q => q.name), visible);
  assert.ok(faq.mainEntity.every(q => q.acceptedAnswer.text.length > 20 && !/[<>]/.test(q.acceptedAnswer.text)), "javob bo'sh yoki ichida HTML qolgan");
  // keys va portfolio sahifalarida ham JSON-LD to'g'ri o'qiladi
  for (const p of ["/ishlar/ahdigital.html", "/portfolio.html"]) {
    const h = await (await fetch(base + p)).text();
    JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  }
  assert.equal((await fetch(base + "/seo.js")).status, 404, "seo.js internetdan ko'rinmasligi kerak");
  assert.equal((await fetch(base + "/play-store/README.md")).status, 404, "play-store papkasi internetdan ko'rinmasligi kerak");
  assert.equal((await fetch(base + "/kontent/1-hafta-postlar.md")).status, 404, "kontent papkasi internetdan ko'rinmasligi kerak");
});

test("ilova kirishni so'raydi", async () => {
  const r = await fetch(base + "/app.html", { redirect: "manual" });
  assert.equal(r.status, 302);
  assert.match(r.headers.get("location"), /kabinet\.html\?mode=signin/);
});

test("server fayllari va maxfiy fayllar internetdan ko'rinmaydi", async () => {
  for (const p of ["/server.js", "/auth.js", "/bot.js", "/agent.js", "/store.js", "/legends.js", "/package.json", "/.env", "/data/orders.json",
    "/payments.js", "/github-toliq/server.js", "/testlar/server.js", "/xavfsizlik/server.js", "/biror/papka/bot.js", "/tests/helpers.js", "/.github/workflows/test.yml", "/README.md"]) {
    const r = await fetch(base + p);
    assert.equal(r.status, 404, `${p} ochiq qolgan!`);
  }
});

test("xavfsizlik sarlavhalari bor", async () => {
  const r = await fetch(base + "/");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-frame-options"), "SAMEORIGIN");
});

test("tezlik: rasmlar keshlanadi, sahifalar har safar yangilanadi, WebP bor", async () => {
  assert.match((await fetch(base + "/hero.jpg")).headers.get("cache-control"), /max-age=604800/);
  assert.equal((await fetch(base + "/hero.webp")).status, 200);
  assert.equal((await fetch(base + "/index.html")).headers.get("cache-control"), "no-cache");
  assert.equal((await fetch(base + "/script.js")).headers.get("cache-control"), "no-cache");
  const html = await (await fetch(base + "/index.html")).text();
  assert.match(html, /<source srcset="hero\.webp" type="image\/webp">/);
});

test("chiroyli havola (Open Graph) belgilari va rasmi bor", async () => {
  const html = await (await fetch(base + "/")).text();
  assert.match(html, /property="og:image"/);
  assert.equal((await fetch(base + "/og.jpg")).status, 200);
});

// ---------- Xizmatlar ----------
test("xizmatlar ro'yxati: yashirilganlari chiqmaydi, narxlari musbat son", async () => {
  const list = await (await fetch(base + "/api/services")).json();
  const all = require("../services.js");
  assert.equal(list.length, all.filter(s => !s.hidden).length);
  assert.ok(!list.some(s => s.hidden), "yashirilgan xizmat API'da chiqmasin");
  // bosh sahifa va ilovadagi "N xil xizmat" soni haqiqiy ro'yxatga mos
  assert.match(await (await fetch(base + "/")).text(), new RegExp("<strong>" + list.filter(s => !s.variantOf).length + "</strong> xil xizmat"));
  for (const s of list) assert.ok(Number.isInteger(s.price) && s.price > 0, `${s.id} narxi noto'g'ri`);
});

// ---------- Kirish ----------
test("Telegram bilan kirish: to'g'ri imzo qabul qilinadi, soxtasi rad etiladi", async () => {
  const good = telegramLogin(777);
  assert.equal((await post("/api/auth/telegram", good)).status, 200);
  const fake = { ...telegramLogin(777), hash: "0".repeat(64) };
  assert.equal((await post("/api/auth/telegram", fake)).status, 401);
  const forged = { ...telegramLogin(777), id: OWNER_ID };       // imzodan keyin ID o'zgartirilgan
  assert.equal((await post("/api/auth/telegram", forged)).status, 401);
});

test("soxta cookie bilan kabinetga kirib bo'lmaydi", async () => {
  const r = await fetch(base + "/api/me", { headers: { cookie: "ahd_sess=eyJpZCI6IjExMSJ9.soxta" } });
  assert.equal(r.status, 401);
});

// ---------- Buyurtma ----------
test("kirmagan mehmon ham buyurtma beradi, lekin AI chat uchun kirish kerak", async () => {
  const r = await post("/api/orders", { name: "Ali", contact: "@ali_test", serviceId: "video" });
  assert.equal(r.status, 201);
  assert.ok((await r.json()).id);
  assert.equal((await post("/api/chat", { message: "salom" })).status, 401);
});

test("kirgan mijoz buyurtma beradi va u kabinetda ko'rinadi", async () => {
  const cookie = await login(base, 888);
  const r = await post("/api/orders", { name: "Aziz", contact: "+998901112233", serviceId: "vizitka", lang: "ru" }, { cookie });
  assert.equal(r.status, 201);
  const me = await (await fetch(base + "/api/me", { headers: { cookie } })).json();
  assert.equal(me.orders.length, 1);
  assert.equal(me.orders[0].serviceName, "Vizitka va Menyu sayt");
});

test("noto'g'ri buyurtma ma'lumotlari rad etiladi", async () => {
  const cookie = await login(base, 889);
  assert.equal((await post("/api/orders", { name: "A", contact: "@ali", serviceId: "video" }, { cookie })).status, 400);
  assert.equal((await post("/api/orders", { name: "Ali", contact: "@ali", serviceId: "yoq-xizmat" }, { cookie })).status, 400);
});

// ---------- Admin ----------
test("admin: egasi Telegram bilan kiradi, oddiy mijoz kira olmaydi", async () => {
  const owner = await login(base, OWNER_ID);
  const customer = await login(base, 999);
  assert.equal((await fetch(base + "/api/orders", { headers: { cookie: owner } })).status, 200);
  assert.equal((await fetch(base + "/api/orders", { headers: { cookie: customer } })).status, 401);
  assert.equal((await fetch(base + "/api/orders")).status, 401);
});

test("admin: to'g'ri parol ishlaydi, admin123 ishlamaydi", async () => {
  assert.equal((await fetch(base + "/api/orders", { headers: { "x-admin-password": ADMIN_PASSWORD } })).status, 200);
  assert.equal((await fetch(base + "/api/orders", { headers: { "x-admin-password": "admin123" } })).status, 401);
});

test("holat o'zgarsa, mijozga uning tilida Telegram xabari boradi", async () => {
  const cookie = await login(base, 555);
  const { id } = await (await post("/api/orders", { name: "Olga", contact: "@olga", serviceId: "video", lang: "ru" }, { cookie })).json();
  const owner = await login(base, OWNER_ID);
  const r = await fetch(base + "/api/orders/" + id, { method: "PATCH", headers: { ...JSON_H, cookie: owner }, body: JSON.stringify({ status: "bajarildi" }) });
  const data = await r.json();
  assert.equal(data.notified.ok, true);
  const msg = srv.telegram().find(x => x.method === "sendMessage" && String(x.body.chat_id) === "555");
  assert.ok(msg, "mijozga xabar yuborilmadi");
  assert.match(msg.body.text, /готов/);
});

test("to'lov kalitlari bo'lmasa — onlayn to'lov o'chiq, sayt avvalgidek ishlaydi", async () => {
  // (yangi buyurtma bermaymiz — bitta IP'dan daqiqasiga 5 tadan ortiq buyurtma bloklanadi; avvalgi testdagi buyurtmadan foydalanamiz)
  const cookie = await login(base, 888);
  const me = await (await fetch(base + "/api/me", { headers: { cookie } })).json();
  const code = me.orders[0].code;
  assert.equal(me.orders[0].due, null, "kalitsiz to'lov qismi ko'rsatilmasligi kerak");
  const info = await (await fetch(base + "/api/pay/" + code)).json();
  assert.deepEqual(info.methods, { payme: false, click: false });
  assert.equal((await fetch(`${base}/api/pay/${code}/1/payme`, { redirect: "manual" })).status, 400);
  assert.equal((await fetch(base + "/tolov.html")).status, 200);
});

test("egasi botga /zaxira yozsa — zaxira fayli keladi", async () => {
  const crypto = require("crypto");
  const secret = crypto.createHash("sha256").update("123456:TEST-TOKEN").digest("hex").slice(0, 32);
  const r = await fetch(base + "/telegram/webhook", { method: "POST", headers: { ...JSON_H, "X-Telegram-Bot-Api-Secret-Token": secret },
    body: JSON.stringify({ update_id: 1, message: { message_id: 1, chat: { id: Number(OWNER_ID), type: "private" }, from: { id: Number(OWNER_ID) }, text: "/zaxira" } }) });
  assert.equal(r.status, 200);
  let doc;
  for (let i = 0; i < 30 && !doc; i++) { await new Promise(r => setTimeout(r, 100)); doc = srv.telegram().find(x => x.method === "sendDocument"); }
  assert.ok(doc, "zaxira fayli yuborilmadi");
  assert.equal(doc.body.chat_id, OWNER_ID);
  assert.match(doc.body.caption, /Zaxira/);
});

test("bot: mijoz tili — Telegram tilidan, /til bilan almashtiriladi", async () => {
  const crypto = require("crypto");
  const secret = crypto.createHash("sha256").update("123456:TEST-TOKEN").digest("hex").slice(0, 32);
  const hook = body => fetch(base + "/telegram/webhook", { method: "POST", headers: { ...JSON_H, "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify(body) });
  const waitMsg = async pred => { for (let i = 0; i < 30; i++) { const m = srv.telegram().filter(pred).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
  const chat = { id: 7701, type: "private" };
  // Ruscha Telegram — ruscha javob
  await hook({ update_id: 11, message: { message_id: 1, chat, from: { id: 7701, language_code: "ru" }, text: "/start" } });
  const ru = await waitMsg(x => x.method === "sendMessage" && x.body.chat_id === 7701 && /Здравствуйте/.test(x.body.text));
  assert.ok(ru, "ruscha salom kelmadi");
  assert.ok(ru.body.reply_markup.inline_keyboard.flat().some(b => b.callback_data === "til:en"), "til tugmalari yo'q");
  // Inglizchani tanlaydi — keyingi javoblar inglizcha
  await hook({ update_id: 12, callback_query: { id: "q1", from: { id: 7701 }, message: { message_id: 2, chat }, data: "til:en" } });
  assert.ok(await waitMsg(x => x.method === "sendMessage" && x.body.chat_id === 7701 && /^Hi!/.test(x.body.text)), "inglizcha javob kelmadi");
  await hook({ update_id: 13, message: { message_id: 3, chat, from: { id: 7701, language_code: "ru" }, text: "/start" } });
  const again = await waitMsg(x => x.method === "sendMessage" && x.body.chat_id === 7701);
  assert.match(again.body.text, /^Hi!/, "tanlangan til saqlanmadi");
});

test("bot: egasi ham /start, /til va /ilova ni sinay oladi; Menu — buyruqlar ro'yxati", async () => {
  const crypto = require("crypto");
  const secret = crypto.createHash("sha256").update("123456:TEST-TOKEN").digest("hex").slice(0, 32);
  const hook = body => fetch(base + "/telegram/webhook", { method: "POST", headers: { ...JSON_H, "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify(body) });
  const own = Number(OWNER_ID), chat = { id: own, type: "private" };
  const before = srv.telegram().length;
  const waitNew = async pred => { for (let i = 0; i < 30; i++) { const m = srv.telegram().slice(before).filter(pred).pop(); if (m) return m; await new Promise(r => setTimeout(r, 100)); } };
  await hook({ update_id: 21, message: { message_id: 1, chat, from: { id: own }, text: "/til" } });
  const ask = await waitNew(x => x.method === "sendMessage" && String(x.body.chat_id) === OWNER_ID && x.body.reply_markup);
  assert.ok(ask && ask.body.reply_markup.inline_keyboard.flat().some(b => b.callback_data === "til:ru"), "egasiga til tugmalari chiqmadi");
  await hook({ update_id: 22, callback_query: { id: "q2", from: { id: own }, message: { message_id: 2, chat }, data: "til:ru" } });
  assert.ok(await waitNew(x => x.method === "sendMessage" && String(x.body.chat_id) === OWNER_ID && /Здравствуйте/.test(x.body.text)), "egasi uchun ruscha ishlamadi");
  const menu = srv.telegram().filter(x => x.method === "setChatMenuButton");
  assert.ok(menu.length && menu.every(x => x.body.menu_button.type === "commands"), "Menu tugmasi buyruqlar bo'lishi kerak");
  const cmds = srv.telegram().filter(x => x.method === "setMyCommands" && !x.body.scope);
  assert.ok(cmds.some(x => x.body.commands.some(c => c.command === "til")), "/til buyruqlar ro'yxatida yo'q");
});

test("bot ichidagi ilova: Telegram Mini App ma'lumoti bilan kirish", async () => {
  const crypto = require("crypto");
  const make = (user, token = "123456:TEST-TOKEN", date = Math.floor(Date.now() / 1000)) => {
    const p = new URLSearchParams({ auth_date: String(date), query_id: "AAE1", user: JSON.stringify(user) });
    const check = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
    const key = crypto.createHmac("sha256", "WebAppData").update(token).digest();
    p.set("hash", crypto.createHmac("sha256", key).update(check).digest("hex"));
    return p.toString();
  };
  const post = initData => fetch(base + "/api/auth/telegram-webapp", { method: "POST", headers: JSON_H, body: JSON.stringify({ initData }) });
  const ok = await post(make({ id: 5550001, first_name: "Mini", username: "mini_app" }));
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get("set-cookie").split(";")[0];
  const me = await (await fetch(base + "/api/me", { headers: { cookie } })).json();
  assert.equal(me.user.name, "Mini");
  assert.equal((await post(make({ id: 5550002, first_name: "Soxta" }, "999:BOSHQA-TOKEN"))).status, 401, "boshqa token bilan imzolangan qabul qilinmasin");
  const forged = make({ id: 5550003, first_name: "A" }).replace("5550003", "5550004");
  assert.equal((await post(forged)).status, 401, "o'zgartirilgan ma'lumot qabul qilinmasin");
  const old = make({ id: 5550005, first_name: "Eski" }, undefined, Math.floor(Date.now() / 1000) - 25 * 3600);
  assert.equal((await post(old)).status, 401, "24 soatdan eski imzo qabul qilinmasin");
  const page = await fetch(base + "/app.html", { headers: { cookie } });
  assert.match(page.headers.get("content-security-policy") || "", /frame-ancestors 'self' https:\/\/web\.telegram\.org/);
});

// Bu test oxirida turadi: IP'ni 15 daqiqaga bloklaydi
// (oldingi testdagi "admin123" urinishi ham hisoblanadi — shuning uchun "ko'pi bilan 5 ta" deb tekshiramiz)
test("admin: 5 marta noto'g'ri paroldan keyin bloklanadi (to'g'ri parol bilan ham)", async () => {
  let wrong = 0, status;
  while ((status = (await fetch(base + "/api/orders", { headers: { "x-admin-password": "xato-" + wrong } })).status) === 401) wrong++;
  assert.equal(status, 429);
  assert.ok(wrong >= 4 && wrong <= 5, `blok ${wrong} ta xatodan keyin ishladi`);
  assert.equal((await fetch(base + "/api/orders", { headers: { "x-admin-password": ADMIN_PASSWORD } })).status, 429);
  const owner = await login(base, OWNER_ID);               // egasi Telegram orqali baribir kira oladi
  assert.equal((await fetch(base + "/api/orders", { headers: { cookie: owner } })).status, 200);
});

// ---------- Qisqa manzillar (subdomenlar) ----------
test("app.ah-digital.uz va admin.ah-digital.uz o'z manzilida ochiladi, kirish asosiy saytda", async () => {
  const http = require("node:http");
  const get = (host, p, cookie) => new Promise((ok, no) => {
    const u = new URL(base);
    http.get({ hostname: u.hostname, port: u.port, path: p, headers: { Host: host, ...(cookie ? { cookie } : {}) } }, r => {
      let body = ""; r.setEncoding("utf8"); r.on("data", d => (body += d)); r.on("end", () => ok({ status: r.statusCode, headers: r.headers, body }));
    }).on("error", no);
  });
  const same = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
  // Admin panel: manzil o'zgarmaydi, admin.html ning o'zi keladi
  let r = await get("admin.ah-digital.uz", "/");
  assert.equal(r.status, 200);
  assert.equal(r.body, same("admin.html"));
  // Ilova: kirmagan bo'lsa — kirish asosiy saytda, keyin app.ah-digital.uz ga qaytadi
  r = await get("app.ah-digital.uz", "/");
  assert.equal(r.status, 302);
  assert.equal(r.headers.location, "/kabinet.html?mode=signin&next=%2F");
  r = await get("app.ah-digital.uz", r.headers.location);
  assert.equal(r.headers.location, "https://www.ah-digital.uz/kabinet.html?mode=signin&next=https%3A%2F%2Fapp.ah-digital.uz%2F");
  // Kirgan bo'lsa — app.html shu yerning o'zida ochiladi
  const cookie = await login(base, 777001);
  r = await get("APP.ah-digital.uz", "/?tgWebAppStartParam=x", cookie);
  assert.equal(r.status, 200);
  assert.equal(r.body, same("app.html"));
  // Portfolio: portfolio.ah-digital.uz da kirishsiz ochiladi
  r = await get("portfolio.ah-digital.uz", "/");
  assert.equal(r.status, 200);
  assert.equal(r.body, same("portfolio.html"));
  assert.equal((await get("portfolio.ah-digital.uz", "/portfolio.css")).status, 200);
  for (const [host, p, want] of [   // eski portfolio manzillari yangisiga o'tadi
    ["www.ah-digital.uz", "/portfolio.html", "https://portfolio.ah-digital.uz/"],
    ["ah-digital.uz", "/portfolio?lang=ru", "https://portfolio.ah-digital.uz/?lang=ru"],
    ["app.ah-digital.uz", "/portfolio.html", "https://portfolio.ah-digital.uz/"],
    ["portfolio.ah-digital.uz", "/portfolio.html", "/"]
  ]) {
    r = await get(host, p);
    assert.equal(r.status, 301, `${host}${p}`);
    assert.equal(r.headers.location, want);
  }
  r = await get("portfolio.ah-digital.uz", "/index.html");   // portfoliodagi «Bosh sahifa» havolasi
  assert.equal(r.headers.location, "https://www.ah-digital.uz/index.html");
  // Rasm, skript va API subdomenda ishlaydi; boshqa sahifalar asosiy saytga o'tadi
  assert.equal((await get("app.ah-digital.uz", "/images/logo.svg")).status, 200);
  assert.equal((await get("app.ah-digital.uz", "/api/services")).status, 200);
  const cases = [
    ["app.ah-digital.uz", "/app.html?a=1", "/?a=1"],
    ["admin.ah-digital.uz", "/admin.html", "/"],
    ["app.ah-digital.uz", "/shartlar.html", "https://www.ah-digital.uz/shartlar.html"]
  ];
  for (const [host, p, want] of cases) {
    r = await get(host, p);
    assert.equal(r.status, 301, `${host}${p} yo'naltirilmadi`);
    assert.equal(r.headers.location, want);
  }
  // Cookie butun ah-digital.uz uchun: www da kirgan foydalanuvchi subdomenda ham kirgan bo'ladi
  r = await get("www.ah-digital.uz", "/api/me", cookie);
  assert.equal(r.status, 200);
  const set = [].concat(r.headers["set-cookie"] || []);
  assert.ok(set.some(c => /Domain=ah-digital\.uz/.test(c)), "cookie butun domen uchun emas");
  assert.ok(set.some(c => /Max-Age=0/.test(c) && !/Domain=/.test(c)), "eski cookie o'chirilmadi");
  assert.equal((await get("www.ah-digital.uz", "/")).status, 200);   // asosiy sayt o'zgarmaydi
});

