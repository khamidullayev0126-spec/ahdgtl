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

  // ================= Slaydlar: bitta HTML fayl, ← → / surish bilan, chop etsa — har slayd alohida sahifa =================
  const SL = {
    uz: { next: "Keyingi", prev: "Oldingi", made: "AHdigital AI studiyasida yasalgan", contact: "Bog'lanish", hint: "← → tugmalari yoki suring · P — PDF" },
    ru: { next: "Далее", prev: "Назад", made: "Создано в AI-студии AHdigital", contact: "Контакты", hint: "← → или свайп · P — PDF" },
    en: { next: "Next", prev: "Back", made: "Made in the AHdigital AI studio", contact: "Contact", hint: "← → or swipe · P — PDF" }
  };
  function buildSlides(d, c = {}, opts = {}) {
    const badge = opts.badge !== false, m = opts.media || {};
    const lang = SL[d.lang] ? d.lang : "uz", t = SL[lang];
    const p = PALETTES[d.palette] || PALETTES.navy, st = STYLES[d.style] || STYLES.bold;
    const imgs = (m.images || []).filter(okImg);
    const logo = okImg(m.logo) ? `<img class="lg" src="${m.logo}" alt="">` : "";
    const list = d.slides || [];
    const cover = `<section class="s cover"${imgs[0] ? ` style="--bg:url('${imgs[0]}')"` : ""}><div class="blob b1"></div><div class="blob b2"></div>
  <div class="in">${logo || `<div class="em">${esc(d.emoji || "✦")}</div>`}<h1>${esc(d.name)}</h1>${d.tagline ? `<p class="tg">${esc(d.tagline)}</p>` : ""}</div></section>`;
    const body = list.map((x, i) => {
      const img = imgs.length > 1 ? imgs[1 + (i % (imgs.length - 1))] : "";
      return `<section class="s${img ? " split" : ""}${i % 2 ? " alt" : ""}"><div class="in"><span class="no">${String(i + 1).padStart(2, "0")}</span>
  <div class="em sm">${esc(x.emoji)}</div><h2>${esc(x.title)}</h2><ul>${(x.bullets || []).map(b => `<li>${esc(b)}</li>`).join("")}</ul></div>${img ? `<div class="ph"><img src="${img}" alt=""></div>` : ""}</section>`;
    }).join("\n");
    const ct = [c.phone && `📞 ${esc(c.phone)}`, c.telegram && `✈️ @${esc(c.telegram)}`, c.instagram && `📸 @${esc(c.instagram)}`, c.address && `📍 ${esc(c.address)}`].filter(Boolean);
    const end = `<section class="s cover end"><div class="blob b1"></div><div class="blob b2"></div><div class="in"><div class="em">🙌</div><h1>${esc(d.closing || "Rahmat!")}</h1>${ct.length ? `<p class="ct">${ct.join("<br>")}</p>` : ""}${badge ? `<p class="made">${esc(t.made)} · ah-digital.uz</p>` : ""}</div></section>`;
    const font = encodeURIComponent(st.font) + ":wght@" + st.w;
    const r = st.radius;
    return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${font}&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:${p.bg};--card:${p.card};--ink:${p.ink};--muted:${p.muted};--ac:${p.accent};--ac2:${p.accent2};--soft:${p.soft};--dark:${p.dark}}
html,body{height:100%;background:var(--dark);font-family:Inter,system-ui,sans-serif;color:var(--ink);overflow:hidden}
.deck{height:100%;display:flex;transition:transform .55s cubic-bezier(.7,0,.2,1)}
.s{flex:0 0 100%;height:100%;position:relative;overflow:hidden;background:var(--bg);display:grid;place-items:center;padding:6vmin 7vmin}
.s.alt{background:var(--card)}
.s .in{position:relative;z-index:2;max-width:1000px;width:100%}
h1,h2{font-family:'${st.font}',Inter,sans-serif;font-weight:${st.w};line-height:1.08;letter-spacing:-.02em}
h1{font-size:clamp(34px,7.5vmin,86px)} h2{font-size:clamp(26px,5.6vmin,60px);margin:10px 0 3vmin}
.tg{margin-top:2.4vmin;font-size:clamp(16px,2.8vmin,28px);opacity:.85}
.em{font-size:clamp(46px,10vmin,110px);line-height:1;margin-bottom:3vmin} .em.sm{font-size:clamp(34px,6vmin,64px);margin:0}
.lg{width:clamp(70px,14vmin,150px);height:clamp(70px,14vmin,150px);object-fit:contain;border-radius:${r}px;background:#fff;padding:8px;margin-bottom:3vmin}
.no{font-family:'${st.font}',sans-serif;font-weight:${st.w};color:var(--ac);font-size:clamp(14px,2.2vmin,22px);letter-spacing:.12em}
ul{list-style:none;display:grid;gap:1.6vmin} li{font-size:clamp(16px,2.9vmin,30px);line-height:1.35;padding:1.6vmin 2.4vmin 1.6vmin 5.2vmin;background:var(--soft);border-radius:${r}px;position:relative}
li::before{content:"";position:absolute;left:2.2vmin;top:50%;width:1.3vmin;height:1.3vmin;margin-top:-.65vmin;border-radius:50%;background:var(--ac)}
.cover{background:linear-gradient(135deg,var(--dark),var(--ac));color:#fff;text-align:center}
.cover:not(.end)[style]{background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.75)),var(--bg) center/cover}
.cover .in{display:grid;justify-items:center}
.blob{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55;z-index:1}
.b1{width:55vmin;height:55vmin;background:var(--ac2);top:-15vmin;right:-12vmin;animation:fl 9s ease-in-out infinite alternate}
.b2{width:45vmin;height:45vmin;background:var(--ac);bottom:-15vmin;left:-10vmin;animation:fl 11s ease-in-out infinite alternate-reverse}
@keyframes fl{to{transform:translate(4vmin,5vmin) scale(1.12)}}
.split{grid-template-columns:1.15fr .85fr;gap:5vmin} .ph{position:relative;z-index:2;height:70vh;border-radius:${r + 6}px;overflow:hidden;box-shadow:0 30px 60px -25px rgba(0,0,0,.45)}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ct{margin-top:3vmin;font-size:clamp(16px,2.8vmin,26px);line-height:1.7}
.made{margin-top:4vmin;font-size:13px;opacity:.7}
.s .in>*{opacity:0;transform:translateY(22px);transition:.6s cubic-bezier(.2,.7,.2,1)}
.s.on .in>*{opacity:1;transform:none} .s.on .in>*:nth-child(2){transition-delay:.08s} .s.on .in>*:nth-child(3){transition-delay:.16s} .s.on .in>*:nth-child(4){transition-delay:.24s}
.nav{position:fixed;left:0;right:0;bottom:0;z-index:5;display:flex;align-items:center;gap:12px;padding:12px 16px}
.nav button{border:0;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.9);color:#111;font-size:20px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.2)}
.bar{flex:1;height:5px;border-radius:9px;background:rgba(127,127,127,.3);overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--ac2);transition:width .5s}
.hint{position:fixed;top:12px;right:16px;z-index:5;font-size:12px;color:var(--muted);opacity:.8}
@media (max-width:760px){.split{grid-template-columns:1fr;align-content:center}.ph{height:30vh;order:-1}.hint{display:none}}
@media print{@page{size:1600px 900px;margin:0}html,body{overflow:visible;height:auto;background:#fff}.deck{display:block;transform:none!important}.s{height:900px;width:1600px;page-break-after:always;break-after:page}.s .in>*{opacity:1;transform:none}.nav,.hint{display:none}.blob{animation:none}}
@media (prefers-reduced-motion:reduce){.deck,.s .in>*{transition:none}.blob{animation:none}}
</style>
</head>
<body>
<main class="deck" id="deck">
${cover}
${body}
${end}
</main>
<p class="hint">${esc(t.hint)}</p>
<nav class="nav"><button type="button" id="prev" aria-label="${esc(t.prev)}">←</button><div class="bar"><i id="bar"></i></div><button type="button" id="next" aria-label="${esc(t.next)}">→</button></nav>
<script>
(function(){var d=document.getElementById("deck"),s=d.children,n=s.length,i=0,x=null;
function go(k){i=Math.max(0,Math.min(n-1,k));d.style.transform="translateX("+(-100*i)+"%)";for(var j=0;j<n;j++)s[j].classList.toggle("on",j===i);document.getElementById("bar").style.width=(100*(i+1)/n)+"%";}
document.getElementById("next").onclick=function(){go(i+1)};document.getElementById("prev").onclick=function(){go(i-1)};
addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key===" "||e.key==="PageDown")go(i+1);if(e.key==="ArrowLeft"||e.key==="PageUp")go(i-1);if(e.key==="p"||e.key==="P")print();});
addEventListener("touchstart",function(e){x=e.touches[0].clientX},{passive:true});
addEventListener("touchend",function(e){if(x==null)return;var dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>40)go(i+(dx<0?1:-1));x=null});
go(0);})();
</script>
</body>
</html>
`;
  }

  // ================= Instagram post: 1080×1350 rasm (faqat brauzerda — canvas) =================
  function wrap(ctx, text, maxW) {
    const words = String(text || "").split(/\s+/).filter(Boolean), lines = [];
    let line = "";
    for (const w of words) { const tryL = line ? line + " " + w : w; if (ctx.measureText(tryL).width > maxW && line) { lines.push(line); line = w; } else line = tryL; }
    if (line) lines.push(line);
    return lines;
  }
  function fitText(ctx, text, font, w, maxW, maxLines, startPx, minPx) {
    for (let px = startPx; px >= minPx; px -= 4) { ctx.font = `${w} ${px}px ${font}`; const ls = wrap(ctx, text, maxW); if (ls.length <= maxLines) return { px, lines: ls }; }
    ctx.font = `${w} ${minPx}px ${font}`; return { px: minPx, lines: wrap(ctx, text, maxW).slice(0, maxLines) };
  }
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // Shriftni yuklash (bo'lmasa — tizim shrifti)
  async function loadFont(st) {
    try {
      if (!document.querySelector(`link[data-stf="${st.font}"]`)) {
        const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.stf = st.font;
        l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(st.font)}:wght@${st.w}&family=Inter:wght@500;700;800&display=swap`; document.head.append(l);
      }
      await Promise.race([Promise.all([document.fonts.load(`${st.w} 80px "${st.font}"`), document.fonts.load(`700 40px Inter`), document.fonts.load(`800 40px Inter`)]), new Promise(r => setTimeout(r, 2500))]);
    } catch (e) {}
  }
  async function drawPost(d, opts = {}) {
    const m = opts.media || {}, W = 1080, H = 1350, P = 84;
    const p = PALETTES[d.palette] || PALETTES.plum, st = STYLES[d.style] || STYLES.bold;
    await loadFont(st);
    const F = `"${st.font}", Inter, system-ui, sans-serif`, I = `Inter, system-ui, sans-serif`;
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), ctx = c.getContext("2d");
    const photo = (m.images || []).filter(okImg)[0];
    if (photo) {
      const im = await loadImg(photo), k = Math.max(W / im.width, H / im.height);
      ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
      const g = ctx.createLinearGradient(0, H * .25, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.55, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,.88)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, p.dark); g.addColorStop(1, p.accent); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.filter = "blur(90px)"; ctx.globalAlpha = .6;
      ctx.fillStyle = p.accent2; ctx.beginPath(); ctx.arc(W * .85, H * .12, 330, 0, 7); ctx.fill();
      ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(W * .1, H * .62, 280, 0, 7); ctx.fill(); ctx.restore();
      ctx.font = `260px ${I}`; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic"; ctx.globalAlpha = .95;
      ctx.fillText(d.emoji || "✨", W - P + 10, 470); ctx.globalAlpha = 1; ctx.textAlign = "left";
    }
    // Yuqori: logo + nom
    let x = P;
    if (okImg(m.logo)) { const lg = await loadImg(m.logo); ctx.save(); rr(ctx, P, P, 96, 96, 24); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); const k = Math.min(80 / lg.width, 80 / lg.height); ctx.drawImage(lg, P + (96 - lg.width * k) / 2, P + (96 - lg.height * k) / 2, lg.width * k, lg.height * k); ctx.restore(); x = P + 120; }
    ctx.fillStyle = "#fff"; ctx.font = `700 38px ${I}`; ctx.textBaseline = "middle"; ctx.fillText(String(d.name || "").slice(0, 34), x, P + 48);
    // Pastdan yuqoriga: CTA, bandlar, sub, sarlavha
    ctx.textBaseline = "alphabetic";
    let y = H - P;
    if (d.cta) {
      ctx.font = `800 40px ${I}`; const tw = ctx.measureText(d.cta).width, bw = tw + 96, bh = 92;
      rr(ctx, P, y - bh, bw, bh, 46); ctx.fillStyle = p.accent2; ctx.fill();
      ctx.fillStyle = p.dark; ctx.textBaseline = "middle"; ctx.fillText(d.cta, P + 48, y - bh / 2 + 2); ctx.textBaseline = "alphabetic"; y -= bh + 44;
    }
    if ((d.bullets || []).length) {
      ctx.font = `700 32px ${I}`; let bx = P; const rows = [[]];
      for (const b of d.bullets) { const w = ctx.measureText(b).width + 64; if (bx + w > W - P) { rows.push([]); bx = P; } rows[rows.length - 1].push([b, bx, w]); bx += w + 14; }
      for (const row of rows.reverse()) { for (const [b, bx2, w] of row) { rr(ctx, bx2, y - 66, w, 66, 33); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.fillText(b, bx2 + 32, y - 33 + 1); } y -= 80; }
      ctx.textBaseline = "alphabetic"; y -= 22;
    }
    if (d.sub) {
      const s = fitText(ctx, d.sub, I, 500, W - 2 * P, 3, 40, 30); ctx.fillStyle = "rgba(255,255,255,.88)";
      for (const l of s.lines.reverse()) { ctx.fillText(l, P, y); y -= s.px * 1.3; } y -= 26;
    }
    const h = fitText(ctx, d.headline, F, st.w, W - 2 * P, 4, 112, 64); ctx.fillStyle = "#fff";
    for (const l of h.lines.reverse()) { ctx.fillText(l, P, y); y -= h.px * 1.08; }
    // Accent chiziq
    ctx.fillStyle = p.accent2; rr(ctx, P, y - 10, 120, 12, 6); ctx.fill();
    if (opts.badge !== false) { ctx.font = `600 22px ${I}`; ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.textAlign = "right"; ctx.fillText("AHdigital AI", W - P, H - 34); ctx.textAlign = "left"; }
    return c.toDataURL("image/png");
  }

  // ================= Reels video: 720×1280, ovozsiz matn + animatsiya + yengil effekt tovushlari =================
  // Har kadr faqat vaqtga (t) bog'liq — shuning uchun bir xil ma'lumotdan har doim bir xil video chiqadi.
  const VW = 720, VH = 1280, INTRO = 2.6, SCENE = 3.2, OUTRO = 3.6;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
  const easeBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  // timing (ixtiyoriy): { starts: [har bo'lak boshlanishi, s], total } — diktor ovoziga moslash uchun
  function videoPlan(d, timing) {
    const segs = [{ type: "intro", dur: INTRO }];
    for (const sc of d.scenes || []) segs.push({ type: "scene", dur: SCENE, sc });
    segs.push({ type: "outro", dur: OUTRO });
    if (timing && timing.starts && timing.starts.length === segs.length) {
      segs.forEach((g, i) => { g.start = timing.starts[i]; g.dur = (i < segs.length - 1 ? timing.starts[i + 1] : timing.total) - g.start; });
      return { segs, total: timing.total };
    }
    let t = 0; for (const g of segs) { g.start = t; t += g.dur; }
    return { segs, total: t };
  }
  // Ovoz gaplari boshlanishidan sahna vaqtlari: har sahna gapidan biroz oldin boshlanadi, kamida 1.8 s turadi
  const LEAD = .5;
  function voiceTiming(marks, dur) {
    const starts = marks.map((m, i) => i === 0 ? 0 : Math.max(0, LEAD + m - .25));
    for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1] + 1.8);
    return { starts, total: Math.max(LEAD + dur + 1.4, starts[starts.length - 1] + 3) };
  }
  function videoFrame(ctx, t, V) {
    const { d, c, p, st, imgs, logo, plan } = V, P = 56;
    const F = `"${st.font}", Inter, system-ui, sans-serif`, I = `Inter, system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 1;
    const i = Math.max(0, plan.segs.findIndex(g => t >= g.start && t < g.start + g.dur)), g = plan.segs[i] || plan.segs[plan.segs.length - 1];
    const lt = t - g.start, k = lt / g.dur;
    // --- fon
    const bg = (n, local, alpha) => {
      ctx.globalAlpha = alpha;
      const im = imgs.length ? imgs[n % imgs.length] : null;
      if (im) {
        const sc = Math.max(VW / im.width, VH / im.height) * (1.06 + 0.1 * clamp(local)), dx = (n % 2 ? -1 : 1) * 30 * clamp(local);
        ctx.drawImage(im, (VW - im.width * sc) / 2 + dx, (VH - im.height * sc) / 2, im.width * sc, im.height * sc);
        const gr = ctx.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, "rgba(0,0,0,.45)"); gr.addColorStop(.4, "rgba(0,0,0,.15)"); gr.addColorStop(.65, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,.9)");
        ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
      } else {
        const gr = ctx.createLinearGradient(0, 0, VW * .4, VH); gr.addColorStop(0, p.dark); gr.addColorStop(1, n % 2 ? p.accent : p.dark); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
        if (!(n % 2)) { const g2 = ctx.createLinearGradient(0, VH, VW, 0); g2.addColorStop(0, p.accent); g2.addColorStop(1, "rgba(0,0,0,0)"); ctx.globalAlpha = alpha * .8; ctx.fillStyle = g2; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = alpha; }
        const T = t * .6;
        ctx.save(); ctx.filter = "blur(70px)"; ctx.globalAlpha = alpha * .55;
        ctx.fillStyle = p.accent2; ctx.beginPath(); ctx.arc(VW * (.75 + .12 * Math.sin(T)), VH * (.2 + .06 * Math.cos(T * 1.3)), 260, 0, 7); ctx.fill();
        ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(VW * (.2 + .1 * Math.cos(T * .8)), VH * (.75 + .05 * Math.sin(T)), 240, 0, 7); ctx.fill(); ctx.restore();
        // katta, xira emoji — sahnaga jon kiradi
        const sg = V.plan.segs[n], em = sg && sg.sc ? sg.sc.emoji : V.d.emoji;
        if (em && sg && sg.type !== "intro") { ctx.save(); ctx.globalAlpha = alpha * .16; ctx.fillStyle = "#fff"; ctx.translate(VW * .72, VH * .3); ctx.rotate(-.18 + .08 * clamp(local)); ctx.scale(1 + .08 * clamp(local), 1 + .08 * clamp(local)); ctx.font = `420px ${I}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(em, 0, 0); ctx.restore(); }
      }
      ctx.globalAlpha = 1;
    };
    bg(i, k, 1);
    if (i > 0 && lt < .35) bg(i - 1, 1, 1 - lt / .35);
    // --- yuqori: hikoya chiziqlari, logo va nom
    const n = plan.segs.length, gap = 8, bw = (VW - 2 * 32 - gap * (n - 1)) / n;
    for (let j = 0; j < n; j++) {
      const x = 32 + j * (bw + gap), f = j < i ? 1 : j > i ? 0 : clamp(k);
      ctx.fillStyle = "rgba(255,255,255,.3)"; rr(ctx, x, 28, bw, 6, 3); ctx.fill();
      if (f > 0) { ctx.fillStyle = "#fff"; rr(ctx, x, 28, Math.max(6, bw * f), 6, 3); ctx.fill(); }
    }
    let nx = 32;
    if (logo) { ctx.save(); rr(ctx, 32, 54, 56, 56, 16); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); const s2 = Math.min(46 / logo.width, 46 / logo.height); ctx.drawImage(logo, 32 + (56 - logo.width * s2) / 2, 54 + (56 - logo.height * s2) / 2, logo.width * s2, logo.height * s2); ctx.restore(); nx = 102; }
    if (g.type !== "intro") { ctx.fillStyle = "#fff"; ctx.font = `700 26px ${I}`; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.fillText(String(d.name || "").slice(0, 30), nx, 82); }
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    const fadeOut = g.type === "outro" ? 1 : 1 - clamp((lt - (g.dur - .22)) / .22);
    const appear = (delay, dur = .45) => easeOut((lt - delay) / dur) * fadeOut;
    // so'zma-so'z chiqadigan katta matn
    const words = (text, font, w, maxW, maxLines, startPx, minPx, x, yBottom, align, delay) => {
      const fit = fitText(ctx, text, font, w, maxW, maxLines, startPx, minPx), lh = fit.px * 1.08;
      let y = yBottom - (fit.lines.length - 1) * lh, wi = 0;
      for (const line of fit.lines) {
        const ws = line.split(" "), total = ctx.measureText(line).width;
        let cx = align === "center" ? x - total / 2 : x;
        for (const wd of ws) {
          const a = appear(delay + wi * .09, .4), ww = ctx.measureText(wd + " ").width;
          ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.fillText(wd, cx, y + (1 - a) * 40);
          cx += ww; wi++;
        }
        y += lh;
      }
      ctx.globalAlpha = 1;
      return { top: yBottom - (fit.lines.length - 1) * lh - fit.px, px: fit.px };
    };
    if (g.type === "intro") {
      const e = easeBack((lt - .1) / .6);
      ctx.save(); ctx.translate(VW / 2, 470); ctx.scale(e, e); ctx.font = `200px ${I}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.globalAlpha = fadeOut; ctx.fillText(d.emoji || "✨", 0, 0); ctx.restore();
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.font = `${st.w} 80px ${F}`;
      words(d.name, F, st.w, VW - 2 * P, 3, 96, 54, VW / 2, 760, "center", .45);
      if (d.tagline) { const a = appear(1.1); ctx.globalAlpha = a; ctx.font = `600 32px ${I}`; ctx.fillStyle = "rgba(255,255,255,.88)"; const ls = wrap(ctx, d.tagline, VW - 2 * P).slice(0, 3); ls.forEach((l, j) => { ctx.textAlign = "center"; ctx.fillText(l, VW / 2, 840 + j * 44 + (1 - a) * 20); }); ctx.textAlign = "left"; ctx.globalAlpha = 1; }
    } else if (g.type === "scene") {
      const sc = g.sc, e = easeBack((lt - .05) / .5);
      ctx.save(); ctx.translate(P + 56, 760); ctx.scale(e, e); ctx.globalAlpha = fadeOut;
      ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.arc(0, 0, 56, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = `64px ${I}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(sc.emoji, 0, 4); ctx.restore();
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      const yb = sc.text ? 1010 : 1080;
      words(sc.title, F, st.w, VW - 2 * P, 3, 84, 50, P, yb, "left", .25);
      ctx.globalAlpha = appear(.3); ctx.fillStyle = p.accent2; rr(ctx, P, yb + 34, 110 * appear(.3), 10, 5); ctx.fill(); ctx.globalAlpha = 1;
      if (sc.text) { const a = appear(.75); ctx.globalAlpha = a; ctx.font = `500 32px ${I}`; ctx.fillStyle = "rgba(255,255,255,.9)"; wrap(ctx, sc.text, VW - 2 * P).slice(0, 3).forEach((l, j) => ctx.fillText(l, P, yb + 100 + j * 44 + (1 - a) * 16)); ctx.globalAlpha = 1; }
    } else {
      words(d.name, F, st.w, VW - 2 * P, 2, 76, 48, VW / 2, 520, "center", .1);
      if (d.cta) {
        const a = appear(.5), pulse = 1 + .04 * Math.sin(Math.max(0, lt - 1) * 6);
        ctx.font = `800 40px ${I}`; const tw = ctx.measureText(d.cta).width, bw2 = tw + 100, bh = 96;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(VW / 2, 650); ctx.scale(pulse * (.8 + .2 * a), pulse * (.8 + .2 * a));
        rr(ctx, -bw2 / 2, -bh / 2, bw2, bh, 48); ctx.fillStyle = p.accent2; ctx.fill();
        ctx.fillStyle = p.dark; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(d.cta, 0, 3); ctx.restore();
      }
      const lines = [c.phone && `📞 ${c.phone}`, c.telegram && `✈️ @${c.telegram}`, c.instagram && `📸 @${c.instagram}`, c.address && `📍 ${c.address}`].filter(Boolean);
      ctx.textAlign = "center"; ctx.font = `600 34px ${I}`;
      lines.forEach((l, j) => { const a = appear(.9 + j * .15); ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.fillText(l, VW / 2, 800 + j * 58 + (1 - a) * 20); });
      ctx.globalAlpha = 1; ctx.textAlign = "left";
    }
    if (V.badge) { ctx.font = `600 20px ${I}`; ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.textAlign = "right"; ctx.fillText(g.type === "outro" ? "AHdigital AI studiyasida yasalgan" : "AHdigital AI", VW - 32, VH - 34); ctx.textAlign = "left"; }
  }
  // Effekt tovushlari (WebAudio sintez): sahna almashganda «vush», emoji chiqqanda «pop»
  function videoSounds(ac, dest, plan, t0, vol = 1) {
    const noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), ch = noise.getChannelData(0);
    for (let j = 0; j < ch.length; j++) ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / ch.length, 2);
    for (const g of plan.segs) {
      const at = t0 + g.start;
      if (g.start > 0) {
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
        src.buffer = noise; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(400, at); f.frequency.exponentialRampToValueAtTime(3000, at + .3);
        v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(.22 * vol, at + .06); v.gain.exponentialRampToValueAtTime(.001, at + .4);
        src.connect(f).connect(v).connect(dest); src.start(at); src.stop(at + .5);
      }
      const pt = at + (g.type === "intro" ? .15 : g.type === "scene" ? .1 : .5), o = ac.createOscillator(), v = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(g.type === "outro" ? 520 : 380, pt); o.frequency.exponentialRampToValueAtTime(g.type === "outro" ? 1040 : 760, pt + .09);
      v.gain.setValueAtTime(0, pt); v.gain.linearRampToValueAtTime(.18 * vol, pt + .01); v.gain.exponentialRampToValueAtTime(.001, pt + .18);
      o.connect(v).connect(dest); o.start(pt); o.stop(pt + .2);
    }
  }
  const VIDEO_TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1.4D401F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a", "video/mp4;codecs=h264,aac", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  function videoSupported() { return typeof MediaRecorder !== "undefined" && !!HTMLCanvasElement.prototype.captureStream && VIDEO_TYPES.some(t => MediaRecorder.isTypeSupported(t)); }
  // d — Claude mazmuni, c — aloqa; opts: { media, sound, voice: { audio (base64), mime, marks, lines }, audioContext, badge, onProgress }
  // → { blob, ext, mime, duration, voiced }. audioContext'ni tugma bosilganda yarating (Safari ovozni faqat shunda ruxsat beradi).
  async function renderVideo(d, c = {}, opts = {}) {
    if (!videoSupported()) throw new Error("Bu brauzer video yozishni qo'llamaydi. Chrome yoki Safari'ning yangi versiyasida oching.");
    const m = opts.media || {}, p = PALETTES[d.palette] || PALETTES.plum, st = STYLES[d.style] || STYLES.bold;
    await loadFont(st);
    const imgs = []; for (const u of (m.images || []).filter(okImg)) { try { imgs.push(await loadImg(u)); } catch (e) {} }
    const logo = okImg(m.logo) ? await loadImg(m.logo).catch(() => null) : null;
    // Diktor ovozi
    let ac = opts.audioContext || null, voiceBuf = null;
    const needAudio = opts.sound !== false || (opts.voice && opts.voice.audio);
    if (!ac && needAudio && (window.AudioContext || window.webkitAudioContext)) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac) { try { await ac.resume(); } catch (e) {} }
    if (ac && opts.voice && opts.voice.audio) {
      try {
        const bin = atob(opts.voice.audio), bytes = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
        voiceBuf = await new Promise((res, rej) => { const pr = ac.decodeAudioData(bytes.buffer, res, rej); if (pr && pr.then) pr.then(res, rej); });
      } catch (e) { voiceBuf = null; }
    }
    let timing = null;
    if (voiceBuf) {
      let marks = opts.voice.marks;
      if (!marks || marks.length !== (d.scenes || []).length + 2) {   // vaqt yo'q — gap uzunligiga qarab taqsimlaymiz
        const ls = opts.voice.lines || [], sum = ls.reduce((a, l) => a + l.length, 0) || 1; let acc = 0;
        marks = ls.map(l => { const m = voiceBuf.duration * acc / sum; acc += l.length; return m; });
      }
      if (marks.length === (d.scenes || []).length + 2) timing = voiceTiming(marks, voiceBuf.duration);
    }
    const plan = videoPlan(d, timing), V = { d, c, p, st, imgs, logo, plan, badge: opts.badge !== false };
    const cv = Object.assign(document.createElement("canvas"), { width: VW, height: VH }), ctx = cv.getContext("2d");
    videoFrame(ctx, 0, V);
    const stream = cv.captureStream(30);
    const startAt = ac ? ac.currentTime + .05 : 0;
    if (ac) {
      try {
        const dest = ac.createMediaStreamDestination();
        if (opts.sound !== false) videoSounds(ac, dest, plan, startAt, voiceBuf ? .45 : 1);
        if (voiceBuf) { const src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 1; src.buffer = voiceBuf; src.connect(g).connect(dest); src.start(startAt + LEAD); }
        dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
      } catch (e) {}
    }
    const mime = VIDEO_TYPES.find(t => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 }), chunks = [];
    rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
    const done = new Promise(res => { rec.onstop = res; });
    rec.start(250);
    const t0 = performance.now(), audioClock = ac && ac.state === "running";   // ovoz bilan bir xil soatdan yuramiz — sinxron bo'ladi
    await new Promise(resolve => {
      const tick = () => {
        const t = audioClock ? Math.max(0, ac.currentTime - startAt) : (performance.now() - t0) / 1000;
        videoFrame(ctx, Math.min(t, plan.total - .001), V);
        if (opts.onProgress) opts.onProgress(clamp(t / plan.total));
        if (t >= plan.total) return resolve();
        if (document.hidden) setTimeout(tick, 33); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    rec.stop(); await done;
    stream.getTracks().forEach(tr => tr.stop()); if (ac) ac.close().catch(() => {});
    const type = mime.split(";")[0];
    videoFrame(ctx, Math.max(.9, Math.min(1.9, plan.segs[0].dur - .3)), V);   // muqova: nom va emoji ko'ringan kadr
    const poster = cv.toDataURL("image/jpeg", .82);
    return { blob: new Blob(chunks, { type }), ext: type === "video/mp4" ? "mp4" : "webm", mime: type, duration: plan.total, voiced: !!voiceBuf, poster };
  }

  const api = { buildSite, buildSlides, drawPost, renderVideo, videoFrame, videoPlan, voiceTiming, videoSupported, PALETTES, STYLES, esc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StudioTemplate = api;
})(typeof window !== "undefined" ? window : globalThis);
