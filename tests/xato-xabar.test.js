// Xato bo'lsa — egasiga Telegram xabari (Sentry o'rniga). Modul va serverga ulanishi.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createAlerter } = require("../xato-xabar");
const { startServer } = require("./helpers");

test("modul: xabar egasiga boradi, shaxsiy ma'lumot yashiriladi, takror yozilmaydi", async () => {
  const calls = [];
  const a = createAlerter({ token: "T", chatIds: ["111"], name: "AHdigital sayti", fetchImpl: async (u, o) => { calls.push(JSON.parse(o.body)); return {}; } });
  const fail = () => new Error("to'lov xatosi: karta 8600 1234 5678 9012, https://pay.example/x");   // bitta joydagi xato
  await a.report(fail(), "POST /api/orders");
  await a.report(fail(), "POST /api/orders");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].chat_id, "111");
  assert.match(calls[0].text, /AHdigital sayti: xato/);
  assert.match(calls[0].text, /Joy: POST \/api\/orders/);
  assert.doesNotMatch(calls[0].text, /8600|pay\.example/);
});

let srv, base;
before(async () => { srv = await startServer(); base = srv.base; });
after(async () => { await srv.stop(); });

test("server: buzuq JSON — 400 va JSON javob (HTML xato sahifasi emas)", async () => {
  const r = await fetch(base + "/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{buzuq" });
  assert.equal(r.status, 400);
  assert.match(r.headers.get("content-type"), /json/);
  assert.ok((await r.json()).error);
});

test("server: xato-xabar.js brauzerga ko'rinmaydi", async () => {
  assert.equal((await fetch(base + "/xato-xabar.js")).status, 404);
});
