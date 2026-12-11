// Admin panelning marketing va jamoa bo'limlari (CMO uchun ham):
//   • Yangiliklar — saytdagi «Yangiliklar»ga paneldan qo'shish/tahrirlash/yashirish (news.js dagi statik ro'yxat ustiga)
//   • Promokodlar — foizli chegirma, muddat va ishlatish chegarasi; buyurtmada qo'llanadi (server.js → applyPromo)
//   • Manbalar — mijoz qayerdan keldi: tashriflar (src.js) va buyurtmalar manba bo'yicha
//   • Kontent kalendari — Reels/post rejasi va holati
//   • AI studiya statistikasi — yaratishlar, kreditlar, bekor qilishlar, xarajat
//   • Jamoa — adminlar va harakatlar tarixi (requireAdmin har o'zgarishni log qiladi)
// Hamma admin yo'llari requireAdmin bilan himoyalangan; ochiq yo'llar: GET /api/news, POST /api/promo, POST /api/visit.

const crypto = require("crypto");

const SRC = ["instagram", "telegram", "youtube", "tiktok", "facebook", "google", "linkedin", "sayt", "ilova", "togridan", "boshqa"];
const SRC_NAME = { instagram: "Instagram", telegram: "Telegram", youtube: "YouTube", tiktok: "TikTok", facebook: "Facebook", google: "Google", linkedin: "LinkedIn", sayt: "Sayt (ichki havola)", ilova: "Ilova", togridan: "To'g'ridan-to'g'ri", boshqa: "Boshqa" };
const CAL_TYPES = ["reels", "post", "karusel", "stories", "youtube", "boshqa"];
const CAL_STATUS = ["reja", "yasalmoqda", "tayyor", "joylandi"];
const cut = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
const day = (t = Date.now()) => new Date(t + 5 * 3600_000).toISOString().slice(0, 10);   // Toshkent sanasi
const month = (t = Date.now()) => day(t).slice(0, 7);
const normSrc = s => (SRC.includes(String(s)) ? String(s) : "");
const normCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);

function createMarketing({ store, readOrders, services, ownerId, adminIds, studioKinds = [] }) {
  const svc = id => services.find(s => s.id === id);
  const users = () => store.get("foydalanuvchilar", {}) || {};
  const nameOf = id => { const u = users()[id]; return u ? (u.name || (u.username ? "@" + u.username : id)) : id; };

  // ---------------- Harakatlar tarixi ----------------
  function log(entry) {
    const list = store.get("admin-log", []) || [];
    list.unshift({ at: new Date().toISOString(), ...entry });
    store.set("admin-log", list.slice(0, 500));
  }
  const ACTIONS = [
    [/^PATCH \/api\/orders\/[^/]+$/, "Buyurtmani o'zgartirdi"], [/^POST \/api\/orders\/[^/]+\/paid$/, "To'lovni belgiladi"],
    [/^DELETE \/api\/orders\/[^/]+\/paid\//, "To'lov belgisini olib tashladi"], [/^DELETE \/api\/orders\/[^/]+$/, "Buyurtmani o'chirdi"],
    [/^POST \/api\/admin\/orders$/, "Qo'lda buyurtma qo'shdi"], [/^POST \/api\/legends\//, "AI LEGENDS o'quvchisi"],
    [/\/api\/admin\/news/, "Yangiliklar"], [/\/api\/admin\/promos/, "Promokodlar"], [/\/api\/admin\/calendar/, "Kontent kalendari"]
  ];
  const actionName = (m, p) => (ACTIONS.find(([re]) => re.test(`${m} ${p}`)) || [, `${m} ${p}`])[1];

  // ---------------- Yangiliklar ----------------
  const NEWS = "yangiliklar";
  const L3 = v => ({ uz: cut(v && v.uz, 300), ru: cut(v && v.ru, 300), en: cut(v && v.en, 300) });
  function cleanNews(b, old = {}) {
    const title = L3(b.title), text = L3(b.text);
    if (!title.uz || !text.uz) return { error: "Sarlavha va matn (o'zbekcha) kerak." };
    const link = cut(b.link, 300);
    if (link && !/^(https:\/\/|\/)/.test(link)) return { error: "Havola https:// yoki / bilan boshlansin." };
    const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : day();
    return { ...old, id: old.id || crypto.randomBytes(5).toString("hex"), date, icon: [...String(b.icon || "📰")].slice(0, 2).join(""), title, text, link, linkText: L3(b.linkText), hidden: !!b.hidden, updatedAt: new Date().toISOString() };
  }
  const newsList = () => (store.get(NEWS, []) || []).slice().sort((a, b) => b.date.localeCompare(a.date));

  // ---------------- Promokodlar ----------------
  const PROMO = "promokodlar";
  const promos = () => store.get(PROMO, []) || [];
  // Ishlatildi = TO'LANGAN buyurtmalar (kamida bitta qism to'langan, bekor qilinmagan). To'lanmagan buyurtma joy band qilmaydi.
  const hasPaid = o => Object.values(o.paid || {}).some(x => x && Number(x.amount) > 0);
  function promoCount(code) {
    let used = 0, pending = 0;
    for (const o of readOrders()) if (o.promo && o.promo.code === code && o.status !== "bekor") hasPaid(o) ? used++ : pending++;
    return { used, pending };
  }
  // Bir odam — bir marta: aloqa (telefonning oxirgi 9 raqami yoki @username) yoki kirgan foydalanuvchi bo'yicha
  const normContact = c => { const t = String(c || "").trim().toLowerCase(), d = t.replace(/\D/g, ""); return d.length >= 9 ? d.slice(-9) : t.replace(/^@/, "").replace(/\s+/g, ""); };
  function usedBy(code, who) {
    const c = normContact(who.contact), uid = who.userId;
    return readOrders().some(o => o.promo && o.promo.code === code && o.status !== "bekor" &&
      ((uid && o.tgUserId === uid) || (c && normContact(o.contact) === c)));
  }
  function promoCheck(code, serviceId, now = Date.now()) {
    const c = normCode(code); if (!c) return { error: "Promokodni kiriting." };
    const p = promos().find(x => x.code === c);
    if (!p || !p.active) return { error: "Bunday promokod yo'q yoki o'chirilgan." };
    if (p.expiresAt && new Date(p.expiresAt + "T23:59:59+05:00").getTime() < now) return { error: "Promokod muddati tugagan." };
    if (p.maxUses && promoCount(p.code).used >= p.maxUses) return { error: "Promokod limiti tugagan." };
    const s = svc(serviceId);
    if (!s) return { error: "Xizmatni tanlang." };
    if (p.services && p.services.length && !p.services.includes(s.id)) return { error: "Bu promokod tanlangan xizmatga amal qilmaydi." };
    return { promo: p, price: s.price, newPrice: discounted(s.price, p.percent) };
  }
  const discounted = (price, pct) => Math.max(0, Math.round(price * (100 - pct) / 100 / 100) * 100);
  // Buyurtmaga qo'llash (server.js /api/orders) — narxni o'zgartiradi. Sanash to'lovda (promoCount), bu yerda emas.
  function applyPromo(code, serviceId, price, who = {}) {
    const r = promoCheck(code, serviceId);
    if (r.error) return r;
    if (usedBy(r.promo.code, who)) return { error: "Siz bu promokodni allaqachon ishlatgansiz. Savol bo'lsa, Telegram'da yozing." };
    const p = r.promo;
    return { price: discounted(price, p.percent), promo: { code: p.code, percent: p.percent, full: price } };
  }

  // ---------------- Manbalar ----------------
  const VISITS = "manba-tashrif";        // { "YYYY-MM-DD": { instagram: n, ... } }
  const visitHits = new Map();
  function addVisit(src) {
    const all = store.get(VISITS, {}) || {}, d = day();
    all[d] = { ...(all[d] || {}), [src]: ((all[d] || {})[src] || 0) + 1 };
    const keys = Object.keys(all).sort(); while (keys.length > 400) delete all[keys.shift()];
    store.set(VISITS, all);
  }
  function sourcesReport(days = 30) {
    const from = day(Date.now() - (days - 1) * 864e5), visits = store.get(VISITS, {}) || {}, rows = {};
    const row = k => (rows[k] = rows[k] || { src: k, name: SRC_NAME[k] || k, visits: 0, orders: 0, paidOrders: 0, revenue: 0 });
    for (const [d, m] of Object.entries(visits)) if (d >= from) for (const [k, n] of Object.entries(m)) row(k).visits += n;
    for (const o of readOrders()) {
      if (o.status === "bekor" || day(new Date(o.createdAt).getTime()) < from) continue;
      const k = o.src || (o.source === "qo'lda" ? "qolda" : "noma'lum"), r = row(k);
      if (k === "qolda") r.name = "Qo'lda kiritilgan"; if (k === "noma'lum") r.name = "Noma'lum (eski buyurtmalar)";
      r.orders++;
      const paid = Object.values(o.paid || {}).reduce((a, p) => a + (Number(p.amount) || 0), 0);
      if (paid > 0) { r.paidOrders++; r.revenue += paid; }
    }
    return Object.values(rows).sort((a, b) => b.orders - a.orders || b.visits - a.visits);
  }

  // ---------------- Kontent kalendari ----------------
  const CAL = "kontent-kalendar";
  const SEED = [
    ["2026-12-06", "reels", "instagram", "Reels 24 — «Google Play'ga chiqaryapman» (founder)", "tayyor"],
    ["2026-12-08", "reels", "instagram", "AI dars: «Dock'ni terminal bilan sozladim»", "reja"],
    ["2026-12-10", "reels", "instagram", "Men va BUDDY — 4-qism: «BUDDY parol so'radi»", "reja"],
    ["2026-12-12", "karusel", "instagram", "Karusel: «Firibgar xabarni 5 belgisidan taniysiz»", "reja"],
    ["", "reels", "instagram", "Reels 25 — «Bu rasm uyingiz manzilini aytib beradi»", "tayyor"],
    ["", "reels", "instagram", "Reels 26 — «AI'ni o'qituvchi qildim: 1 ta buyruq»", "tayyor"],
    ["", "reels", "instagram", "Reels 27 — «AHdigital'ning birinchi mijozi»", "tayyor"]
  ];
  function calendar() {
    let list = store.get(CAL, null);
    if (!Array.isArray(list)) {   // birinchi ochilganda — kontent-reja-6-12-dekabr.md va tayyor Reels'lardan
      list = SEED.map(([date, type, platform, title, status]) => ({ id: crypto.randomBytes(5).toString("hex"), date, type, platform, title, status, link: "", note: "", createdAt: new Date().toISOString() }));
      store.set(CAL, list);
    }
    return list.slice().sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  }
  function cleanCal(b, old = {}) {
    const title = cut(b.title, 160); if (!title) return { error: "Sarlavha kerak." };
    const link = cut(b.link, 300); if (link && !/^https:\/\//.test(link)) return { error: "Havola https:// bilan boshlansin." };
    return { ...old, id: old.id || crypto.randomBytes(5).toString("hex"), title, date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : "",
      type: CAL_TYPES.includes(b.type) ? b.type : "reels", platform: normSrc(b.platform) || "instagram", status: CAL_STATUS.includes(b.status) ? b.status : "reja",
      link, note: cut(b.note, 500), updatedAt: new Date().toISOString(), createdAt: old.createdAt || new Date().toISOString() };
  }

  // ---------------- AI studiya statistikasi ----------------
  function studioReport() {
    const lim = store.get("studio-limit", {}) || {}, stat = store.get("studio-stat", {}) || {}, m = month();
    const usersN = Object.keys(lim).length, free = {}, cancels = [];
    let credits = 0, withCredits = 0, planUses = 0;
    for (const [uid, u] of Object.entries(lim)) {
      for (const k of studioKinds) free[k] = (free[k] || 0) + (u[k] || 0);
      credits += u.credits || 0; if (u.credits > 0) withCredits++;
      planUses += ((u.plan || {})[m]) || 0;
      for (const c of u.cancels || []) cancels.push({ user: nameOf(uid), userId: uid, credits: c.credits, at: c.at });
    }
    const creditOrders = readOrders().filter(o => (svc(o.serviceId) || {}).group === "credit");
    const paidCredit = creditOrders.filter(o => Object.keys(o.paid || {}).length);
    const months = Object.keys(stat).sort().slice(-6).map(k => ({ month: k, ...stat[k] }));
    // Olib tashlangan turlar (post, slayd — 2026-12-08): eski oylarda yozuvi bo'lsa, tarix uchun ustun qoladi
    const old = ["post", "slayd"].filter(k => !studioKinds.includes(k) && months.some(r => r[k] > 0));
    for (const k of old) for (const u of Object.values(lim)) free[k] = (free[k] || 0) + (u[k] || 0);
    const aiUsage = require("./ai-usage");
    return { users: usersN, free, credits, withCredits, planUses, cancels: cancels.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 50),
      creditSales: { orders: paidCredit.length, revenue: paidCredit.reduce((a, o) => a + Object.values(o.paid).reduce((x, p) => x + (Number(p.amount) || 0), 0), 0), unpaid: creditOrders.length - paidCredit.length },
      months, spendUsd: aiUsage.monthSpend ? aiUsage.monthSpend("studio") : 0, budgetUsd: Number(process.env.STUDIO_BUDGET_USD) || 20,
      ttsChars: ((store.get("studio-tts", {}) || {})[m]) || 0, ttsCap: Number(process.env.STUDIO_TTS_CHARS) || 50000, kinds: [...studioKinds, ...old] };
  }

  // ---------------- Yo'llar ----------------
  function install(app, requireAdmin) {
    // Ochiq: saytdagi yangiliklar
    app.get("/api/news", (req, res) => { res.set("Cache-Control", "public, max-age=60"); res.json(newsList().filter(n => !n.hidden)); });
    // Ochiq: promokodni tekshirish (bir IP — daqiqasiga 10 ta)
    const promoHits = new Map();
    app.post("/api/promo", (req, res) => {
      const now = Date.now(), list = (promoHits.get(req.ip) || []).filter(t => now - t < 60_000);
      if (list.length >= 10) return res.status(429).json({ error: "Biroz kuting." });
      promoHits.set(req.ip, [...list, now]); if (promoHits.size > 5000) promoHits.clear();
      const r = promoCheck(req.body.code, req.body.serviceId);
      if (r.error) return res.status(400).json({ error: r.error });
      res.json({ ok: true, code: r.promo.code, percent: r.promo.percent, price: r.price, newPrice: r.newPrice });
    });
    // Ochiq: tashrif manbasi (src.js — sessiyada bir marta)
    app.post("/api/visit", (req, res) => {
      const src = normSrc(req.body && req.body.src); if (!src) return res.status(400).json({ error: "manba" });
      const now = Date.now(), list = (visitHits.get(req.ip) || []).filter(t => now - t < 3600_000);
      if (list.length >= 20) return res.json({ ok: true });
      visitHits.set(req.ip, [...list, now]); if (visitHits.size > 10000) visitHits.clear();
      addVisit(src); res.json({ ok: true });
    });

    // Admin: yangiliklar
    app.get("/api/admin/news", requireAdmin, (req, res) => res.json(newsList()));
    app.post("/api/admin/news", requireAdmin, (req, res) => {
      const n = cleanNews(req.body || {}); if (n.error) return res.status(400).json(n);
      store.set(NEWS, [n, ...(store.get(NEWS, []) || [])].slice(0, 200)); res.status(201).json(n);
    });
    app.put("/api/admin/news/:id", requireAdmin, (req, res) => {
      const list = store.get(NEWS, []) || [], i = list.findIndex(x => x.id === req.params.id);
      if (i < 0) return res.status(404).json({ error: "Topilmadi." });
      const n = cleanNews(req.body || {}, list[i]); if (n.error) return res.status(400).json(n);
      list[i] = n; store.set(NEWS, list); res.json(n);
    });
    app.delete("/api/admin/news/:id", requireAdmin, (req, res) => {
      store.set(NEWS, (store.get(NEWS, []) || []).filter(x => x.id !== req.params.id)); res.json({ ok: true });
    });

    // Admin: promokodlar
    app.get("/api/admin/promos", requireAdmin, (req, res) => {
      const used = {}; for (const o of readOrders()) if (o.promo) { const u = used[o.promo.code] = used[o.promo.code] || { orders: 0, discount: 0 }; u.orders++; u.discount += (o.promo.full || 0) - (o.price || 0); }
      res.json(promos().map(p => ({ ...p, ...promoCount(p.code), stats: used[p.code] || { orders: 0, discount: 0 } })));
    });
    app.post("/api/admin/promos", requireAdmin, (req, res) => {
      const b = req.body || {}, code = normCode(b.code), percent = Math.round(Number(b.percent));
      if (code.length < 3) return res.status(400).json({ error: "Kod kamida 3 ta harf/raqam bo'lsin (lotin)." });
      if (!(percent >= 1 && percent <= 90)) return res.status(400).json({ error: "Chegirma 1% dan 90% gacha bo'lsin." });
      if (promos().some(p => p.code === code)) return res.status(409).json({ error: "Bu kod allaqachon bor." });
      const ids = (Array.isArray(b.services) ? b.services : []).filter(id => svc(id));
      const p = { code, percent, maxUses: Math.max(0, Math.round(Number(b.maxUses) || 0)), used: 0, expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(b.expiresAt) ? b.expiresAt : "",
        services: ids, note: cut(b.note, 200), active: true, createdAt: new Date().toISOString() };
      store.set(PROMO, [p, ...promos()]); res.status(201).json(p);
    });
    app.patch("/api/admin/promos/:code", requireAdmin, (req, res) => {
      const list = promos(), p = list.find(x => x.code === normCode(req.params.code));
      if (!p) return res.status(404).json({ error: "Topilmadi." });
      if (typeof req.body.active === "boolean") p.active = req.body.active;
      store.set(PROMO, list); res.json(p);
    });
    app.delete("/api/admin/promos/:code", requireAdmin, (req, res) => {
      store.set(PROMO, promos().filter(x => x.code !== normCode(req.params.code))); res.json({ ok: true });
    });

    // Admin: manbalar
    app.get("/api/admin/sources", requireAdmin, (req, res) => {
      const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
      res.json({ days, rows: sourcesReport(days) });
    });

    // Admin: kontent kalendari
    app.get("/api/admin/calendar", requireAdmin, (req, res) => res.json({ items: calendar(), types: CAL_TYPES, statuses: CAL_STATUS }));
    app.post("/api/admin/calendar", requireAdmin, (req, res) => {
      const it = cleanCal(req.body || {}); if (it.error) return res.status(400).json(it);
      store.set(CAL, [...calendar(), it].slice(-500)); res.status(201).json(it);
    });
    app.put("/api/admin/calendar/:id", requireAdmin, (req, res) => {
      const list = calendar(), i = list.findIndex(x => x.id === req.params.id);
      if (i < 0) return res.status(404).json({ error: "Topilmadi." });
      const it = cleanCal({ ...list[i], ...(req.body || {}) }, list[i]); if (it.error) return res.status(400).json(it);
      list[i] = it; store.set(CAL, list); res.json(it);
    });
    app.delete("/api/admin/calendar/:id", requireAdmin, (req, res) => {
      store.set(CAL, calendar().filter(x => x.id !== req.params.id)); res.json({ ok: true });
    });

    // Admin: AI studiya va jamoa
    app.get("/api/admin/studio", requireAdmin, (req, res) => res.json(studioReport()));
    app.get("/api/admin/team", requireAdmin, (req, res) => {
      const ids = [...adminIds()];
      res.json({ admins: ids.map(id => ({ id, name: nameOf(id), role: id === ownerId ? "Egasi" : "Admin" })), log: (store.get("admin-log", []) || []).slice(0, 200) });
    });
  }

  return { install, log, actionName, applyPromo, promoCheck, normSrc, nameOf, sourcesReport, studioReport, SRC, SRC_NAME };
}

module.exports = { createMarketing, SRC, normCode };
