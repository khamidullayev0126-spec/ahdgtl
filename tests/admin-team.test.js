// Qo'shimcha adminlar (ADMIN_TG_IDS): Telegram bilan kirgan jamoa a'zosi admin panelga to'liq kiradi, boshqalar kira olmaydi.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, login } = require("./helpers");

let srv, base;
before(async () => { srv = await startServer({ ADMIN_TG_IDS: "7001, 7002" }); base = srv.base; });
after(async () => { await srv.stop(); });
const me = c => fetch(base + "/api/admin/me", { headers: { cookie: c } }).then(r => r.json());
const orders = c => fetch(base + "/api/orders", { headers: { cookie: c } }).then(r => r.status);

test("ADMIN_TG_IDS dagi a'zo — admin, boshqasi — yo'q", async () => {
  const cmo = await login(base, 7001, { first_name: "Afruz" });
  assert.equal((await me(cmo)).owner, true);
  assert.equal(await orders(cmo), 200);
  const other = await login(base, 7999, { first_name: "Begona" });
  assert.equal((await me(other)).owner, false);
  assert.equal(await orders(other), 401);
});
