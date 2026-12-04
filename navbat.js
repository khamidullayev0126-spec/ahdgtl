// AHdigital Navbat — QR orqali elektron navbat (sartaroshxona, ustaxona, poliklinika...)
//
// Qanday ishlaydi:
//  1. Abdulhamid Navbat botiga yozadi: /yangi Sartaroshxona «Ali»  → joy yaratiladi, egasiga 2 ta havola beriladi:
//       • boshqaruv sahifasi (maxfiy kalit bilan) — «Keyingisi» tugmasi, kutayotganlar ro'yxati;
//       • QR plakat (A4, chop etiladi) — eshikka yopishtiriladi.
//  2. Mijoz QR'ni skanerlaydi → Navbat boti ochiladi (t.me/<bot>?start=nv_<id>) → raqam oladi va ketib qoladi.
//  3. Egasi «Keyingisi»ni bosadi → navbati kelgan odamga Telegram'da «Navbatingiz keldi» xabari boradi,
//     yana 2 kishidan keyin navbati keladiganga — «Yo'lga chiqing».
//  4. Telegram'i yo'q odamga egasi «Qo'lda raqam» bilan raqam beradi (qog'ozga yozib).
//  5. /navbat/<id> — katta ekran (TV yoki planshet): hozirgi raqam va QR.
//
// Maxfiylik: faqat Telegram chat ID va ism saqlanadi, faqat BUGUN uchun — ertasi kuni navbat noldan boshlanadi.
// Saqlanadi: store → "navbat" = { <id>: joy }. Kalit (boshqaruv paroli) faqat SHA-256 ko'rinishida.

const crypto = require("crypto");

const KEY = "navbat";
const MAX_PER_DAY = 500;
const WARN_AHEAD = 2;                  // «oldingizda 2 kishi qoldi» — yo'lga chiqish uchun ogohlantirish
const SITE = () => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || process.env.SITE_URL || "https://www.ah-digital.uz").replace(/\/$/, "");
const sha = s => crypto.createHash("sha256").update(String(s)).digest("hex");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = (t = Date.now()) => new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10);   // Toshkent kuni
const validId = id => /^[a-z0-9]{6,12}$/.test(String(id || ""));
// Tarif: yangi joyga 1 oy bepul sinov, keyin 99 000 so'm/oy. Muddat tugasa yangi raqam berilmaydi (chaqirish ishlayveradi).
const TRIAL_DAYS = 30;
const PRICE = "99 000 so'm/oy";
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);
const fmt = d => (d ? d.split("-").reverse().join(".") : "");

// Mijozga boradigan xabarlar (bot tili: uz-latn / ru; boshqasi — o'zbekcha)
const T = {
  uz: {
    ticket: (j, n, ahead) => `🎫 <b>${esc(j.nomi)}</b>\n\nSizning raqamingiz: <b>${n}</b>\n${ahead ? `Oldingizda: <b>${ahead}</b> kishi` : "Oldingizda hech kim yo'q — navbatingiz keyingi!"}\n\nKetib qolishingiz mumkin: navbatingiz yaqinlashganda shu yerga xabar keladi.`,
    already: (j, n, ahead) => `Siz allaqachon navbatdasiz: <b>${n}</b>-raqam. Oldingizda: ${ahead} kishi.`,
    closed: j => `⏸ «${esc(j.nomi)}» hozir navbat olmayapti. Keyinroq urinib ko'ring.`,
    paused: j => `⏸ «${esc(j.nomi)}»da elektron navbat vaqtincha ishlamayapti. Iltimos, joyida navbatga yoziling.`,
    full: j => `«${esc(j.nomi)}» uchun bugungi navbat to'ldi.`,
    soon: (j, n, ahead) => `⏰ <b>${esc(j.nomi)}</b>: oldingizda <b>${ahead}</b> kishi qoldi (raqamingiz ${n}). Yo'lga chiqing!`,
    call: (j, n) => `🔔 <b>Navbatingiz keldi!</b>\n\n«${esc(j.nomi)}» — raqamingiz: <b>${n}</b>. Marhamat, kiring.`,
    left: n => `Navbatdan chiqdingiz (raqam ${n}). Rahmat!`,
    notIn: "Siz bu navbatda emassiz.",
    status: (j, n, ahead) => `🎫 ${esc(j.nomi)} — raqamingiz <b>${n}</b>, oldingizda ${ahead} kishi. Hozir: ${j.joriy || "—"}.`,
    leaveBtn: "❌ Navbatdan chiqish", statusBtn: "🔄 Holatim", notFound: "Bu navbat topilmadi. QR kodni qaytadan skanerlang."
  },
  ru: {
    ticket: (j, n, ahead) => `🎫 <b>${esc(j.nomi)}</b>\n\nВаш номер: <b>${n}</b>\n${ahead ? `Перед вами: <b>${ahead}</b> чел.` : "Перед вами никого — вы следующий!"}\n\nМожете уйти: когда очередь подойдёт, сюда придёт сообщение.`,
    already: (j, n, ahead) => `Вы уже в очереди: номер <b>${n}</b>. Перед вами: ${ahead} чел.`,
    closed: j => `⏸ «${esc(j.nomi)}» сейчас не принимает в очередь. Попробуйте позже.`,
    paused: j => `⏸ Электронная очередь в «${esc(j.nomi)}» временно не работает. Пожалуйста, запишитесь на месте.`,
    full: j => `Очередь в «${esc(j.nomi)}» на сегодня заполнена.`,
    soon: (j, n, ahead) => `⏰ <b>${esc(j.nomi)}</b>: перед вами осталось <b>${ahead}</b> чел. (ваш номер ${n}). Выходите!`,
    call: (j, n) => `🔔 <b>Ваша очередь!</b>\n\n«${esc(j.nomi)}» — ваш номер: <b>${n}</b>. Проходите.`,
    left: n => `Вы вышли из очереди (номер ${n}). Спасибо!`,
    notIn: "Вас нет в этой очереди.",
    status: (j, n, ahead) => `🎫 ${esc(j.nomi)} — ваш номер <b>${n}</b>, перед вами ${ahead} чел. Сейчас: ${j.joriy || "—"}.`,
    leaveBtn: "❌ Выйти из очереди", statusBtn: "🔄 Мой статус", notFound: "Очередь не найдена. Отсканируйте QR-код ещё раз."
  },
  en: {
    ticket: (j, n, ahead) => `🎫 <b>${esc(j.nomi)}</b>\n\nYour number: <b>${n}</b>\n${ahead ? `Ahead of you: <b>${ahead}</b>` : "Nobody ahead of you — you're next!"}\n\nYou can leave: you'll get a message here when your turn is near.`,
    already: (j, n, ahead) => `You're already in the queue: number <b>${n}</b>. Ahead of you: ${ahead}.`,
    closed: j => `⏸ «${esc(j.nomi)}» is not taking new numbers right now. Please try later.`,
    paused: j => `⏸ The electronic queue at «${esc(j.nomi)}» is temporarily unavailable. Please queue on site.`,
    full: j => `Today's queue at «${esc(j.nomi)}» is full.`,
    soon: (j, n, ahead) => `⏰ <b>${esc(j.nomi)}</b>: <b>${ahead}</b> people left ahead of you (your number ${n}). Time to head over!`,
    call: (j, n) => `🔔 <b>It's your turn!</b>\n\n«${esc(j.nomi)}» — your number: <b>${n}</b>. Please come in.`,
    left: n => `You left the queue (number ${n}). Thank you!`,
    notIn: "You're not in this queue.",
    status: (j, n, ahead) => `🎫 ${esc(j.nomi)} — your number <b>${n}</b>, ${ahead} ahead of you. Now serving: ${j.joriy || "—"}.`,
    leaveBtn: "❌ Leave the queue", statusBtn: "🔄 My status", notFound: "Queue not found. Please scan the QR code again."
  }
};
const langCode = lang => { const c = String(lang || ""); return c.startsWith("ru") ? "ru" : c.startsWith("en") ? "en" : "uz"; };
const tr = lang => T[langCode(lang)];

function createNavbat({ store, send = async () => {}, botUsername = () => "", tolovLink = () => "", now = () => Date.now() }) {
  const all = () => store.get(KEY, {}) || {};
  const save = j => store.set(KEY, { ...all(), [j.id]: j });

  // Joyni olish; yangi kun boshlangan bo'lsa — navbat noldan
  function get(id) {
    const j = validId(id) && all()[id];
    if (!j) return null;
    const d = today(now());
    if (j.kun !== d) { j.kun = d; j.raqam = 0; j.joriy = 0; j.list = []; save(j); }
    return j;
  }
  const waiting = j => j.list.filter(x => x.holat === "kutmoqda");
  const faol = j => !j.muddat || today(now()) <= j.muddat;       // muddati yo'q (eski joy) — cheklovsiz
  const aheadOf = (j, n) => waiting(j).filter(x => x.n < n).length;

  function create(nomi) {
    const name = String(nomi || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (name.length < 2) throw new Error("Joy nomi kerak, masalan: /navbat Sartaroshxona «Ali»");
    let id; do id = crypto.randomBytes(5).toString("hex").slice(0, 8); while (all()[id]);
    const key = crypto.randomBytes(12).toString("base64url");
    save({ id, nomi: name, kalit: sha(key), yaratildi: new Date(now()).toISOString(), ochiq: true, kun: today(now()), raqam: 0, joriy: 0, list: [], jami: 0, muddat: addDays(today(now()), TRIAL_DAYS), sinov: true });
    return { id, key, links: links(id, key) };
  }
  function links(id, key) {
    const site = SITE(), u = botUsername();
    return { boshqaruv: key ? `${site}/navbat/${id}/boshqaruv#${key}` : null, plakat: `${site}/navbat/${id}/plakat`, ekran: `${site}/navbat/${id}`, telegram: u ? `https://t.me/${u}?start=nv_${id}` : null };
  }
  const list = () => Object.values(all()).map(j => ({ id: j.id, nomi: j.nomi, ochiq: j.ochiq, jami: j.jami || 0, muddat: j.muddat || null, sinov: !!j.sinov, faol: faol(j) }));
  /** To'lov qilindi: muddat `oy` oyga uzaytiriladi (tugagan bo'lsa — bugundan) */
  function extend(id, oy = 1) {
    const j = get(id);
    if (!j) return null;
    const n = Math.min(Math.max(parseInt(oy, 10) || 1, 1), 24);
    const base = j.muddat && j.muddat >= today(now()) ? j.muddat : today(now());
    j.muddat = addDays(base, 30 * n); j.sinov = false; j.ogohMuddat = null; save(j);
    return j;
  }
  const keyOk = (j, key) => { if (!j || !key) return false; const a = Buffer.from(sha(key)), b = Buffer.from(j.kalit); return a.length === b.length && crypto.timingSafeEqual(a, b); };

  // ---- Mijoz (bot orqali) ----
  const kb = (L, id) => ({ inline_keyboard: [[{ text: L.statusBtn, callback_data: "nvh:" + id }, { text: L.leaveBtn, callback_data: "nvx:" + id }]] });
  /** /start nv_<id> → { text, reply_markup } */
  function take(id, chat, ism, lang) {
    const L = tr(lang), j = get(id);
    if (!j) return { text: L.notFound };
    const mine = waiting(j).find(x => String(x.chat) === String(chat));
    if (mine) return { text: L.already(j, mine.n, aheadOf(j, mine.n)), reply_markup: kb(L, id) };
    if (!faol(j)) return { text: L.paused(j), expired: true, nomi: j.nomi };
    if (!j.ochiq) return { text: L.closed(j) };
    if (j.raqam >= MAX_PER_DAY) return { text: L.full(j) };
    const n = ++j.raqam;
    j.list.push({ n, chat, ism: String(ism || "").slice(0, 40), lang: langCode(lang), holat: "kutmoqda", t: now() });
    j.jami = (j.jami || 0) + 1;
    save(j);
    return { text: L.ticket(j, n, aheadOf(j, n)), reply_markup: kb(L, id) };
  }
  function leave(id, chat, lang) {
    const L = tr(lang), j = get(id);
    const mine = j && waiting(j).find(x => String(x.chat) === String(chat));
    if (!mine) return L.notIn;
    mine.holat = "chiqdi"; save(j);
    return L.left(mine.n);
  }
  function status(id, chat, lang) {
    const L = tr(lang), j = get(id);
    const mine = j && waiting(j).find(x => String(x.chat) === String(chat));
    return mine ? L.status(j, mine.n, aheadOf(j, mine.n)) : L.notIn;
  }

  // ---- Egasi (boshqaruv sahifasi) ----
  /** «Keyingisi»: chaqirilgan odamni yopadi, navbatdagisini chaqiradi va xabar yuboradi */
  async function next(id) {
    const j = get(id);
    if (!j) return null;
    j.list.filter(x => x.holat === "chaqirildi").forEach(x => (x.holat = "bajarildi"));
    const w = waiting(j), cur = w[0];
    if (cur) { cur.holat = "chaqirildi"; cur.chaqirildi = now(); j.joriy = cur.n; }
    const warn = w[WARN_AHEAD + 1];                               // chaqirilgandan keyin oldida WARN_AHEAD kishi qolgan odam
    const doWarn = warn && warn.chat && !warn.ogoh;
    if (doWarn) warn.ogoh = true;
    save(j);
    if (cur && cur.chat) await send(cur.chat, tr(cur.lang).call(j, cur.n)).catch(() => {});
    if (doWarn) await send(warn.chat, tr(warn.lang).soon(j, warn.n, WARN_AHEAD)).catch(() => {});
    return view(j);
  }
  /** Telegram'i yo'q odam uchun — raqam beriladi, egasi uni qog'ozga yozib beradi */
  function manual(id) {
    const j = get(id);
    if (!j || j.raqam >= MAX_PER_DAY || !faol(j)) return null;
    const n = ++j.raqam;
    j.list.push({ n, chat: null, ism: "Qo'lda", holat: "kutmoqda", t: now() });
    j.jami = (j.jami || 0) + 1;
    save(j);
    return { n, ...view(j) };
  }
  function setOpen(id, ochiq) { const j = get(id); if (!j) return null; j.ochiq = !!ochiq; save(j); return view(j); }

  // Ko'rinishlar: hammaga ochiq (ekran) va egasiga (ro'yxat bilan; to'liq ism emas — faqat birinchi so'z)
  const pub = j => ({ nomi: j.nomi, joriy: j.joriy, kutmoqda: waiting(j).length, ochiq: j.ochiq, faol: faol(j), telegram: links(j.id).telegram });
  const tarif = j => (!j.muddat ? "" : !faol(j) ? `⚠️ Obuna muddati tugagan (${fmt(j.muddat)}) — mijozlar yangi raqam ololmaydi. Davom ettirish: ${PRICE}, AHdigital'ga yozing (ah-digital.uz).`
    : j.sinov ? `🎁 Bepul sinov: ${fmt(j.muddat)} gacha. Keyin — ${PRICE}.` : `✅ Obuna: ${fmt(j.muddat)} gacha.`);
  const view = j => ({ ...pub(j), tarif: tarif(j), tolov: j.muddat && (j.sinov || !faol(j)) ? tolovLink(j.id) || null : null, bugun: j.raqam, kutayotganlar: waiting(j).map(x => ({ n: x.n, ism: String(x.ism || "").split(" ")[0] || "—", tg: !!x.chat })) });

  // ---- Sahifalar ----
  const STYLE = `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<style>@font-face{font-family:Figtree;src:url(/Figtree-800.ttf);font-weight:800}@font-face{font-family:Figtree;src:url(/Figtree-600.ttf);font-weight:600}
:root{--bg:#f5ead8;--card:#fffaf2;--ink:#201e1d;--mut:#645c50;--acc:#c67139;--line:#e2d4bd;--ok:#3d7a4f}
@media (prefers-color-scheme:dark){:root{--bg:#1f1c18;--card:#2c2822;--ink:#f3e9d9;--mut:#b9ae9c;--line:#3d372f;--acc:#e08a52}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:600 16px/1.45 Figtree,system-ui,sans-serif}
.w{max-width:560px;margin:0 auto;padding:24px max(5vw,16px)}h1{font-weight:800;font-size:28px;line-height:1.1;margin:0 0 4px}
.mut{color:var(--mut)}.big{font-weight:800;font-size:120px;line-height:1;letter-spacing:-.03em;color:var(--acc)}
.card{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:20px;margin-top:16px}
button{font:800 20px Figtree,system-ui,sans-serif;border:0;border-radius:16px;padding:18px;width:100%;cursor:pointer;background:var(--acc);color:#fff}
button.sec{background:transparent;color:var(--ink);border:2px solid var(--line);font-size:16px;padding:12px}
.row{display:flex;gap:10px;margin-top:10px}.row>*{flex:1;min-width:0}
ol{list-style:none;padding:0;margin:8px 0 0;display:flex;flex-wrap:wrap;gap:8px}ol li{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:6px 12px}
a{color:var(--acc)}.foot{margin-top:24px;font-size:13px;color:var(--mut)}</style>`;
  const notFound = () => `<!doctype html><meta charset="utf-8">${STYLE}<div class="w"><h1>Navbat topilmadi</h1><p class="mut">Havolani tekshiring.</p></div>`;

  function controlPage(j) {
    return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${esc(j.nomi)} — boshqaruv</title>${STYLE}</head><body><div class="w">
<p class="mut">AHdigital Navbat · boshqaruv</p><h1>${esc(j.nomi)}</h1>
<div class="card" style="text-align:center"><div class="mut">Hozir chaqirilgan</div><div class="big" id="joriy">—</div>
<div class="mut" id="info">Yuklanmoqda…</div></div>
<div class="card"><button id="next">Keyingisi ▶</button>
<div class="row"><button class="sec" id="manual">+ Qo'lda raqam</button><button class="sec" id="open">Navbatni yopish</button></div>
<p id="msg" class="mut" style="min-height:1.4em;margin:12px 0 0"></p></div>
<div class="card"><b>Kutayotganlar</b><ol id="list"></ol></div>
<p class="mut" id="tarif" style="font-size:14px;margin:16px 4px 0"></p><p style="margin:8px 4px 0"><a id="tolov" hidden target="_blank" rel="noopener">💳 To'lash (Telegram orqali)</a></p>
<div class="card"><b>Havolalar</b><p style="margin:6px 0 0"><a href="/navbat/${j.id}/plakat" target="_blank">🖨 QR plakat (A4)</a> · <a href="/navbat/${j.id}" target="_blank">📺 Katta ekran</a></p>
<p class="mut" style="font-size:13px">Bu sahifa havolasini hech kimga bermang — u boshqaruv kaliti.</p></div>
<p class="foot">AHdigital Navbat · ah-digital.uz</p></div>
<script>
const id=${JSON.stringify(j.id)},k=location.hash.slice(1),$=x=>document.getElementById(x);let ochiq=true;
if(!k){$("info").textContent="Kalit yo'q: botdan kelgan to'liq havolani oching.";}
function show(d){if(!d)return;ochiq=d.ochiq;$("joriy").textContent=d.joriy||"—";
$("info").textContent=(d.ochiq?"":"⏸ Navbat yopiq · ")+"Kutmoqda: "+d.kutmoqda+" · Bugun jami: "+d.bugun;
$("open").textContent=d.ochiq?"Navbatni yopish":"Navbatni ochish";$("tarif").textContent=d.tarif||"";if(d.tolov&&/^https:\/\/t\.me\//.test(d.tolov)){$("tolov").href=d.tolov;$("tolov").hidden=false;}else $("tolov").hidden=true;
const ol=$("list");ol.textContent="";d.kutayotganlar.forEach(x=>{const li=document.createElement("li");li.textContent=x.n+" · "+x.ism+(x.tg?"":" 📝");ol.appendChild(li);});
if(!d.kutayotganlar.length){const li=document.createElement("li");li.textContent="Hech kim yo'q";ol.appendChild(li);}}
async function call(path,body){const r=await fetch("/api/navbat/"+id+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k,...body})});
if(r.status===403){$("msg").textContent="Kalit noto'g'ri.";return null;}if(r.status===409){$("msg").textContent="Bajarib bo'lmadi (obuna muddati tugagan yoki bugungi limit to'lgan).";return null;}if(!r.ok){$("msg").textContent="Xato. Qayta urinib ko'ring.";return null;}return r.json();}
async function load(){const d=await call("/holat",{});show(d);}
$("next").onclick=async()=>{$("next").disabled=true;const d=await call("/keyingi",{});show(d);$("msg").textContent=d&&d.joriy?"Chaqirildi: "+d.joriy:"Navbatda hech kim yo'q.";$("next").disabled=false;};
$("manual").onclick=async()=>{const d=await call("/qolda",{});if(d){show(d);$("msg").textContent="Yangi raqam: "+d.n+" — qog'ozga yozib bering.";}};
$("open").onclick=async()=>{show(await call("/ochiq",{ochiq:!ochiq}));};
if(k){load();setInterval(load,5000);}
</script></body></html>`;
  }

  function screenPage(j, qrSvg) {
    return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${esc(j.nomi)} — navbat</title>${STYLE}
<style>.scr{min-height:100vh;display:grid;grid-template-columns:1.3fr 1fr;align-items:center;gap:4vw;padding:4vw}
.scr .big{font-size:min(34vw,40vh)}.qr{background:#fff;border-radius:24px;padding:20px}.qr svg{display:block;width:100%;height:auto}
@media (max-width:700px){.scr{grid-template-columns:1fr;text-align:center}}</style></head><body><div class="scr">
<div><h1 style="font-size:clamp(28px,5vw,56px)">${esc(j.nomi)}</h1><div class="mut" style="font-size:clamp(18px,2.4vw,28px)">Hozir chaqirilgan raqam</div>
<div class="big" id="joriy">—</div><div class="mut" id="info" style="font-size:clamp(18px,2.4vw,28px)"></div></div>
<div><div class="qr">${qrSvg}</div><p style="font-size:clamp(18px,2.2vw,26px);text-align:center">📱 Navbatni telefoningizda oling</p></div></div>
<script>const id=${JSON.stringify(j.id)};async function load(){try{const d=await (await fetch("/api/navbat/"+id)).json();
document.getElementById("joriy").textContent=d.joriy||"—";document.getElementById("info").textContent=d.faol===false?"⏸ Elektron navbat vaqtincha ishlamayapti":d.ochiq?"Kutmoqda: "+d.kutmoqda+" kishi":"⏸ Navbat hozir yopiq";}catch(e){}}
load();setInterval(load,4000);</script></body></html>`;
  }

  function posterPage(j, qrSvg) {
    return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${esc(j.nomi)} — QR plakat</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<style>@font-face{font-family:Figtree;src:url(/Figtree-800.ttf);font-weight:800}@font-face{font-family:Figtree;src:url(/Figtree-600.ttf);font-weight:600}
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;background:#ddd;font:600 16px Figtree,system-ui,sans-serif;color:#111}
.a4{width:210mm;height:297mm;margin:10mm auto;background:#fff;padding:16mm 16mm 12mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.top{width:100%;background:#111;color:#fff;border-radius:6mm;padding:9mm 8mm}.top b{display:block;font:800 17mm/1 Figtree,system-ui;letter-spacing:-.02em}
.top span{display:block;font-size:6mm;margin-top:3mm;opacity:.85}h2{font:800 11mm/1.1 Figtree,system-ui;margin:10mm 0 6mm}
.qr{width:105mm;border:1.2mm solid #111;border-radius:5mm;padding:5mm}.qr svg{display:block;width:100%;height:auto}
ol{list-style:none;padding:0;margin:9mm 0 0;display:flex;gap:5mm;width:100%}ol li{flex:1;border:.6mm solid #111;border-radius:4mm;padding:4mm;font-size:5mm}
ol li i{display:block;font:800 9mm Figtree,system-ui;font-style:normal}.f{margin-top:auto;font-size:4mm;color:#555}
.btn{display:block;width:210mm;margin:0 auto;padding:4mm;font:800 5mm Figtree,system-ui;border:0;border-radius:3mm;background:#c67139;color:#fff;cursor:pointer}
@media print{body{background:#fff}.a4{margin:0}.btn{display:none}}@media (max-width:820px){.a4,.btn{width:100%;height:auto;margin:0}}</style></head><body>
<button class="btn" onclick="print()">🖨 Chop etish</button>
<div class="a4"><div class="top"><b>NAVBATDA TURMANG</b><span>Telefoningizda navbat oling — navbatingiz kelganda xabar keladi</span></div>
<h2>${esc(j.nomi)}</h2><div class="qr">${qrSvg}</div>
<ol><li><i>1</i>Kamerani QR kodga qarating</li><li><i>2</i>Telegram'da «Start» bosing</li><li><i>3</i>Raqam oling va bemalol kuting</li></ol>
<p class="f">Bepul · Telegram orqali · AHdigital Navbat — ah-digital.uz</p></div></body></html>`;
  }

  // ---- Marshrutlar ----
  const hits = new Map();   // joy -> so'nggi daqiqadagi boshqaruv so'rovlari (kalitni taxmin qilishdan himoya)
  const limited = id => { const t = now(), l = (hits.get(id) || []).filter(x => t - x < 60_000); l.push(t); hits.set(id, l); return l.length > 120; };
  async function qr(j) {
    const url = links(j.id).telegram || links(j.id).ekran;
    return require("qrcode").toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  }

  function mount(app) {
    const page = (res, html) => res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" }).type("html").send(html);
    app.get("/navbat/:id", async (req, res) => { const j = get(req.params.id); if (!j) return res.status(404).type("html").send(notFound()); page(res, screenPage(j, await qr(j))); });
    app.get("/navbat/:id/plakat", async (req, res) => { const j = get(req.params.id); if (!j) return res.status(404).type("html").send(notFound()); page(res, posterPage(j, await qr(j))); });
    app.get("/navbat/:id/boshqaruv", (req, res) => { const j = get(req.params.id); if (!j) return res.status(404).type("html").send(notFound()); page(res, controlPage(j)); });
    app.get("/api/navbat/:id", (req, res) => { const j = get(req.params.id); if (!j) return res.sendStatus(404); res.set("Cache-Control", "no-store").json(pub(j)); });
    // Egasining amallari: kalit body'da (URL'da emas — server loglariga tushmasin)
    const owner = fn => async (req, res) => {
      const j = get(req.params.id);
      if (!j) return res.sendStatus(404);
      if (limited(j.id)) return res.sendStatus(429);
      if (!keyOk(j, req.body && req.body.k)) return res.sendStatus(403);
      const out = await fn(j, req.body || {});
      return out ? res.json(out) : res.sendStatus(409);
    };
    app.post("/api/navbat/:id/holat", owner(j => view(j)));
    app.post("/api/navbat/:id/keyingi", owner(j => next(j.id)));
    app.post("/api/navbat/:id/qolda", owner(j => manual(j.id)));
    app.post("/api/navbat/:id/ochiq", owner((j, b) => setOpen(j.id, b.ochiq)));
  }

  return { create, list, extend, PRICE, links, get, take, leave, status, next, manual, setOpen, mount, keyOk };
}

module.exports = { createNavbat };
