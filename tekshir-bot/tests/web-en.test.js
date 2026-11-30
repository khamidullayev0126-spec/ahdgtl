// Veb-ilova va «Parol qal'asi»dagi ingliz tili: hamma matn bor, o'zgaruvchilar bir xil, bot menyusida esa inglizcha yo'q.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { LANGS, WEB_LANGS, dict } = require("../src/i18n");

const vars = s => (String(s).match(/\{\w+\}/g) || []).sort().join();
function objAfter(src, marker) {
  const a = src.indexOf(marker); assert.ok(a >= 0, marker);
  let i = src.indexOf("{", a), d = 0;
  for (let j = i; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return vm.runInNewContext("(" + src.slice(i, j + 1) + ")"); }
}

test("bot menyusida faqat 3 til; en — faqat veb-ilova natijalari uchun", () => {
  assert.deepEqual(LANGS, ["uz-latn", "uz-cyrl", "ru"]);
  assert.ok(WEB_LANGS.includes("en"));
  const keys = Object.keys(dict["uz-latn"]).filter(k => /^(level_|url_|txt_|file_|adv_|why$|what_to_do$)/.test(k));
  for (const k of keys) { assert.ok(dict.en[k], "en.json da yo'q: " + k); assert.equal(vars(dict.en[k]), vars(dict["uz-latn"][k]), k); }
});

test("veb-ilova: inglizcha lug'atda hamma kalit bor", () => {
  const T = objAfter(fs.readFileSync(path.join(__dirname, "..", "app", "index.html"), "utf8"), "const T = {");
  assert.deepEqual(Object.keys(T.en).sort(), Object.keys(T.uz).sort());
  for (const k of Object.keys(T.uz)) assert.equal(vars(T.en[k]), vars(T.uz[k]), k);
});

test("yordam: inglizcha holatlar, Telegram bandlari va mashq savollari to'liq", () => {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app", "yordam.js"), "utf8"), ctx);
  const Y = ctx.window.YORDAM;
  assert.deepEqual(Y.rescue.en.map(c => c.id), Y.rescue.uz.map(c => c.id));
  Y.rescue.uz.forEach((c, i) => assert.equal(Y.rescue.en[i].steps.length, c.steps.length, c.id));
  assert.ok(Y.rescue.footer.en);
  assert.deepEqual(Y.tg.en.map(x => x.id), Y.tg.uz.map(x => x.id));
  assert.deepEqual(Object.keys(Y.qrNotes.en), Object.keys(Y.qrNotes.uz));
  assert.ok(Y.quiz.every(q => q.en && q.whyEn));
});

test("Parol qal'asi: EN lug'atda RU dagi hamma matn bor", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "qala", "index.html"), "utf8");
  const RU = objAfter(src, "const RU = {"), EN = objAfter(src, "const EN = {");
  assert.deepEqual(Object.keys(EN), Object.keys(RU));
  for (const k of Object.keys(RU)) assert.equal(vars(EN[k]), vars(k), k);
});

test("maslahatlar: 70 ta inglizcha maslahat va 7 yo'nalish nomi", () => {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app", "maslahatlar.js"), "utf8"), ctx);
  const W = ctx.window;
  assert.equal(W.TIPS_EN.length, W.TIPS.length);
  assert.equal(W.TIP_CATS_EN.length, W.TIP_CATS.length);
  assert.ok(W.TIPS_EN.every(x => x.length === 2 && x[0] && x[1]));
});

test("maxfiylik sahifasi: o'zbek, rus va ingliz bo'limlari", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "app", "maxfiylik.html"), "utf8");
  for (const id of ["uz", "ru", "en"]) assert.match(html, new RegExp(`<h1 id="${id}">`));
  assert.match(html, /Privacy Policy/);
  const en = html.slice(html.indexOf('<h1 id="en">'));
  for (const n of ["1. What is sent", "1a. Tekshir Android app", "2. What is stored on the server", "8. Contact"]) assert.ok(en.includes(n), n);
  // uch til to'liq: bo'limlar (h2) va bandlar (li) soni bir xil
  const part = id => { const a = html.indexOf(`<h1 id="${id}">`), e = html.indexOf("<h1 id=", a + 5); return html.slice(a, e > 0 ? e : html.length); };
  const count = (seg, re) => (seg.match(re) || []).length;
  for (const id of ["ru", "en"]) {
    assert.equal(count(part(id), /<h2>/g), count(part("uz"), /<h2>/g), id + " h2");
    assert.equal(count(part(id), /<li>/g), count(part("uz"), /<li>/g), id + " li");
  }
});
