// AHdigital AI studiya — tayyor sayt shabloni (vizitka va menyu).
// Claude faqat MAZMUNNI (matn, ro'yxat, rang nomi) beradi; HTML'ni shu fayl yasaydi.
// Shuning uchun natija doim chiroyli va xavfsiz: har bir matn ekranlanadi, skript yo'q, tashqi fayl yo'q —
// mijoz bitta .html faylni yuklab oladi va istalgan hostingga qo'yadi.

const PALETTES = {
  terracotta: { bg: "#f7efe4", card: "#fffaf3", ink: "#2b2420", muted: "#6b5f55", accent: "#c4622d", soft: "#f6dcc8" },
  olive:      { bg: "#f2f4ea", card: "#fbfcf6", ink: "#232a1c", muted: "#5d6650", accent: "#5f7a2e", soft: "#dfe8c9" },
  navy:       { bg: "#eef2f8", card: "#fbfcfe", ink: "#16213a", muted: "#56627a", accent: "#2b5bb8", soft: "#d6e2f7" },
  plum:       { bg: "#f6eff4", card: "#fdf9fc", ink: "#2c1a28", muted: "#6c5566", accent: "#8e3b78", soft: "#efd6e8" },
  teal:       { bg: "#ecf6f4", card: "#fafdfc", ink: "#13302c", muted: "#4f6b66", accent: "#16897a", soft: "#cfece6" },
  charcoal:   { bg: "#1d1c1b", card: "#272523", ink: "#f4eee6", muted: "#b5aca0", accent: "#e0a458", soft: "#3a342c" }
};

const L = {
  uz: { services: "Xizmatlar", contact: "Bog'lanish", call: "Qo'ng'iroq qilish", address: "Manzil", map: "Xaritada ochish", menu: "Menyu", order: "Buyurtma berish", made: "Bu sayt AHdigital AI studiyasida bepul yasalgan", domain: "🌐 Domen olish" },
  ru: { services: "Услуги", contact: "Связаться", call: "Позвонить", address: "Адрес", map: "Открыть на карте", menu: "Меню", order: "Заказать", made: "Сайт бесплатно создан в AI-студии AHdigital", domain: "🌐 Получить домен" },
  en: { services: "Services", contact: "Contact", call: "Call us", address: "Address", map: "Open in Maps", menu: "Menu", order: "Order", made: "This site was made for free in the AHdigital AI studio", domain: "🌐 Get a domain" }
};

const OWNER_TG = "Abdulkhamid_2905";

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function contactLinks(c, t) {
  const out = [];
  if (c.phone) out.push(`<a class="btn" href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">📞 ${esc(t.call)}</a>`);
  if (c.telegram) out.push(`<a class="btn ghost" href="https://t.me/${esc(c.telegram)}" target="_blank" rel="noopener">✈️ Telegram</a>`);
  if (c.instagram) out.push(`<a class="btn ghost" href="https://instagram.com/${esc(c.instagram)}" target="_blank" rel="noopener">📸 Instagram</a>`);
  return out.join("");
}

function contactSection(c, t) {
  const rows = [];
  if (c.phone) rows.push(`<li><span>📞</span><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a></li>`);
  if (c.telegram) rows.push(`<li><span>✈️</span><a href="https://t.me/${esc(c.telegram)}" target="_blank" rel="noopener">@${esc(c.telegram)}</a></li>`);
  if (c.instagram) rows.push(`<li><span>📸</span><a href="https://instagram.com/${esc(c.instagram)}" target="_blank" rel="noopener">@${esc(c.instagram)}</a></li>`);
  if (c.address) rows.push(`<li><span>📍</span><span>${esc(c.address)} · <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(c.address)}" target="_blank" rel="noopener">${esc(t.map)}</a></span></li>`);
  if (!rows.length) return "";
  return `<section id="aloqa"><h2>${esc(t.contact)}</h2><ul class="contacts">${rows.join("")}</ul></section>`;
}

function footer(name, t, badge) {
  if (!badge) return `<footer><p>© ${new Date().getFullYear()} ${esc(name)}</p></footer>`;
  const text = encodeURIComponent(`Assalomu alaykum! AHdigital AI studiyasida «${name}» saytini yasadim. Domen olib, internetga joylamoqchiman.`);
  return `<footer><p>© ${new Date().getFullYear()} ${esc(name)}</p>
  <p class="made">${esc(t.made)} · <a href="https://www.ah-digital.uz/?ref=studiya" target="_blank" rel="noopener">ah-digital.uz</a></p>
  <a class="btn domain" href="https://t.me/${OWNER_TG}?text=${text}" target="_blank" rel="noopener">${esc(t.domain)}</a></footer>`;
}

function page({ lang, title, desc, p, body, foot }) {
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${p.accent}">
<style>
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:${p.bg};color:${p.ink};font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:0 18px 40px}
.hero{text-align:center;padding:56px 0 34px}
.logo{width:88px;height:88px;border-radius:28px;background:${p.soft};display:grid;place-items:center;font-size:44px;margin:0 auto 18px}
h1{font-size:clamp(30px,7vw,44px);line-height:1.1;margin:0 0 10px;letter-spacing:-.5px}
.tag{font-size:18px;color:${p.muted};margin:0 auto;max-width:540px}
.cta{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:24px}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 22px;border-radius:999px;background:${p.accent};color:#fff;font-weight:700;text-decoration:none;border:2px solid ${p.accent}}
.btn.ghost{background:transparent;color:${p.accent}}
section{margin-top:26px}
h2{font-size:24px;margin:0 0 14px}
.card{background:${p.card};border-radius:22px;padding:20px;box-shadow:0 6px 24px rgba(0,0,0,.06)}
.about p{margin:0;color:${p.muted};font-size:17px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.grid h3{margin:0 0 6px;font-size:18px}.grid p{margin:0;color:${p.muted};font-size:15px}
.cat{margin-top:18px}.cat h3{margin:0 0 8px;font-size:19px;color:${p.accent}}
.item{display:flex;justify-content:space-between;gap:14px;padding:12px 0;border-top:1px solid ${p.soft}}
.item:first-of-type{border-top:0}.item b{display:block}.item small{color:${p.muted};font-size:14px}
.price{font-weight:800;white-space:nowrap;color:${p.accent}}
.contacts{list-style:none;margin:0;padding:0}.contacts li{display:flex;gap:12px;padding:10px 0;border-top:1px solid ${p.soft}}
.contacts li:first-child{border-top:0}.contacts a{color:${p.accent};font-weight:700}
footer{text-align:center;padding:30px 18px 40px;color:${p.muted};font-size:14px}footer p{margin:4px 0}
footer .made a{color:${p.accent}}.btn.domain{margin-top:12px;min-height:42px;font-size:14px}
</style>
</head>
<body>
<main>
${body}
</main>
${foot}
</body>
</html>
`;
}

// kind: "vizitka" | "menyu"; data — Claude javobi (tozalangan); c — mijoz kiritgan aloqa ma'lumotlari
function buildSite(kind, data, c = {}, { badge = true } = {}) {
  const lang = L[data.lang] ? data.lang : "uz";
  const t = L[lang], p = PALETTES[data.palette] || PALETTES.terracotta;
  const hero = `<header class="hero"><div class="logo" aria-hidden="true">${esc(data.emoji || "✨")}</div>
  <h1>${esc(data.name)}</h1><p class="tag">${esc(data.tagline)}</p>
  <div class="cta">${contactLinks(c, t)}</div></header>`;
  let mid = "";
  if (kind === "menyu") {
    mid = `<section id="menyu" class="card"><h2>${esc(t.menu)}</h2>${(data.categories || []).map(cat => `<div class="cat"><h3>${esc(cat.title)}</h3>${(cat.items || []).map(i =>
      `<div class="item"><span><b>${esc(i.name)}</b>${i.desc ? `<small>${esc(i.desc)}</small>` : ""}</span>${i.price ? `<span class="price">${esc(i.price)}</span>` : ""}</div>`).join("")}</div>`).join("")}</section>`;
  } else {
    mid = `${data.about ? `<section class="card about"><p>${esc(data.about)}</p></section>` : ""}
<section id="xizmatlar"><h2>${esc(t.services)}</h2><div class="grid">${(data.services || []).map(s => `<div class="card"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("")}</div></section>`;
  }
  const body = `${hero}\n${mid}\n${contactSection(c, t)}`;
  return page({ lang, title: data.name, desc: data.tagline, p, body, foot: footer(data.name, t, badge) });
}

module.exports = { buildSite, PALETTES, esc };
