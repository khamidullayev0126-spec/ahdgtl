// AI studiya: faqat kirganlar, har turdan 3 ta bepul, rad etilgan/xato so'rov imkoniyatni sarflamaydi, HTML xavfsiz.
// Claude'ga so'rov yuborilmaydi: STUDIO_FAKE=1 — tayyor javob (studio.js → fakeClaude).
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, login } = require("./helpers");
const { buildSite } = require("../studio-template");
const { contacts, slug } = require("../studio");

let srv, base, me;
const J = { "Content-Type": "application/json" };
before(async () => { srv = await startServer({ STUDIO_FAKE: "1" }); base = srv.base; me = await login(base, 9301, { first_name: "Dilnoza" }); });
after(async () => { await srv.stop(); });
const get = (url, cookie) => fetch(base + url, { headers: cookie ? { cookie } : {} }).then(async r => ({ status: r.status, body: await r.json() }));
const post = (url, cookie, body = {}) => fetch(base + url, { method: "POST", headers: { ...J, ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }).then(async r => ({ status: r.status, body: await r.json() }));

test("kirmagan mijoz studiyadan foydalana olmaydi", async () => {
  assert.equal((await get("/api/studio")).status, 401);
  const r = await post("/api/studio/vizitka", null, { prompt: "Tort do'konim uchun sayt" });
  assert.equal(r.status, 401); assert.equal(r.body.login, true);
});

test("vizitka: HTML tayyor, matn ekranlangan, aloqa — mijoznikidan, «Domen olish» tugmasi bor; limit kamayadi", async () => {
  assert.deepEqual((await get("/api/studio", me)).body.kinds.vizitka, { used: 0, free: 3, left: 3 });
  const r = await post("/api/studio/vizitka", me, { prompt: "Samarqanddagi uy tortlari", phone: "+998 90 123 45 67", telegram: "@shirin_tort", instagram: "javascript:alert(1)" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.left, 2);
  assert.match(r.body.html, /Shirin &lt;b&gt;Tort&lt;\/b&gt;/);
  assert.doesNotMatch(r.body.html, /<script|<b>Tort/i);
  assert.match(r.body.html, /href="tel:\+998901234567"/);
  assert.match(r.body.html, /t\.me\/shirin_tort/);
  assert.doesNotMatch(r.body.html, /instagram\.com/, "noto'g'ri Instagram nomi qo'yilmaydi");
  assert.match(r.body.html, /Domen olish/);
  assert.match(r.body.filename, /^shirin-b-tort-b\.html$|^shirin-.*\.html$/);
});

test("qisqa tasvir va rad etilgan so'rov imkoniyatni sarflamaydi", async () => {
  assert.equal((await post("/api/studio/vizitka", me, { prompt: "sayt" })).status, 400);
  const r = await post("/api/studio/vizitka", me, { prompt: "Onlayn kazino uchun sayt kerak" });
  assert.equal(r.status, 422); assert.equal(r.body.refused, true);
  assert.equal((await get("/api/studio", me)).body.kinds.vizitka.left, 2);
});

test("menyu: taomlar va narxlar; 3 tadan keyin — limit (402)", async () => {
  const items = "Napoleon — 120 000 so'm\nMedovik — 110 000 so'm";
  for (let i = 0; i < 3; i++) {
    const r = await post("/api/studio/menyu", me, { prompt: "Tort do'koni menyusi", items });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.match(r.body.html, /Napoleon/); assert.match(r.body.html, /120 000 so&#39;m/);
    await new Promise(res => setTimeout(res, 10));
  }
  const r = await post("/api/studio/menyu", me, { prompt: "Tort do'koni menyusi", items });
  assert.equal(r.status, 402); assert.equal(r.body.limit, true);
  assert.equal((await get("/api/studio", me)).body.kinds.vizitka.left, 2, "turlar alohida hisoblanadi");
});

test("shablon: faqat to'g'ri data: URL media qo'yiladi", () => {
  const img = "data:image/png;base64,iVBORw0KGgo=";
  const html = buildSite("vizitka", { lang: "uz", name: "A", tagline: "B", emoji: "x", palette: "teal", style: "elegant", about: "C", services: [], highlights: [] }, {},
    { media: { images: [img, "javascript:alert(1)", img], logo: "https://evil.example/x.png", video: "data:text/html;base64,AAAA", file: "data:application/pdf;base64,JVBERi0=", fileName: "narx<x>.pdf" } });
  assert.equal((html.match(/data:image\/png/g) || []).length >= 2, true);
  assert.doesNotMatch(html, /javascript:|evil\.example|data:text\/html/);
  assert.match(html, /data:application\/pdf/);
  assert.match(html, /narx&lt;x&gt;\.pdf/);
  assert.match(html, /Playfair\+Display|Playfair%20Display/);
});

test("shablon va tozalash: skript yo'q, aloqa ma'lumoti tekshiriladi", () => {
  const html = buildSite("vizitka", { lang: "ru", name: "<script>x</script>", tagline: "\" onload=\"x", emoji: "🍰", palette: "nope", about: "", services: [] }, { address: "Toshkent, Chilonzor" });
  assert.doesNotMatch(html, /<script>x/);
  assert.match(html, /lang="ru"/);
  assert.match(html, /google\.com\/maps\/search/);
  assert.deepEqual(contacts({ phone: "abc", telegram: "https://t.me/good_name", instagram: "@my.shop" }), { phone: "", telegram: "good_name", instagram: "my.shop", address: "" });
  assert.equal(slug("Lazzat Kafe!"), "lazzat-kafe");
});

test("studio fayllari brauzerga berilmaydi", async () => {
  for (const f of ["/studio.js", "/docs/ai-studiya-reja.md"]) assert.equal((await fetch(base + f)).status, 404, f);
  assert.equal((await fetch(base + "/studio-template.js")).status, 200, "shablon brauzerda ham ishlaydi (rasmlarni joylash uchun)");
});
