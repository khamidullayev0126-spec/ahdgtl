// Tekshir — firibgarlikka qarshi Telegram bot. Asosiy fayl.
// 1-bosqich: /start, til tanlash, /til, /yordam. 6-bosqich: baza, /stats, /export. 7-bosqich: shikoyatlar, raqamlar.
// 8-bosqich: guruh rejimi (/tekshir, /sozlama, avtomatik ogohlantirish). 9-bosqich: AI.
// 10-bosqich: /demo, /maslahat, so'rovlar chegarasi (daqiqasiga 10), serverda ishlash (webhook).
// Ishga tushirish: npm start   (avval .env faylida BOT_TOKEN bo'lishi kerak)

// .env faylini doim loyiha papkasidan o'qiymiz (terminal qaysi papkada bo'lishidan qat'i nazar)
const path = require("path");
const fs = require("fs");
const ENV_PATH = path.join(__dirname, "..", ".env");
require("dotenv").config({ path: ENV_PATH });
const { Bot, Api, InlineKeyboard, InputFile, webhookCallback } = require("grammy");
const { t, LANGS, WEB_LANGS, dict, DEFAULT_LANG } = require("./i18n");
const { extractUrls, checkUrls } = require("./checkers/url");
const { combineAll } = require("./scoring");
const { analyzeText } = require("./checkers/text");
const { checkFile } = require("./checkers/file");
const { buildReply, buildGroupReply, buildMe, esc } = require("./reply");
const { badges } = require("./badges");
const { createLimiter } = require("./ratelimit");
const { openDb, toCsv, DEFAULT_PATH } = require("./db");
const { restore, createBackup } = require("./backup");
const { createQala, createQalaHttp } = require("./qala");
const { createTips } = require("./tips");
const { isAdmin, adminIds, formatStats } = require("./admin");
const cache = require("./cache");
const xato = require("./xato-xabar");
const { extractNumbers, reportPoints } = require("./checkers/numbers");
const crypto = require("crypto");
const { aiCheck, aiImage, enabled: aiEnabled } = require("./checkers/ai");
const { readQr } = require("./checkers/qr");
const quiz = require("./quiz");
const voiceChk = require("./checkers/voice");

// Til tanlash tugmalari: har bir til — alohida qator
function langKeyboard() {
  const kb = new InlineKeyboard();
  for (const lang of LANGS) kb.text(t(lang, "lang_name"), `lang:${lang}`).row();
  return kb;
}

// Botni yaratuvchi funksiya. Testlarda ham shundan foydalanamiz (shuning uchun alohida).
// deps.download(file_id) — faylni xotiraga yuklab beradi. Testlarda soxtasi beriladi (internetsiz).
// deps.db — baza. Berilmasa, vaqtinchalik (xotiradagi) baza ochiladi — testlar uchun qulay.
function createBot(token, options = {}, deps = {}) {
  const bot = new Bot(token, options);
  const db = deps.db || openDb(":memory:");
  const tips = createTips(db.raw);
  // Foydalanuvchi tili endi BAZADA saqlanadi — bot qayta ishga tushsa ham eslab qoladi
  const getLang = id => db.getLang(id);
  // Faylni Telegram serveridan XOTIRAGA yuklaymiz (diskka yozilmaydi, ishga tushirilmaydi) — faqat hash uchun
  const download = deps.download || (async fileId => {
    const file = await bot.api.getFile(fileId);
    const res = await fetch(`https://api.telegram.org/file/bot${token}/${file.file_path}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return Buffer.from(await res.arrayBuffer());
  });

  // ---------- So'rovlar chegarasi (10-bosqich) ----------
  // Shaxsiy chat: bitta odam daqiqasiga RATE_LIMIT (10) ta xabar. Oshsa — bir marta ogohlantiramiz, keyin jim.
  // Guruh: daqiqasiga GROUP_RATE_LIMIT (30) ta xabar tekshiriladi, qolgani jim o'tkazib yuboriladi.
  // Adminlar (ADMIN_IDS) cheklanmaydi.
  const userLimit = createLimiter({ limit: Number(process.env.RATE_LIMIT || 10) });
  const groupLimit = createLimiter({ limit: Number(process.env.GROUP_RATE_LIMIT || 30) });
  bot.use(async (ctx, next) => {
    if (!ctx.message || !ctx.from) return next();
    if (ctx.chat.type === "private") {
      if (isAdmin(ctx.from.id)) return next();
      const r = userLimit.hit(ctx.from.id);
      if (r.ok) return next();
      if (r.warn) await ctx.reply(t(getLang(ctx.from.id), "rate_limited"));
      return;
    }
    if (isGroup(ctx)) return groupLimit.hit(ctx.chat.id).ok ? next() : undefined;
    return next();
  });

  // /start — til tanlanmagan bo'lsa, avval tilni so'raymiz
  bot.command("start", async ctx => {
    if (isGroup(ctx)) return ctx.reply(t(groupOf(ctx).lang, "group_welcome"), { parse_mode: "HTML" });
    // Qayerdan kelgani: t.me/bot?start=kanal → "kanal". Faqat harf/raqam, ism saqlanmaydi
    const src = String(ctx.match || "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24) || "start";
    try { db.noteSource(ctx.from.id, src); } catch (e) { console.error("Manba:", e.message); }
    const lang = getLang(ctx.from.id);
    if (!lang) return ctx.reply(t("uz-latn", "choose_lang"), { reply_markup: langKeyboard() });
    if (src === "men") return replyMe(ctx, lang);                       // guruhdagi «📊 Ochish» tugmasidan
    await ctx.reply(t(lang, "welcome"), { parse_mode: "HTML" });
  });

  // Yangi nishon olinsa — qisqa tabrik (tekshiruvdan keyin). Xato bo'lsa — jim (asosiy javob allaqachon ketgan).
  const earnedBadges = id => { try { return badges(db.userStats(id)).earned; } catch { return null; } };
  async function congratulate(ctx, lang, before) {
    const after = before && earnedBadges(ctx.from.id);
    const fresh = after ? after.filter(b => !before.includes(b)) : [];
    if (fresh.length) await ctx.reply(t(lang, "badge_new", { name: fresh.map(b => t(lang, "badge_" + b)).join(", ") }), { parse_mode: "HTML" }).catch(() => {});
  }

  // /men — mening statistikam va nishonlarim. Faqat shaxsiy chatda (guruhda boshqalar ko'rmasin).
  function replyMe(ctx, lang) {
    const { text, reply_markup } = buildMe(lang, db.userStats(ctx.from.id), ctx.me.username);
    return ctx.reply(text, { parse_mode: "HTML", reply_markup });
  }
  bot.command(["men", "me"], ctx => {
    if (ctx.chat.type !== "private") {
      const lang = isGroup(ctx) ? groupOf(ctx).lang : DEFAULT_LANG;
      return ctx.reply(t(lang, "me_private"), { parse_mode: "HTML", reply_markup: new InlineKeyboard().url(t(lang, "me_open"), `https://t.me/${ctx.me.username}?start=men`) });
    }
    const lang = getLang(ctx.from.id);
    if (!lang) return ctx.reply(t("uz-latn", "choose_lang"), { reply_markup: langKeyboard() });
    return replyMe(ctx, lang);
  });

  // /til — tilni qayta tanlash
  bot.command("til", ctx => ctx.reply(t("uz-latn", "choose_lang"), { reply_markup: langKeyboard() }));

  // /yordam — qanday ishlatish
  bot.command(["yordam", "help"], ctx => isGroup(ctx)
    ? ctx.reply(t(groupOf(ctx).lang, "group_welcome"), { parse_mode: "HTML" })
    : ctx.reply(t(getLang(ctx.from.id), "help"), { parse_mode: "HTML" }));

  // Til tugmasi bosilganda: callback_data = "lang:uz-latn"
  bot.callbackQuery(/^lang:(.+)$/, async ctx => {
    const lang = ctx.match[1];
    if (!LANGS.includes(lang)) return ctx.answerCallbackQuery();   // noto'g'ri qiymat — e'tibor bermaymiz
    db.setLang(ctx.from.id, lang);
    await ctx.answerCallbackQuery({ text: t(lang, "lang_saved") });  // tepada qisqa xabarcha
    await ctx.editMessageText(t(lang, "lang_saved"));                // tugmalar o'rniga tasdiq
    await ctx.reply(t(lang, "welcome"), { parse_mode: "HTML" });
  });

  // /stats — faqat adminlar uchun (ADMIN_IDS). Boshqalarga bot jim turadi — buyruq borligi ham bilinmasin
  bot.command("stats", async ctx => {
    if (ctx.chat.type !== "private" || !isAdmin(ctx.from.id)) return;   // statistika guruhda ko'rinmasin
    // Oxirida — baza qayerda turibdi (serverda /var/data bo'lmasa, qayta ishga tushganda o'chadi)
    const where = db.file === ":memory:" ? "xotirada (vaqtinchalik)" : db.file;
    const safe = db.file.startsWith("/var/data") ? "✅ doimiy disk" : "⚠️ vaqtinchalik — server qayta ishga tushsa o'chadi";
    const st = db.stats();
    // Guruhlardagi a'zolar soni — Telegram'dan so'raymiz (ism emas, faqat son)
    await Promise.all(st.groupsList.map(async g => { try { g.members = await ctx.api.getChatMemberCount(g.chat_id); } catch { /* bot chiqarilgan bo'lsa */ } }));
    await ctx.reply(formatStats(st) + `\n\n📂 Baza: <code>${where}</code>\n${safe}`, { parse_mode: "HTML" });
  });

  // /export — oxirgi 30 kunlik tekshiruvlar CSV faylda (Excel'da ochiladi). Foydalanuvchi ID'si va matn YO'Q
  // /export 7 — oxirgi 7 kun
  bot.command("export", async ctx => {
    if (ctx.chat.type !== "private" || !isAdmin(ctx.from.id)) return;
    const days = Math.min(365, Math.max(1, parseInt(ctx.match, 10) || 30));
    const rows = db.exportRows(days);
    const name = `tekshir-${new Date().toISOString().slice(0, 10)}.csv`;
    await ctx.replyWithDocument(new InputFile(Buffer.from(toCsv(rows), "utf8"), name), { caption: `📄 Oxirgi ${days} kun: ${rows.length} ta tekshiruv` });
  });

  // ---------- Shikoyatlar (7-bosqich) ----------
  // Tugma bosilganda raqamning o'zini qayta so'ramaslik uchun, tekshiruv paytida faqat HASH'larni
  // xotirada 24 soat ushlab turamiz: kod -> { targets: [{hash, kind}], owner, until, markup }
  // Raqamning o'zi bu yerda ham, bazada ham saqlanmaydi.
  const pending = new Map();
  const PENDING_TTL = 24 * 60 * 60 * 1000;
  function remember(targets, owner) {
    const now = Date.now();
    if (pending.size > 5000) for (const [k, v] of pending) if (v.until < now || pending.size > 5000) pending.delete(k);
    const id = crypto.randomBytes(6).toString("base64url");     // 8 belgi — callback_data 64 baytdan oshmasin
    pending.set(id, { targets, owner, until: now + PENDING_TTL });
    return id;
  }
  // owner = null — guruh xabari: guruhdagi har kim shikoyat qila oladi (har biri faqat bir marta)
  const getPending = (id, userId) => { const p = pending.get(id); return p && p.until > Date.now() && (p.owner === null || p.owner === userId) ? p : null; };

  // 1-qadam: "📢 Shikoyat qilish" → tasodifan bosilmasin, tasdiqlash tugmalarini ko'rsatamiz
  // Tugma tili: shaxsiy tanlangan til, bo'lmasa — guruh tili
  const cbLang = ctx => getLang(ctx.from.id) || (isGroup(ctx) ? groupOf(ctx).lang : undefined);
  bot.callbackQuery(/^rep:(.+)$/, async ctx => {
    const lang = cbLang(ctx);
    const p = getPending(ctx.match[1], ctx.from.id);
    if (!p) return ctx.answerCallbackQuery({ text: t(lang, "report_expired"), show_alert: true });
    p.markup = p.markup || ctx.callbackQuery.message?.reply_markup;   // "Bekor qilish" bosilsa — asl tugmalarni qaytaramiz
    await ctx.answerCallbackQuery({ text: t(lang, "report_ask"), show_alert: true });
    await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard()
      .text(t(lang, "btn_report_yes"), `repy:${ctx.match[1]}`).text(t(lang, "btn_report_no"), `repn:${ctx.match[1]}`) }).catch(() => {});
  });

  // 2-qadam: "Ha" → shikoyatlar bazaga yoziladi (bir odam — bitta raqamga bir marta)
  bot.callbackQuery(/^repy:(.+)$/, async ctx => {
    const lang = cbLang(ctx);
    const p = getPending(ctx.match[1], ctx.from.id);
    if (!p) return ctx.answerCallbackQuery({ text: t(lang, "report_expired"), show_alert: true });
    const results = p.targets.map(x => db.addReport(x.hash, x.kind, ctx.from.id));
    const key = results.includes("ok") ? "report_ok" : results.includes("limit") ? "report_limit" : "report_dup";
    await ctx.answerCallbackQuery({ text: t(lang, key), show_alert: true });
    if (p.owner === null) {                                       // guruh: boshqalar ham shikoyat qila olsin — asl tugmalar qaytadi
      if (p.markup) await ctx.editMessageReplyMarkup({ reply_markup: p.markup }).catch(() => {});
      return;
    }
    pending.delete(ctx.match[1]);
    await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard().text(t(lang, "btn_report_done"), "noop") }).catch(() => {});
  });

  // "Bekor qilish" → asl tugmalar qaytadi
  bot.callbackQuery(/^repn:(.+)$/, async ctx => {
    const p = getPending(ctx.match[1], ctx.from.id);
    await ctx.answerCallbackQuery();
    if (p?.markup) await ctx.editMessageReplyMarkup({ reply_markup: p.markup }).catch(() => {});
  });
  bot.callbackQuery("noop", ctx => ctx.answerCallbackQuery());

  // ---------- Tahlil: shaxsiy chat va guruh uchun umumiy ----------
  // Xabardagi havola, matn, fayl va raqamlarni tekshiradi. Matn bazaga YOZILMAYDI.
  // opts.ai — AI tahlilini ham ishlatish (shaxsiy chat va /tekshir). Guruhdagi har bir xabar uchun — yo'q (narx).
  // opts.fast = true — faqat ichki qoidalar (internetsiz, ~0.1 s). Natijada pending: tashqi tekshiruv kerakmi.
  async function analyze(m, userId, chatType, opts = {}) {
    const text = m.text || m.caption || "";
    const doc = m.document;                                    // fayl (APK, PDF, ZIP va h.k.)
    const urls = extractUrls(text, m.entities || m.caption_entities);
    const textRes = analyzeText(text, { senders: senders(m) });
    // Qoidalar o'zi aniq 🔴 topgan bo'lsa, AI'ga pul sarflamaymiz
    const textScore = textRes.reasons.reduce((a, x) => a + x.points, 0);
    const useAi = opts.ai && textScore < 70 && !opts.fast;
    const fileMeta = doc && { name: doc.file_name || "", mime: doc.mime_type || "", size: doc.file_size || 0 };
    // Havolalar, fayl va AI bir vaqtda tekshiriladi, keyin natijalar birlashtiriladi
    const [urlRes, fileRes, aiRes] = await Promise.all([
      urls.length ? checkUrls(urls, { fast: opts.fast }) : [],
      doc ? checkFile(fileMeta, opts.download === null ? null : (opts.download || (() => download(doc.file_id))), { fast: opts.fast, sha: opts.sha }) : null,
      useAi ? aiCheck(text, opts.lang, userId).catch(() => null) : null
    ]);
    // Keyingi (to'liq) bosqichda nimadir o'zgarishi mumkinmi? Kalit yo'q bo'lsa — kutishning ma'nosi yo'q
    const extKeys = !!(process.env.SAFE_BROWSING_KEY || process.env.VIRUSTOTAL_KEY);
    const pending = !!opts.fast && (
      urlRes.some(r => r.pending || (extKeys && !r.trusted && r.host)) ||
      (doc && !!process.env.VIRUSTOTAL_KEY && fileMeta.size <= 20 * 1024 * 1024) ||
      (opts.ai && textScore < 70 && aiEnabled() && text.trim().length >= 25));
    // 7-bosqich: raqamlar va saytlar ustidan shikoyatlar soni. Bazadan faqat HASH bo'yicha qidiramiz.
    const targets = [], numbers = [], extra = [];
    if (db.canHash()) {
      for (const n of extractNumbers(text)) {
        const hash = db.hash(n.digits);
        const count = db.reportCount(hash);
        targets.push({ hash, kind: n.kind });
        numbers.push({ masked: n.masked, count });
        // Shikoyatlar ballga ham ta'sir qiladi, lekin o'zi yolg'iz "🔴" bermaydi (eng ko'pi 50)
        if (count) extra.push({ host: "", reasons: [{ code: "num_reports", points: reportPoints(count), vars: { n: count }, hidden: true }] });
      }
      for (const r of urlRes) {
        if (!r.host || r.trusted) continue;                     // rasmiy saytlarga shikoyat qilinmaydi
        const hash = db.hashDomain(r.host);
        const count = db.reportCount(hash);
        targets.push({ hash, kind: "domain" });
        if (count) r.reasons.push({ code: "url_reports", points: reportPoints(count), vars: { n: count } });
      }
    }
    if (aiRes) extra.push(aiRes);
    if (opts.extra) extra.push(...opts.extra);                // skrinshot: AI rasmdan chiqargan baho
    const result = combineAll(urlRes, textRes, fileRes, extra);
    // Bazaga faqat natija yoziladi — xabar matni ham, to'liq havola ham YOZILMAYDI
    if (opts.log !== false) try {
      db.logCheck({ userId, chatType, result, hasText: !!text.trim(), hosts: urlRes.map(r => r.host) });
    } catch (e) { console.error("Baza (logCheck):", e.message); }   // baza xatosi javobga xalaqit bermasin
    return { result, numbers, targets, pending, hosts: urlRes.map(r => r.host) };
  }

  // Forward qilingan xabar SHAXSIY akkauntdan bo'lsa — uning @nomi va ismi (soxta «yordam» akkauntini tanish uchun).
  // Kanal va guruhlardan forward — hisobga olinmaydi (rasmiy kanallar ham bor). Hech narsa saqlanmaydi.
  function senders(m) {
    const o = m.forward_origin;
    if (o?.type === "user" && o.sender_user && !o.sender_user.is_bot) {
      const u = o.sender_user;
      return [{ username: u.username || "", name: [u.first_name, u.last_name].filter(Boolean).join(" ") }];
    }
    if (o?.type === "hidden_user") return [{ name: o.sender_user_name || "" }];
    return [];
  }

  // ---------- Tez javob (2 bosqich) ----------
  // 1) Ichki qoidalar bilan DARHOL javob (~1 s), pastida "⏳ qo'shimcha tekshirilmoqda".
  // 2) Google, VirusTotal, AI javob bergach — o'sha xabarni yangilaymiz.
  // Qoidalar o'zi 🔴 topgan bo'lsa yoki tashqi tekshiruv kerak bo'lmasa — 2-bosqich yo'q.
  async function replyChecked(ctx, m, { lang, chatType, owner, replyTo }) {
    const t0 = Date.now();
    const opts = { ai: true, lang };
    const fast = await analyze(m, ctx.from.id, chatType, { ...opts, fast: true, log: false });
    const slow = fast.pending && fast.result.level !== "danger";
    const reportId = fast.targets.length ? remember(fast.targets, owner) : null;
    const send = { parse_mode: "HTML", link_preview_options: { is_disabled: true } };
    const first = buildReply(lang, fast.result, ctx.me.username, { numbers: fast.numbers, reportId });
    const sent = await ctx.reply(first.text + (slow ? "\n\n" + t(lang, "pending") : ""),
      { ...send, reply_markup: first.reply_markup, reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } });
    const t1 = Date.now() - t0;
    if (!slow) {
      try { db.logCheck({ userId: ctx.from.id, chatType, result: fast.result, hasText: !!(m.text || m.caption || "").trim(), hosts: fast.hosts }); } catch (e) { console.error("Baza (logCheck):", e.message); }
      console.log(`⏱ javob: ${t1} ms`);
      return;
    }
    const full = await analyze(m, ctx.from.id, chatType, opts);
    const fin = buildReply(lang, full.result, ctx.me.username, { numbers: full.numbers, reportId });
    await ctx.api.editMessageText(sent.chat.id, sent.message_id, fin.text, { ...send, reply_markup: fin.reply_markup })
      .catch(e => { if (!/not modified/.test(e.message)) console.error("Yangilab bo'lmadi:", e.message); });
    console.log(`⏱ javob: ${t1} ms, to'liq: ${Date.now() - t0} ms`);
  }

  // ---------- Ovozli xabar (ixtiyoriy, src/checkers/voice.js) ----------
  // Kalit bo'lmasa — avvalgidek faqat yo'riqnoma (ovoz yuklab olinmaydi). Kalit bo'lsa — ovoz XOTIRADA matnga
  // aylantiriladi va oddiy matndek tekshiriladi. Na ovoz, na matn saqlanmaydi.
  const transcribe = deps.transcribe || ((buf, mime) => voiceChk.transcribe(buf, mime));
  const sttOn = () => !!deps.transcribe || voiceChk.enabled();
  async function replyVoice(ctx, m, lang) {
    const v = voiceChk.voiceOf(m);
    const help = () => ctx.reply(t(lang, "voice_help"), { parse_mode: "HTML" });
    if (!v || !sttOn()) return help();
    if (!voiceChk.fits(v)) return ctx.reply(t(lang, "voice_too_long", { sec: voiceChk.MAX_SEC }) + "\n\n" + t(lang, "voice_help"), { parse_mode: "HTML" });
    let said = "";
    try { said = await transcribe(await download(v.fileId), v.mime); } catch (e) { console.error("Ovoz:", e.message); }
    if (!said) return help();
    const shown = said.length > 400 ? said.slice(0, 400) + "…" : said;
    await ctx.reply(t(lang, "voice_heard", { text: esc(shown) }), { parse_mode: "HTML", reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } });
    return replyChecked(ctx, { text: said, message_id: m.message_id }, { lang, chatType: "private", owner: ctx.from.id, replyTo: m.message_id });
  }

  // ---------- Skrinshot (rasm) tekshiruvi ----------
  // Rasm XOTIRAGA yuklanadi: QR kod shu serverda o'qiladi, yozuvni esa AI o'qiydi va baholaydi (bitta so'rov).
  // So'ng o'qilgan matn odatdagidek tekshiriladi: so'zlar, havolalar, raqamlar. Rasm ham, matn ham SAQLANMAYDI.
  const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"];
  const MAX_IMAGE = 5 * 1024 * 1024;
  function imageOf(m) {
    if (m.photo?.length) {
      const ok = m.photo.filter(p => (!p.file_size || p.file_size <= MAX_IMAGE) && Math.max(p.width, p.height) <= 2560);
      return (ok.length ? ok : m.photo)[(ok.length ? ok : m.photo).length - 1].file_id;
    }
    const d = m.document;
    if (d && IMAGE_MIME.includes(d.mime_type) && (d.file_size || 0) <= MAX_IMAGE) return d.file_id;
    return null;
  }

  async function replyPhoto(ctx, m, { lang, chatType, owner, replyTo }) {
    const send = { parse_mode: "HTML", link_preview_options: { is_disabled: true } };
    const wait = await ctx.reply(t(lang, "photo_reading"), { ...send, reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } });
    const edit = (text, reply_markup) => ctx.api.editMessageText(wait.chat.id, wait.message_id, text, { ...send, reply_markup })
      .catch(e => { if (!/not modified/.test(e.message)) console.error("Yangilab bo'lmadi:", e.message); });
    let buf;
    try { buf = await download(imageOf(m)); } catch (e) { console.error("Rasm yuklanmadi:", e.message); return edit(t(lang, "photo_fail")); }
    const qr = readQr(buf);
    const img = await aiImage(buf, lang, ctx.from.id);
    buf = null;
    const read = img.status === "ok";
    const parts = [m.caption || "", read ? img.text : "", qr || ""].filter(s => s.trim());
    if (!parts.length) return edit(t(lang, read ? "photo_empty" : "photo_no_ai"));
    const msg = { text: parts.join("\n"), entities: m.caption_entities };
    const { result, numbers, targets } = await analyze(msg, ctx.from.id, chatType, { lang, extra: img.result ? [img.result] : [] });
    const reportId = targets.length ? remember(targets, owner) : null;
    const r = buildReply(lang, result, ctx.me.username, { numbers, reportId });
    let head = t(lang, "photo_header");
    if (qr) head += "\n" + t(lang, "photo_qr", { qr: `<code>${esc(qr.length > 80 ? qr.slice(0, 80) + "…" : qr)}</code>` });
    if (!read) head += "\n" + t(lang, "photo_unread");
    return edit(head + "\n\n" + r.text, r.reply_markup);
  }

  // ---------- Inline rejim: istalgan chatda «@bot <havola yoki xabar>» ----------
  // Faqat ichki qoidalar (tez, internetsiz) — Telegram har bir harf uchun so'rov yuboradi.
  // Matn ham, natija ham bazaga YOZILMAYDI (har bir harf statistikani buzmasin). BotFather → /setinline kerak.
  const inlineLimit = createLimiter({ limit: Number(process.env.INLINE_RATE_LIMIT || 40) });
  bot.on("inline_query", async ctx => {
    const from = ctx.inlineQuery.from;
    const lang = getLang(from.id) || (/^ru|^be|^kk/.test(from.language_code || "") ? "ru" : DEFAULT_LANG);
    const q = ctx.inlineQuery.query.trim().slice(0, 1000);
    const opts = { cache_time: 0, is_personal: true };
    if (q.length < 3) {
      return ctx.answerInlineQuery([{ type: "article", id: "help", title: t(lang, "inline_hint_title"), description: t(lang, "inline_hint_desc"),
        input_message_content: { message_text: t(lang, "inline_hint_msg", { bot: ctx.me.username }), parse_mode: "HTML" } }], opts);
    }
    if (!isAdmin(from.id) && !inlineLimit.hit(from.id).ok) return ctx.answerInlineQuery([], opts);
    const { result } = await analyze({ text: q }, from.id, "inline", { fast: true, log: false, download: null });
    const reply = buildReply(lang, result, ctx.me.username, {});
    const why = result.reasons.filter(r => !r.hidden && r.points > 0)[0];
    const id = crypto.createHash("sha1").update(q).digest("hex").slice(0, 32);
    return ctx.answerInlineQuery([{
      type: "article", id,
      title: plain(t(lang, `level_${result.level}`)),
      description: why ? plain(t(lang, why.code, why.vars || {})) : t(lang, "inline_send"),
      input_message_content: { message_text: reply.text + "\n\n" + t(lang, "inline_footer", { bot: ctx.me.username }), parse_mode: "HTML", link_preview_options: { is_disabled: true } }
    }], opts);
  });

  // ---------- 8-bosqich: GURUH REJIMI ----------
  const isGroup = ctx => ["group", "supergroup"].includes(ctx.chat?.type);
  // Guruh bazada bo'lmasa (bot 8-bosqichdan oldin qo'shilgan bo'lsa) — hozir qo'shamiz
  const groupOf = ctx => db.getGroup(ctx.chat.id) || db.addGroup(ctx.chat.id, ctx.chat.title);

  // Guruh admini ekanini tekshirish (sozlamalarni faqat adminlar o'zgartiradi)
  async function isGroupAdmin(ctx) {
    if (ctx.message?.sender_chat?.id === ctx.chat.id) return true;    // yashirin (anonim) admin
    try {
      const mbr = await ctx.api.getChatMember(ctx.chat.id, ctx.from.id);
      return ["creator", "administrator"].includes(mbr.status);
    } catch { return false; }
  }

  // Bot guruhga qo'shilganda — salomlashadi va qanday ishlashini tushuntiradi. Chiqarilsa — o'chiriladi
  bot.on("my_chat_member", async ctx => {
    // Zaxira kanali: bot yopiq kanalga admin qilinsa — ID'sini adminlarga yuboramiz (BACKUP_CHAT_ID uchun)
    if (ctx.chat?.type === "channel" && ctx.myChatMember.new_chat_member.status === "administrator") {
      console.log(`📦 Kanal: «${ctx.chat.title}» ID: ${ctx.chat.id}`);
      for (const id of adminIds()) await ctx.api.sendMessage(id, `📦 Meni «${ctx.chat.title}» kanaliga admin qildingiz.\n\nZaxira uchun Render → Environment ga qo'shing:\n<code>BACKUP_CHAT_ID=${ctx.chat.id}</code>`, { parse_mode: "HTML" }).catch(() => {});
      return;
    }
    if (!isGroup(ctx)) return;
    const was = ctx.myChatMember.old_chat_member.status, now = ctx.myChatMember.new_chat_member.status;
    const inside = st => ["member", "administrator", "creator"].includes(st);
    if (inside(now) && !inside(was)) {
      const g = db.addGroup(ctx.chat.id, ctx.chat.title);
      await ctx.reply(t(g.lang, "group_welcome"), { parse_mode: "HTML" });
    } else if (!inside(now) && inside(was)) db.removeGroup(ctx.chat.id);
  });

  // Sozlamalar oynasi
  function settingsView(g) {
    const L = g.lang;
    const text = t(L, "group_settings", {
      state: t(L, g.enabled ? "gs_on" : "gs_off"),
      mode: t(L, g.mode === "danger" ? "gs_mode_danger" : "gs_mode_suspicious"),
      del: t(L, g.delete_danger ? "gs_yes" : "gs_no"),
      lang: t(L, "lang_name")
    });
    const kb = new InlineKeyboard()
      .text(t(L, g.enabled ? "btn_gs_pause" : "btn_gs_resume"), `gs:enabled:${g.enabled ? 0 : 1}`).row()
      .text(t(L, "btn_gs_mode"), `gs:mode:${g.mode === "danger" ? "suspicious" : "danger"}`).row()
      .text(t(L, "btn_gs_del"), `gs:delete_danger:${g.delete_danger ? 0 : 1}`).row();
    for (const l of LANGS) kb.text(t(l, "lang_name"), `gs:lang:${l}`);
    return { text, reply_markup: kb };
  }

  // /sozlama — guruh sozlamalari (faqat guruh adminlari)
  bot.command("sozlama", async ctx => {
    if (!isGroup(ctx)) return ctx.reply(t(getLang(ctx.from.id), "group_only"));
    const g = groupOf(ctx);
    if (!(await isGroupAdmin(ctx))) return ctx.reply(t(g.lang, "group_admin_only"));
    const v = settingsView(g);
    await ctx.reply(v.text, { parse_mode: "HTML", reply_markup: v.reply_markup });
  });

  bot.callbackQuery(/^gs:(enabled|mode|delete_danger|lang):(.+)$/, async ctx => {
    if (!isGroup(ctx)) return ctx.answerCallbackQuery();
    const g0 = groupOf(ctx);
    if (!(await isGroupAdmin(ctx))) return ctx.answerCallbackQuery({ text: t(g0.lang, "group_admin_only"), show_alert: true });
    const [, field, raw] = ctx.match;
    const ok = { enabled: ["0", "1"], delete_danger: ["0", "1"], mode: ["danger", "suspicious"], lang: LANGS }[field];
    if (!ok.includes(raw)) return ctx.answerCallbackQuery();
    const g = db.setGroup(ctx.chat.id, field, ["enabled", "delete_danger"].includes(field) ? Number(raw) : raw);
    await ctx.answerCallbackQuery({ text: t(g.lang, "group_saved") });
    const v = settingsView(g);
    await ctx.editMessageText(v.text, { parse_mode: "HTML", reply_markup: v.reply_markup }).catch(() => {});
  });

  // /tekshir — guruhda shubhali xabarga JAVOB (reply) qilib yoziladi. Natija har doim chiqadi (✅ ham)
  bot.command("tekshir", async ctx => {
    const target = ctx.message.reply_to_message;
    const lang = isGroup(ctx) ? groupOf(ctx).lang : getLang(ctx.from.id);
    if (!target || (!(target.text || target.caption || "").trim() && !target.document && !target.photo))
      return ctx.reply(t(lang, "group_tekshir_hint"), { parse_mode: "HTML" });
    const where = { lang, chatType: isGroup(ctx) ? "group" : "private", owner: isGroup(ctx) ? null : ctx.from.id, replyTo: target.message_id };
    if (imageOf(target)) return replyPhoto(ctx, target, where);
    await replyChecked(ctx, target, { lang, chatType: isGroup(ctx) ? "group" : "private", owner: isGroup(ctx) ? null : ctx.from.id, replyTo: target.message_id });
  });

  // Guruhdagi oddiy xabarlar: jim tekshiradi, faqat xavf bo'lsa ogohlantiradi (✅ uchun guruhni to'ldirmaydi)
  async function onGroupMessage(ctx) {
    const m = ctx.message;
    if (m.from?.is_bot) return;                                         // boshqa botlarga e'tibor bermaymiz
    const text = m.text || m.caption || "";
    if (!text.trim() && !m.document) return;
    const g = groupOf(ctx);
    if (!g.enabled) return;
    const { result, numbers, targets } = await analyze(m, m.from?.id, "group");
    const warn = result.level === "danger" || (result.level === "suspicious" && g.mode !== "danger");
    db.groupCounted(ctx.chat.id, warn);
    if (!warn) return;

    // 🔴 va sozlamada yoqilgan bo'lsa — xabarni o'chiramiz (bot admin bo'lib, huquqi bo'lsa)
    let deleted = false;
    if (result.level === "danger" && g.delete_danger) {
      try { await ctx.deleteMessage(); deleted = true; } catch (e) { console.error("O'chirib bo'lmadi:", e.message); }
    }
    const reportId = targets.length ? remember(targets, null) : null;   // guruhda har kim shikoyat qila oladi
    const { text: answer, reply_markup } = buildGroupReply(g.lang, result, ctx.me.username, { numbers, reportId, deleted, name: m.from?.first_name });
    await ctx.reply(answer, { parse_mode: "HTML", reply_markup, link_preview_options: { is_disabled: true },
      ...(deleted ? {} : { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } }) });
  }

  // ---------- /demo — o'quv namunalari (10-bosqich) ----------
  // Bot haqiqiy havolani ochmaydi va faylni yubormaydi: namuna faqat MATN sifatida ko'rsatiladi,
  // keyin xuddi oddiy tekshiruvdek tahlil qilinadi. Statistikaga yozilmaydi, AI ishlatilmaydi.
  const langOf = ctx => isGroup(ctx) ? groupOf(ctx).lang : (getLang(ctx.from.id) || DEFAULT_LANG);
  const DEMO_APK = path.join(__dirname, "..", "demo", "Rasmlar.apk");
  const demoMenu = lang => new InlineKeyboard()
    .text(t(lang, "demo_btn_sms"), "demo:sms").row()
    .text(t(lang, "demo_btn_link"), "demo:link").row()
    .text(t(lang, "demo_btn_file"), "demo:file");
  bot.command("demo", ctx => { if (ctx.chat.type === "private") { try { db.noteSource(ctx.from.id, "demo"); } catch { /* statistika — muhim emas */ } } const lang = langOf(ctx); return ctx.reply(t(lang, "demo_intro"), { parse_mode: "HTML", reply_markup: demoMenu(lang) }); });
  bot.callbackQuery("demo:menu", async ctx => {
    const lang = cbLang(ctx) || DEFAULT_LANG;
    await ctx.answerCallbackQuery();
    await ctx.reply(t(lang, "demo_intro"), { parse_mode: "HTML", reply_markup: demoMenu(lang) });
  });
  bot.callbackQuery(/^demo:(sms|link|file)$/, async ctx => {
    const lang = cbLang(ctx) || DEFAULT_LANG;
    await ctx.answerCallbackQuery();
    const kind = ctx.match[1];
    let m, dl;
    if (kind === "file") {
      const buf = fs.readFileSync(DEMO_APK);             // zararsiz matnli fayl — faqat hash uchun o'qiladi
      m = { caption: t(lang, "demo_file"), document: { file_name: "Rasmlar.apk", mime_type: "application/vnd.android.package-archive", file_size: buf.length, file_id: "demo" } };
      dl = async () => buf;
      await ctx.reply(`${t(lang, "demo_sample")}

📎 <b>Rasmlar.apk</b>
<code>${esc(m.caption)}</code>`, { parse_mode: "HTML" });
    } else {
      m = { text: t(lang, kind === "sms" ? "demo_sms" : "demo_link") };
      // <code> ichida — havola bosiladigan bo'lmaydi
      await ctx.reply(`${t(lang, "demo_sample")}

<code>${esc(m.text)}</code>`, { parse_mode: "HTML", link_preview_options: { is_disabled: true } });
    }
    const { result, numbers } = await analyze(m, ctx.from.id, "demo", { log: false, download: dl });
    const { text: answer } = buildReply(lang, result, ctx.me.username, { numbers });
    await ctx.reply(answer, { parse_mode: "HTML", reply_markup: new InlineKeyboard().text(t(lang, "btn_demo_more"), "demo:menu"), link_preview_options: { is_disabled: true } });
  });

  // ---------- /viktorina — "Firibgarlikni top" o'yini (src/quiz.js) ----------
  // Holat tugmada: qz:<qadam>:<ball>:<s|f> — javob, qzn:<qadam>:<ball> — keyingi savol, qze:<ball> — natija.
  const quizSend = async (ctx, view, edit) => {
    const opt = { parse_mode: "HTML", reply_markup: view.markup, link_preview_options: { is_disabled: true } };
    if (edit) { try { return await ctx.editMessageText(view.text, opt); } catch { /* eski xabar — yangisini yuboramiz */ } }
    return ctx.reply(view.text, opt);
  };
  bot.command(["viktorina", "quiz"], ctx => { if (ctx.chat.type === "private") { try { db.noteSource(ctx.from.id, "quiz"); } catch { /* statistika — muhim emas */ } } return quizSend(ctx, quiz.intro(langOf(ctx)), false); });
  bot.callbackQuery(/^qzn:(\d+):(\d+)$/, async ctx => {
    await ctx.answerCallbackQuery().catch(() => {});
    const step = Number(ctx.match[1]), score = Number(ctx.match[2]);
    if (!quiz.valid(step, score)) return;
    return quizSend(ctx, quiz.question(langOf(ctx), step, score), true);
  });
  bot.callbackQuery(/^qz:(\d+):(\d+):([sf])$/, async ctx => {
    const step = Number(ctx.match[1]), score = Number(ctx.match[2]);
    if (!quiz.valid(step, score)) return ctx.answerCallbackQuery().catch(() => {});
    const r = quiz.answer(langOf(ctx), step, score, ctx.match[3]);
    await ctx.answerCallbackQuery({ text: r.ok ? "✅" : "❌" }).catch(() => {});
    return quizSend(ctx, r, true);
  });
  bot.callbackQuery(/^qze:(\d+)$/, async ctx => {
    await ctx.answerCallbackQuery().catch(() => {});
    const score = Number(ctx.match[1]);
    if (!(score >= 0 && score <= quiz.Q.length)) return;
    return quizSend(ctx, quiz.finish(langOf(ctx), score), true);
  });

  // ---------- /maslahat — xavfsizlik maslahatlari ----------
  const tipsOf = lang => (dict[lang] || dict[DEFAULT_LANG]).tips;
  function tipView(lang, i) {
    const tips = tipsOf(lang), n = tips.length;
    i = ((i % n) + n) % n;
    return { text: `💡 ${i + 1}/${n}\n\n${tips[i]}`, reply_markup: new InlineKeyboard().text(t(lang, "btn_tip_next"), `tip:${(i + 1) % n}`) };
  }
  bot.command("maslahat", ctx => {
    const lang = langOf(ctx);
    const v = tipView(lang, Math.floor(Math.random() * tipsOf(lang).length));
    return ctx.reply(v.text, { reply_markup: v.reply_markup });
  });
  bot.callbackQuery(/^tip:(\d+)$/, async ctx => {
    const v = tipView(cbLang(ctx) || DEFAULT_LANG, Number(ctx.match[1]));
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(v.text, { reply_markup: v.reply_markup }).catch(() => {});
  });

  // ---------- Kunlik maslahatlar (har kuni 10:00 da, takrorlanmaydi) ----------
  const TIPMSG = {
    off: { "uz-latn": "🔕 Kunlik maslahatlar o'chirildi. Qayta yoqish: /maslahat_yoq", "uz-cyrl": "🔕 Кунлик маслаҳатлар ўчирилди. Қайта ёқиш: /maslahat_yoq", ru: "🔕 Ежедневные советы отключены. Включить снова: /maslahat_yoq" },
    on: { "uz-latn": "🔔 Kunlik maslahatlar yoqildi! Har kuni soat 10:00 da bitta yangi maslahat keladi.", "uz-cyrl": "🔔 Кунлик маслаҳатлар ёқилди! Ҳар куни соат 10:00 да битта янги маслаҳат келади.", ru: "🔔 Ежедневные советы включены! Каждый день в 10:00 — один новый совет." },
    onBtn: { "uz-latn": "🔔 Qayta yoqish", "uz-cyrl": "🔔 Қайта ёқиш", ru: "🔔 Включить снова" }
  };
  const tm = (k, lang) => TIPMSG[k][lang] || TIPMSG[k]["uz-latn"];
  bot.command("maslahat_ochir", ctx => { if (ctx.chat.type !== "private") return; tips.setEnabled(ctx.from.id, false); return ctx.reply(tm("off", langOf(ctx))); });
  bot.command("maslahat_yoq", ctx => { if (ctx.chat.type !== "private") return; tips.setEnabled(ctx.from.id, true); return ctx.reply(tm("on", langOf(ctx))); });
  bot.callbackQuery(/^tipsub:(on|off)$/, async ctx => {
    const on = ctx.match[1] === "on", lang = cbLang(ctx) || DEFAULT_LANG;
    tips.setEnabled(ctx.from.id, on);
    await ctx.answerCallbackQuery({ text: tm(on ? "on" : "off", lang).slice(0, 190) });
    await ctx.editMessageReplyMarkup({ reply_markup: on ? { inline_keyboard: [[{ text: tips.format({ uz_t: "", uz_x: "" }, lang).off, callback_data: "tipsub:off" }]] }
      : new InlineKeyboard().text(tm("onBtn", lang), "tipsub:on") }).catch(() => {});
  });
  // Admin: /maslahat_qosh 🔐 Sarlavha | Matn  [|| Ruscha sarlavha | Ruscha matn]
  bot.command("maslahat_qosh", ctx => {
    if (ctx.chat.type !== "private" || !isAdmin(ctx.from.id)) return;
    const raw = String(ctx.match || "").trim();
    const [uz, ru] = raw.split("||").map(x => x && x.trim());
    const [t1, x1] = (uz || "").split("|").map(x => x && x.trim());
    if (!t1 || !x1) return ctx.reply("Format:\n/maslahat_qosh 🔐 Sarlavha | Matn\nIxtiyoriy ruscha: … || Заголовок | Текст");
    const m = t1.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u);
    const [r1, r2] = (ru || "").split("|").map(x => x && x.trim());
    const r = tips.add({ icon: m ? m[1] : "💡", uz_t: m ? m[2] : t1, uz_x: x1, ru_t: r1 || null, ru_x: r2 || null, src: "admin" });
    if (!r.ok) return ctx.reply(r.reason === "dup" ? `⚠️ Bunga o'xshash maslahat bor: «${r.like.uz_t}»` : "⚠️ Sarlavha 4–80, matn 15–400 belgi bo'lsin.");
    const st = tips.stats();
    return ctx.reply(`✅ Qo'shildi! Jami faol maslahatlar: ${st.active}`);
  });
  bot.command("maslahat_stat", ctx => {
    if (ctx.chat.type !== "private" || !isAdmin(ctx.from.id)) return;
    const st = tips.stats();
    return ctx.reply(`💡 Maslahatlar\nFaol: ${st.active} · Tasdiq kutmoqda: ${st.pending}\nYuborilgan: ${st.sent} · O'chirganlar: ${st.off}`);
  });
  bot.callbackQuery(/^tip(ok|no):([\w-]+)$/, async ctx => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCallbackQuery();
    const t = ctx.match[1] === "ok" ? tips.approve(ctx.match[2]) : tips.reject(ctx.match[2]);
    await ctx.answerCallbackQuery({ text: t ? (ctx.match[1] === "ok" ? "✅ Qo'shildi" : "❌ Rad etildi") : "Allaqachon ko'rib chiqilgan" });
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } }).catch(() => {});
  });

  // ---------- Boshqa har qanday xabar ----------
  // ---------- Oila himoyasi (Tekshir Android ilovasi, 7-bosqich) ----------
  // /oila — kod beradi; yaqinining telefonidagi ilova kodni kiritadi; xavf aniqlansa — shu chatga ogohlantirish.
  // Xabarning matni, raqamlar, ilova nomlari kelmaydi va saqlanmaydi — faqat «nima turdagi xavf».
  bot.command("oila", async ctx => {
    if (ctx.chat.type !== "private") return ctx.reply(t(langOf(ctx), "family_private"));
    try { db.noteSource(ctx.from.id, "oila"); } catch { /* statistika — muhim emas */ }
    const lang = langOf(ctx);
    const code = db.familyCode(ctx.from.id);
    const list = db.familyList(ctx.from.id);
    const listText = list.length ? t(lang, "family_list", { list: list.map(f => "• " + esc(f.label || t(lang, "family_default_name")) + (f.alerts ? ` — 🚨 ${f.alerts}` : "")).join("\n") }) : "";
    await ctx.reply(t(lang, "family_intro", { code }) + listText, { parse_mode: "HTML" });
  });
  // /oila_hisobot — haftalik oila hisobotini yoqish / o'chirish
  bot.command("oila_hisobot", ctx => {
    if (ctx.chat.type !== "private") return;
    const off = !db.familyReportIsOff(ctx.from.id);
    db.familyReportOff(ctx.from.id, off);
    return ctx.reply(t(langOf(ctx), off ? "family_week_off" : "family_week_on"));
  });
  bot.callbackQuery("fwoff", async ctx => {
    db.familyReportOff(ctx.from.id, true);
    await ctx.answerCallbackQuery({ text: t(getLang(ctx.from.id) || DEFAULT_LANG, "family_week_off"), show_alert: true });
    await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
  });

  bot.command("oila_ochir", ctx => ctx.chat.type === "private"
    ? ctx.reply(t(langOf(ctx), "family_removed", { n: db.familyRemoveAll(ctx.from.id) }))
    : undefined);

  bot.on("message", async ctx => {
    if (isGroup(ctx)) return onGroupMessage(ctx);
    if (ctx.chat.type !== "private") return;          // kanallar va h.k. — e'tibor bermaymiz
    let lang = getLang(ctx.from.id);
    // AUTO_LANG=1 (bepul serverda): baza o'chib ketgan bo'lsa ham tilni qayta so'ramaymiz —
    // Telegram ilovasining tilidan taxmin qilamiz (rus/ukrain/qozoq → rus, qolgani → o'zbek). /til bilan o'zgartirsa bo'ladi.
    if (!lang) { try { db.noteSource(ctx.from.id, "xabar"); } catch { /* statistika — muhim emas */ } }
    if (!lang && process.env.AUTO_LANG === "1") {
      lang = ["ru", "uk", "be", "kk"].includes(ctx.from.language_code) ? "ru" : "uz-latn";
      db.setLang(ctx.from.id, lang);
    }
    if (!lang) return ctx.reply(t("uz-latn", "choose_lang"), { reply_markup: langKeyboard() });

    // Matn oddiy xabarda "text"da, rasm/fayl ostidagi yozuvda esa "caption"da bo'ladi
    const m = ctx.message;
    const text = m.text || m.caption || "";
    // Ovozli xabar: ovozni tekshira olmaymiz (va yuklab olmaymiz) — AI bilan soxta ovoz firibgarligidan himoya yo'riqnomasi
    if (!text.trim() && (m.voice || m.audio || m.video_note)) return replyVoice(ctx, m, lang);
    if (!text.trim() && !m.document && !imageOf(m)) return ctx.reply(t(lang, "no_text"));   // stiker va h.k.

    const before = earnedBadges(ctx.from.id);
    const where = { lang, chatType: "private", owner: ctx.from.id, replyTo: m.message_id };
    if (imageOf(m)) await replyPhoto(ctx, m, where);
    else await replyChecked(ctx, m, where);
    await congratulate(ctx, lang, before);
  });

  // Xato bo'lsa — bot to'xtab qolmasin: log'ga yozamiz, foydalanuvchiga yumshoq javob
  bot.catch(async err => {
    console.error("Bot xatosi:", err.error?.message || err.message);
    xato.report(err.error || err, "bot (Telegram xabari)");
    try { await err.ctx.reply(t(getLang(err.ctx.from?.id), "error")); } catch { /* javob ham yuborilmasa — jim */ }
  });

  const familyLimit = createLimiter({ limit: 10, windowMs: 60 * 60 * 1000 });   // bitta telefondan soatiga 10 ta ogohlantirish
  const KINDS = ["message", "app", "apk", "call"];
  /** Ilova kodni yuboradi → { token } yoki null. */
  bot.tips = tips;
  bot.familyLink = async (code, label) => {
    if (!/^\d{6}$/.test(String(code || ""))) return null;
    const r = db.familyLink(code, String(label || "").replace(/[<>&]/g, "").trim());
    if (!r) return null;
    const lang = getLang(r.chatId) || DEFAULT_LANG;
    const name = esc(String(label || "").trim().slice(0, 30)) || t(lang, "family_default_name");
    try { await bot.api.sendMessage(r.chatId, t(lang, "family_linked", { name }), { parse_mode: "HTML" }); } catch (e) { console.error("Oila:", e.message); }
    return { token: r.token };
  };
  /** Haftalik oila hisoboti: dushanba 10:00 dan (Toshkent) seshanba oxirigacha — server uxlab qolgan bo'lsa ham yetib boradi.
   *  Har bir ota-onaga haftasiga 1 marta. Faqat sonlar: qaysi telefonda nechta xavf (turi bo'yicha). */
  bot.familyWeekly = async ({ now = Date.now(), pause = 50 } = {}) => {
    const local = new Date(now + 5 * 60 * 60 * 1000), dow = local.getUTCDay(), hour = local.getUTCHours();
    if (!((dow === 1 && hour >= 10) || dow === 2)) return { sent: 0, skip: true };
    const monday = new Date(local.getTime() - ((dow + 6) % 7) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const weekNo = Math.floor(Date.parse(monday) / (7 * 24 * 60 * 60 * 1000));
    let sent = 0;
    for (const r of db.familyWeekly(monday, now)) {
      const lang = getLang(r.chat_id) || DEFAULT_LANG;
      let bad = false;
      const rows = r.phones.map(p => {
        const name = esc(p.label || t(lang, "family_default_name"));
        const list = ["message", "app", "apk", "call"].filter(k => p.counts[k]).map(k => t(lang, "family_k_" + k, { n: p.counts[k] }));
        if (list.length) bad = true;
        return list.length ? t(lang, "family_week_bad", { name, list: list.join(", ") }) : t(lang, "family_week_ok", { name });
      });
      const text = [t(lang, "family_week_title"), "", ...rows, "", bad ? t(lang, "family_week_call") : t(lang, "family_week_tip_" + (weekNo % 4 + 1)), "", t(lang, "family_week_note")].join("\n");
      try {
        await bot.api.sendMessage(r.chat_id, text, { parse_mode: "HTML", reply_markup: new InlineKeyboard().text(t(lang, "btn_family_week_off"), "fwoff") });
        sent++;
      } catch (e) { console.error("Oila hisoboti:", e.message); }
      db.familyReported(r.chat_id, monday);                 // xato bo'lsa ham (masalan, botni bloklagan) — qayta urinmaymiz
      if (pause) await new Promise(res => setTimeout(res, pause));
    }
    return { sent };
  };

  /** Xavf aniqlandi → ota-onaga xabar. Natija: "ok" | "unknown" | "limit" | "bad". */
  bot.familyAlert = async ({ token, kind, source } = {}) => {
    if (!KINDS.includes(kind)) return "bad";
    const f = db.familyByToken(token);
    if (!f) return "unknown";
    if (!familyLimit.hit(f.id).ok) return "limit";
    const lang = getLang(f.chat_id) || DEFAULT_LANG;
    const name = esc(f.label || t(lang, "family_default_name"));
    const src = esc(String(source || "").replace(/[<>&]/g, "").slice(0, 30)) || "SMS";
    await bot.api.sendMessage(f.chat_id, t(lang, "family_alert", { name, what: t(lang, "family_w_" + kind, { src }) }), { parse_mode: "HTML" });
    db.familyAlerted(f.id, Date.now(), kind);
    return "ok";
  };

  // ---------- Ilova uchun tekshiruv (10-bosqichdan keyin: AHdigital va Tekshir ilovalari) ----------
  // Kiradi: { text, file: { name, size, mime, sha256 }, lang }. Fayl o'zi kelmaydi — faqat nomi va hash'i.
  // Chiqadi: oddiy matnlar (HTML'siz), ilova o'zi chizadi. Matn saqlanmaydi, faqat natija (chat_type = "app").
  const plain = s => String(s).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  bot.checkForApp = async ({ text = "", file = null, lang = "uz-latn", app = "" } = {}) => {
    if (!WEB_LANGS.includes(lang)) lang = "uz-latn";     // en — faqat veb-ilova uchun
    text = String(text).slice(0, 4000);
    const m = { text };
    let opts = { lang, log: true };
    if (file && file.name) {
      m.document = { file_name: String(file.name).slice(0, 200), mime_type: String(file.mime || "").slice(0, 100), file_size: Number(file.size) || 0, file_id: "app" };
      opts.download = null;
      opts.sha = String(file.sha256 || "");
    }
    const r = await analyze(m, null, app === "tekshir" ? "tekshir-app" : "app", opts);
    const reply = buildReply(lang, r.result, "x", { numbers: r.numbers });
    const parts = plain(reply.text).split("\n\n");
    return {
      level: r.result.level, score: r.result.score,
      title: t(lang, `level_${r.result.level}`),
      reasons: r.result.reasons.filter(x => !x.hidden).slice(0, 5).map(x => plain(t(lang, x.code, x.vars || {}))),
      advice: (parts.find(p => p.startsWith(t(lang, "what_to_do"))) || "").split("\n").slice(1),
      numbers: r.numbers
    };
  };

  bot.db = db;          // testlar va ishga tushirish uchun
  return bot;
}

// Fayl to'g'ridan-to'g'ri ishga tushirilganda (npm start) — botni ishga tushiramiz.
// Testlar esa faqat createBot'ni chaqiradi, internetga ulanmaydi.
if (require.main === module) {
  // Xato bo'lsa — adminlarga (ADMIN_IDS) Telegram'da qisqa xabar (xato-xabar.js)
  xato.configure({ token: process.env.BOT_TOKEN, chatIds: adminIds(), name: "Tekshir bot" });
  // Oxirgi himoya: kutilmagan xato bot jarayonini o'chirib qo'ymasin
  process.on("unhandledRejection", e => { console.error("unhandledRejection:", e && e.message); xato.report(e, "unhandledRejection"); });
  // Ushlanmagan xato: jarayon baribir buzilgan — xabar yuborib, 3 soniyadan keyin to'xtaymiz (Render qayta ishga tushiradi)
  process.on("uncaughtException", e => {
    console.error("uncaughtException:", e && e.stack || e);
    xato.report(e, "uncaughtException").finally(() => setTimeout(() => process.exit(1), 3000).unref());
  });
  if (!process.env.BOT_TOKEN) {
    // Aniq sababni aytamiz — qayerdan qidirganimizni ham ko'rsatamiz
    console.error("❌ BOT_TOKEN topilmadi.");
    console.error("   Qidirilgan fayl: " + ENV_PATH);
    if (!fs.existsSync(ENV_PATH)) {
      console.error("   Sabab: bu papkada .env fayli YO'Q.");
      const ex = path.join(__dirname, "..", ".env.example");
      if (fs.existsSync(ex) && /BOT_TOKEN=\S+/.test(fs.readFileSync(ex, "utf8")))
        console.error("   Token .env.example ichiga yozilgan ko'rinadi — uni .env ga ko'chiring.");
      if (fs.existsSync(ENV_PATH + ".txt")) console.error("   .env.txt bor — nomidan .txt ni olib tashlang.");
    } else {
      console.error("   Sabab: .env bor, lekin ichida BOT_TOKEN=... qatori bo'sh yoki noto'g'ri yozilgan.");
      console.error("   To'g'ri ko'rinish: BOT_TOKEN=1234567890:AAH...  (bo'shliqsiz, qo'shtirnoqsiz)");
    }
    process.exit(1);
  }
  if (!process.env.AI_API_KEY && !process.env.ANTHROPIC_API_KEY) console.warn("ℹ️  AI_API_KEY yo'q — AI tahlili o'chiq, bot qoidalar bilan ishlaydi.");
  if (!process.env.HASH_SALT) console.warn("⚠️  HASH_SALT yo'q — raqam tekshiruvi va shikoyatlar o'chiq. .env ga qo'shing (README).");
  main().catch(e => { console.error("❌ Ishga tushmadi:", e.message); process.exit(1); });
}

// Telegram serveridagi faylni xotiraga yuklash (zaxirani tiklash uchun)
async function downloadFile(api, fileId) {
  const f = await api.getFile(fileId);
  const r = await fetch(`https://api.telegram.org/file/bot${process.env.BOT_TOKEN}/${f.file_path}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return Buffer.from(await r.arrayBuffer());
}

async function main() {
  // 0) Bepul serverda disk har qayta ishga tushishda tozalanadi — avval Telegram'dagi zaxiradan tiklaymiz
  const dbPath = process.env.DB_PATH || DEFAULT_PATH;
  const backupChat = process.env.BACKUP_CHAT_ID;
  let backupOk = !!backupChat;
  if (backupChat) {
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      const api = new Api(process.env.BOT_TOKEN);
      const ok = await restore(api, backupChat, dbPath, id => downloadFile(api, id));
      console.log(ok ? "📦 Baza zaxiradan tiklandi" : "📦 Zaxira hali yo'q — yangi baza bilan boshlaymiz");
    } catch (e) {
      backupOk = false;   // tiklab bo'lmadi — bo'sh baza bilan eski yaxshi nusxani ustidan yozib yubormaylik
      console.error("❌ Zaxiradan tiklab bo'lmadi:", e.message, "— bu safar zaxiraga yozilmaydi");
    }
  } else console.warn("ℹ️  BACKUP_CHAT_ID yo'q — bepul serverda baza qayta ishga tushganda o'chadi (README: «Baza zaxirasi»).");
  const db = openDb(dbPath);
  { const st = db.stats(); console.log(`📂 Baza: ${dbPath} — ${st.users} foydalanuvchi, ${st.checks} tekshiruv${process.env.DB_PATH ? "" : " (DB_PATH o'rnatilmagan!)"}`); }
  cache.attach(db);                       // VirusTotal/Google javoblari endi bazada ham saqlanadi
  db.cachePurge();                        // muddati o'tgan kesh yozuvlarini tozalaymiz
  setInterval(() => db.cachePurge(), 6 * 60 * 60 * 1000).unref();
  const bot = createBot(process.env.BOT_TOKEN, {}, { db });
  // Zaxira: har 5 daqiqada (o'zgargan bo'lsa) va to'xtashdan oldin
  const backup = backupOk ? createBackup(bot.api, backupChat, db) : null;
  if (backup) backup.start();
  const onStop = async () => { if (backup) await backup.run(); try { db.close(); } catch { /* allaqachon yopilgan */ } };
  // To'xtatilganda: zaxira, keyin bazani to'g'ri yopamiz
  for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, async () => { try { await bot.stop(); } catch { /* ishlamayotgan bo'lsa */ } await onStop(); process.exit(0); });
  // Telegram'dagi "/" menyusida ko'rinadigan buyruqlar
  bot.api.setMyCommands([
    { command: "start", description: "Boshlash" },
    { command: "yordam", description: "Qanday ishlatish" },
    { command: "demo", description: "Namunalar: firibgarlar qanday yozadi" },
    { command: "viktorina", description: "O'yin: firibgarlikni top!" },
    { command: "maslahat", description: "Xavfsizlik maslahati" },
    { command: "men", description: "Mening statistikam va nishonlarim" },
    { command: "oila", description: "Oila himoyasi — yaqiningiz telefoni" },
    { command: "oila_hisobot", description: "Haftalik oila hisobotini yoqish / o'chirish" },
    { command: "til", description: "Tilni o'zgartirish / Сменить язык" }
  ]).catch(e => console.error("Buyruqlar menyusi:", e.message));
  // Telegram'i rus tilida bo'lganlar uchun menyu
  bot.api.setMyCommands([
    { command: "start", description: "Начать" },
    { command: "yordam", description: "Как пользоваться" },
    { command: "demo", description: "Примеры: как пишут мошенники" },
    { command: "viktorina", description: "Игра: найди мошенника!" },
    { command: "maslahat", description: "Совет по безопасности" },
    { command: "men", description: "Моя статистика и значки" },
    { command: "oila", description: "Защита семьи — телефон близкого" },
    { command: "oila_hisobot", description: "Еженедельный семейный отчёт: вкл / выкл" },
    { command: "til", description: "Сменить язык / Tilni o'zgartirish" }
  ], { language_code: "ru" }).catch(e => console.error("Buyruqlar menyusi (ru):", e.message));
  // Guruhlardagi "/" menyusi
  bot.api.setMyCommands([
    { command: "tekshir", description: "Xabarga javob qilib yozing — tekshiraman" },
    { command: "sozlama", description: "Guruh sozlamalari (adminlar)" }
  ], { scope: { type: "all_group_chats" } }).catch(e => console.error("Guruh menyusi:", e.message));
  // Kunlik maslahatlar: har 5 daqiqada tekshiramiz, soat 10:00 dan keyin bugun olmaganlarga yuboramiz
  const tipsAi = (() => { const key = process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY; if (!key) return null; const A = require("@anthropic-ai/sdk"); return new (A.default || A)({ apiKey: key, timeout: 30000, maxRetries: 1 }); })();
  let tipsBusy = false;
  const tipsTick = async () => {
    if (tipsBusy) return; tipsBusy = true;
    try { const r = await bot.tips.runDaily({ api: bot.api, admins: adminIds(), ai: tipsAi, model: process.env.AI_TIPS_MODEL || "claude-haiku-5-5" }); if (r.sent || r.off || r.empty) console.log("💡 Kunlik maslahat:", JSON.stringify(r)); }
    catch (e) { console.error("💡 Kunlik maslahat xatosi:", e.message); } finally { tipsBusy = false; }
  };
  setTimeout(tipsTick, 60 * 1000).unref(); setInterval(tipsTick, 5 * 60 * 1000).unref();
  // Haftalik oila hisoboti: har 10 daqiqada tekshiramiz (dushanba 10:00 dan keyin yuboriladi)
  let weeklyBusy = false;
  const weeklyTick = async () => {
    if (weeklyBusy) return; weeklyBusy = true;
    try { const r = await bot.familyWeekly(); if (r.sent) console.log("📊 Oila hisoboti:", r.sent); }
    catch (e) { console.error("📊 Oila hisoboti xatosi:", e.message); } finally { weeklyBusy = false; }
  };
  setTimeout(weeklyTick, 90 * 1000).unref(); setInterval(weeklyTick, 10 * 60 * 1000).unref();
  // Long polling: bot o'zi Telegram'dan yangi xabarlarni so'rab turadi (kompyuterda ishlatish uchun qulay)
  // Serverda (Render) — WEBHOOK: Telegram xabarlarni o'zi bizning manzilga yuboradi.
  // Kompyuterda — LONG POLLING: bot o'zi Telegram'dan so'rab turadi.
  const base = process.env.WEBHOOK_URL || process.env.RENDER_EXTERNAL_URL;
  if (base) startWebhook(bot, db, base.replace(/\/$/, ""), undefined, onStop);
  else bot.start({ onStart: info => console.log(`✅ @${info.username} ishga tushdi. To'xtatish: Ctrl + C`) });
}

// ---------- Tekshir ilovasi (PWA): app/ papkasidagi fayllar ----------
// Bosh sahifa "/" — ilova. "/share?text=..." — boshqa ilovadan «Ulashish → Tekshir» (o'sha sahifa ochiladi).
const APP_DIR = path.join(__dirname, "..", "app");
const APP_TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
// Havola ?lang=en bilan ulashilsa — Telegram/Instagram inglizcha sarlavha va rasmni ko'rsin:
// sahifadagi <!--og:uz-->…<!--/og:uz--> bloki o'rniga <!--og:en … /og:en--> bloki qo'yiladi.
function ogLang(url) { return /[?&]lang=en(&|$)/.test(String(url || "")) ? "en" : "uz"; }
function localizeHtml(html, lang) {
  if (lang !== "en") return html;
  return html.replace(/<!--og:uz-->[\s\S]*?<!--\/og:uz-->\n?/, "").replace(/<!--og:en\n([\s\S]*?)\n\/og:en-->/, "$1").replace('<html lang="uz">', '<html lang="en">');
}
// Fayl o'qilmasa server yiqilmaydi — 404
function pipeFile(res, file, headers) {
  const st = fs.createReadStream(file);
  st.on("error", () => { if (!res.headersSent) { res.writeHead(404); res.end(); } else res.destroy(); });
  st.on("open", () => { res.writeHead(200, headers); st.pipe(res); });
}
function sendHtml(res, file, url, headers) {
  if (ogLang(url) === "en") { res.writeHead(200, headers); return res.end(localizeHtml(fs.readFileSync(file, "utf8"), "en")); }
  pipeFile(res, file, headers);
}

function serveApp(req, res) {
  let p; try { p = decodeURIComponent((req.url || "/").split("?")[0]); } catch { return false; }   // buzuq manzil (masalan /%E0) — 404
  if (p === "/" || p === "/share") p = "/index.html";
  if (p.includes("..") || !/^\/[a-z0-9._-]+$/i.test(p)) return false;      // faqat app/ ichidagi oddiy fayl nomlari
  const file = path.join(APP_DIR, p), ext = path.extname(p);
  if (!APP_TYPES[ext] || !fs.existsSync(file)) return false;
  const immutable = ext === ".png" || ext === ".svg";
  sendHtml(res, file, ext === ".html" ? req.url : "", { "Content-Type": APP_TYPES[ext], "Cache-Control": immutable ? "public, max-age=604800" : "no-cache",
    "X-Content-Type-Options": "nosniff", ...(ext === ".html" ? { "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" } : {}) });
  return true;
}

// ---------- /api/statistika — firibgarlik turlari (faqat sonlar, 10 daqiqalik kesh) ----------
let statsCache = { at: 0, body: "" };
function apiStats(db, res, now = Date.now()) {
  if (now - statsCache.at > 10 * 60 * 1000 || !statsCache.body) statsCache = { at: now, body: JSON.stringify(db.scamTypes(30, now)) };
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=600", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff" });
  res.end(statsCache.body);
}

// ---------- /api/check — ilovalar uchun ----------
// Faqat ruxsat etilgan saytlardan (CORS), bitta IP'dan daqiqasiga 10 ta so'rov, 16 KB dan katta so'rov yo'q.
const APP_ORIGINS = () => (process.env.APP_ORIGINS || "https://ah-digital.uz,https://www.ah-digital.uz,https://ahdigital.onrender.com").split(",").map(s => s.trim());
const apiLimit = createLimiter({ limit: 10 });
async function apiCheck(bot, req, res) {
  const origin = req.headers.origin || "";
  // O'z manzilimizdan (Tekshir ilovasi shu serverda) yoki ruxsat etilgan saytlardan
  const self = origin && req.headers.host && (origin === "https://" + req.headers.host || origin === "http://" + req.headers.host);
  const allowed = self || APP_ORIGINS().includes(origin);
  const send = (code, obj) => {
    res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
      ...(allowed ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } : {}) });
    res.end(obj === undefined ? "" : JSON.stringify(obj));
  };
  if (req.method === "OPTIONS") return send(allowed ? 204 : 403);
  if (req.method !== "POST") return send(405, { error: "POST kerak" });
  if (origin && !allowed) return send(403, { error: "ruxsat yo'q" });
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (!apiLimit.hit(ip).ok) return send(429, { error: "juda tez" });
  let body = "";
  for await (const chunk of req) { body += chunk; if (body.length > 16 * 1024) return send(413, { error: "juda katta" }); }
  let data;
  try { data = JSON.parse(body || "{}"); } catch { return send(400, { error: "JSON xato" }); }
  if (!String(data.text || "").trim() && !(data.file && data.file.name)) return send(400, { error: "bo'sh" });
  try { send(200, await bot.checkForApp(data)); }
  catch (e) { console.error("API:", e.message); xato.report(e, "/api/check"); send(500, { error: "xato" }); }
}

// ---------- /api/family/* — Tekshir Android ilovasi (oila himoyasi) ----------
// link: { code, label } → { token };  alert: { token, kind, source } → { ok }.  IP bo'yicha daqiqasiga 10 ta.
const familyApiLimit = createLimiter({ limit: 10 });
async function apiFamily(bot, req, res, action) {
  const send = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
  if (req.method !== "POST") return send(405, { error: "POST kerak" });
  if (req.headers.origin) return send(403, { error: "ruxsat yo'q" });      // faqat ilovadan (brauzerdan emas)
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (!familyApiLimit.hit(ip).ok) return send(429, { error: "juda tez" });
  let body = "";
  for await (const chunk of req) { body += chunk; if (body.length > 2048) return send(413, { error: "juda katta" }); }
  let data;
  try { data = JSON.parse(body || "{}"); } catch { return send(400, { error: "JSON xato" }); }
  try {
    if (action === "link") {
      const r = await bot.familyLink(data.code, data.label);
      return r ? send(200, r) : send(404, { error: "kod noto'g'ri yoki eskirgan" });
    }
    const r = await bot.familyAlert(data);
    return send({ ok: 200, unknown: 404, limit: 429, bad: 400 }[r], { ok: r === "ok", result: r });
  } catch (e) { console.error("Oila API:", e.message); xato.report(e, "/api/family/" + action); send(500, { error: "xato" }); }
}

// ---------- Webhook rejimi (serverda) ----------
// Telegram faqat maxfiy kalit (secret_token) bilan kelgan so'rovlarni qabul qilamiz — begona odam soxta xabar yubora olmaydi.
function startWebhook(bot, db, base, port = Number(process.env.PORT || 3000), onStop = null) {
  const http = require("http");
  const crypto = require("crypto");
  const secret = process.env.WEBHOOK_SECRET || crypto.createHash("sha256").update("tekshir:" + process.env.BOT_TOKEN).digest("hex").slice(0, 48);
  const hookPath = "/telegram/" + secret.slice(0, 16);
  // Tekshiruv 25 soniyadan oshsa ham Telegram'ga "qabul qildim" deymiz — aks holda u xabarni qayta yuboradi
  const handle = webhookCallback(bot, "http", { secretToken: secret, onTimeout: "return", timeoutMilliseconds: 25000 });
  // «Parol qal'asi» o'yini: sahifa /qala, API /api/qala/* (jadvallar shu bazada — zaxiraga ham tushadi)
  const qalaApi = createQalaHttp(createQala(db.raw), createLimiter);
  const QALA_HTML = path.join(__dirname, "..", "qala", "index.html");
  const server = http.createServer((req, res) => {
   try {
    // Google Play (TWA): ilova shu sayt egasiniki ekanini tasdiqlash. Render → Environment: ANDROID_PACKAGE, ANDROID_SHA256
    if (req.method === "GET" && req.url === "/.well-known/assetlinks.json") {
      const pkg = process.env.ANDROID_PACKAGE, sha = process.env.ANDROID_SHA256;
      res.writeHead(pkg && sha ? 200 : 404, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(pkg && sha ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: sha.split(",").map(x => x.trim()) } }] : []));
    }
    if (req.method === "GET" && /^\/qala\/?(\?.*)?$/.test(req.url) && fs.existsSync(QALA_HTML)) {
      return sendHtml(res, QALA_HTML, req.url, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" });
    }
    const qf = { "/qala/icon.svg": "image/svg+xml", "/qala/manifest.webmanifest": "application/manifest+json", "/qala/og.png": "image/png", "/qala/og-en.png": "image/png" }[req.url];
    if (req.method === "GET" && qf) {
      return pipeFile(res, path.join(__dirname, "..", req.url.slice(1)), { "Content-Type": qf, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" });
    }
    if (req.url.startsWith("/api/qala/")) return qalaApi(req, res, req.url.slice(10).split("?")[0]);
    if (req.method === "GET" && serveApp(req, res)) return;
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Tekshir bot ishlayapti ✅");
    }
    if (req.method === "GET" && /^\/api\/statistika(\?.*)?$/.test(req.url)) return apiStats(db, res);
    if (req.url === "/api/check") return apiCheck(bot, req, res);
    if (req.url === "/api/family/link") return apiFamily(bot, req, res, "link");
    if (req.url === "/api/family/alert") return apiFamily(bot, req, res, "alert");
    if (req.method === "POST" && req.url === hookPath) return handle(req, res).catch(e => { console.error("Webhook:", e.message); xato.report(e, "webhook"); if (!res.headersSent) { res.writeHead(500); res.end(); } });
    res.writeHead(404); res.end();
   } catch (e) {   // kutilmagan xato bitta so'rovni buzadi, butun serverni emas
    console.error("So'rov xatosi:", e && e.message);
    xato.report(e, "HTTP so'rov");
    if (!res.headersSent) { res.writeHead(500); res.end(); } else res.destroy();
   }
  });
  server.listen(port, async () => {
    try {
      await bot.init();
      await bot.api.setWebhook(base + hookPath, { secret_token: secret, allowed_updates: ["message", "callback_query", "my_chat_member", "inline_query"] });
      console.log(`✅ @${bot.botInfo.username} webhook rejimida ishga tushdi (port ${server.address().port})`);
    } catch (e) { console.error("❌ Webhook o'rnatilmadi:", e.message); }
  });
  if (require.main === module)
    for (const sig of ["SIGINT", "SIGTERM"]) process.removeAllListeners(sig).once(sig, async () => { server.close(); if (onStop) await onStop(); else db.close(); process.exit(0); });
  return server;
}

module.exports = { createBot, startWebhook, apiStats };
