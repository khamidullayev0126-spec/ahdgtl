// AHdigital — Oila xotira kitobi (sinov versiyasi: faqat Abdulhamid yaratgan oilalar uchun)
//
// Qanday ishlaydi:
//  1. Abdulhamid admin botga yozadi: /kitob Xamidullayevlar oilasi  → kitob yaratiladi, 2 ta havola:
//       • taklif havolasi (t.me/<bot>?start=kt_<id>) — buvi-buvalar va qarindoshlarga yuboriladi;
//       • kitob sahifasi (maxfiy kalit bilan) — hikoyalarni o'qish, tuzatish, chop etish.
//  2. Buvijon havolani ochadi → botga ovozli xabarda hikoya aytadi. /savol — bot hikoya uchun savol beradi.
//  3. Ovoz matnga aylantiriladi (ELEVENLABS_API_KEY bo'lsa — ElevenLabs Speech-to-Text). Kalit bo'lmasa —
//     ovoz saqlanadi, matnni sahifada qo'lda yozish mumkin.
//  4. Sahifada «Kitobni ko'rish» — muqova, mundarija va boblar; brauzerdan PDF qilib chop etiladi.
//
// Maxfiylik: ovozning o'zi Telegram'da qoladi (bizda faqat file_id). Matnlar va ismlar faqat kalit egasiga ko'rinadi.
// Saqlanadi: store → "kitoblar" = { <id>: kitob }. Kalit faqat SHA-256 ko'rinishida.

const crypto = require("crypto");

const KEY = "kitoblar";
const MAX_STORIES = 300;
// Tarif: dastlabki 3 ta hikoya bepul; to'langandan keyin (149 000 so'm) — jami 5 soatgacha ovoz
const FREE_STORIES = 3;
const PAID_VOICE_SEC = 5 * 3600;
const PRICE = "149 000 so'm";
const MAX_VOICE_SEC = 15 * 60;          // 15 daqiqadan uzun ovoz qabul qilinmaydi (matnga aylantirish pullik)
const SITE = () => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || process.env.SITE_URL || "https://www.ah-digital.uz").replace(/\/$/, "");
const sha = s => crypto.createHash("sha256").update(String(s)).digest("hex");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const validId = id => /^[a-z0-9]{6,12}$/.test(String(id || ""));
const today = (t = Date.now()) => new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10);

// Hikoya uchun savollar (/savol). Javob — keyingi ovozli xabar, savol esa bobning sarlavhasi bo'ladi.
const QUESTIONS = [
  "Bolaligingiz qayerda o'tgan? O'sha uy va hovli qanday edi?",
  "Bolaligingizdagi eng sevimli o'yiningiz qaysi edi?",
  "Maktabdagi eng esda qolgan kuningiz haqida aytib bering.",
  "Ota-onangiz qanday odamlar edi? Ulardan nimani o'rgangansiz?",
  "Birinchi ishingiz qanday bo'lgan?",
  "Turmush o'rtog'ingiz bilan qanday tanishgansiz?",
  "To'yingiz qanday o'tgan?",
  "Farzandlaringiz kichikligidagi bir kulgili voqeani eslang.",
  "Hayotingizdagi eng qiyin payt qaysi edi va undan qanday o'tdingiz?",
  "Eng katta quvonchingiz nima bo'lgan?",
  "Oilamizda qaysi taom yoki an'ana sizdan qolgan?",
  "Siz yoshligingizda hayot hozirgidan nimasi bilan farq qilardi?",
  "Qaysi joyga sayohat qilgansiz yoki borishni orzu qilgansiz?",
  "Nevaralaringizga qanday maslahat berasiz?",
  "Bizning oilamiz haqida nevaralar albatta bilishi kerak bo'lgan bir narsa."
];

function createKitob({ store, send = async () => {}, notifyOwner = async () => {}, downloadFile = async () => null, botUsername = () => "", tolovLink = () => "", fetchFn = (...a) => fetch(...a), now = () => Date.now() }) {
  const all = () => store.get(KEY, {}) || {};
  const save = b => store.set(KEY, { ...all(), [b.id]: b });
  const get = id => (validId(id) && all()[id]) || null;
  const bookOf = chat => Object.values(all()).find(b => b.azolar && b.azolar[String(chat)]);

  function links(id, key) {
    const u = botUsername();
    return { kitob: key ? `${SITE()}/kitob/${id}#${key}` : null, taklif: u ? `https://t.me/${u}?start=kt_${id}` : null };
  }
  function create(nomi) {
    const name = String(nomi || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (name.length < 2) throw new Error("Kitob nomi kerak, masalan: /kitob Xamidullayevlar oilasi");
    let id; do id = crypto.randomBytes(5).toString("hex").slice(0, 8); while (all()[id]);
    const key = crypto.randomBytes(12).toString("base64url");
    save({ id, nomi: name, kalit: sha(key), yaratildi: new Date(now()).toISOString(), azolar: {}, hikoyalar: [], keyingiN: 1, tolangan: false, ovozSek: 0 });
    return { id, key, links: links(id, key) };
  }
  const added = b => (b.keyingiN || 1) - 1;                                              // o'chirilganlari ham sanaladi
  const voiceSec = b => b.ovozSek ?? b.hikoyalar.reduce((a, x) => a + (x.file ? x.sek || 0 : 0), 0);
  const list = () => Object.values(all()).map(b => ({ id: b.id, nomi: b.nomi, azolar: Object.keys(b.azolar || {}).length, hikoyalar: b.hikoyalar.length, tolangan: !!b.tolangan, qoshilgan: added(b), ovozDaq: Math.round(voiceSec(b) / 60) }));
  /** To'lov qilindi — kitob cheklovsiz hikoya qabul qiladi (ovoz jami 5 soatgacha) */
  function markPaid(id) { const b = get(id); if (!b) return null; b.tolangan = true; b.sinovXabar = false; save(b); return b; }
  /** Yangi hikoya qabul qilinmasa — sababini qaytaradi (va egasiga bir marta xabar beradi) */
  function limitMsg(b, sec = 0) {
    if (!b.tolangan && added(b) >= FREE_STORIES) {
      if (!b.sinovXabar) { b.sinovXabar = true; save(b); notifyOwner(`📖 «${b.nomi}» — bepul sinov tugadi (${FREE_STORIES} ta hikoya). To'lovdan keyin: /tolandi ${b.id}`).catch(() => {}); }
      return `🎁 Bepul sinov tugadi: kitobga ${FREE_STORIES} ta hikoya yozildi, ular saqlangan.\n\nKitobni davom ettirish uchun uni ochgan oila a'zosi to'lovni amalga oshirishi kerak — ${PRICE} (5 soatgacha ovozli hikoya). ${tolovLink(b.id) ? `\n\n💳 To'lash: ${tolovLink(b.id)}` : ""}\n\nTo'lovdan keyin shu yerda davom etasiz.`;
    }
    if (b.tolangan && sec && voiceSec(b) + sec > PAID_VOICE_SEC) {
      notifyOwner(`📖 «${b.nomi}» — 5 soatlik ovoz chegarasi tugadi.`).catch(() => {});
      return "Kitobning ovoz chegarasi (5 soat) tugadi. Hikoyani yozma ko'rinishda yuborishingiz mumkin yoki Abdulhamidga yozing.";
    }
    return null;
  }
  const keyOk = (b, key) => { if (!b || !key) return false; const x = Buffer.from(sha(key)), y = Buffer.from(b.kalit); return x.length === y.length && crypto.timingSafeEqual(x, y); };

  // ---- Ovozni matnga aylantirish (ElevenLabs Speech-to-Text) ----
  async function transcribe(buf, name = "ovoz.ogg") {
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key || !buf) return null;
    const fd = new FormData();
    fd.append("model_id", process.env.KITOB_STT_MODEL || "scribe_v1");
    fd.append("language_code", process.env.KITOB_STT_LANG || "uz");
    fd.append("tag_audio_events", "false");
    fd.append("file", new Blob([buf]), name);
    const r = await fetchFn("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: fd, signal: AbortSignal.timeout(180_000) });
    if (!r.ok) throw new Error("ElevenLabs STT: HTTP " + r.status);
    const j = await r.json();
    return String(j.text || "").trim();
  }

  async function addVoice(b, chat, member, file) {
    const st = { n: b.keyingiN++, kim: member.ism, chat: String(chat), file: file.file_id, sek: file.duration || 0, matn: "", sarlavha: member.savol || "", sana: today(now()), holat: "kutilmoqda" };
    member.savol = "";
    b.ovozSek = voiceSec(b) + (file.duration || 0);
    b.hikoyalar.push(st); save(b);
    if (!process.env.ELEVENLABS_API_KEY) {
      st.holat = "qolda"; save(b);
      notifyOwner(`📖 Yangi hikoya (ovoz): ${member.ism} — «${b.nomi}»`).catch(() => {});
      return "✅ Hikoyangiz saqlandi. Rahmat!\n\nMatnini keyinroq kitobga yozib qo'yamiz. Yana hikoya aytsangiz bo'ladi — /savol";
    }
    notifyOwner(`📖 Yangi hikoya: ${member.ism} — «${b.nomi}»`).catch(() => {});
    await send(chat, "⏳ Qabul qilindi — matnga aylantiryapman, biroz kuting…").catch(() => {});
    try {
      const f = await downloadFile(file.file_id);
      const text = await transcribe(f && f.buf, f && f.name);
      const cur = get(b.id), s = cur && cur.hikoyalar.find(x => x.n === st.n);
      if (!s) return null;                                                     // shu orada o'chirilgan
      s.matn = text || ""; s.holat = text ? "matn" : "qolda"; save(cur);
      return text ? `✅ Yozib oldim:\n\n«${text.length > 700 ? text.slice(0, 700) + "…" : text}»\n\nXato joylari bo'lsa, kitob sahifasida tuzatiladi. Yana hikoya — /savol` : "✅ Hikoyangiz saqlandi. Rahmat!";
    } catch (e) {
      console.error("Kitob: matnga aylantirib bo'lmadi:", e.message);
      const cur = get(b.id), s = cur && cur.hikoyalar.find(x => x.n === st.n);
      if (s) { s.holat = "qolda"; save(cur); }
      return "✅ Hikoyangiz saqlandi. Matnini keyinroq yozib qo'yamiz. Rahmat!";
    }
  }

  /**
   * Bot xabari. Kitobga tegishli bo'lsa — javob matnini qaytaradi (bot o'zi yuboradi), aks holda null.
   * Kitob a'zosining barcha xabarlari shu yerda qoladi (AHdigital'ga yuborilmaydi), /chiqish bilan chiqadi.
   */
  async function onMessage(msg, { isOwner = false } = {}) {
    const chat = msg.chat.id, text = String(msg.text || "").trim(), ism = (msg.from && msg.from.first_name) || "Qarindosh";
    const m = text.match(/^\/start kt_([a-z0-9]{6,12})$/);
    if (m) {
      const b = get(m[1]);
      if (!b) return "Bu kitob topilmadi. Havolani tekshiring.";
      const old = bookOf(chat);
      if (old && old.id !== b.id) { delete old.azolar[String(chat)]; save(old); }
      b.azolar[String(chat)] = b.azolar[String(chat)] || { ism, savol: "", qi: 0 };
      save(b);
      notifyOwner(`📖 «${b.nomi}» kitobiga qo'shildi: ${ism}`).catch(() => {});
      return `Assalomu alaykum, ${ism}! 📖\n\nSiz «${b.nomi}» — oilaviy xotira kitobiga qo'shildingiz.\n\n🎙 Menga ovozli xabarda hayotingizdan bir voqeani aytib bering. Har bir hikoya kitobning bir bobi bo'ladi.\n\n❓ Nima haqida gapirishni bilmasangiz — /savol bosing, men savol beraman.\n🚪 Chiqish — /chiqish`;
    }
    const b = bookOf(chat);
    if (!b) return null;
    // Boshqa buyruqlar (/til, /navbat...) kitobga tegishli emas. Egasining oddiy matni — AI agentiga.
    if (text.startsWith("/") && !["/chiqish", "/savol"].includes(text)) return null;
    if (isOwner && !msg.voice && !msg.audio && !text.startsWith("/")) return null;
    const member = b.azolar[String(chat)];
    if (text === "/chiqish") { delete b.azolar[String(chat)]; save(b); return `Siz «${b.nomi}» kitobidan chiqdingiz. Hikoyalaringiz kitobda qoladi. Rahmat!`; }
    if (text === "/savol") {
      const lim = limitMsg(b);
      if (lim) return lim;
      const q = QUESTIONS[(member.qi || 0) % QUESTIONS.length];
      member.qi = (member.qi || 0) + 1; member.savol = q; save(b);
      return `❓ ${q}\n\n🎙 Javobni ovozli xabarda ayting — shoshilmang, qancha uzun bo'lsa ham bo'ladi (15 daqiqagacha).`;
    }
    if (b.hikoyalar.length >= MAX_STORIES) return "Kitob to'ldi. Abdulhamidga yozing.";
    const file = msg.voice || msg.audio;
    if (file) {
      if ((file.duration || 0) > MAX_VOICE_SEC) return "Bu xabar juda uzun (15 daqiqadan ko'p). Iltimos, bo'lib-bo'lib yuboring.";
      const lim = limitMsg(b, file.duration || 1);
      if (lim) return lim;
      return addVoice(b, chat, member, file);
    }
    if (text && !text.startsWith("/") && text.length >= 30) {
      const lim = limitMsg(b);
      if (lim) return lim;
      b.hikoyalar.push({ n: b.keyingiN++, kim: member.ism, chat: String(chat), file: null, sek: 0, matn: text.slice(0, 20000), sarlavha: member.savol || "", sana: today(now()), holat: "matn" });
      member.savol = ""; save(b);
      notifyOwner(`📖 Yangi hikoya (yozma): ${member.ism} — «${b.nomi}»`).catch(() => {});
      return "✅ Yozma hikoyangiz kitobga qo'shildi. Rahmat!";
    }
    return `📖 «${b.nomi}»\n\n🎙 Hikoyani ovozli xabarda yuboring (yoki uzunroq qilib yozing).\n❓ /savol — men savol beraman\n🚪 /chiqish — kitobdan chiqish`;
  }

  // ---- Kitob sahifasi uchun ma'lumot ----
  const view = b => ({
    nomi: b.nomi, azolar: Object.values(b.azolar || {}).map(a => a.ism), taklif: links(b.id).taklif,
    hikoyalar: b.hikoyalar.map(s => ({ n: s.n, kim: s.kim, sarlavha: s.sarlavha, matn: s.matn, sana: s.sana, holat: s.holat, ovoz: !!s.file, sek: s.sek }))
  });
  function edit(b, n, { sarlavha, matn }) {
    const s = b.hikoyalar.find(x => x.n === Number(n));
    if (!s) return null;
    if (typeof sarlavha === "string") s.sarlavha = sarlavha.slice(0, 200);
    if (typeof matn === "string") { s.matn = matn.slice(0, 20000); if (s.matn.trim()) s.holat = "matn"; }
    save(b); return view(b);
  }
  function remove(b, n) { const before = b.hikoyalar.length; b.hikoyalar = b.hikoyalar.filter(x => x.n !== Number(n)); if (b.hikoyalar.length === before) return null; save(b); return view(b); }
  function move(b, n, dir) {
    const i = b.hikoyalar.findIndex(x => x.n === Number(n)), j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= b.hikoyalar.length) return view(b);
    [b.hikoyalar[i], b.hikoyalar[j]] = [b.hikoyalar[j], b.hikoyalar[i]]; save(b); return view(b);
  }

  // ---- Sahifalar ----
  const HEAD = (title) => `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>@font-face{font-family:Figtree;src:url(/Figtree-800.ttf);font-weight:800}@font-face{font-family:Figtree;src:url(/Figtree-600.ttf);font-weight:600}@font-face{font-family:Capra;src:url(/Caprasimo.ttf)}
:root{--bg:#f5ead8;--card:#fffaf2;--ink:#201e1d;--mut:#645c50;--acc:#c67139;--line:#e2d4bd}
@media (prefers-color-scheme:dark){:root{--bg:#1f1c18;--card:#2c2822;--ink:#f3e9d9;--mut:#b9ae9c;--line:#3d372f;--acc:#e08a52}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:600 16px/1.5 Figtree,system-ui,sans-serif}`;
  const notFound = () => `${HEAD("Kitob topilmadi")}</style></head><body style="padding:24px"><h1>Kitob topilmadi</h1></body></html>`;

  function editorPage(b) {
    return `${HEAD(b.nomi + " — oilaviy kitob")}
.w{max-width:760px;margin:0 auto;padding:24px max(5vw,16px) 48px}h1{font:400 clamp(30px,6vw,44px)/1.05 Capra,serif;margin:4px 0 6px;color:var(--acc)}
.mut{color:var(--mut)}.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px;margin-top:14px}
input,textarea{width:100%;font:600 16px/1.5 Figtree,system-ui,sans-serif;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
textarea{min-height:140px;resize:vertical}input{font-weight:800}.meta{font-size:13px;color:var(--mut);margin:0 0 8px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}button,.btn{font:800 14px Figtree,system-ui,sans-serif;border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:8px 12px;cursor:pointer;text-decoration:none}
.pri{background:var(--acc);border-color:var(--acc);color:#fff}.tag{display:inline-block;font-size:12px;border-radius:999px;padding:2px 10px;background:var(--bg);border:1px solid var(--line)}
code{word-break:break-all;font-size:13px}audio{width:100%;margin-top:8px}</style></head><body><div class="w">
<p class="mut">AHdigital · Oila xotira kitobi</p><h1>${esc(b.nomi)}</h1>
<div class="card"><b>Qarindoshlarni taklif qilish</b><p class="mut" style="margin:4px 0">Bu havolani buvi-buvalar va qarindoshlarga yuboring — ular botga ovozli xabarda hikoya aytadi:</p><code id="taklif">—</code>
<p class="mut" id="azolar" style="margin:8px 0 0"></p><div class="bar"><a class="btn pri" id="kitobBtn" href="#">📖 Kitobni ko'rish va chop etish</a></div></div>
<div id="list"></div><p class="mut" id="msg"></p></div>
<script>
const id=${JSON.stringify(b.id)},k=location.hash.slice(1),$=x=>document.getElementById(x);
$("kitobBtn").href="/kitob/"+id+"/kitob#"+k;
async function call(p,body){const r=await fetch("/api/kitob/"+id+p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k,...body})});if(!r.ok){$("msg").textContent=r.status===403?"Kalit noto'g'ri: botdan kelgan to'liq havolani oching.":"Xato ("+r.status+")";return null;}return r;}
const H={kutilmoqda:"⏳ matnga aylantirilmoqda",qolda:"✍️ matnini yozing",matn:"✅ matn bor"};
function render(d){if(!d)return;$("taklif").textContent=d.taklif||"(bot nomi aniqlanmagan)";$("azolar").textContent=d.azolar.length?"Qo'shilganlar: "+d.azolar.join(", "):"Hali hech kim qo'shilmagan.";
const L=$("list");L.textContent="";if(!d.hikoyalar.length){const c=document.createElement("div");c.className="card mut";c.textContent="Hali hikoya yo'q. Taklif havolasini yuboring.";L.appendChild(c);}
d.hikoyalar.forEach((s,i)=>{const c=document.createElement("div");c.className="card";
const meta=document.createElement("p");meta.className="meta";meta.textContent=(i+1)+"-bob · "+s.kim+" · "+s.sana+(s.sek?" · "+Math.round(s.sek/60*10)/10+" daq":"")+"  ";const tag=document.createElement("span");tag.className="tag";tag.textContent=H[s.holat]||s.holat;meta.appendChild(tag);
const t=document.createElement("input");t.placeholder="Sarlavha (masalan: Bolaligim)";t.value=s.sarlavha||"";
const m=document.createElement("textarea");m.placeholder="Hikoya matni";m.value=s.matn||"";m.style.marginTop="8px";
const bar=document.createElement("div");bar.className="bar";
const b=(txt,fn,cls)=>{const e=document.createElement("button");e.textContent=txt;if(cls)e.className=cls;e.onclick=fn;bar.appendChild(e);};
b("Saqlash",async()=>{const r=await call("/saqla",{n:s.n,sarlavha:t.value,matn:m.value});if(r){$("msg").textContent=(i+1)+"-bob saqlandi.";render(await r.json());}},"pri");
if(s.ovoz)b("▶ Ovozini eshitish",async e=>{e.target.disabled=true;const r=await call("/ovoz",{n:s.n});e.target.disabled=false;if(!r)return;const a=document.createElement("audio");a.controls=true;a.src=URL.createObjectURL(await r.blob());c.appendChild(a);a.play().catch(()=>{});});
b("↑",async()=>{const r=await call("/surish",{n:s.n,dir:-1});if(r)render(await r.json());});b("↓",async()=>{const r=await call("/surish",{n:s.n,dir:1});if(r)render(await r.json());});
b("O'chirish",async()=>{if(!confirmDel(c))return;const r=await call("/ochir",{n:s.n});if(r)render(await r.json());});
c.append(meta,t,m,bar);L.appendChild(c);});}
function confirmDel(c){if(c.dataset.sure)return true;c.dataset.sure=1;$("msg").textContent="O'chirish uchun «O'chirish»ni yana bir marta bosing.";setTimeout(()=>delete c.dataset.sure,4000);return false;}
(async()=>{if(!k){$("msg").textContent="Kalit yo'q: botdan kelgan to'liq havolani oching.";return;}const r=await call("/holat",{});if(r)render(await r.json());})();
</script></body></html>`;
  }

  function bookPage(b) {
    return `${HEAD(b.nomi)}
body{background:#e9e2d6}@page{size:A5;margin:16mm 14mm}.pg{max-width:148mm;margin:20px auto;background:#fffdf8;color:#201e1d;padding:18mm 14mm;box-shadow:0 6px 30px rgba(0,0,0,.12)}
.cover{min-height:170mm;display:flex;flex-direction:column;justify-content:center;text-align:center}.cover h1{font:400 34px/1.1 Capra,serif;color:#c67139;margin:0}
.cover p{color:#645c50}h2{font:400 24px/1.15 Capra,serif;color:#c67139;margin:0 0 4px}.by{color:#645c50;font-size:13px;margin:0 0 14px}
.story p{font:500 15px/1.65 Georgia,serif;margin:0 0 10px;text-align:justify}ol{padding-left:20px}ol li{margin:4px 0}
.tools{text-align:center;margin:16px}.tools button{font:800 16px Figtree,system-ui,sans-serif;background:#c67139;color:#fff;border:0;border-radius:12px;padding:12px 20px;cursor:pointer}
@media print{body{background:#fff}.pg{background:#fff;box-shadow:none;margin:0;max-width:none;padding:0;page-break-after:always}.tools{display:none}}</style></head><body>
<div class="tools"><button onclick="print()">🖨 PDF qilib saqlash / chop etish</button></div><div id="book"><p style="text-align:center">Yuklanmoqda…</p></div>
<script>
const id=${JSON.stringify(b.id)},k=location.hash.slice(1),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
(async()=>{const r=await fetch("/api/kitob/"+id+"/holat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k})});
const B=document.getElementById("book");B.textContent="";if(!r.ok){B.appendChild(el("p","",r.status===403?"Kalit noto'g'ri.":"Xato."));return;}
const d=await r.json(),st=d.hikoyalar.filter(s=>(s.matn||"").trim());
const cv=el("div","pg cover");cv.append(el("h1","",d.nomi),el("p","","Oilamiz xotiralari"),el("p","",(d.azolar.length?d.azolar.join(", ")+" aytib bergan hikoyalar":"")));B.appendChild(cv);
const tc=el("div","pg");tc.appendChild(el("h2","","Mundarija"));const ol=el("ol");st.forEach((s,i)=>ol.appendChild(el("li","",s.sarlavha||((i+1)+"-hikoya"))));tc.appendChild(ol);B.appendChild(tc);
st.forEach((s,i)=>{const p=el("div","pg story");p.append(el("h2","",s.sarlavha||((i+1)+"-hikoya")),el("p","by",s.kim+" · "+s.sana));String(s.matn).split(/\\n\\s*\\n|\\n/).filter(x=>x.trim()).forEach(x=>p.appendChild(el("p","",x.trim())));B.appendChild(p);});
if(!st.length)B.appendChild(el("p","","Hali matnli hikoya yo'q."));})();
</script></body></html>`;
  }

  // ---- Marshrutlar ----
  const hits = new Map();
  const limited = id => { const t = now(), l = (hits.get(id) || []).filter(x => t - x < 60_000); l.push(t); hits.set(id, l); return l.length > 120; };
  function mount(app) {
    const page = (res, html) => res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" }).type("html").send(html);
    app.get("/kitob/:id", (req, res) => { const b = get(req.params.id); if (!b) return res.status(404).type("html").send(notFound()); page(res, editorPage(b)); });
    app.get("/kitob/:id/kitob", (req, res) => { const b = get(req.params.id); if (!b) return res.status(404).type("html").send(notFound()); page(res, bookPage(b)); });
    const owner = fn => async (req, res) => {
      const b = get(req.params.id);
      if (!b) return res.sendStatus(404);
      if (limited(b.id)) return res.sendStatus(429);
      if (!keyOk(b, req.body && req.body.k)) return res.sendStatus(403);
      return fn(b, req.body || {}, res);
    };
    const json = fn => owner((b, body, res) => { const out = fn(b, body); return out ? res.set("Cache-Control", "no-store").json(out) : res.sendStatus(404); });
    app.post("/api/kitob/:id/holat", json(b => view(b)));
    app.post("/api/kitob/:id/saqla", json((b, x) => edit(b, x.n, x)));
    app.post("/api/kitob/:id/ochir", json((b, x) => remove(b, x.n)));
    app.post("/api/kitob/:id/surish", json((b, x) => move(b, x.n, x.dir)));
    app.post("/api/kitob/:id/ovoz", owner(async (b, x, res) => {
      const s = b.hikoyalar.find(h => h.n === Number(x.n));
      if (!s || !s.file) return res.sendStatus(404);
      const f = await downloadFile(s.file).catch(() => null);
      if (!f) return res.sendStatus(502);
      res.set({ "Cache-Control": "no-store", "Content-Type": f.type || "audio/ogg" }).send(f.buf);
    }));
  }

  return { create, list, markPaid, PRICE, FREE_STORIES, links, get, onMessage, transcribe, view, edit, remove, move, mount, keyOk, QUESTIONS };
}

module.exports = { createKitob, QUESTIONS };
