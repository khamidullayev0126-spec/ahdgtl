// AHdigital — backend server (Node.js + Express)
// Ishga tushirish: npm install, keyin npm start

if (!process.env.AHD_TEST) require("dotenv").config();   // testlarda haqiqiy .env kalitlari ishlatilmaydi
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { createBot } = require("./bot");
const { createSiteChat } = require("./chat");
const { createLegends } = require("./legends");
const { createStore } = require("./store");
const { createPayments } = require("./payments");
const { createAuth } = require("./auth");
const { indexWithJsonLd } = require("./seo");
const { createTz } = require("./tz");
const { createKp } = require("./kp");
const { createTeams } = require("./team");
const { createPlans } = require("./plans");
const { createStudio, SCHEMAS: STUDIO_KINDS } = require("./studio");
const { createMarketing } = require("./marketing");
const { createNavbatBot, createKitobBot } = require("./loyiha-botlar");
const { createLoyihaTolov } = require("./loyiha-tolov");

const app = express();
app.disable("x-powered-by");   // server turini oshkor qilmaymiz
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";
// Xato bo'lsa — egasiga (TELEGRAM_CHAT_ID) Telegram'da qisqa xabar (xato-xabar.js). Testlarda o'chiq.
const xato = require("./xato-xabar");
if (!process.env.AHD_TEST) xato.configure({ token: TELEGRAM_BOT_TOKEN, chatIds: [TELEGRAM_CHAT_ID], name: "AHdigital sayti" });

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");   // testlar vaqtinchalik papka beradi
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

// Sayt fayllari "public" papkasida turadi.
// Agar GitHub'ga papkasiz (hamma fayl bir joyda) yuklangan bo'lsa — asosiy papkadan olamiz.
const PUBLIC_DIR = fs.existsSync(path.join(__dirname, "public", "index.html"))
  ? path.join(__dirname, "public")
  : __dirname;
const FLAT = PUBLIC_DIR === __dirname;

// Xizmatlar ro'yxati services.js faylida turadi
let SERVICES = [];
try {
  SERVICES = require(path.join(PUBLIC_DIR, "services.js"));
} catch {
  console.error("❌ services.js topilmadi! GitHub'ga barcha fayllar yuklanganini tekshiring.");
}

const STATUSES = ["yangi", "tasdiqlandi", "jarayonda", "bajarildi", "bekor"];

// ---------- Buyurtmalar: doimiy omborda (store.js — Upstash Redis yoki data/ papkasi) ----------
// Bazaga yozib bo'lmasa — egasiga Telegram orqali darhol xabar (bot pastda yaratiladi)
let lastStoreAlert = 0;
const store = createStore({ dataDir: DATA_DIR, onError: msg => {
  console.error("❌", msg);
  try {
    if (Date.now() - lastStoreAlert > 10 * 60_000 && bot) {
      lastStoreAlert = Date.now();
      bot.sendOwner(`⚠️ Diqqat: ${msg}\nMa'lumot hozircha server xotirasida turibdi. Upstash ishlayotganini tekshiring.`);
    }
  } catch {}
} });
const aiUsage = require("./ai-usage");
aiUsage.init(store);           // Claude so'rovlari xarajatini yozib boradi (admin → AI xarajatlari)
const readOrders = () => store.get("orders", []);
const writeOrders = orders => store.set("orders", orders);

// ---------- Telegram bot (ixtiyoriy) ----------
// Render manzilni RENDER_EXTERNAL_URL orqali o'zi beradi; kompyuterda bot "polling" rejimida ishlaydi
// TZ (texnik topshiriq): agent tuzadi, mijoz /tz/<id> sahifasida tasdiqlaydi — tz.js
const tz = createTz({ store, services: SERVICES, notifyOwner: text => bot && bot.sendOwner(text) });
const teams = createTeams({ store, services: SERVICES, readOrders: () => readOrders(), publicUrl: () => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "") });   // jamoa obunasi — team.js
const plans = createPlans({ store, services: SERVICES, readOrders: () => readOrders(), publicUrl: () => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "") });   // Pro/Max kabineti — plans.js
const kp = createKp({ store, services: SERVICES, notifyOwner: text => bot && bot.sendOwner(text) });   // tijoriy taklif — kp.js
// Loyiha botlari — admin botdan alohida (loyiha-botlar.js): Navbat (NAVBAT_BOT_TOKEN) va Oila kitobi (KITOB_BOT_TOKEN)
const PUBLIC_URL_BOTS = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
// To'lov havolasi admin botga olib boradi (loyiha-tolov.js): t.me/<admin bot>?start=tl_nv_<id>
const tolovLink = (kind, id) => { const u = typeof bot !== "undefined" && bot.username(); return u ? `https://t.me/${u}?start=tl_${kind}_${id}` : ""; };
const { navbat, bot: navbatBot } = createNavbatBot({ store, ownerId: TELEGRAM_CHAT_ID, publicUrl: PUBLIC_URL_BOTS, tolovLink: id => tolovLink("nv", id) });
const { kitob, bot: kitobBot } = createKitobBot({ store, ownerId: TELEGRAM_CHAT_ID, publicUrl: PUBLIC_URL_BOTS, tolovLink: id => tolovLink("kt", id) });
const bot = createBot({
  tz, kp, loyihaTolov: createLoyihaTolov({ navbat, kitob }),
  token: TELEGRAM_BOT_TOKEN,
  ownerChatId: TELEGRAM_CHAT_ID,
  publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "",
  services: SERVICES,
  readOrders,
  writeOrders,
  store
});

// ---------- Onlayn to'lov: Click va Payme (payments.js) ----------
const fmtSum = n => Number(n).toLocaleString("ru-RU").replace(/[\s,]/g, " ");   // 12 500 (oddiy bo'sh joy bilan)
let studio = null;   // AI studiya (studio.js) — pastda, auth bilan birga yoqiladi
// Kredit paketi to'liq to'landi → foydalanuvchiga kredit qo'shiladi (bir buyurtma — bir marta)
function creditOrder(order) {
  const s = SERVICES.find(x => x.id === order.serviceId);
  if (!studio || !s || s.group !== "credit" || !order.tgUserId || payments.dueOf(order)) return false;
  const added = studio.addCredits(String(order.tgUserId), s.credits, order.id);
  if (added) {   // kreditlar berildi — buyurtma bajarildi (admin ro'yxatida ochiq turmasin)
    const orders = readOrders(), o = orders.find(x => x.id === order.id);
    if (o && o.status !== "bajarildi") { o.status = "bajarildi"; writeOrders(orders); }
  }
  return added;
}
const payments = createPayments({
  store, readOrders, writeOrders, services: SERVICES,
  publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "",
  onPaid(order, part, method) {
    const credited = creditOrder(order);
    if (!bot) return;
    if (credited) bot.notifyCustomer(order, {
      uz: "✨ Kreditlar hisobingizga qo'shildi. AI studiyada davom eting: ilova → AI studiya.",
      ru: "✨ Кредиты зачислены. Продолжайте в AI-студии: приложение → AI-студия.",
      en: "✨ Credits added to your account. Continue in the AI studio: app → AI studio."
    }).catch(() => {});
    const total = payments.partsOf(order).length;
    bot.sendOwner(`💳 To'lov keldi: #${order.code} · ${order.serviceName}\n${part.n}/${total}-qism · ${fmtSum(part.amount)} so'm · ${method}\n👤 ${order.name} (${order.contact})`);
    const left = payments.dueOf(order);
    bot.notifyCustomer(order, {
      uz: `💳 To'lov qabul qilindi: ${fmtSum(part.amount)} so'm (${method}). Rahmat!${left ? `\nQolgan ${fmtSum(left.amount)} so'm ish tayyor bo'lgach to'lanadi.` : "\nBuyurtma to'liq to'landi ✅"}`,
      ru: `💳 Оплата получена: ${fmtSum(part.amount)} сум (${method}). Спасибо!${left ? `\nОставшиеся ${fmtSum(left.amount)} сум — после готовности работы.` : "\nЗаказ полностью оплачен ✅"}`,
      en: `💳 Payment received: ${fmtSum(part.amount)} UZS (${method}). Thank you!${left ? `\nThe remaining ${fmtSum(left.amount)} UZS is due when the work is ready.` : "\nThe order is fully paid ✅"}`
    });
    // Pro/Max to'landi — obuna kabineti ochiladi
    if (plans.PLANS.includes(order.serviceId)) {
      plans.sync();
      bot.notifyCustomer(order, {
        uz: "🎉 Tabriklayman! Obunangiz faol. Saytda kabinetga kiring — u yerda limitlaringiz va «obuna hisobidan» buyurtma tugmasi bor.",
        ru: "🎉 Поздравляю! Подписка активна. Зайдите в кабинет на сайте — там ваши лимиты и кнопка «заказ по подписке».",
        en: "🎉 Congratulations! Your plan is active. Open your dashboard on the site to see your limits and order on the plan."
      });
    }
    // Jamoa obunasi to'landi — jamoa ochiladi, egasiga taklif qilish yo'lini aytamiz
    if (teams.TEAM_PLANS.includes(order.serviceId)) {
      teams.sync();
      bot.notifyCustomer(order, {
        uz: "👥 Jamoangiz ochildi! Saytda kabinetga kiring — u yerda xodimlaringiz uchun taklif havolasi bor.",
        ru: "👥 Ваша команда открыта! Зайдите в кабинет на сайте — там есть ссылка-приглашение для сотрудников.",
        en: "👥 Your team is live! Open your dashboard on the site — you'll find an invite link for your team there."
      });
    }
  }
});
const PAY_ON = () => payments.methods().payme || payments.methods().click;
if (bot) bot.setPayInfo((order, lang) => {
  const due = payments.dueOf(order);
  if (!PAY_ON() || !due || due.locked) return "";
  const t = { uz: `\n\n💳 To'lash kerak: ${fmtSum(due.amount)} so'm`, ru: `\n\n💳 К оплате: ${fmtSum(due.amount)} сум`, en: `\n\n💳 Amount due: ${fmtSum(due.amount)} UZS` };
  return `${t[lang]}\n${payments.payLink(order)}&lang=${lang}`;
});

// ---------- Oddiy himoya: bitta IP dan juda ko'p so'rov kelmasin ----------
const recentRequests = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const list = (recentRequests.get(req.ip) || []).filter(t => now - t < 60_000);
  if (list.length >= 5) {
    return res.status(429).json({ error: "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring." });
  }
  list.push(now);
  recentRequests.set(req.ip, list);
  next();
}

// ---------- Admin tekshiruvi ----------
// 1) Telegram bilan kirgan EGASI (Telegram ID = TELEGRAM_CHAT_ID) yoki qo'shimcha adminlar (ADMIN_TG_IDS —
//    vergul bilan Telegram ID'lar, masalan jamoa a'zolari) — parolsiz, to'liq ruxsat bilan kiradi.
//    Ruxsatni olish: Render'da ID'ni ADMIN_TG_IDS dan o'chirish kifoya.
// 2) Parol — faqat Render'da ADMIN_PASSWORD o'rnatilgan va u "admin123" bo'lmasa ishlaydi.
//    Noto'g'ri parol: bitta IP'dan 15 daqiqada 5 martadan ko'p urinish bloklanadi.
//    ADMIN_PASSWORD_LOGIN=0 — parol bilan kirishni butunlay o'chiradi (faqat Telegram qoladi).
//    ADMIN_PASSWORD'ning o'zini o'chirmang: AI LEGENDS havolalari shu parol asosida imzolanadi.
const OWNER_ID = String(TELEGRAM_CHAT_ID || "").trim();
const ADMIN_IDS = new Set([OWNER_ID, ...String(process.env.ADMIN_TG_IDS || "").split(/[\s,]+/)].map(x => x.trim()).filter(x => /^\d{3,20}$/.test(x)));
const marketing = createMarketing({ store, readOrders, services: SERVICES, ownerId: OWNER_ID, adminIds: () => ADMIN_IDS, studioKinds: Object.keys(STUDIO_KINDS) });   // marketing.js
const PASSWORD_ON = !!process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD !== "admin123" && process.env.ADMIN_PASSWORD_LOGIN !== "0";
const failedLogins = new Map();          // ip -> [noto'g'ri urinish vaqtlari]
function isOwner(req) {          // egasi yoki ADMIN_TG_IDS dagi admin
  if (!ADMIN_IDS.size || !auth) return false;      // auth pastda yaratiladi; so'rovlar undan keyin keladi
  const s = auth.readSession(req);
  return !!s && ADMIN_IDS.has(String(s.id));
}
function requireAdmin(req, res, next) {
  // O'zgartiruvchi har bir admin amali harakatlar tarixiga yoziladi (Admin → Jamoa)
  const audit = who => { if (req.method !== "GET") res.on("finish", () => { if (res.statusCode < 400) marketing.log({ who, name: who === "parol" ? "Parol bilan" : marketing.nameOf(who), action: marketing.actionName(req.method, req.path), path: `${req.method} ${req.path}` }); }); };
  if (isOwner(req)) { audit(String(auth.readSession(req).id)); return next(); }
  const givenRaw = req.get("x-admin-password") || "";
  if (!givenRaw) return res.status(401).json({ error: "Admin panelga kiring." });
  if (!PASSWORD_ON) return res.status(401).json({ error: "Parol bilan kirish o'chirilgan. Telegram bilan kiring." });
  const now = Date.now();
  const tries = (failedLogins.get(req.ip) || []).filter(t => now - t < 15 * 60_000);
  if (tries.length >= 5) return res.status(429).json({ error: "Juda ko'p noto'g'ri urinish. 15 daqiqadan keyin qayta urinib ko'ring." });
  const given = Buffer.from(givenRaw), real = Buffer.from(process.env.ADMIN_PASSWORD);
  if (given.length !== real.length || !crypto.timingSafeEqual(given, real)) {
    tries.push(now); failedLogins.set(req.ip, tries);
    console.log(`⚠️  Admin: noto'g'ri parol (${req.ip}), ${tries.length}/5`);
    return res.status(401).json({ error: "Parol noto'g'ri." });
  }
  failedLogins.delete(req.ip);
  audit("parol");
  next();
}

// Render kabi xostinglarda mijozning haqiqiy IP manzilini bilish uchun
app.set("trust proxy", 1);

// ---------- Qisqa manzillar: app. → ilova, admin. → admin panel, portfolio. → portfolio ----------
// Manzil satrida subdomen qoladi: app.ah-digital.uz/ ning o'zida app.html ochiladi (yo'naltirilmaydi).
// Kirish (Telegram/Google) asosiy saytda bo'ladi; sessiya cookie'si butun ah-digital.uz uchun (auth.js) — subdomenlarda ham ishlaydi.
// Boshqa sahifalar (portfolio, shartlar...) asosiy saytga yo'naltiriladi. DNS sozlamasi — docs/subdomenlar.md
const SITE_URL = "https://www.ah-digital.uz";
const SUBDOMAINS = { app: "/app.html", admin: "/admin.html", portfolio: "/portfolio.html" };
const PORTFOLIO_URL = "https://portfolio.ah-digital.uz/";
app.use((req, res, next) => {
  const m = /^(app|admin|portfolio)\.ah-digital\.uz$/i.exec(req.hostname || "");
  // Eski portfolio manzillari (www.ah-digital.uz/portfolio.html va boshqalar) → portfolio.ah-digital.uz
  if (req.method === "GET" && /^(www\.)?ah-digital\.uz$|^(app|admin)\.ah-digital\.uz$/i.test(req.hostname || "") && /^\/portfolio(\.html|\/|\/index\.html)?$/i.test(req.path)) {
    const q = req.originalUrl.indexOf("?");
    return res.redirect(301, PORTFOLIO_URL + (q >= 0 ? req.originalUrl.slice(q) : ""));
  }
  if (!m) return next();
  const host = m[0].toLowerCase(), page = SUBDOMAINS[m[1].toLowerCase()];
  const q = req.originalUrl.indexOf("?"), query = q >= 0 ? req.originalUrl.slice(q) : "";
  if (req.path === "/") { req.url = page + query; return next(); }          // app.ah-digital.uz → app.html (manzil o'zgarmaydi)
  if (req.path === page) return res.redirect(301, "/" + query);              // app.ah-digital.uz/app.html → app.ah-digital.uz
  if (req.path === "/kabinet.html") {                                        // kirish asosiy saytda, keyin shu subdomenga qaytadi
    const p = new URLSearchParams(query.slice(1)), n = p.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) p.set("next", "https://" + host + n);
    return res.redirect(302, SITE_URL + "/kabinet.html?" + p);
  }
  const isPage = req.method === "GET" && (/\.html$/i.test(req.path) || !/\.[a-z0-9]+$/i.test(req.path)) && !/^\/(api|telegram)\//i.test(req.path) && req.path !== "/healthz";
  if (isPage) return res.redirect(301, SITE_URL + req.originalUrl);          // boshqa sahifalar — asosiy saytda
  next();                                                                    // rasm, skript, API — shu yerning o'zida
});
app.use(express.json({ limit: "20kb" }));

// ---------- Xavfsizlik sarlavhalari (brauzer uchun) ----------
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  // Ilova (app.html) Telegram Mini App sifatida web.telegram.org ichida ham ochiladi — faqat Telegram'ga ruxsat
  if (req.path === "/app.html") res.setHeader("Content-Security-Policy", "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org");
  else res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.RENDER) res.setHeader("Strict-Transport-Security", "max-age=15552000");
  next();
});
// Papkasiz tuzilishda server fayllari va buyurtmalar brauzerga ko'rinmasin
if (FLAT) {
  // Server kodi, sozlamalar va ichki papkalar internetdan yashiriladi — QAYSI papkada bo'lishidan qat'i nazar
  const HIDDEN = /^\/(data|node_modules|fonts|tests|\.github|\.git|github-toliq|testlar|xavfsizlik|play-store|kontent|tekshir-bot|tekshir-android|docs)(\/|$)|(^|\/)(server|bot|agent|call|image|chat|store|auth|payments|legends|legends-darslar|seo|ai-usage|tz|kp|kanal-tarix|studio|marketing|xato-xabar|ai-model)\.js$|(^|\/)(package(-lock)?\.json|render\.yaml|README\.(md|txt)|\.env.*|\.gitignore)$/i;
  app.use((req, res, next) => (HIDDEN.test(req.path) ? res.status(404).send("Topilmadi") : next()));
}
// Eski portfolio manzillari → yangi portfolio.html
app.get(["/portfolio", "/portfolio/", "/portfolio/index.html"], (req, res) => res.redirect(301, "/portfolio.html"));
// Eski taqdimot sahifasi olib tashlandi — bitta bosh sahifa qoldi
app.get("/welcome.html", (req, res) => res.redirect(301, "/"));

// AI LEGENDS kurs platformasi (/legends)
createLegends({ app, requireAdmin, publicDir: PUBLIC_DIR, store, adminPassword: ADMIN_PASSWORD });

// ---------- Telegram orqali kirish (auth.js) ----------
// Sayt ochiq; buyurtma, AI chat va ilova uchun kirish kerak (Telegram, Google yoki email).
// LOGIN_REQUIRED = 1 — butun saytni yopish, 0 — kirishni umuman o'chirish
const auth = createAuth({ botToken: TELEGRAM_BOT_TOKEN, store, readOrders, publicDir: PUBLIC_DIR,
  orderExtra: o => ({ due: PAY_ON() ? payments.dueOf(o) : null, paid: (o.paid && Object.keys(o.paid).length) || 0, parts: payments.partsOf(o).length }), botUsername: () => (bot && bot.username()) || process.env.TELEGRAM_BOT_USERNAME || "" });
tz.mount(app, { rateLimit });
kp.mount(app, { rateLimit });   // mijoz kirmasdan ochadi — shuning uchun kirish tekshiruvidan oldin
navbat.mount(app);   // QR navbat: ekran, plakat, boshqaruv — kirishsiz
kitob.mount(app);    // oilaviy kitob sahifasi — kalit bilan, kirishsiz
if (auth) { auth.install(app); app.use(auth.gate); teams.mount(app); plans.mount(app); studio = createStudio({ store, plans, services: SERVICES, navbat, notifyOwner: t => bot && bot.sendOwner(t) }); studio.install(app); }   // AI studiya — studio.js
else app.get("/api/auth/config", (req, res) => res.json({ bot: "", google: "", email: false }));

// Bosh sahifa: Google uchun JSON-LD (xizmatlar, narxlar, savol-javoblar) server o'zi qo'shadi — seo.js
const PUBLIC_SERVICES = SERVICES.filter(s => !s.hidden);
const ORDERABLE = SERVICES.filter(s => !s.hidden || s.group === "credit");   // AI studiya kreditlari ro'yxatda yo'q, lekin sotib olinadi   // yashirilgan xizmatlar (masalan AI LEGENDS) saytda chiqmaydi
const INDEX_HTML = indexWithJsonLd(PUBLIC_DIR, PUBLIC_SERVICES);
if (INDEX_HTML) app.get(["/", "/index.html"], (req, res) => res.set("Cache-Control", "no-cache").type("html").send(INDEX_HTML));

// Kesh: rasm, video va shriftlar brauzerda 7 kun saqlanadi (qayta kirganda darhol ochiladi).
// HTML, JS, CSS esa har safar tekshiriladi — yangilanish darhol ko'rinsin.
const LONG_CACHE = /\.(jpe?g|png|webp|svg|gif|ico|mp4|webm|woff2?|ttf)$/i;
app.use(express.static(PUBLIC_DIR, {
  setHeaders(res, filePath) {
    res.setHeader("Cache-Control", LONG_CACHE.test(filePath) ? "public, max-age=604800, stale-while-revalidate=86400" : "no-cache");
  }
}));

if (!fs.existsSync(path.join(PUBLIC_DIR, "index.html"))) {
  console.error("❌ index.html topilmadi! GitHub'ga sayt fayllarini yuklang.");
  app.get("/", (req, res) => res.status(500).send(
    "<h1>index.html topilmadi</h1><p>GitHub repongizga sayt fayllarini yuklang.</p>"
  ));
}

// ================= API =================

// Brauzerlar /favicon.ico ni o'zi so'raydi — bor belgini beramiz
app.get("/favicon.ico", (req, res) => res.set("Cache-Control", "public, max-age=604800").sendFile(path.join(PUBLIC_DIR, "icon-192.png")));

// Render server ishlayotganini shu manzil orqali tekshiradi
app.get("/healthz", (req, res) => res.send("ok"));

// Admin panel qaysi kirish usullari yoqilganini so'raydi
app.get("/api/admin/me", (req, res) => {
  const ok = isOwner(req), id = ok ? String(auth.readSession(req).id) : "";
  res.json({ owner: ok, telegram: !!ADMIN_IDS.size && !!auth, password: PASSWORD_ON, ...(ok ? { name: marketing.nameOf(id), role: id === OWNER_ID ? "Egasi" : "Admin" } : {}) });
});
marketing.install(app, requireAdmin);   // yangiliklar, promokodlar, manbalar, kalendar, studiya, jamoa

// Google Play ilovasi (TWA) sayt egasi bir ekanini tekshiradi.
// Render → Environment: ANDROID_PACKAGE (masalan uz.ahdgital.app) va ANDROID_SHA256 (PWABuilder bergan barmoq izi)
app.get("/.well-known/assetlinks.json", (req, res) => {
  const pkg = process.env.ANDROID_PACKAGE, sha = process.env.ANDROID_SHA256;
  if (!pkg || !sha) return res.status(404).json([]);
  res.json([{ relation: ["delegate_permission/common.handle_all_urls"],
    target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: sha.split(",").map(x => x.trim()) } }]);
});

// Barcha xizmatlar
// To'lov: /api/pay/..., /api/payme, /api/click/prepare, /api/click/complete
payments.install(app);

app.get("/api/services", (req, res) => {
  res.json(PUBLIC_SERVICES);
});

// Yangi buyurtma qabul qilish
// Saytdagi AI suhbat oynasi (ANTHROPIC_API_KEY bo'lsa)
const siteChat = createSiteChat({ services: PUBLIC_SERVICES, allServices: SERVICES });
app.get("/api/chat", (req, res) => res.json({ enabled: !!siteChat }));
if (siteChat) app.post("/api/chat", siteChat);

// Kirmagan mehmon: bitta IP'dan soatiga 3 tagacha buyurtma (Telegram'ga spam kelmasin). Kirgan mijozga cheklov yo'q.
const guestOrders = new Map();          // ip -> [buyurtma vaqtlari]
app.post("/api/orders", rateLimit, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const contact = String(req.body.contact || "").trim();
  const serviceId = String(req.body.serviceId || "").trim();
  const message = String(req.body.message || "").trim();

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ error: "Ismingizni kiriting (2–60 ta harf)." });
  }
  if (contact.length < 5 || contact.length > 60) {
    return res.status(400).json({ error: "Telefon raqam yoki Telegram username kiriting." });
  }
  const service = ORDERABLE.find(s => s.id === serviceId);
  if (!service) {
    return res.status(400).json({ error: "Xizmatni tanlang." });
  }
  if (service.group === "credit" && studio && studio.paused()) {
    return res.status(503).json({ error: "AI studiya vaqtincha ishlamayapti — kredit sotib olish ham to'xtatilgan." });
  }
  if (message.length > 1000) {
    return res.status(400).json({ error: "Izoh 1000 ta belgidan oshmasin." });
  }
  // Jamoa obunasi: narx = har xodim narxi × kishi soni (kamida minSeats). Obunani faqat kirgan odam oladi — u jamoa egasi bo'ladi.
  let seats;
  if (service.group === "credit" && !req.user) {
    return res.status(401).json({ error: "Kredit olish uchun avval kiring — kreditlar akkauntingizga qo'shiladi.", login: true });
  }
  if (service.perSeat && !req.user) {
    return res.status(401).json({ error: "Jamoa obunasini olish uchun avval kiring (Telegram, Google yoki email) — siz jamoa egasi bo'lasiz.", login: true });
  }
  // Pro/Max obunachisi: "Obuna hisobidan" — limit ichida bepul
  let planPick = null;
  if (req.body.plan === true || req.body.plan === "1" || req.body.plan === "on") {
    planPick = plans.forOrder(req.user, service);
    if (planPick.error) return res.status(planPick.status).json({ error: planPick.error, login: planPick.status === 401 || undefined });
  }
  // Jamoa a'zosi: "Jamoa obunasi hisobidan" — limit ichida bepul (katta sayt — chegirma bilan)
  let teamPick = null;
  if (!planPick && (req.body.team === true || req.body.team === "1" || req.body.team === "on")) {
    teamPick = teams.forOrder(req.user, service);
    if (teamPick.error) return res.status(teamPick.status).json({ error: teamPick.error, login: teamPick.status === 401 || undefined });
  }
  if (service.perSeat) {
    seats = Math.round(Number(req.body.seats));
    if (!Number.isFinite(seats) || seats < service.minSeats || seats > service.maxSeats) {
      return res.status(400).json({ error: `Jamoada ${service.minSeats} tadan ${service.maxSeats} tagacha kishi bo'lishi mumkin.` });
    }
  }

  if (!req.user) {
    const now = Date.now();
    const recent = (guestOrders.get(req.ip) || []).filter(t => now - t < 3600_000);
    if (recent.length >= 3) return res.status(429).json({ error: "Bir soatda 3 tadan ko'p buyurtma bo'lmaydi. Kabinetga kiring yoki Telegram'da @Abdulkhamid_2905 ga yozing." });
    if (guestOrders.size > 5000) guestOrders.clear();
    guestOrders.set(req.ip, [...recent, now]);
  }

  // Promokod (marketing.js): faqat oddiy narxli buyurtmaga — obuna/jamoa hisobidan buyurtmaga emas
  let price = seats ? service.price * seats : planPick ? 0 : teamPick ? teamPick.price : service.price, promo;
  const promoCode = String(req.body.promo || "").trim();
  if (promoCode && price > 0 && !planPick && !teamPick) {
    const r = marketing.applyPromo(promoCode, service.id, price, { contact, userId: req.user ? req.user.id : undefined });
    if (r.error) return res.status(400).json({ error: r.error, promo: true });
    price = r.price; promo = r.promo;
  }
  const order = {
    id: crypto.randomUUID(),
    code: crypto.randomBytes(4).toString("hex"),   // qisqa kod: bot havolasi uchun
    name,
    contact,
    serviceId,
    serviceName: seats ? `${service.name} · ${seats} kishi` : planPick ? `${service.name} · ${SERVICES.find(x => x.id === planPick.sub.serviceId).name}` : teamPick ? `${service.name} · Jamoa` : service.name,
    price,
    promo,
    src: marketing.normSrc(req.body.src) || undefined,   // mijoz qayerdan keldi (src.js)
    seats,
    teamId: teamPick ? teamPick.team.id : undefined,
    planId: planPick ? planPick.sub.id : undefined,
    message,
    status: "yangi",
    tgUserId: req.user ? req.user.id : undefined,
    lang: ["uz", "ru", "en"].includes(req.body.lang) ? req.body.lang : "uz",   // mijozga xabar shu tilda boradi   // kirgan foydalanuvchi — kabinetda ko'rinadi
    createdAt: new Date().toISOString()
  };

  const orders = readOrders();
  orders.unshift(order);
  writeOrders(orders);
  // Kredit paketi: tanlaganda xabar yubormaymiz — egasiga faqat to'lov kelganda xabar boradi (onPaid)
  if (bot && service.group !== "credit") bot.onNewOrder(order).catch(err => console.error("Bot xatosi:", err.message));

  res.status(201).json({ ok: true, id: order.id, telegramLink: bot ? bot.deepLink(order) : "", payUrl: PAY_ON() && payments.dueOf(order) ? "/tolov.html?o=" + order.code : "" });
});

// Admin: barcha buyurtmalar
// AI xarajatlari hisoboti (admin panel grafigi uchun)
app.get("/api/admin/ai-usage", requireAdmin, (req, res) => {
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));
  res.json({ ...aiUsage.report(days), rate: Number(process.env.USD_RATE) || 12800 });
});

app.get("/api/orders", requireAdmin, (req, res) => {
  res.json(readOrders());
});

// Admin: buyurtma holatini o'zgartirish
app.patch("/api/orders/:id", requireAdmin, async (req, res) => {
  const status = String(req.body.status || "");
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: "Noto'g'ri holat." });
  }
  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Buyurtma topilmadi." });
  const changed = order.status !== status;
  order.status = status;
  writeOrders(orders);
  // Holat o'zgarsa — bot mijozga avtomatik xabar yozadi (tasdiqlandi / jarayonda / bajarildi / bekor)
  let notified = null;
  if (changed && bot) notified = await bot.notifyStatus(order).catch(e => ({ ok: false, reason: e.message }));
  res.json({ ...order, notified });
});

// Admin: pulni qo'lda (naqd, karta o'tkazmasi, Telegram orqali) olganini belgilash
const MANUAL_METHODS = {
  naqd: { uz: "naqd", ru: "наличными", en: "cash" },
  karta: { uz: "karta o'tkazmasi", ru: "переводом на карту", en: "card transfer" },
  boshqa: { uz: "boshqa usul", ru: "другим способом", en: "other method" }
};
// Admin: saytdan tashqarida (Telegram, telefon, yuzma-yuz) kelishilgan buyurtmani qo'lda kiritish.
// Mijozga ham, egasiga ham xabar yuborilmaydi — bu faqat hisob uchun.
app.post("/api/admin/orders", requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || "").trim();
  const contact = String(b.contact || "").trim();
  const message = String(b.message || "").trim();
  const service = SERVICES.find(s => s.id === String(b.serviceId || ""));
  const status = STATUSES.includes(b.status) ? b.status : "bajarildi";
  const paidMode = ["none", "part1", "full"].includes(b.paid) ? b.paid : "none";
  const method = MANUAL_METHODS[b.method] ? b.method : "naqd";
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: "Mijoz ismini kiriting (2–60 ta harf)." });
  if (contact.length > 60) return res.status(400).json({ error: "Aloqa 60 ta belgidan oshmasin." });
  if (!service) return res.status(400).json({ error: "Xizmatni tanlang." });
  if (message.length > 1000) return res.status(400).json({ error: "Izoh 1000 ta belgidan oshmasin." });
  const price = b.price === undefined || b.price === "" ? service.price : Math.round(Number(b.price));
  if (!Number.isFinite(price) || price < 0 || price > 1e9) return res.status(400).json({ error: "Narx noto'g'ri." });
  let created = new Date();
  if (b.date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date))) return res.status(400).json({ error: "Sana noto'g'ri." });
    created = new Date(b.date + "T12:00:00+05:00");
    if (isNaN(created) || created > new Date(Date.now() + 86400_000)) return res.status(400).json({ error: "Sana kelajakda bo'lmasin." });
  }
  const order = {
    id: crypto.randomUUID(),
    code: crypto.randomBytes(4).toString("hex"),
    name, contact: contact || "—", serviceId: service.id, serviceName: service.name, price, message,
    status, lang: "uz", source: "qo'lda", createdAt: created.toISOString()
  };
  const parts = payments.partsOf(order);
  const paidParts = paidMode === "full" ? parts : paidMode === "part1" ? parts.slice(0, 1) : [];
  if (paidParts.length) order.paid = Object.fromEntries(paidParts.map(p => [p.n, { amount: p.amount, method, manual: true, at: order.createdAt }]));
  const orders = readOrders();
  orders.unshift(order);
  orders.sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)));
  writeOrders(orders);
  res.status(201).json(order);
});

app.post("/api/orders/:id/paid", requireAdmin, async (req, res) => {
  const method = String(req.body.method || "");
  if (!MANUAL_METHODS[method]) return res.status(400).json({ error: "To'lov usulini tanlang." });
  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Buyurtma topilmadi." });
  const part = payments.partsOf(order).find(p => p.n === Number(req.body.part));
  if (!part) return res.status(400).json({ error: "Bunday qism yo'q." });
  if ((order.paid || {})[part.n]) return res.status(409).json({ error: "Bu qism allaqachon to'langan." });
  order.paid = { ...(order.paid || {}), [part.n]: { amount: part.amount, method, manual: true, at: new Date().toISOString() } };
  if (part.n === 1 && order.status === "yangi") order.status = "tasdiqlandi";
  writeOrders(orders);
  creditOrder(order);
  let notified = null;
  if (req.body.notify && bot) {
    const left = payments.dueOf(order), m = MANUAL_METHODS[method];
    notified = await bot.notifyCustomer(order, {
      uz: `💳 To'lov qabul qilindi: ${fmtSum(part.amount)} so'm (${m.uz}). Rahmat!${left ? `\nQolgan ${fmtSum(left.amount)} so'm ish tayyor bo'lgach to'lanadi.` : "\nBuyurtma to'liq to'landi ✅"}`,
      ru: `💳 Оплата получена: ${fmtSum(part.amount)} сум (${m.ru}). Спасибо!${left ? `\nОставшиеся ${fmtSum(left.amount)} сум — после готовности работы.` : "\nЗаказ полностью оплачен ✅"}`,
      en: `💳 Payment received: ${fmtSum(part.amount)} UZS (${m.en}). Thank you!${left ? `\nThe remaining ${fmtSum(left.amount)} UZS is due when the work is ready.` : "\nThe order is fully paid ✅"}`
    }).catch(e => ({ ok: false, reason: e.message }));
    if (!notified || !notified.ok) notified = { ok: false, reason: (notified && notified.reason) || "mijoz botga ulanmagan" };
    else notified = { ok: true };
  }
  res.json({ ...order, notified });
});

// Admin: qo'lda belgilangan to'lovni bekor qilish (xato bosilgan bo'lsa). Click/Payme to'lovlari o'chirilmaydi.
app.delete("/api/orders/:id/paid/:part", requireAdmin, (req, res) => {
  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id);
  const p = order && (order.paid || {})[req.params.part];
  if (!p) return res.status(404).json({ error: "To'lov topilmadi." });
  if (!p.manual) return res.status(409).json({ error: "Click/Payme to'lovini bu yerdan o'chirib bo'lmaydi." });
  delete order.paid[req.params.part];
  writeOrders(orders);
  res.json(order);
});

// Admin: buyurtmani o'chirish
app.delete("/api/orders/:id", requireAdmin, (req, res) => {
  const orders = readOrders();
  const left = orders.filter(o => o.id !== req.params.id);
  if (left.length === orders.length) return res.status(404).json({ error: "Buyurtma topilmadi." });
  writeOrders(left);
  res.json({ ok: true });
});

// Avval ombordagi ma'lumotlar yuklanadi, keyin sayt ishga tushadi
// ---------- Zaxira nusxalar ----------
// Har kuni: bazaning o'zida (14 kun saqlanadi). Har 7 kunda: egasining Telegram'iga fayl.
async function runBackups() {
  try { if (await store.backup()) console.log("🗄  Kunlik zaxira saqlandi"); }
  catch (e) { console.error("Zaxira xatosi:", e.message); }
  try {
    const last = store.get("zaxira-holat", {}).telegram || 0;
    if (bot && Date.now() - last > 7 * 86400_000) {
      const r = await bot.sendBackup("haftalik");
      if (r && r.ok) store.set("zaxira-holat", { telegram: Date.now() });
    }
  } catch (e) { console.error("Telegram zaxira xatosi:", e.message); }
}

// ---------- To'xtashdan oldin ma'lumotni yozib ulgurish (Render deployda SIGTERM yuboradi) ----------
let server = null;
async function shutdown(sig, code = 0) {
  console.log(`⏹  ${sig}: ma'lumotlar bazaga yozilmoqda...`);
  if (server) server.close();
  await Promise.race([store.flush(), new Promise(r => setTimeout(r, 8000))]);
  process.exit(code);
}
// Oxirgi himoya: async yo'lakdagi kutilmagan xato serverni o'chirib qo'ymasin (Express 4 ularni ushlamaydi)
process.on("unhandledRejection", e => { console.error("unhandledRejection:", e && e.message); xato.report(e, "unhandledRejection"); });
// Ushlanmagan xato: jarayon baribir buzilgan — xabar yuborib, ma'lumotni yozib, to'xtaymiz (Render qayta ishga tushiradi)
process.on("uncaughtException", e => {
  console.error("uncaughtException:", e && e.stack || e);
  xato.report(e, "uncaughtException").finally(() => shutdown("uncaughtException", 1));
});
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

store.init().catch(err => { console.error("❌", err.message); process.exit(1); }).then(() => server = app.listen(PORT, async () => {
  console.log(`✅ Sayt ishga tushdi: http://localhost:${PORT}`);
  console.log(`🔐 Admin panel:      http://localhost:${PORT}/admin.html`);
  if (!PASSWORD_ON) {
    console.log("🔐 Admin panelga parol bilan kirish o'chiq — faqat Telegram (TELEGRAM_CHAT_ID) orqali.");
  }
  if (bot) await bot.start(app).catch(err => console.error("Botni ishga tushirib bo'lmadi:", err.message));
  for (const b of [navbatBot, kitobBot]) if (b) await b.start(app).catch(err => console.error("Loyiha botini ishga tushirib bo'lmadi:", err.message));
  else console.log("ℹ️  TELEGRAM_BOT_TOKEN yo'q — bot o'chiq.");
  // Topilmagan manzillar (bot yo'llari qo'shilgandan keyin, eng oxirida): API — JSON, sahifa — o'z 404 sahifamiz
  app.use((req, res) => {
    if (req.path.startsWith("/api/")) return res.status(404).json({ error: "Topilmadi." });
    res.status(404).sendFile(path.join(PUBLIC_DIR, "404.html"));
  });
  // Kutilmagan xato (500): egasiga Telegram xabari, mijozga — sodda javob (ichki tafsilotsiz)
  app.use((err, req, res, next) => {
    if (err && (err.type === "entity.parse.failed" || err.type === "entity.too.large")) return res.status(err.status || 400).json({ error: "So'rov noto'g'ri." });
    console.error("Server xatosi:", req.method, req.path, err && err.message);
    xato.report(err, `${req.method} ${req.path.replace(/\/[0-9a-f-]{8,}|\/\d{3,}/gi, "/:id")}`);
    if (res.headersSent) return next(err);
    if (req.path.startsWith("/api/")) return res.status(500).json({ error: "Serverda xato. Birozdan keyin qayta urinib ko'ring." });
    res.status(500).send("Serverda xato. Birozdan keyin qayta urinib ko'ring.");
  });
  if (!process.env.AHD_TEST) { setTimeout(runBackups, 60_000); setInterval(runBackups, 24 * 3600_000).unref(); }
  // Obunalar: har oy 1-sanada o'tgan oy hisoboti va tugashdan 3 kun oldin eslatma (soatda bir tekshiradi, har biri bir marta)
  if (!process.env.AHD_TEST && bot) {
    const send = (order, texts) => bot.notifyCustomer(order, texts);
    const monthly = () => Promise.all([teams.sendMonthly(send), plans.sendMonthly(send), teams.remind(send), plans.remind(send)]).catch(err => console.error("Obuna hisoboti/eslatma:", err.message));
    setTimeout(monthly, 90_000); setInterval(monthly, 3600_000).unref();
  }
}));
