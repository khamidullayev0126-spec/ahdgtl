// Admin bot: mijoz rasm/video/fayl yuborsa — egasiga nusxa; rasmni AI ko'radi; egasi media bilan reply qilsa — mijozga boradi.
const test = require("node:test");
const assert = require("node:assert");

process.env.ANTHROPIC_API_KEY = "test-kalit";
process.env.AI_MODEL = process.env.AI_MODEL || "test-model";
process.env.BOT_AI_DAILY = "2";
const calls = [], aiReqs = [];
let n = 0;
global.fetch = async (url, options = {}) => {
  const u = String(url);
  if (u.includes("api.telegram.org/file/")) return new Response(Buffer.from([0xff, 0xd8, 0xff, 0x00]));     // «JPEG»
  if (u.includes("api.telegram.org")) {
    const method = u.split("/").pop();
    const body = typeof options.body === "string" ? JSON.parse(options.body) : {};
    calls.push({ method, body });
    const result = method === "getFile" ? { file_id: body.file_id, file_size: 1000, file_path: "photos/a.jpg" } : { message_id: 1000 + ++n, username: "test_bot" };
    return new Response(JSON.stringify({ ok: true, result }), { headers: { "content-type": "application/json" } });
  }
  if (u.includes("anthropic")) {
    aiReqs.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ id: "m", type: "message", role: "assistant", model: "x", stop_reason: "end_turn",
      content: [{ type: "text", text: "Rasmda kafe menyusi bor" }], usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { "content-type": "application/json" } });
  }
  throw new Error("Testda tashqi ulanish: " + u);
};
const { createBot } = require("../bot");

const OWNER = 111, CLIENT = 333;
function make() {
  const mem = new Map();
  const store = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v), snapshot: () => ({ olingan: "", data: {} }) };
  calls.length = 0; aiReqs.length = 0;
  const bot = createBot({ token: "1:T", ownerChatId: String(OWNER), publicUrl: "", services: [], readOrders: () => [], writeOrders: () => {}, store });
  bot.store = store;
  return bot;
}
let uid = 1;
const upd = (from, extra) => ({ update_id: uid++, message: { message_id: 500 + uid, date: 0, chat: { id: from, type: "private" }, from: { id: from, is_bot: false, first_name: from === OWNER ? "Men" : "Mijoz" }, ...extra } });
const photo = [{ file_id: "kichik", file_unique_id: "k", width: 90, height: 90, file_size: 1000 }, { file_id: "katta", file_unique_id: "b", width: 1280, height: 960, file_size: 90000 }];
const of = (method, to) => calls.filter(c => c.method === method && (to == null || String(c.body.chat_id) === String(to)));

test("mijoz rasm yubordi → egasiga nusxa + izoh (blok bilan); AI rasmni ko'rib javob beradi, rasm tarixga yozilmaydi", async () => {
  const bot = make();
  await bot.handleUpdate(upd(CLIENT, { photo, caption: "Shu menyuga sayt qilsa bo'ladimi?" }));
  const cp = of("copyMessage", OWNER);
  assert.strictEqual(cp.length, 1);
  assert.strictEqual(cp[0].body.from_chat_id, CLIENT);
  const note = of("sendMessage", OWNER).pop().body.text;
  assert.match(note, /\[🖼 rasm\] Shu menyuga/);
  assert.match(note, new RegExp(`/blok_${CLIENT}`));
  assert.strictEqual(of("getFile")[0].body.file_id, "katta");
  assert.strictEqual(aiReqs.length, 1);
  const last = aiReqs[0].messages.pop();
  assert.ok(last.content.some(b => b.type === "image" && b.source.media_type === "image/jpeg"));
  assert.match(of("sendMessage", CLIENT).pop().body.text, /kafe menyusi/);
  // Keyingi matnli savolda rasm qayta yuborilmaydi (faqat «[mijoz rasm yubordi]» belgisi)
  await bot.handleUpdate(upd(CLIENT, { text: "Narxi qancha?" }));
  const hist = aiReqs[1].messages;
  assert.ok(hist.every(m => typeof m.content === "string" || !m.content.some?.(b => b.type === "image")));
  assert.match(JSON.stringify(hist), /mijoz rasm yubordi/);
});

test("mijoz video / ovoz / fayl yubordi → egasiga nusxa, mijozga «Qabul qilindi», AI chaqirilmaydi", async () => {
  const bot = make();
  for (const m of [{ video: { file_id: "v", file_unique_id: "v", duration: 3, width: 1, height: 1 } }, { voice: { file_id: "o", file_unique_id: "o", duration: 2 } },
                   { document: { file_id: "d", file_unique_id: "d", file_name: "tz.pdf", mime_type: "application/pdf" } }]) {
    await bot.handleUpdate(upd(CLIENT, m));
  }
  assert.strictEqual(of("copyMessage", OWNER).length, 3);
  assert.strictEqual(aiReqs.length, 0);
  assert.ok(of("sendMessage", CLIENT).every(c => /Qabul qilindi/.test(c.body.text)));
  assert.match(of("sendMessage", OWNER).map(c => c.body.text).join("\n"), /🎬 video[\s\S]*🎙 ovozli xabar[\s\S]*📎 fayl/);
});

test("egasi mijoz xabariga (izohga yoki nusxaga) reply qilib rasm yuborsa — mijozga boradi", async () => {
  const bot = make();
  await bot.handleUpdate(upd(CLIENT, { photo, caption: "logo" }));
  const ids = Object.entries(bot.store.get("bot-forwardlar", {})).filter(([, v]) => v.c === CLIENT).map(([k]) => Number(k));
  assert.strictEqual(ids.length, 2, "nusxa ham, izoh ham mijozga bog'langan");
  for (const id of ids) {
    calls.length = 0;
    await bot.handleUpdate(upd(OWNER, { photo, caption: "Mana dizayn", reply_to_message: { message_id: id } }));
    const back = of("copyMessage", CLIENT);
    assert.strictEqual(back.length, 1);
    assert.strictEqual(String(back[0].body.from_chat_id), String(OWNER));
    assert.match(of("sendMessage", OWNER).pop().body.text, /mijozga yuborildi/);
  }
});

test("egasi reply qilmasdan rasm yuborsa — maslahat, hech kimga ketmaydi", async () => {
  const bot = make();
  await bot.handleUpdate(upd(OWNER, { photo }));
  assert.strictEqual(of("copyMessage").length, 0);
  assert.match(of("sendMessage", OWNER).pop().body.text, /reply qilib yuboring/);
});

test("AI kunlik chegarasi tugagach rasmga ham AI'siz javob", async () => {
  const bot = make();
  for (let i = 0; i < 3; i++) await bot.handleUpdate(upd(CLIENT, { photo }));
  assert.strictEqual(aiReqs.length, 2);
  assert.match(of("sendMessage", CLIENT).pop().body.text, /Qabul qilindi/);
});

test("buyurtma holati xabarida kabinet — bot ichida ochiladigan tugma (Mini App), oddiy havola emas", async () => {
  calls.length = 0;
  const mem = new Map(), store = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v), snapshot: () => ({ olingan: "", data: {} }) };
  const bot = createBot({ token: "1:T", ownerChatId: String(OWNER), publicUrl: "https://sayt.uz/", services: [], readOrders: () => [], writeOrders: () => {}, store });
  const r = await bot.notifyStatus({ code: "A1", serviceName: "Sayt", status: "jarayonda", tgUserId: CLIENT, lang: "ru" });
  assert.equal(r.ok, true);
  const m = of("sendMessage", CLIENT).pop().body;
  assert.doesNotMatch(m.text, /kabinet\.html/, "havola matnda qolmasin");
  const btn = m.reply_markup.inline_keyboard[0][0];
  assert.equal(btn.text, "📋 Открыть кабинет");
  assert.equal(btn.web_app.url, "https://sayt.uz/kabinet.html?lang=ru&tg=1");
  // https bo'lmasa (masalan, kompyuterda sinov) Telegram web_app'ni qabul qilmaydi — oddiy havola qoladi
  const local = createBot({ token: "1:T", ownerChatId: String(OWNER), publicUrl: "http://localhost:3000", services: [], readOrders: () => [], writeOrders: () => {}, store });
  await local.notifyStatus({ code: "A2", serviceName: "Sayt", status: "jarayonda", tgUserId: CLIENT, lang: "uz" });
  const m2 = of("sendMessage", CLIENT).pop().body;
  assert.match(m2.text, /http:\/\/localhost:3000\/kabinet\.html\?lang=uz/);
  assert.equal(m2.reply_markup, undefined);
});
