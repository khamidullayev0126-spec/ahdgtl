// Xato xabari (Sentry o'rniga): adminga Telegram xabari. Internetga ulanmaydi — soxta fetch.
const test = require("node:test");
const assert = require("node:assert");
const { createAlerter, scrub, frames } = require("../src/xato-xabar");

function fakeFetch() {
  const calls = [];
  const fn = async (url, opts) => { calls.push({ url, body: JSON.parse(opts.body) }); return { ok: true }; };
  return { fn, calls };
}

test("xabar adminlarga boradi: joy, turi, kod qatori bor", async () => {
  const f = fakeFetch();
  const a = createAlerter({ token: "T", chatIds: [11, 22], name: "Tekshir bot", fetchImpl: f.fn });
  const ok = await a.report(new TypeError("x is not a function"), "/api/check");
  assert.strictEqual(ok, true);
  assert.strictEqual(f.calls.length, 2);
  assert.match(f.calls[0].url, /\/botT\/sendMessage$/);
  const text = f.calls[0].body.text;
  assert.match(text, /Tekshir bot: xato/);
  assert.match(text, /Joy: \/api\/check/);
  assert.match(text, /Turi: TypeError/);
  assert.match(text, /Kod: xato-xabar\.test\.js:\d+/);
  assert.deepStrictEqual(f.calls.map(c => c.body.chat_id), ["11", "22"]);
});

test("maxfiylik: havola, telefon/karta raqami va email xabarga tushmaydi", () => {
  const s = scrub("Bad https://paymee.uz/login?card=1 from user@mail.uz card 8600 1234 5678 9012 tel +998 90 123 45 67");
  assert.ok(!/paymee|8600|1234|mail\.uz|998/.test(s), s);
  assert.match(s, /\[havola\]/);
  assert.match(s, /\[raqam\]/);
  assert.match(s, /\[email\]/);
  assert.ok(scrub("a".repeat(500)).length <= 200);
});

test("stack: faqat loyiha fayllari, node_modules va node: tashlanadi", () => {
  const st = "Error: x\n    at f (/app/node_modules/grammy/out/a.js:1:1)\n    at g (node:internal/process:5:3)\n    at h (/app/src/bot.js:123:9)\n    at /app/src/reply.js:40:2";
  assert.deepStrictEqual(frames(st), ["bot.js:123", "reply.js:40"]);
});

test("spam yo'q: bir xil xato 30 daqiqada bir marta, keyin takrorlar soni aytiladi", async () => {
  const f = fakeFetch();
  let t = 1_000_000;
  const a = createAlerter({ token: "T", chatIds: [1], fetchImpl: f.fn, now: () => t });
  const err = () => new Error("baza qulflangan");
  assert.strictEqual(await a.report(err(), "bot"), true);
  assert.strictEqual(await a.report(err(), "bot"), false);
  assert.strictEqual(await a.report(err(), "bot"), false);
  t += 31 * 60 * 1000;
  assert.strictEqual(await a.report(err(), "bot"), true);
  assert.match(f.calls[1].body.text, /yana 2 marta takrorlandi/);
});

test("soatiga 10 tadan ko'p xabar yo'q", async () => {
  const f = fakeFetch();
  const a = createAlerter({ token: "T", chatIds: [1], fetchImpl: f.fn, now: () => 5 });
  for (let i = 0; i < 15; i++) await a.report(new Error("xato " + i), "bot");
  assert.strictEqual(f.calls.length, 10);
});

test("sozlanmagan yoki Telegram ishlamasa — jim, xato tashlamaydi", async () => {
  assert.strictEqual(await createAlerter({ token: "", chatIds: [1] }).report(new Error("x")), false);
  assert.strictEqual(await createAlerter({ token: "T", chatIds: [] }).report(new Error("x")), false);
  const broken = createAlerter({ token: "T", chatIds: [1], fetchImpl: async () => { throw new Error("tarmoq yo'q"); } });
  assert.strictEqual(await broken.report(new Error("x"), "bot"), true);
  assert.strictEqual(await createAlerter({ token: "T", chatIds: [1], fetchImpl: async () => ({}) }).report("matnli xato", "bot"), true);
  const mod = require("../src/xato-xabar");
  assert.strictEqual(await mod.report(new Error("x")), false);   // configure qilinmagan
});
