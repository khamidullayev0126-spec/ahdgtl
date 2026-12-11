// Admin marketing bo'limlari: yangiliklar, promokodlar, manbalar, kontent kalendari, AI studiya statistikasi, harakatlar tarixi
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, login, OWNER_ID } = require("./helpers");

let srv, base, admin, user;
const J = { "Content-Type": "application/json" };
before(async () => { srv = await startServer(); base = srv.base; admin = await login(base, OWNER_ID); user = await login(base, 6101, { first_name: "Mijoz" }); });
after(async () => { await srv.stop(); });
const call = (method, url, cookie, body) => fetch(base + url, { method, headers: { ...J, ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ status: r.status, body: await r.json() }));

test("admin yo'llari faqat adminga", async () => {
  for (const u of ["/api/admin/news", "/api/admin/promos", "/api/admin/sources", "/api/admin/calendar", "/api/admin/studio", "/api/admin/team"]) {
    assert.equal((await call("GET", u, user)).status, 401, u);
    assert.equal((await call("GET", u, admin)).status, 200, u);
  }
});

test("yangiliklar: qo'shish, saytda chiqishi, yashirish, o'chirish", async () => {
  assert.equal((await call("POST", "/api/admin/news", admin, { title: { uz: "" }, text: { uz: "x" } })).status, 400);
  assert.equal((await call("POST", "/api/admin/news", admin, { title: { uz: "A" }, text: { uz: "B" }, link: "javascript:alert(1)" })).status, 400);
  const n = (await call("POST", "/api/admin/news", admin, { date: "2026-12-02", icon: "📣", title: { uz: "Yangi CMO", en: "New CMO" }, text: { uz: "Matn" }, link: "/#jamoa" })).body;
  assert.ok(n.id);
  let pub = (await call("GET", "/api/news")).body;
  assert.equal(pub.find(x => x.id === n.id).title.en, "New CMO");
  await call("PUT", "/api/admin/news/" + n.id, admin, { ...n, hidden: true });
  pub = (await call("GET", "/api/news")).body;
  assert.equal(pub.some(x => x.id === n.id), false, "yashirin yangilik saytda chiqmaydi");
  assert.equal((await call("DELETE", "/api/admin/news/" + n.id, admin)).status, 200);
  assert.equal((await call("GET", "/api/admin/news", admin)).body.length, 0);
});

test("promokod: yaratish, tekshirish, buyurtmada narx kamayadi, limit", async () => {
  assert.equal((await call("POST", "/api/admin/promos", admin, { code: "x", percent: 10 })).status, 400);
  assert.equal((await call("POST", "/api/admin/promos", admin, { code: "yangiyil20", percent: 20, maxUses: 1, services: ["video"] })).status, 201);
  assert.equal((await call("POST", "/api/admin/promos", admin, { code: "YANGIYIL20", percent: 5 })).status, 409);
  const svc = require("../services.js").find(s => s.id === "video");
  const chk = await call("POST", "/api/promo", null, { code: "yangiyil20", serviceId: "video" });
  assert.equal(chk.status, 200); assert.equal(chk.body.newPrice, Math.round(svc.price * .8 / 100) * 100);
  assert.equal((await call("POST", "/api/promo", null, { code: "YANGIYIL20", serviceId: "vizitka" })).status, 400, "boshqa xizmatga amal qilmaydi");
  const o = await call("POST", "/api/orders", user, { name: "Test", contact: "@test_user", serviceId: "video", promo: "YANGIYIL20", src: "instagram" });
  assert.equal(o.status, 201, JSON.stringify(o.body));
  const ord = (await call("GET", "/api/orders", admin)).body.find(x => x.id === o.body.id);
  assert.equal(ord.price, chk.body.newPrice); assert.deepEqual(ord.promo, { code: "YANGIYIL20", percent: 20, full: svc.price }); assert.equal(ord.src, "instagram");
  // To'lanmagan buyurtma limitni band qilmaydi; lekin bir odam ikkinchi marta ishlata olmaydi
  let list = (await call("GET", "/api/admin/promos", admin)).body;
  assert.equal(list[0].used, 0); assert.equal(list[0].pending, 1); assert.equal(list[0].stats.orders, 1);
  const again = await call("POST", "/api/orders", user, { name: "Test", contact: "@test_user", serviceId: "video", promo: "YANGIYIL20" });
  assert.equal(again.status, 400); assert.match(again.body.error, /allaqachon/);
  const sameContact = await call("POST", "/api/orders", null, { name: "Boshqa", contact: "@Test_User", serviceId: "video", promo: "YANGIYIL20" });
  assert.equal(sameContact.status, 400, "kirmagan bo'lsa ham — o'sha aloqa");
  // To'langandan keyin sanaladi va limit (1) tugaydi
  assert.equal((await call("POST", `/api/orders/${o.body.id}/paid`, admin, { method: "naqd", part: 1 })).status, 200);
  list = (await call("GET", "/api/admin/promos", admin)).body;
  assert.equal(list[0].used, 1); assert.equal(list[0].pending, 0);
  const other = await call("POST", "/api/orders", null, { name: "Yangi", contact: "+998 90 111 22 33", serviceId: "video", promo: "YANGIYIL20" });
  assert.equal(other.status, 400); assert.match(other.body.error, /limit/i);
  await call("PATCH", "/api/admin/promos/YANGIYIL20", admin, { active: false });
  assert.equal((await call("POST", "/api/promo", null, { code: "YANGIYIL20", serviceId: "video" })).status, 400);
});

test("manbalar: tashrif va buyurtma manba bo'yicha", async () => {
  assert.equal((await call("POST", "/api/visit", null, { src: "hacker" })).status, 400);
  await call("POST", "/api/visit", null, { src: "telegram" }); await call("POST", "/api/visit", null, { src: "telegram" });
  await call("POST", "/api/orders", user, { name: "Test", contact: "@test_user", serviceId: "vizitka", src: "telegram" });
  const rows = (await call("GET", "/api/admin/sources?days=7", admin)).body.rows;
  const tg = rows.find(r => r.src === "telegram");
  assert.equal(tg.visits, 2); assert.equal(tg.orders, 1);
  assert.equal(rows.find(r => r.src === "instagram").orders, 1);
});

test("kontent kalendari: dastlabki reja, qo'shish, holat, o'chirish", async () => {
  const d = (await call("GET", "/api/admin/calendar", admin)).body;
  assert.ok(d.items.length >= 4, "kontent rejasidan boshlang'ich yozuvlar");
  const it = (await call("POST", "/api/admin/calendar", admin, { date: "2026-12-15", type: "reels", platform: "instagram", title: "Test reels", status: "reja" })).body;
  assert.equal((await call("PUT", "/api/admin/calendar/" + it.id, admin, { status: "joylandi", link: "https://instagram.com/p/x" })).body.status, "joylandi");
  assert.equal((await call("PUT", "/api/admin/calendar/" + it.id, admin, { link: "javascript:x" })).status, 400);
  assert.equal((await call("DELETE", "/api/admin/calendar/" + it.id, admin)).status, 200);
});

test("AI studiya statistikasi va harakatlar tarixi", async () => {
  const st = (await call("GET", "/api/admin/studio", admin)).body;
  assert.ok(Array.isArray(st.kinds) && st.kinds.includes("video")); assert.equal(typeof st.creditSales.revenue, "number");
  const team = (await call("GET", "/api/admin/team", admin)).body;
  assert.equal(team.admins[0].role, "Egasi");
  assert.ok(team.log.some(l => l.action === "Promokodlar"), "admin amali tarixga yozilgan");
  assert.ok(team.log.some(l => l.action === "Yangiliklar"));
});
