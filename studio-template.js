// AHdigital AI studiya — tayyor sayt shabloni (vizitka va menyu). Serverda HAM, brauzerda HAM ishlaydi.
// Claude faqat MAZMUNNI (matn, ro'yxat, uslub va rang nomi) beradi; HTML'ni shu fayl yasaydi.
// Mijoz yuklagan rasm/video/logo/fayl serverga yuborilmaydi — brauzerda shu shablon ularni faylning ichiga joylaydi
// (data: URL). Natija — bitta .html fayl: istalgan hostingga qo'yiladi, internetsiz ham ochiladi (shriftlardan tashqari).
// Xavfsizlik: har bir matn ekranlanadi; media faqat data:image/…, data:video/…, data:application/pdf bo'lsa qo'yiladi.
(function (root) {
  const PALETTES = {
    terracotta: { bg: "#fbf4ec", card: "#fffaf4", ink: "#2b2420", muted: "#6e6158", accent: "#c4622d", accent2: "#e9a15b", soft: "#f6dcc8", dark: "#2b1d15" },
    olive:      { bg: "#f4f6ec", card: "#fcfdf7", ink: "#222a1b", muted: "#5d6650", accent: "#5f7a2e", accent2: "#a7c060", soft: "#e1eacb", dark: "#1d2414" },
    navy:       { bg: "#f0f4fa", card: "#fbfcff", ink: "#15203a", muted: "#56627a", accent: "#2b5bb8", accent2: "#5fa8ff", soft: "#d8e4f8", dark: "#0f1830" },
    plum:       { bg: "#f8f0f6", card: "#fffafd", ink: "#2c1a28", muted: "#6c5566", accent: "#8e3b78", accent2: "#e07ab8", soft: "#f0d7ea", dark: "#24121f" },
    teal:       { bg: "#eef7f5", card: "#fafdfc", ink: "#12302b", muted: "#4f6b66", accent: "#138a7b", accent2: "#4fd1b8", soft: "#cdece5", dark: "#0c2420" },
    charcoal:   { bg: "#161514", card: "#221f1d", ink: "#f4eee6", muted: "#b5aca0", accent: "#e0a458", accent2: "#f6d38f", soft: "#352f28", dark: "#0d0c0b" }
  };
  // Uslub: sarlavha shrifti (Google Fonts, lotin + kirill) va shakllar
  const STYLES = {
    bold:    { font: "Montserrat", w: 800, radius: 26, hero: "split" },
    elegant: { font: "Playfair Display", w: 700, radius: 18, hero: "center" },
    playful: { font: "Nunito", w: 900, radius: 32, hero: "split" },
    minimal: { font: "Manrope", w: 800, radius: 14, hero: "center" }
  };
  const L = {
    uz: { services: "Xizmatlar", why: "Nega aynan biz?", about: "Biz haqimizda", gallery: "Rasmlar", video: "Video", contact: "Bog'lanish", call: "Qo'ng'iroq", write: "Yozish", address: "Manzil", map: "Xaritada ochish", menu: "Menyu", file: "Faylni ochish", made: "Bu sayt AHdigital AI studiyasida yasalgan", domain: "🌐 Domen olish", all: "Hammasi", close: "Yopish" },
    ru: { services: "Услуги", why: "Почему мы?", about: "О нас", gallery: "Фото", video: "Видео", contact: "Контакты", call: "Позвонить", write: "Написать", address: "Адрес", map: "Открыть на карте", menu: "Меню", file: "Открыть файл", made: "Сайт создан в AI-студии AHdigital", domain: "🌐 Получить домен", all: "Все", close: "Закрыть" },
    en: { services: "Services", why: "Why us?", about: "About us", gallery: "Gallery", video: "Video", contact: "Contact", call: "Call", write: "Message", address: "Address", map: "Open in Maps", menu: "Menu", file: "Open file", made: "This site was made in the AHdigital AI studio", domain: "🌐 Get a domain", all: "All", close: "Close" }
  };
  const OWNER_TG = "Abdulkhamid_2905";

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const okImg = u => typeof u === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
  const okVid = u => typeof u === "string" && /^data:video\/(mp4|webm|quicktime);base64,[A-Za-z0-9+/=]+$/.test(u);
  const okPdf = u => typeof u === "string" && /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/.test(u);
  const tel = p => p.replace(/[^\d+]/g, "");

  function heroBlock(d, c, t, st, m) {
    const logo = okImg(m.logo) ? `<img class="logo-img" src="${m.logo}" alt="${esc(d.name)}">` : `<div class="logo" aria-hidden="true">${esc(d.emoji || "✨")}</div>`;
    const btns = [
      c.phone ? `<a class="btn" href="tel:${esc(tel(c.phone))}">📞 ${esc(t.call)}</a>` : "",
      c.telegram ? `<a class="btn ghost" href="https://t.me/${esc(c.telegram)}" target="_blank" rel="noopener">✈️ Telegram</a>` : "",
      c.instagram ? `<a class="btn ghost" href="https://instagram.com/${esc(c.instagram)}" target="_blank" rel="noopener">📸 Instagram</a>` : ""
    ].join("");
    const photo = (m.images || []).find(okImg);
    const visual = photo ? `<div class="hero-photo"><img src="${photo}" alt=""></div>` : `<div class="hero-art" aria-hidden="true"><span>${esc(d.emoji || "✨")}</span></div>`;
    return `<header class="hero ${st.hero}${photo ? " has-photo" : ""}"><div class="blob b1"></div><div class="blob b2"></div>
  <div class="hero-in"><div class="hero-copy">${logo}<h1>${esc(d.name)}</h1><p class="tag">${esc(d.tagline)}</p>${btns ? `<div class="cta">${btns}</div>` : ""}</div>${st.hero === "split" ? visual : ""}</div></header>`;
  }

  function aboutBlock(d, t, m) {
    if (!d.about) return "";
    const img = (m.images || []).filter(okImg)[1];
    return `<section class="about rise"><div class="about-in${img ? " with-img" : ""}">${img ? `<img src="${img}" alt="">` : ""}<div><span class="kicker">${esc(t.about)}</span><p>${esc(d.about)}</p></div></div></section>`;
  }

  function cards(list, cls) {
    return list.map((s, i) => `<div class="card ${cls} rise" style="animation-delay:${0.08 * i}s"><div class="ic">${esc(s.icon || "✦")}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("");
  }

  function gallery(m, t) {
    const imgs = (m.images || []).filter(okImg);
    if (imgs.length < 2) return "";
    return `<section id="rasmlar"><h2>${esc(t.gallery)}</h2><div class="gallery">${imgs.map((u, i) => `<a href="#rasm-${i}" class="g-item rise" style="animation-delay:${0.06 * i}s"><img src="${u}" alt="" loading="lazy"></a>`).join("")}</div>
  ${imgs.map((u, i) => `<a id="rasm-${i}" class="lightbox" href="#rasmlar" aria-label="${esc(t.close)}"><img src="${u}" alt=""></a>`).join("")}</section>`;
  }

  function videoBlock(m, t) {
    if (!okVid(m.video)) return "";
    return `<section><h2>${esc(t.video)}</h2><video class="vid" src="${m.video}" controls playsinline preload="metadata"></video></section>`;
  }

  function fileBlock(m, t) {
    if (!okPdf(m.file)) return "";
    return `<section class="filebox rise"><span class="ic">📄</span><div><b>${esc(m.fileName || "PDF")}</b></div><a class="btn" href="${m.file}" download="${esc(m.fileName || "fayl.pdf")}">${esc(t.file)}</a></section>`;
  }

  function contactBlock(c, t) {
    const rows = [];
    if (c.phone) rows.push(`<a class="c-row" href="tel:${esc(tel(c.phone))}"><span class="ic">📞</span><span><small>${esc(t.call)}</small>${esc(c.phone)}</span></a>`);
    if (c.telegram) rows.push(`<a class="c-row" href="https://t.me/${esc(c.telegram)}" target="_blank" rel="noopener"><span class="ic">✈️</span><span><small>Telegram</small>@${esc(c.telegram)}</span></a>`);
    if (c.instagram) rows.push(`<a class="c-row" href="https://instagram.com/${esc(c.instagram)}" target="_blank" rel="noopener"><span class="ic">📸</span><span><small>Instagram</small>@${esc(c.instagram)}</span></a>`);
    if (c.address) rows.push(`<a class="c-row" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(c.address)}" target="_blank" rel="noopener"><span class="ic">📍</span><span><small>${esc(t.address)} · ${esc(t.map)}</small>${esc(c.address)}</span></a>`);
    if (!rows.length) return "";
    return `<section id="aloqa" class="contact rise"><h2>${esc(t.contact)}</h2><div class="c-grid">${rows.join("")}</div></section>`;
  }

  function stickyBar(c, t) {
    const b = [];
    if (c.phone) b.push(`<a href="tel:${esc(tel(c.phone))}">📞 ${esc(t.call)}</a>`);
    if (c.telegram) b.push(`<a href="https://t.me/${esc(c.telegram)}" target="_blank" rel="noopener">✈️ ${esc(t.write)}</a>`);
    return b.length ? `<nav class="bar">${b.join("")}</nav>` : "";
  }

  function menuBlock(d, t) {
    const cats = d.categories || [];
    const nav = cats.length > 1 ? `<div class="tabs">${cats.map((c, i) => `<a href="#cat-${i}">${esc(c.title)}</a>`).join("")}</div>` : "";
    return `<section id="menyu"><h2>${esc(t.menu)}</h2>${nav}${cats.map((cat, ci) => `<div class="cat rise" id="cat-${ci}"><h3>${esc(cat.title)}</h3><div class="items">${(cat.items || []).map(i =>
      `<div class="item"><div><b>${esc(i.name)}</b>${i.desc ? `<small>${esc(i.desc)}</small>` : ""}</div>${i.price ? `<span class="price">${esc(i.price)}</span>` : ""}</div>`).join("")}</div></div>`).join("")}</section>`;
  }

  function footer(name, t, badge) {
    if (!badge) return `<footer><p>© ${new Date().getFullYear()} ${esc(name)}</p></footer>`;
    const text = encodeURIComponent(`Assalomu alaykum! AHdigital AI studiyasida «${name}» saytini yasadim. Domen olib, internetga joylamoqchiman.`);
    return `<footer><p class="fn">© ${new Date().getFullYear()} ${esc(name)}</p>
  <p class="made">${esc(t.made)} · <a href="https://www.ah-digital.uz/?ref=studiya" target="_blank" rel="noopener">ah-digital.uz</a></p>
  <a class="btn domain" href="https://t.me/${OWNER_TG}?text=${text}" target="_blank" rel="noopener">${esc(t.domain)}</a></footer>`;
  }

  function css(p, st) {
    const r = st.radius, dark = p === PALETTES.charcoal;
    return `*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:${p.bg};color:${p.ink};font:16px/1.65 "Inter",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;padding-bottom:76px}
h1,h2,h3{font-family:"${st.font}",system-ui,sans-serif;font-weight:${st.w};letter-spacing:-.02em;line-height:1.12;margin:0}
a{color:inherit}img{max-width:100%;display:block}
.wrap{max-width:1040px;margin:0 auto;padding:0 20px}
section{margin:64px auto 0;max-width:1040px;padding:0 20px}
h2{font-size:clamp(28px,5vw,40px);margin-bottom:22px}
.kicker{display:inline-block;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${p.accent};margin-bottom:10px}
.hero{position:relative;overflow:hidden;padding:72px 20px 64px;background:linear-gradient(150deg,${p.soft} 0%,${p.bg} 55%,${p.bg} 100%)}
.blob{position:absolute;border-radius:50%;filter:blur(40px);opacity:.55;pointer-events:none}
.b1{width:340px;height:340px;background:${p.accent2};top:-120px;right:-80px;animation:float 9s ease-in-out infinite}
.b2{width:260px;height:260px;background:${p.accent};bottom:-140px;left:-90px;opacity:.25;animation:float 11s ease-in-out infinite reverse}
@keyframes float{50%{transform:translate(20px,26px) scale(1.06)}}
.hero-in{position:relative;max-width:1040px;margin:0 auto;display:grid;gap:36px;align-items:center}
.hero.split .hero-in{grid-template-columns:1.1fr .9fr}
.hero.center .hero-copy{text-align:center;max-width:720px;margin:0 auto}
.hero.center .cta{justify-content:center}.hero.center .logo,.hero.center .logo-img{margin-left:auto;margin-right:auto}
.logo{width:84px;height:84px;border-radius:${r}px;background:${p.card};display:grid;place-items:center;font-size:44px;box-shadow:0 12px 30px rgba(0,0,0,.08);margin-bottom:22px}
.logo-img{width:92px;height:92px;object-fit:cover;border-radius:${r}px;margin-bottom:22px;box-shadow:0 12px 30px rgba(0,0,0,.12)}
h1{font-size:clamp(38px,8vw,68px);animation:up .7s both}
.tag{font-size:clamp(17px,2.4vw,21px);color:${p.muted};margin:16px 0 0;max-width:560px;animation:up .7s .1s both}
.hero.center .tag{margin-left:auto;margin-right:auto}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px;animation:up .7s .2s both}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 26px;border-radius:999px;background:${p.accent};color:#fff;font-weight:800;text-decoration:none;border:2px solid ${p.accent};box-shadow:0 10px 24px ${p.accent}40;transition:transform .2s}
.btn:hover{transform:translateY(-2px)}
.btn.ghost{background:${dark ? "transparent" : "#fff"};color:${p.accent};box-shadow:none}
.hero-photo{position:relative;animation:pop .8s .15s both}
.hero-photo img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:${r + 8}px;box-shadow:0 30px 60px rgba(0,0,0,.18);transform:rotate(2deg)}
.hero-photo::before{content:"";position:absolute;inset:18px -14px -14px 18px;border-radius:${r + 8}px;background:${p.accent};opacity:.18;z-index:-1}
.hero-art{display:grid;place-items:center;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff,${p.soft});box-shadow:0 30px 60px rgba(0,0,0,.1);animation:pop .8s .15s both}
.hero-art span{font-size:clamp(90px,18vw,160px);animation:float 6s ease-in-out infinite}
@keyframes up{from{opacity:0;transform:translateY(22px)}}
@keyframes pop{from{opacity:0;transform:scale(.9)}}
.rise{animation:up .7s both}
.about-in{background:${p.card};border-radius:${r}px;padding:30px;box-shadow:0 14px 40px rgba(0,0,0,.06);display:grid;gap:24px;align-items:center}
.about-in.with-img{grid-template-columns:.8fr 1.2fr}
.about-in img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:${r}px}
.about-in p{margin:0;font-size:clamp(17px,2.2vw,20px);color:${p.muted}}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}
.card{background:${p.card};border-radius:${r}px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,.05);border:1px solid ${p.soft};transition:transform .25s,box-shadow .25s}
.card:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(0,0,0,.09)}
.ic{width:52px;height:52px;border-radius:16px;background:${p.soft};display:grid;place-items:center;font-size:26px;flex:none}
.card .ic{margin-bottom:16px}.card h3{font-size:20px;margin-bottom:8px}.card p{margin:0;color:${p.muted}}
.why,.filebox{width:calc(100% - 40px);margin-left:auto;margin-right:auto}
.why{background:${p.dark};color:#fff;border-radius:${r + 6}px;padding:40px 28px;max-width:1000px}
.why h2{color:#fff}.why .card{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.08);box-shadow:none}.why .card p{color:rgba(255,255,255,.72)}.why .ic{background:rgba(255,255,255,.1)}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(46%,220px),1fr));gap:12px}
.g-item img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:${Math.round(r * .7)}px;transition:transform .3s}
.g-item:hover img{transform:scale(1.03)}
.lightbox{display:none;position:fixed;inset:0;background:rgba(0,0,0,.86);z-index:50;place-items:center;padding:20px}
.lightbox:target{display:grid}.lightbox img{max-height:90vh;border-radius:12px}
.vid{width:100%;border-radius:${r}px;background:#000;box-shadow:0 20px 50px rgba(0,0,0,.15)}
.filebox{display:flex;align-items:center;gap:16px;background:${p.card};border-radius:${r}px;padding:20px;max-width:1000px;box-shadow:0 10px 30px rgba(0,0,0,.05)}
.filebox div{flex:1;min-width:0;overflow-wrap:anywhere}
.tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:16px;position:sticky;top:0;background:${p.bg};z-index:5;padding-top:8px}
.tabs a{flex:none;text-decoration:none;font-weight:800;padding:10px 18px;border-radius:999px;background:${p.card};border:1px solid ${p.soft}}
.cat{background:${p.card};border-radius:${r}px;padding:22px 24px;margin-top:16px;box-shadow:0 10px 30px rgba(0,0,0,.05);scroll-margin-top:70px}
.cat h3{font-size:22px;color:${p.accent};margin-bottom:6px}
.item{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;padding:14px 0;border-top:1px dashed ${p.soft}}
.item:first-child{border-top:0}.item b{display:block;font-size:17px}.item small{display:block;color:${p.muted};font-size:14px;margin-top:2px}
.price{font-weight:900;white-space:nowrap;color:${p.accent};background:${p.soft};padding:4px 12px;border-radius:999px;font-size:15px}
.c-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}
.c-row{display:flex;align-items:center;gap:14px;text-decoration:none;background:${p.card};padding:16px;border-radius:${r}px;box-shadow:0 8px 24px rgba(0,0,0,.05);font-weight:700;overflow-wrap:anywhere}
.c-row small{display:block;font-weight:600;color:${p.muted};font-size:13px}
footer{text-align:center;padding:56px 20px 40px;color:${p.muted};font-size:14px}footer p{margin:4px 0}
footer .made a{color:${p.accent};font-weight:700}.btn.domain{margin-top:14px;min-height:44px;font-size:14px;box-shadow:none}
.bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:40;display:flex;gap:8px;padding:8px;border-radius:999px;background:${p.dark};box-shadow:0 14px 34px rgba(0,0,0,.25)}
.bar a{flex:1;text-align:center;color:#fff;text-decoration:none;font-weight:800;padding:12px 8px;border-radius:999px;white-space:nowrap}
.bar a:first-child{background:${p.accent}}
@media (min-width:760px){.bar{left:auto;right:24px;bottom:24px;width:auto}.bar a{padding:12px 22px}body{padding-bottom:0}}
@media (max-width:759px){.hero.split .hero-in,.about-in.with-img{grid-template-columns:1fr}.hero{padding-top:48px}.hero-photo{max-width:420px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  }

  // kind: "vizitka" | "menyu"; d — Claude javobi (tozalangan); c — mijoz kiritgan aloqa; m — media (brauzerda)
  function buildSite(kind, d, c = {}, opts = {}) {
    const badge = opts.badge !== false, m = opts.media || {};
    const lang = L[d.lang] ? d.lang : "uz";
    const t = L[lang], p = PALETTES[d.palette] || PALETTES.terracotta, st = STYLES[d.style] || STYLES.bold;
    let body = heroBlock(d, c, t, st, m);
    if (kind === "menyu") {
      body += menuBlock(d, t) + gallery(m, t) + videoBlock(m, t) + fileBlock(m, t);
    } else {
      body += aboutBlock(d, t, m);
      if ((d.services || []).length) body += `<section id="xizmatlar"><span class="kicker">${esc(t.services)}</span><h2>${esc(d.servicesTitle || t.services)}</h2><div class="grid">${cards(d.services, "svc")}</div></section>`;
      if ((d.highlights || []).length) body += `<section class="why"><h2>${esc(t.why)}</h2><div class="grid">${cards(d.highlights, "hl")}</div></section>`;
      body += gallery(m, t) + videoBlock(m, t) + fileBlock(m, t);
    }
    body += contactBlock(c, t);
    const font = encodeURIComponent(st.font) + ":wght@" + st.w;
    return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.name)}</title>
<meta name="description" content="${esc(d.tagline)}">
<meta name="theme-color" content="${p.accent}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${font}&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
${css(p, st)}
</style>
</head>
<body>
${body}
${footer(d.name, t, badge)}
${stickyBar(c, t)}
</body>
</html>
`;
  }

  const api = { buildSite, PALETTES, STYLES, esc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StudioTemplate = api;
})(typeof window !== "undefined" ? window : globalThis);
