// AI studiya: faqat kirganlar, har turdan 3 ta bepul, rad etilgan/xato so'rov imkoniyatni sarflamaydi, HTML xavfsiz.
// Claude'ga so'rov yuborilmaydi: STUDIO_FAKE=1 — tayyor javob (studio.js → fakeClaude).
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, login, OWNER_ID } = require("./helpers");
const { buildSite } = require("../studio-template");
const { contacts, slug, navbatId, navbatFor } = require("../studio");

let srv, base, me;
const J = { "Content-Type": "application/json" };
before(async () => { srv = await startServer({ STUDIO_FAKE: "1", STUDIO_PAUSED: "0" }); base = srv.base; me = await login(base, 9301, { first_name: "Dilnoza" }); });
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
  for (const f of ["/studio-video.js", "/vendor/mp4-muxer.js"]) assert.equal((await fetch(base + f)).status, 200, f);
});

// ---------- 3-bosqich: post, slayd, kreditlar, Pro/Max ----------
const order = (cookie, body) => post("/api/orders", cookie, { name: "Test", contact: "@test_user", lang: "uz", ...body });
const many = async (cookie, kind, n) => { let r; for (let i = 0; i < n; i++) { r = await post("/api/studio/" + kind, cookie, { prompt: "Samarqanddagi uy tortlari haqida" }); await new Promise(res => setTimeout(res, 5)); } return r; };

test("Instagram post va slaydlar olib tashlangan: API 404, ro'yxatda yo'q, paketlar joyida", async () => {
  const u = await login(base, 9302, { first_name: "Kamola" });
  for (const k of ["post", "slayd"]) assert.equal((await post("/api/studio/" + k, u, { prompt: "Yangi shokoladli tort chiqdi" })).status, 404);
  const st = (await get("/api/studio", u)).body;
  assert.deepEqual(Object.keys(st.kinds).sort(), ["dokon", "markaz", "menyu", "sartarosh", "video", "vizitka"]);
  assert.equal(st.kinds.dokon.left, 3);
  assert.equal(st.kinds.vizitka.left, 3); assert.equal(st.credits, 0); assert.equal(st.plan, null);
  assert.deepEqual(st.packs.map(x => [x.id, x.credits, x.price]), [["kredit-10", 10, 20000], ["kredit-30", 30, 50000], ["kredit-100", 100, 180000]]);
  const svc = await (await fetch(base + "/api/services")).json();
  assert.ok(!(Array.isArray(svc) ? svc : svc.services || []).some(x => x.id === "slayd"), "«Slayd va Postlar» xizmati saytda yo'q");
  assert.ok((Array.isArray(svc) ? svc : svc.services || []).some(x => x.id === "talaba-slayd"), "Talaba slaydi qoladi");
  assert.equal((await post("/api/orders", u, { name: "Test", contact: "@test_user", serviceId: "slayd" })).status, 400);
});

test("kreditlar: faqat kirgan oladi, to'langach qo'shiladi (bir marta), bepul tugagach ishlatiladi", async () => {
  assert.equal((await order(null, { serviceId: "kredit-10" })).status, 401);
  const u = await login(base, 9303, { first_name: "Bobur" });
  assert.equal((await many(u, "vizitka", 4)).status, 402, "3 ta bepuldan keyin — kredit kerak");
  const o = await order(u, { serviceId: "kredit-10" });
  assert.equal(o.status, 201, JSON.stringify(o.body));
  assert.equal((await get("/api/studio", u)).body.credits, 0, "to'lanmaguncha kredit yo'q");
  const admin = await login(base, OWNER_ID);
  assert.equal((await post(`/api/orders/${o.body.id}/paid`, admin, { part: 1, method: "naqd" })).status, 200);
  assert.equal((await get("/api/studio", u)).body.credits, 10);
  assert.equal((await post(`/api/orders/${o.body.id}/paid`, admin, { part: 1, method: "naqd" })).status, 409);
  const list = (await get("/api/orders", admin)).body;
  assert.equal((Array.isArray(list) ? list : list.orders).find(x => x.id === o.body.id).status, "bajarildi", "kredit berilgach buyurtma yopiladi");
  const r = await post("/api/studio/vizitka", u, { prompt: "Samarqanddagi uy tortlari" });
  assert.equal(r.status, 200); assert.equal(r.body.source, "credit"); assert.equal(r.body.credits, 9);
  await new Promise(res => setTimeout(res, 20));
  const v = await post("/api/studio/video", u, { prompt: "Samarqanddagi uy tortlari", voice: false });
  assert.equal(v.body.source, "free", "boshqa turda bepul imkoniyat avval ishlatiladi"); assert.equal(v.body.credits, 9);
});

test("Pro obunachisi: bepul tugagach obuna hisobidan (oyiga 50 ta), kredit sarflanmaydi", async () => {
  const u = await login(base, 9304, { first_name: "Sardor" });
  const o = await order(u, { serviceId: "pro" });
  const admin = await login(base, OWNER_ID);
  assert.equal((await post(`/api/orders/${o.body.id}/paid`, admin, { part: 1, method: "naqd" })).status, 200);
  const st = (await get("/api/studio", u)).body;
  assert.deepEqual(st.plan, { kind: "pro", used: 0, limit: 50 });
  const r = await many(u, "vizitka", 4);
  assert.equal(r.status, 200); assert.equal(r.body.source, "plan"); assert.deepEqual(r.body.plan, { kind: "pro", used: 1, limit: 50 });
});

test("kredit qo'shish idempotent", () => {
  const { createStudio } = require("../studio");
  const mem = {}; const store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  const s = createStudio({ store, claude: {} });
  assert.equal(s.addCredits("7", 30, "o1"), true); assert.equal(s.addCredits("7", 30, "o1"), false); assert.equal(s.addCredits("7", 0, "o2"), false);
  assert.equal(s.status("7").credits, 30);
});

// ---------- 4-bosqich: video; kreditlarni bekor qilish ----------
test("video: ssenariy qaytadi (sahnalar, CTA, heshteglar), fayl .mp4, limit alohida", async () => {
  const u = await login(base, 9305, { first_name: "Zarina" });
  const r = await post("/api/studio/video", u, { prompt: "Tort do'konimiz uchun Reels", phone: "+998 90 111 22 33" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.data.scenes.length, 3); assert.equal(r.body.data.cta, "Hozir yozing");
  assert.deepEqual(r.body.data.hashtags, ["tort"]); assert.match(r.body.filename, /\.mp4$/); assert.equal(r.body.html, undefined);
  assert.equal(r.body.contacts.phone, "+998 90 111 22 33");
  const st = (await get("/api/studio", u)).body;
  assert.equal(st.kinds.video.left, 2); assert.equal(st.kinds.vizitka.left, 3);
});

test("kreditlarni bekor qilish: faqat kirgan, kreditlar o'chadi, egasiga xabar boradi", async () => {
  assert.equal((await post("/api/studio/cancel-credits", null)).status, 401);
  const u = await login(base, 9306, { first_name: "Olim" });
  assert.equal((await post("/api/studio/cancel-credits", u)).status, 400, "kredit yo'q bo'lsa — xato");
  const o = await order(u, { serviceId: "kredit-10" });
  const admin = await login(base, OWNER_ID);
  await post(`/api/orders/${o.body.id}/paid`, admin, { part: 1, method: "naqd" });
  assert.equal((await get("/api/studio", u)).body.credits, 10);
  const r = await post("/api/studio/cancel-credits", u);
  assert.equal(r.status, 200); assert.equal(r.body.cancelled, 10);
  assert.equal((await get("/api/studio", u)).body.credits, 0);
});

test("createStudio: bekor qilish egasiga xabar yuboradi", async () => {
  const { createStudio } = require("../studio");
  const mem = {}, sent = []; const store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  const s = createStudio({ store, claude: {}, notifyOwner: t => sent.push(t) });
  s.addCredits("5", 30, "ord-1");
  const routes = {}; s.install({ get() {}, post: (p, h) => { routes[p] = h; } });
  let out; await routes["/api/studio/cancel-credits"]({ user: { id: "5", name: "Ali", username: "ali_k" } }, { status() { return this; }, json(b) { out = b; } });
  assert.equal(out.cancelled, 30); assert.equal(s.status("5").credits, 0);
  assert.match(sent[0], /Kredit bekor qilish/); assert.match(sent[0], /30 ta/); assert.match(sent[0], /ord-1/);
});

test("video diktor ovozi: ovoz va gap vaqtlari qaytadi; voice=false bo'lsa — ovozsiz", async () => {
  const u = await login(base, 9307, { first_name: "Aziz" });
  const r = await post("/api/studio/video", u, { prompt: "Tort do'konimiz uchun Reels" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.voice.mime, "audio/wav"); assert.ok(r.body.voice.audio.length > 100);
  assert.equal(r.body.voice.marks.length, r.body.data.scenes.length + 2, "har sahna + kirish + yakun");
  assert.equal(r.body.voice.lines[0], "Shirin Tort sizni kutmoqda.");
  assert.ok(r.body.voice.words.length > 5 && r.body.voice.words.every(w => typeof w.t === "number" && w.w), "so'z vaqtlari — subtitr uchun");
  assert.equal(r.body.data.scenes[1].say, "Ismingiz yozilgan tortni bir kun oldin buyurtma qiling.");
  await new Promise(res => setTimeout(res, 20));
  const q = await post("/api/studio/video", u, { prompt: "Tort do'konimiz uchun Reels", voice: false });
  assert.equal(q.status, 200); assert.equal(q.body.voice, undefined);
});

test("diktor ovozi: oylik chegara oshsa yoki xizmat ishlamasa — video ovozsiz, imkoniyat baribir beriladi", async () => {
  const { createStudio } = require("../studio");
  const mem = {}; const store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  const prev = process.env.STUDIO_TTS_CHARS; process.env.STUDIO_TTS_CHARS = "40";
  try {
    const calls = [];
    const s = createStudio({ store, claude: {}, tts: async l => { calls.push(l); return { audio: "AAAA", mime: "audio/mpeg", marks: null }; } });
    const d = { name: "A", introSay: "Salom", scenes: [{ title: "Bir", say: "Birinchi gap" }], outroSay: "Yozing" };
    const v1 = await s.voiceFor(d);
    assert.equal(v1.audio, "AAAA"); assert.deepEqual(v1.lines, ["Salom.", "Birinchi gap.", "Yozing."]);
    const v2 = await s.voiceFor(d);
    assert.match(v2.error, /chegara/); assert.equal(calls.length, 1, "chegaradan keyin ElevenLabs chaqirilmaydi");
    const s2 = createStudio({ store: { get: (k, dd) => dd, set() {} }, claude: {}, tts: async () => { throw new Error("401"); } });
    assert.match((await s2.voiceFor(d)).error, /ishlamayapti/);
  } finally { if (prev === undefined) delete process.env.STUDIO_TTS_CHARS; else process.env.STUDIO_TTS_CHARS = prev; }
  const { voiceTiming, videoPlan } = require("../studio-video");
  const tm = voiceTiming([0, 1, 1.5, 6], 8);
  assert.equal(tm.starts[0], 0); assert.ok(tm.starts[2] - tm.starts[1] >= 1.8, "sahna kamida 1.8 s"); assert.ok(tm.total >= 8.5);
  const plan = videoPlan({ scenes: [{}, {}] }, tm);
  assert.equal(plan.segs.length, 4); assert.equal(plan.total, tm.total); assert.equal(plan.segs[3].start, tm.starts[3]);
});

test("emoji: bitta grafema, birikmalar buzilmaydi, oddiy belgi rangli emojiga aylanadi", () => {
  const { emo } = require("../studio");
  assert.equal(emo("🛡", "✨"), "🛡️");
  assert.equal(emo("👩‍🍳 oshpaz", "✨"), "👩‍🍳");
  assert.equal(emo("", "✨"), "✨️");
});

test("AI studiya vaqtincha yopiq (standart holat): yaratish va kredit sotish to'xtatilgan", async () => {
  const s2 = await startServer({ STUDIO_FAKE: "1" });
  try {
    const c = await login(s2.base, 9399, { first_name: "Yopiq" });
    const H = { "Content-Type": "application/json", cookie: c };
    const info = await (await fetch(s2.base + "/api/studio", { headers: { cookie: c } })).json();
    assert.equal(info.paused, true);
    assert.equal(info.enabled, false);
    const r = await fetch(s2.base + "/api/studio/vizitka", { method: "POST", headers: H, body: JSON.stringify({ prompt: "Samarqanddagi uy tortlari" }) });
    assert.equal(r.status, 503);
    assert.equal((await r.json()).paused, true);
    const o = await fetch(s2.base + "/api/orders", { method: "POST", headers: H, body: JSON.stringify({ name: "Yopiq", contact: "@yopiq_test", serviceId: "kredit-10", message: "" }) });
    assert.equal(o.status, 503, "yopiq studiyaga kredit sotilmasin");
  } finally { await s2.stop(); }
});

// ---------- O'quv markazi sayti ----------
const { clean } = require("../studio");
const { LAYOUTS } = require("../studio-template");
const center = (over = {}) => ({ lang: "uz", name: "Bilim", tagline: "Bilim maskani", emoji: "📚", palette: "navy", style: "bold", about: "", schedule: "",
  courses: [{ icon: "📘", title: 'Ingliz tili "Start" <1>', age: "", duration: "", price: "", text: "", points: [] }], teachers: [], highlights: [], steps: [], faq: [], ...over });

test("markaz: anketadan sayt — narx faqat mijoz yozgani, ustoz, «Yozilish» Telegram xabari bilan; limit alohida", async () => {
  const u = await login(base, 9310, { first_name: "Nodira" });
  assert.deepEqual((await get("/api/studio", u)).body.kinds.markaz, { used: 0, free: 3, left: 3 });
  const r = await post("/api/studio/markaz", u, { prompt: "Yunusoboddagi o'quv markazi, maktab o'quvchilari uchun", name: "Bilim Plus",
    courses: "Ingliz tili Start — 7–12 yosh — 350 000 so'm/oy — 3 oy\nMatematika — 5–9-sinf", teachers: "Dilnoza — ingliz tili", schedule: "Du–Ju 14:00–19:00", telegram: "@bilim_plus", phone: "+998 90 123 45 67" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.left, 2);
  assert.match(r.body.filename, /\.html$/);
  const [eng, math] = r.body.data.courses;
  assert.equal(eng.price, "350 000 so'm"); assert.equal(eng.age, "7–12 yosh"); assert.equal(eng.duration, "3 oy");
  assert.equal(math.price, "", "mijoz yozmagan narx (AI o'ylab topgan) olib tashlanadi");
  assert.equal(r.body.data.teachers[0].name, "Dilnoza");
  const html = r.body.html;
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /Bilim &lt;Plus&gt;/);
  assert.match(html, /https:\/\/t\.me\/bilim_plus\?text=/);
  assert.match(html, /%C2%ABIngliz%20tili%20%5C%22Start%5C%22|%C2%ABIngliz%20tili%20%22Start%22/);
  assert.match(html, /Ustozlar/); assert.match(html, /Dars vaqti/);
  assert.equal((await get("/api/studio", u)).body.kinds.vizitka.left, 3, "boshqa tur limiti o'zgarmaydi");
});

test("markaz: clean — kurssiz javob rad etiladi, ro'yxatlar chegaralanadi, raqamli qiymat manbadan tekshiriladi", () => {
  assert.equal(clean("markaz", center({ courses: [] }), ""), null);
  const many = Array.from({ length: 20 }, (_, i) => ({ icon: "📘", title: "Kurs " + i, age: "", duration: "", price: "", text: "", points: [] }));
  const d = clean("markaz", center({ courses: many, teachers: Array.from({ length: 20 }, (_, i) => ({ name: "U" + i, subject: "", note: "" })) }), "");
  assert.equal(d.courses.length, 12); assert.equal(d.teachers.length, 12);
  const src = "IELTS — 15 yoshdan — 1 200 000 so'm";
  const x = clean("markaz", center({ courses: [{ icon: "🎓", title: "IELTS", age: "15+ yosh", duration: "4 oy", price: "1 200 000 so'm", text: "", points: [] }] }), src).courses[0];
  assert.equal(x.price, "1 200 000 so'm"); assert.equal(x.age, "15+ yosh"); assert.equal(x.duration, "", "manbada «4» yo'q");
});

test("markaz shablon: 3 maket, Telegram ham telefon ham bo'lmasa «Yozilish» tugmasi yo'q, ustozsiz bo'lim chiqmaydi, tirnoq buzmaydi", () => {
  assert.deepEqual(Object.keys(LAYOUTS), ["yorqin", "jiddiy", "zamonaviy"]);
  const bodies = Object.keys(LAYOUTS).map(l => buildSite("markaz", center(), { telegram: "bilim" }, { layout: l }));
  bodies.forEach((h, i) => assert.match(h, new RegExp(`class="ly-${Object.keys(LAYOUTS)[i]}"`)));
  assert.notEqual(bodies[0], bodies[1]);
  assert.match(buildSite("markaz", center(), {}, { layout: "nope" }), /class="ly-yorqin"/);
  const none = buildSite("markaz", center(), {});
  assert.doesNotMatch(none, /t\.me\/[a-z]|href="tel:/);
  assert.doesNotMatch(none, />Yozilish</);
  assert.doesNotMatch(none, /Ustozlar/);
  const tg = buildSite("markaz", center(), { telegram: "bilim" });
  assert.doesNotMatch(tg, /<1>|"Start"[^%]/, "kurs nomi HTML'da ekranlangan");
  assert.match(tg, /&quot;Start&quot; &lt;1&gt;/);
  const phone = buildSite("markaz", center(), { phone: "+998 90 111 22 33" });
  assert.match(phone, /href="tel:\+998901112233"/);
  const ru = buildSite("markaz", center({ lang: "ru" }), { telegram: "bilim" });
  assert.match(ru, /Записаться/); assert.match(ru, /lang="ru"/);
});

// ---------- Kafe / menyu sayti ----------
const cafe = (over = {}) => ({ lang: "uz", name: "Lazzat", tagline: "Milliy taomlar", emoji: "🍲", palette: "terracotta", style: "bold", about: "", hours: "", delivery: "",
  categories: [{ icon: "🍲", title: "Milliy taomlar", items: [{ name: 'Osh "Choyxona" <1>', desc: "", price: "" }] }], highlights: [], steps: [], faq: [], ...over });

test("menyu (kafe): narx faqat ro'yxatdan, «Buyurtma» taom nomi bilan, ish vaqti va yetkazib berish, 3 maket", async () => {
  const u = await login(base, 9330, { first_name: "Lola" });
  const r = await post("/api/studio/menyu", u, { prompt: "Shirinliklar do'koni, uy tortlari", name: "Shirin", items: "Napoleon — 120 000 so'm\nMedovik",
    hours: "har kuni 9 dan 22 gacha", delivery: "Toshkent bo'ylab", telegram: "@shirin_tort" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const [nap, med] = r.body.data.categories[0].items;
  assert.equal(nap.price, "120 000 so'm");
  assert.equal(med.price, "", "mijoz yozmagan narx (AI o'ylab topgan) olib tashlanadi");
  assert.equal(r.body.data.hours, "Har kuni 09:00–22:00"); assert.equal(r.body.data.delivery, "Toshkent bo'ylab yetkazib beramiz");
  const html = r.body.html;
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /id="menyu"/); assert.match(html, /Menyu va narxlar/);
  assert.match(html, /https:\/\/t\.me\/shirin_tort\?text=Assalomu%20alaykum!%20%C2%ABNapoleon%C2%BB%20buyurtma%20qilmoqchiman/);
  assert.match(html, /Ish vaqti/); assert.match(html, /Yetkazib berish/);
  assert.doesNotMatch(html, /Ustozlar|Kurslar|Dars vaqti/);
});

test("menyu shablon: tirnoq buzmaydi, aloqa bo'lmasa «Buyurtma» yo'q, bo'limlar menyusi, rus tili", () => {
  assert.equal(clean("menyu", cafe({ categories: [] }), ""), null);
  const bodies = Object.keys(LAYOUTS).map(l => buildSite("menyu", cafe(), { telegram: "lazzat" }, { layout: l }));
  bodies.forEach((h, i) => assert.match(h, new RegExp(`class="ly-${Object.keys(LAYOUTS)[i]}"`)));
  assert.match(bodies[0], /&quot;Choyxona&quot; &lt;1&gt;/);
  assert.doesNotMatch(bodies[0], /class="tabs"/, "bitta bo'limda tablar kerak emas");
  const two = buildSite("menyu", cafe({ categories: [cafe().categories[0], { icon: "☕", title: "Ichimliklar", items: [{ name: "Choy", desc: "", price: "5 000 so'm" }] }] }), {});
  assert.match(two, /class="tabs"/); assert.match(two, /href="#cat-1"/);
  assert.doesNotMatch(two, /class="d-buy"/); assert.doesNotMatch(two, /t\.me\/[a-z]|href="tel:/);
  const ru = buildSite("menyu", cafe({ lang: "ru", delivery: "По городу" }), { telegram: "lazzat" });
  assert.match(ru, /lang="ru"/); assert.match(ru, /Заказать/); assert.match(ru, /Доставка/);
});

// ---------- Do'kon sayti ----------
test("do'kon: narx faqat mijoz yozgani, «Buyurtma» mahsulot nomi bilan, yetkazib berish va to'lov, 3 maket; limit alohida", async () => {
  const u = await login(base, 9340, { first_name: "Nigora" });
  const r = await post("/api/studio/dokon", u, { prompt: "Chilonzordagi ayollar kiyimi do'koni", name: "Gul Butik", items: "Yozgi ko'ylak — 250 000 so'm\nKechki ko'ylak\nSumka",
    hours: "har kuni 10 dan 20 gacha", delivery: "Toshkent bo'ylab", payment: "naqd, Click, Payme", telegram: "@gul_butik" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const [yozgi, kechki] = r.body.data.categories[0].items;
  assert.equal(yozgi.price, "250 000 so'm");
  assert.equal(kechki.price, "", "mijoz yozmagan narx (AI o'ylab topgan) olib tashlanadi");
  assert.equal(r.body.data.payment, "Naqd, Click, Payme");
  assert.equal(r.body.data.delivery, "Toshkent bo'ylab 1 kunda");
  const html = r.body.html;
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /Gul &lt;Butik&gt;/);
  assert.match(html, /id="mahsulotlar"/); assert.match(html, /Mahsulotlar va narxlar/);
  assert.match(html, /https:\/\/t\.me\/gul_butik\?text=Assalomu%20alaykum!%20%C2%ABYozgi%20ko(?:'|&#39;|%27)ylak%C2%BB%20olmoqchiman/);
  assert.match(html, /To&#39;lov/); assert.match(html, /Naqd, Click, Payme/); assert.match(html, /Yetkazib berish/);
  assert.doesNotMatch(html, /Ustozlar|Kurslar|Dars vaqti|Menyu va narxlar/);
  for (const l of Object.keys(LAYOUTS)) assert.match(buildSite("dokon", r.body.data, { telegram: "gul_butik" }, { layout: l }), new RegExp(`class="ly-${l}"`));
  const st = (await get("/api/studio", u)).body;
  assert.equal(st.kinds.dokon.left, 2); assert.equal(st.kinds.menyu.left, 3);
  const bare = await post("/api/studio/dokon", u, { prompt: "Telefon aksessuarlari do'koni", items: "G'ilof", phone: "+998 90 111 22 33" });
  assert.equal(bare.status, 200, JSON.stringify(bare.body));
  assert.equal(bare.body.data.payment, ""); assert.equal(bare.body.data.delivery, "");
  assert.doesNotMatch(bare.body.html, /💳|🛵/);
});

test("do'kon: to'lovsiz so'rovda to'lov bo'limi chiqmaydi; mahsulotsiz javob rad etiladi; rus tili", () => {
  const shop = (over = {}) => ({ ...cafe({ name: "Gul", categories: [{ icon: "👗", title: "Ko'ylaklar", items: [{ name: "Ko'ylak", desc: "", price: "" }] }] }), ...over });
  assert.equal(clean("dokon", shop({ categories: [] }), ""), null);
  const c = clean("dokon", shop({ payment: "Click" }), "Ko'ylak");
  assert.equal(c.payment, "Click");
  assert.doesNotMatch(buildSite("dokon", shop(), {}), /💳/);
  const ru = buildSite("dokon", shop({ lang: "ru", payment: "Наличные, Click" }), { telegram: "gul" });
  assert.match(ru, /Товары и цены/); assert.match(ru, /Оплата/); assert.match(ru, /%D0%A5%D0%BE%D1%87%D1%83%20%D0%BA%D1%83%D0%BF%D0%B8%D1%82%D1%8C/);
});

// ---------- Sartaroshxona sayti ----------
const salon = (over = {}) => ({ lang: "uz", name: "Usta", tagline: "Sartaroshxona", emoji: "💈", palette: "charcoal", style: "bold", about: "", hours: "",
  services: [{ icon: "✂️", title: 'Soch "Fade" <1>', duration: "", price: "", text: "" }], masters: [], highlights: [], steps: [], faq: [], ...over });

test("sartarosh: anketadan sayt — narx faqat mijoz yozgani, ustalar, ish vaqti, «Yozilish» xizmat nomi bilan", async () => {
  const u = await login(base, 9320, { first_name: "Aziz" });
  assert.deepEqual((await get("/api/studio", u)).body.kinds.sartarosh, { used: 0, free: 3, left: 3 });
  const r = await post("/api/studio/sartarosh", u, { prompt: "Chilonzordagi erkaklar sartaroshxonasi", name: "Usta Barber",
    services: "Soch olish — 60 000 so'm — 40 daqiqa\nSoqol — 20 daqiqa", masters: "Aziz — barber", hours: "har kuni 10:00–21:00", telegram: "@usta_barber" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.left, 2);
  const [hair, beard] = r.body.data.services;
  assert.equal(hair.price, "60 000 so'm"); assert.equal(hair.duration, "40 daqiqa");
  assert.equal(beard.price, "", "mijoz yozmagan narx (AI o'ylab topgan) olib tashlanadi");
  assert.equal(beard.duration, "20 daqiqa");
  assert.equal(r.body.data.masters[0].name, "Aziz");
  const html = r.body.html;
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /Usta &lt;Barber&gt;/);
  assert.match(html, /https:\/\/t\.me\/usta_barber\?text=/);
  assert.match(html, /%C2%ABSoch%20olish%C2%BB%20xizmatiga%20yozilmoqchiman/);
  assert.match(html, /Ustalar/); assert.match(html, /Ish vaqti/); assert.match(html, /id="xizmatlar"/);
  assert.doesNotMatch(html, /Ustozlar|Dars vaqti|Kurslar/);
  assert.equal((await get("/api/studio", u)).body.kinds.markaz.left, 3, "boshqa tur limiti o'zgarmaydi");
});

test("sartarosh: clean va shablon — xizmatsiz rad, narx manbadan, 3 maket, tirnoq buzmaydi", () => {
  assert.equal(clean("sartarosh", salon({ services: [] }), ""), null);
  const x = clean("sartarosh", salon({ services: [{ icon: "✂️", title: "Fade", duration: "45 daqiqa", price: "80 000 so'm", text: "" }] }), "Fade — 80 000 so'm").services[0];
  assert.equal(x.price, "80 000 so'm"); assert.equal(x.duration, "", "manbada «45» yo'q");
  const bodies = Object.keys(LAYOUTS).map(l => buildSite("sartarosh", salon(), { telegram: "usta" }, { layout: l }));
  bodies.forEach((h, i) => assert.match(h, new RegExp(`class="ly-${Object.keys(LAYOUTS)[i]}"`)));
  assert.match(bodies[0], /&quot;Fade&quot; &lt;1&gt;/);
  assert.doesNotMatch(bodies[0], /Ustalar/, "ustasiz bo'lim chiqmaydi");
  const none = buildSite("sartarosh", salon(), {});
  assert.doesNotMatch(none, /t\.me\/[a-z]|href="tel:/);
  const ru = buildSite("sartarosh", salon({ lang: "ru", masters: [{ name: "Азиз", subject: "Барбер", note: "" }] }), { telegram: "usta" });
  assert.match(ru, /lang="ru"/); assert.match(ru, /Азиз/);
});

test("model sozlanmagan bo'lsa studiya o'chiq (kalit bo'lsa ham)", () => {
  const { createStudio } = require("../studio");
  const save = { k: process.env.ANTHROPIC_API_KEY, m: process.env.AI_MODEL, t: process.env.AHD_TEST, p: process.env.STUDIO_PAUSED };
  try {
    process.env.ANTHROPIC_API_KEY = "test"; process.env.AHD_TEST = "0"; process.env.STUDIO_PAUSED = "0";
    const enabledNow = () => { let e; createStudio({ store: { get: (k, d) => d, set() {} } }).install({ get: (p, fn) => { if (p === "/api/studio") fn({ user: { id: 1 } }, { json: b => { e = b.enabled; } }); }, post() {} }); return e; };
    process.env.AI_MODEL = "test-model";
    assert.equal(enabledNow(), true, "model bor — studiya ochiq");
    delete process.env.AI_MODEL;
    assert.equal(enabledNow(), false, "model yo'q — studiya o'chiq");
  } finally {
    for (const [k, v] of [["ANTHROPIC_API_KEY", save.k], ["AI_MODEL", save.m], ["AHD_TEST", save.t], ["STUDIO_PAUSED", save.p]]) v === undefined ? delete process.env[k] : (process.env[k] = v);
  }
});

// ---------- Sartaroshxona + Navbat ----------
test("navbat: havoladan joy ID, faqat mavjud joy, kalit saytga tushmaydi", () => {
  assert.equal(navbatId("https://t.me/ahd_navbat_bot?start=nv_ab12cd34"), "ab12cd34");
  assert.equal(navbatId("https://www.ah-digital.uz/navbat/ab12cd34/plakat"), "ab12cd34");
  assert.equal(navbatId("ah-digital.uz/navbat/AB12CD34/boshqaruv#sirli-kalit"), "ab12cd34");
  assert.equal(navbatId("ab12cd34"), "ab12cd34");
  assert.equal(navbatId("https://t.me/ahd_navbat_bot"), ""); assert.equal(navbatId("javascript:alert(1)"), ""); assert.equal(navbatId(""), "");
  const { createNavbat } = require("../navbat");
  const m = new Map(), store = { get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) };
  const nb = createNavbat({ store, botUsername: () => "ahd_navbat_bot" });
  const { id, key } = nb.create("Usta Barber");
  const nv = navbatFor(`https://www.ah-digital.uz/navbat/${id}/boshqaruv#${key}`, nb);
  assert.deepEqual(nv, { id, link: `https://t.me/ahd_navbat_bot?start=nv_${id}`, api: `https://www.ah-digital.uz/api/navbat/${id}` });
  assert.ok(!JSON.stringify(nv).includes(key));
  assert.equal(navbatFor("zzzzzzzz", nb), null); assert.equal(navbatFor(id, null), null);
});

test("navbat: shablon — tugma, bo'lim va jonli raqam faqat sartaroshxonada va to'g'ri havolada", () => {
  const nv = { id: "ab12cd34", link: "https://t.me/ahd_navbat_bot?start=nv_ab12cd34", api: "https://www.ah-digital.uz/api/navbat/ab12cd34" };
  for (const l of Object.keys(LAYOUTS)) {
    const h = buildSite("sartarosh", salon(), { telegram: "usta", navbat: nv }, { layout: l, kind: "sartarosh" });
    assert.match(h, /<a class="btn" href="https:\/\/t\.me\/ahd_navbat_bot\?start=nv_ab12cd34"[^>]*>🎫 Navbat olish/);
    assert.match(h, /<section class="nv rise" id="navbat">/);
    assert.ok(h.includes('var u="https://www.ah-digital.uz/api/navbat/ab12cd34"'));
    assert.match(h, /Hozir onlayn navbat olinmayapti/);
  }
  const ru = buildSite("sartarosh", salon({ lang: "ru" }), { navbat: nv });
  assert.match(ru, /Занять очередь/); assert.match(ru, /Онлайн-очередь/);
  assert.doesNotMatch(buildSite("sartarosh", salon(), { telegram: "usta" }), /<script|id="navbat"/);
  assert.doesNotMatch(buildSite("markaz", salon(), { navbat: nv }), /id="navbat"|start=nv_/, "faqat sartaroshxonada");
  for (const bad of [{ ...nv, link: "javascript:alert(1)" }, { ...nv, api: 'https://x.uz/"</script><b>' }])
    assert.doesNotMatch(buildSite("sartarosh", salon(), { navbat: bad }), /<script|id="navbat"/);
});
