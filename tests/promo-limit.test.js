// Promokod: bekor qilingan buyurtma joyni bo'shatadi, bir odam — bir marta (alohida server: /api/orders daqiqasiga 5 ta cheklovi)
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, login, OWNER_ID } = require("./helpers");

let srv, base, admin;
const J = { "Content-Type": "application/json" };
before(async () => { srv = await startServer(); base = srv.base; admin = await login(base, OWNER_ID); });
after(async () => { await srv.stop(); });
const call = (method, url, cookie, body) => fetch(base + url, { method, headers: { ...J, ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ status: r.status, body: await r.json() }));

test("promokod: bekor qilingan buyurtma joyni bo'shatadi, telefon raqami formati muhim emas", async () => {
  await call("POST", "/api/admin/promos", admin, { code: "BIRMARTA", percent: 10, maxUses: 3, services: ["vizitka"] });
  const a = await call("POST", "/api/orders", null, { name: "Ali", contact: "+998 90 123 45 67", serviceId: "vizitka", promo: "BIRMARTA" });
  assert.equal(a.status, 201, JSON.stringify(a.body));
  const b = await call("POST", "/api/orders", null, { name: "Ali", contact: "901234567", serviceId: "vizitka", promo: "BIRMARTA" });
  assert.equal(b.status, 400, "o'sha raqam boshqa yozilishda");
  assert.equal((await call("PATCH", `/api/orders/${a.body.id}`, admin, { status: "bekor" })).status, 200);
  const c = await call("POST", "/api/orders", null, { name: "Ali", contact: "901234567", serviceId: "vizitka", promo: "BIRMARTA" });
  assert.equal(c.status, 201, "bekor qilingandan keyin qayta mumkin");
  const p = (await call("GET", "/api/admin/promos", admin)).body.find(x => x.code === "BIRMARTA");
  assert.equal(p.used, 0); assert.equal(p.pending, 1);
});
