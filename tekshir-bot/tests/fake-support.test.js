// Soxta «yordam» akkauntlari: @click_yordam, t.me/payme_support_uz va h.k.
const test = require("node:test");
const assert = require("node:assert");
const { analyzeText } = require("../src/checkers/text");
const { combineAll } = require("../src/scoring");
const { extractUrls, analyzeUrl } = require("../src/checkers/url");

const check = text => combineAll(extractUrls(text).map(analyzeUrl), analyzeText(text));

test("@click_yordam → kamida 🟡 va sababda akkaunt nomi", () => {
  const r = check("Muammo bo'lsa @click_yordam ga yozing");
  assert.ok(r.groups.includes("fake_support"));
  assert.notStrictEqual(r.level, "safe");
  assert.ok(r.reasons.some(x => x.code === "txt_fake_support" && x.vars.word === "@click_yordam"));
});

test("t.me/payme_support_uz + SMS kod → 🔴", () =>
  assert.strictEqual(check("Payme xavfsizlik bo'limi: t.me/payme_support_uz ga SMS kodni yuboring").level, "danger"));

test("@uzum_bonus_admin + pul o'tkazish → 🔴", () =>
  assert.strictEqual(check("Bonusni olish uchun @Uzum_Bonus_Admin ga 20 000 so'm tashlang").level, "danger"));

test("kirill matn ichida ham topiladi", () =>
  assert.ok(check("Ёрдам учун @humo_operator га ёзинг").groups.includes("fake_support")));

test("oddiy akkauntlar va brend nomining o'zi — ✅", () => {
  for (const t of [
    "Kanalimga obuna bo'ling: @ahdigital_01",
    "Click orqali to'ladim, rahmat",
    "Do'stim @aliyev_help ga yozdim",           // brend yo'q
    "Rasmiy kanal: @clickuz",                   // «yordam» so'zi yo'q
  ]) assert.strictEqual(check(t).level, "safe", t);
});

test("bitta xabarda bir nechta akkaunt — bitta sabab", () => {
  const r = analyzeText("@click_yordam yoki @payme_help ga yozing");
  assert.strictEqual(r.reasons.filter(x => x.code === "txt_fake_support").length, 1);
});
