// Haftalik oila hisoboti: dushanba 10:00 (Toshkent) dan keyin, haftasiga 1 marta, faqat sonlar.
const test = require("node:test");
const assert = require("node:assert");
console.log = () => {};
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
process.env.HASH_SALT = "test-salt";
const { createBot } = require("../src/bot");
const { openDb } = require("../src/db");

const PARENT = 777;
const H = 60 * 60 * 1000;
// 2026-11-30 — dushanba. Toshkent = UTC+5 → dushanba 10:00 Toshkent = 05:00 UTC
const MON_0959 = Date.parse("2026-11-30T04:59:00Z");
const MON_1005 = Date.parse("2026-11-30T05:05:00Z");
const WED = Date.parse("2026-12-02T06:00:00Z");
const NEXT_MON = Date.parse("2026-12-07T05:30:00Z");

function setup() {
  const db = openDb(":memory:");
  const calls = [];
  const bot = createBot("123:TEST", { botInfo: { id: 1, is_bot: true, first_name: "T", username: "t_bot" } }, { db });
  bot.api.config.use(async (prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: method === "sendMessage" ? { message_id: 1, date: 0, chat: { id: PARENT, type: "private" } } : true }; });
  db.setLang(PARENT, "uz-latn");
  return { db, bot, calls, sent: () => calls.filter(c => c.method === "sendMessage").map(c => c.payload) };
}
let uid = 1;
const msg = text => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: PARENT, type: "private" }, from: { id: PARENT, is_bot: false, first_name: "U" }, text, entities: [{ type: "bot_command", offset: 0, length: text.length }] } });

test("hisobot: telefonlar bo'yicha sonlar, xavfsiz telefon ✅, o'chirish tugmasi; xabar matni yo'q", async () => {
  const { db, bot, sent } = setup();
  const oyim = await bot.familyLink(db.familyCode(PARENT), "Oyim");
  await bot.familyLink(db.familyCode(PARENT), "Buvim");
  const id = db.familyByToken(oyim.token).id;
  db.familyAlerted(id, MON_1005 - 2 * 24 * H, "message");
  db.familyAlerted(id, MON_1005 - 3 * 24 * H, "message");
  db.familyAlerted(id, MON_1005 - 1 * 24 * H, "apk");
  db.familyAlerted(id, MON_1005 - 9 * 24 * H, "call");          // 7 kundan eski — hisoblanmaydi
  const before = sent().length;
  assert.strictEqual((await bot.familyWeekly({ now: MON_1005, pause: 0 })).sent, 1);
  const r = sent().slice(before)[0];
  assert.match(r.text, /Haftalik oila hisoboti/);
  assert.match(r.text, /🚨 <b>Oyim<\/b> — 📩 xavfli xabar: 2, 📦 APK fayl: 1/);
  assert.doesNotMatch(r.text, /qo'ng'iroq: /);
  assert.match(r.text, /✅ <b>Buvim<\/b> — xavf aniqlanmadi/);
  assert.match(r.text, /Yaqiningiz bilan gaplashing/);
  assert.strictEqual(r.reply_markup.inline_keyboard[0][0].callback_data, "fwoff");
});

test("vaqt: dushanba 10:00 dan oldin va chorshanba — yo'q; haftasiga 1 marta; keyingi dushanba — yana", async () => {
  const { db, bot } = setup();
  await bot.familyLink(db.familyCode(PARENT), "Dadam");
  assert.strictEqual((await bot.familyWeekly({ now: MON_0959, pause: 0 })).skip, true);
  assert.strictEqual((await bot.familyWeekly({ now: WED, pause: 0 })).skip, true);
  assert.strictEqual((await bot.familyWeekly({ now: MON_1005, pause: 0 })).sent, 1);
  assert.strictEqual((await bot.familyWeekly({ now: MON_1005 + 20 * H, pause: 0 })).sent, 0, "seshanba — takror yo'q");
  assert.strictEqual((await bot.familyWeekly({ now: NEXT_MON, pause: 0 })).sent, 1);
});

test("xavf bo'lmasa — maslahat; ulangan telefoni yo'q odamga hisobot yo'q", async () => {
  const { db, bot, sent } = setup();
  db.familyCode(888);                                             // kod oldi, lekin ulamadi
  await bot.familyLink(db.familyCode(PARENT), "Opam");
  await bot.familyWeekly({ now: MON_1005, pause: 0 });
  const all = sent();
  assert.strictEqual(all.filter(m => m.chat_id === 888).length, 0);
  const r = all.filter(m => /Haftalik/.test(m.text))[0];
  assert.match(r.text, /✅ <b>Opam<\/b>/);
  assert.match(r.text, /💡/);
});

test("o'chirish: tugma va /oila_hisobot (yoqish/o'chirish)", async () => {
  const { db, bot, sent, calls } = setup();
  await bot.familyLink(db.familyCode(PARENT), "Akam");
  await bot.handleUpdate({ update_id: uid++, callback_query: { id: "c1", from: { id: PARENT, is_bot: false, first_name: "U" }, chat_instance: "x", data: "fwoff",
    message: { message_id: 5, date: 0, chat: { id: PARENT, type: "private" }, text: "hisobot" } } });
  assert.ok(calls.some(c => c.method === "answerCallbackQuery" && /o'chirildi/.test(c.payload.text)));
  assert.strictEqual((await bot.familyWeekly({ now: MON_1005, pause: 0 })).sent, 0);
  await bot.handleUpdate(msg("/oila_hisobot"));
  assert.match(sent().pop().text, /yoqildi/);
  assert.strictEqual((await bot.familyWeekly({ now: MON_1005, pause: 0 })).sent, 1);
  await bot.handleUpdate(msg("/oila_hisobot"));
  assert.match(sent().pop().text, /o'chirildi/);
});

test("/oila_ochir — jurnal ham o'chadi", async () => {
  const { db, bot } = setup();
  const { token } = await bot.familyLink(db.familyCode(PARENT), "Oyim");
  db.familyAlerted(db.familyByToken(token).id, MON_1005 - H, "app");
  db.familyRemoveAll(PARENT);
  assert.strictEqual(db.raw.prepare("SELECT COUNT(*) n FROM family_alerts").get().n, 0);
});
