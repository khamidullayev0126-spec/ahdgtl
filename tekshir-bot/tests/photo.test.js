// Skrinshot tekshiruvi: rasmdagi QR kod (shu serverda) + yozuv (AI). Internetsiz — AI va Telegram soxta.
const test = require("node:test");
const assert = require("node:assert");
const QRCode = require("qrcode");
const jpeg = require("jpeg-js");
const { PNG } = require("pngjs");
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
delete process.env.VIRUSTOTAL_KEY; delete process.env.SAFE_BROWSING_KEY;
process.env.HASH_SALT = "test-salt";
const { openDb } = require("../src/db");
const { createBot } = require("../src/bot");
const ai = require("../src/checkers/ai");
const { readQr } = require("../src/checkers/qr");

// QR kodli rasm (oq fon, har bir katak 8 piksel)
function qrRgba(text) {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = q.modules.size, cell = 8, pad = 4 * cell, size = n * cell + 2 * pad;
  const data = Buffer.alloc(size * size * 4, 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.modules.get(x, y)) continue;
    for (let dy = 0; dy < cell; dy++) for (let dx = 0; dx < cell; dx++) {
      const i = ((pad + y * cell + dy) * size + pad + x * cell + dx) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0;
    }
  }
  return { width: size, height: size, data };
}
const qrJpeg = text => jpeg.encode(qrRgba(text), 95).data;
const qrPng = text => { const r = qrRgba(text); const p = new PNG({ width: r.width, height: r.height }); r.data.copy(p.data); return PNG.sync.write(p); };
const blankJpeg = () => jpeg.encode({ width: 64, height: 64, data: Buffer.alloc(64 * 64 * 4, 200) }, 90).data;

// Soxta AI: so'rovlarni yozib boradi, oldindan berilgan javobni qaytaradi
function fakeAi(out) {
  const calls = [];
  ai.setClient({ beta: { messages: { create: async (req) => { calls.push(req); return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(out) }] }; } } } });
  ai._resetLimits();
  return calls;
}

const botInfo = { id: 1, is_bot: true, first_name: "T", username: "tekshir_test_bot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: true };
function fakeBot(image, db = openDb(":memory:")) {
  const calls = [], dl = { n: 0 };
  const bot = createBot("123:TEST", { botInfo }, { db, download: async () => { dl.n++; return image; } });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 99, date: 0, chat: { id: payload.chat_id || 7, type: "private" } } }; });
  db.setLang(7, "uz-latn");
  return { bot, calls, dl, db };
}
let uid = 1;
const photo = [{ file_id: "s", file_unique_id: "s", width: 90, height: 90, file_size: 2000 }, { file_id: "b", file_unique_id: "b", width: 1280, height: 960, file_size: 90000 }];
const upd = (extra, chat = { id: 7, type: "private" }) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat, from: { id: 7, is_bot: false, first_name: "A" }, ...extra } });
const finalText = calls => calls.filter(c => c.method === "editMessageText").map(c => c.payload.text).pop() || "";

test("QR kod: JPEG va PNG ichidan havola o'qiladi, QR'siz rasm → null", () => {
  assert.strictEqual(readQr(qrJpeg("https://c1ick-uz.com/bonus")), "https://c1ick-uz.com/bonus");
  assert.strictEqual(readQr(qrPng("https://payme-bonus.top/olish")), "https://payme-bonus.top/olish");
  assert.strictEqual(readQr(blankJpeg()), null);
  assert.strictEqual(readQr(Buffer.from("rasm emas")), null);
});

test("QR kod: juda katta o'lchamli PNG o'qilmaydi (xotira himoyasi)", () => {
  const png = qrPng("https://x.uz");
  png.writeUInt32BE(50000, 16);                       // sarlavhada eni 50 000 piksel
  assert.strictEqual(readQr(png), null);
});

test("skrinshot: AI yozuvni o'qiydi → 🔴, sarlavhada «rasm saqlanmaydi», rasm AI'ga bir marta yuboriladi", async () => {
  const aiCalls = fakeAi({ text: "Hurmatli mijoz! Kartangiz bloklandi. Ochish uchun SMS kodni yuboring: https://c1ick-uz.com/login", verdict: "scam", confidence: 92, reason: "Bank nomidan SMS kod so'ralmoqda" });
  const { bot, calls, dl } = fakeBot(blankJpeg());
  await bot.handleUpdate(upd({ photo }));
  assert.match(calls.find(c => c.method === "sendMessage").payload.text, /Skrinshotni o'qiyapman/);
  const out = finalText(calls);
  assert.match(out, /Skrinshot tekshirildi/);
  assert.match(out, /rasm saqlanmaydi/);
  assert.match(out, /XAVFLI/);
  assert.strictEqual(dl.n, 1);
  assert.strictEqual(aiCalls.length, 1, "AI'ga bitta so'rov (matn uchun alohida so'rov yo'q)");
  const img = aiCalls[0].messages[0].content.find(b => b.type === "image");
  assert.strictEqual(img.source.media_type, "image/jpeg");
});

test("AI o'chiq bo'lsa ham QR koddagi xavfli havola topiladi", async () => {
  ai.setClient(null);
  const { bot, calls } = fakeBot(qrJpeg("https://c1ick-uz.com/bonus"));
  await bot.handleUpdate(upd({ photo }));
  const out = finalText(calls);
  assert.match(out, /QR kod ichida: <code>https:\/\/c1ick-uz\.com\/bonus<\/code>/);
  assert.match(out, /o'qiy olmadim/);
  assert.doesNotMatch(out, /Xavf topilmadi/);
});

test("AI o'chiq va QR yo'q → matnni yuborishni so'raydi", async () => {
  ai.setClient(null);
  const { bot, calls } = fakeBot(blankJpeg());
  await bot.handleUpdate(upd({ photo }));
  assert.match(finalText(calls), /uzating \(forward\)/);
});

test("rasmda xabar yo'q (AI bo'sh matn qaytardi) → «topmadim»", async () => {
  fakeAi({ text: "", verdict: "safe", confidence: 90, reason: "Mushuk rasmi" });
  const { bot, calls } = fakeBot(blankJpeg());
  await bot.handleUpdate(upd({ photo }));
  assert.match(finalText(calls), /xabar yoki havola topmadim/);
});

test("rasm fayl (PNG hujjat) ham skrinshot sifatida tekshiriladi", async () => {
  ai.setClient(null);
  const { bot, calls } = fakeBot(qrPng("https://c1ick-uz.com/bonus"));
  await bot.handleUpdate(upd({ document: { file_id: "d", file_unique_id: "d", file_name: "Screenshot.png", mime_type: "image/png", file_size: 5000 } }));
  assert.match(finalText(calls), /QR kod ichida/);
});

test("guruhda oddiy rasmga bot jim (yuklab olmaydi), /tekshir bilan esa tekshiradi", async () => {
  const aiCalls = fakeAi({ text: "Yutuq! 500 000 so'm oling: https://c1ick-uz.com", verdict: "scam", confidence: 90, reason: "Soxta yutuq" });
  const { bot, calls, dl } = fakeBot(blankJpeg());
  const group = { id: -100777, type: "supergroup", title: "Oila" };
  await bot.handleUpdate(upd({ photo }, group));
  assert.strictEqual(dl.n, 0);
  assert.strictEqual(calls.filter(c => c.method === "sendMessage").length, 0);
  const target = { message_id: 5, date: 0, chat: group, from: { id: 8, is_bot: false, first_name: "B" }, photo };
  await bot.handleUpdate(upd({ text: "/tekshir", entities: [{ type: "bot_command", offset: 0, length: 8 }], reply_to_message: target }, group));
  assert.strictEqual(dl.n, 1);
  assert.strictEqual(aiCalls.length, 1);
  assert.match(finalText(calls), /XAVFLI|SHUBHALI/);
});
