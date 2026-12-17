// Firibgarlik turlari statistikasi: faqat sonlar, matn/domen/foydalanuvchi chiqmaydi.
const test = require("node:test");
const assert = require("node:assert");
const { openDb } = require("../src/db");
const { apiStats } = require("../src/bot");

const R = (level, ...codes) => ({ level, score: 5, reasons: codes.map(code => ({ code })) });

function seed() {
  const db = openDb(":memory:");
  db.logCheck({ userId: 1, chatType: "private", result: R("danger", "txt_secret", "txt_bank", "url_lookalike", "url_new"), hasText: true, hosts: ["paynet-bonus.xyz"] });
  db.logCheck({ userId: 2, chatType: "private", result: R("danger", "txt_secret", "file_apk"), hasText: true });
  db.logCheck({ userId: 3, chatType: "group", result: R("suspicious", "txt_prize", "url_trusted"), hasText: true, hosts: ["click.uz"] });
  db.logCheck({ userId: 4, chatType: "private", result: R("safe", "txt_secret"), hasText: true });
  return db;
}

test("scamTypes: turlarni sanaydi, bitta tekshiruvda bir marta", () => {
  const s = seed().scamTypes(30);
  assert.strictEqual(s.total, 3);
  assert.strictEqual(s.danger, 2);
  assert.strictEqual(s.suspicious, 1);
  const m = Object.fromEntries(s.kinds.map(x => [x.k, x.n]));
  assert.deepStrictEqual(m, { secret: 2, bank: 1, link: 1, file: 1, prize: 1 });
  assert.strictEqual(s.kinds[0].k, "secret");
});

test("scamTypes: eski tekshiruvlar kirmaydi", () => {
  const s = seed().scamTypes(30, Date.now() + 40 * 86400000);
  assert.strictEqual(s.total, 0);
  assert.deepStrictEqual(s.kinds, []);
});

test("/api/statistika: JSON, domen va foydalanuvchi yo'q", () => {
  const db = seed();
  let head, body;
  apiStats(db, { writeHead: (c, h) => { head = { c, h }; }, end: b => { body = b; } }, Date.now() + 1e9);
  assert.strictEqual(head.c, 200);
  assert.match(head.h["Content-Type"], /application\/json/);
  const j = JSON.parse(body);
  assert.ok(Array.isArray(j.kinds));
  assert.ok(!/paynet|click\.uz|user/i.test(body));
});
