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
@media (max-width:759px){.grid{grid-template-columns:1fr 1fr;gap:10px}.card{padding:16px 14px}.card .ic{width:44px;height:44px;font-size:22px;margin-bottom:10px;border-radius:12px}.card h3{font-size:16px;line-height:1.3;margin-bottom:4px;overflow-wrap:anywhere}.card p{font-size:13.5px;line-height:1.45}.why{padding:28px 16px}.gallery>a:last-child:nth-child(odd){grid-column:1/-1;aspect-ratio:16/9}}
@media (max-width:340px){.grid{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  }

  // kind: "vizitka" (menyu, markaz, sartarosh — buildCenter); d — Claude javobi (tozalangan); c — mijoz kiritgan aloqa; m — media (brauzerda)
  function buildSite(kind, d, c = {}, opts = {}) {
    if (kind === "markaz" || kind === "sartarosh" || kind === "menyu") return buildCenter(d, c, { ...opts, kind });
    const badge = opts.badge !== false, m = opts.media || {};
    const lang = L[d.lang] ? d.lang : "uz";
    const t = L[lang], p = PALETTES[d.palette] || PALETTES.terracotta, st = STYLES[d.style] || STYLES.bold;
    let body = heroBlock(d, c, t, st, m);
    body += aboutBlock(d, t, m);
    if ((d.services || []).length) body += `<section id="xizmatlar"><span class="kicker">${esc(t.services)}</span><h2>${esc(d.servicesTitle || t.services)}</h2><div class="grid">${cards(d.services, "svc")}</div></section>`;
    if ((d.highlights || []).length) body += `<section class="why"><h2>${esc(t.why)}</h2><div class="grid">${cards(d.highlights, "hl")}</div></section>`;
    body += gallery(m, t) + videoBlock(m, t) + fileBlock(m, t);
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

  // ================= O'quv markazi sayti: 3 maket (mijoz natijada almashtiradi, AI qayta chaqirilmaydi) =================
  const LAYOUTS = {
    yorqin:    { font: "Nunito", w: 900, radius: 28, hero: "split", body: "Nunito" },
    jiddiy:    { font: "Playfair Display", w: 700, radius: 10, hero: "split", body: "Inter" },
    zamonaviy: { font: "Unbounded", w: 700, radius: 22, hero: "split", body: "Inter" }
  };
  const LC = {
    uz: { courses: "Kurslar", coursesH: "Farzandingizga mos kursni tanlang", teachers: "Ustozlar", why: "Nega bizni tanlashadi", schedule: "Dars vaqti", steps: "Qanday boshlanadi", faq: "Ko'p beriladigan savollar",
      enroll: "Yozilish", pick: "Kursni tanlash", age: "Kim uchun", dur: "Davomiyligi", price: "Narxi", nCourses: n => `${n} ta kurs`, nTeachers: n => `${n} ta ustoz`,
      msg: c => `Assalomu alaykum! «${c}» kursiga yozilmoqchiman.`, msgAny: "Assalomu alaykum! Kurslaringiz haqida bilmoqchiman.", id: "kurslar", icList: "📚", icPeople: "👩‍🏫", fill: ["✏️", "🎒", "💡", "📐", "🧠"], layouts: { yorqin: "Yorqin", jiddiy: "Jiddiy", zamonaviy: "Zamonaviy" } },
    ru: { courses: "Курсы", coursesH: "Выберите курс для ребёнка", teachers: "Преподаватели", why: "Почему выбирают нас", schedule: "Время занятий", steps: "Как начать", faq: "Частые вопросы",
      enroll: "Записаться", pick: "Выбрать курс", age: "Для кого", dur: "Длительность", price: "Цена", nCourses: n => `Курсов: ${n}`, nTeachers: n => `Преподавателей: ${n}`,
      msg: c => `Здравствуйте! Хочу записаться на курс «${c}».`, msgAny: "Здравствуйте! Хочу узнать о ваших курсах.", id: "kurslar", icList: "📚", icPeople: "👩‍🏫", fill: ["✏️", "🎒", "💡", "📐", "🧠"], layouts: { yorqin: "Яркий", jiddiy: "Строгий", zamonaviy: "Современный" } },
    en: { courses: "Courses", coursesH: "Choose the right course", teachers: "Teachers", why: "Why families choose us", schedule: "Class hours", steps: "How to start", faq: "FAQ",
      enroll: "Enroll", pick: "Choose a course", age: "For", dur: "Duration", price: "Price", nCourses: n => `${n} courses`, nTeachers: n => `${n} teachers`,
      msg: c => `Hello! I'd like to enroll in the "${c}" course.`, msgAny: "Hello! I'd like to know more about your courses.", id: "kurslar", icList: "📚", icPeople: "👩‍🏫", fill: ["✏️", "🎒", "💡", "📐", "🧠"], layouts: { yorqin: "Bright", jiddiy: "Classic", zamonaviy: "Modern" } }
  };
  // Sartaroshxona / go'zallik saloni: o'sha maketlar, boshqa so'zlar
  const LS = {
    uz: { ...LC.uz, courses: "Xizmatlar", coursesH: "Xizmatlar va narxlar", teachers: "Ustalar", why: "Nega bizga kelishadi", schedule: "Ish vaqti", steps: "Qanday yoziladi",
      pick: "Xizmatni tanlash", nCourses: n => `${n} ta xizmat`, nTeachers: n => `${n} ta usta`,
      msg: c => `Assalomu alaykum! «${c}» xizmatiga yozilmoqchiman. Qachon bo'sh vaqt bor?`, msgAny: "Assalomu alaykum! Yozilmoqchiman. Qachon bo'sh vaqt bor?", id: "xizmatlar", icList: "✂️", icPeople: "💈", fill: ["💈", "🪒", "💇", "🧴", "✨"], nvKick: "Onlayn navbat", nvH: "Navbatni uydan oling", nvP: "Telegram orqali raqam oling va ishingizni qilavering — navbatingiz yaqinlashganda xabar keladi.", nvBtn: "Navbat olish", nvNow: "Hozir", nvWait: "Kutayotganlar", nvClosed: "Hozir onlayn navbat olinmayapti — joyida yoziling." },
    ru: { ...LC.ru, courses: "Услуги", coursesH: "Услуги и цены", teachers: "Мастера", why: "Почему выбирают нас", schedule: "Время работы", steps: "Как записаться",
      pick: "Выбрать услугу", nCourses: n => `Услуг: ${n}`, nTeachers: n => `Мастеров: ${n}`,
      msg: c => `Здравствуйте! Хочу записаться на «${c}». Когда есть свободное время?`, msgAny: "Здравствуйте! Хочу записаться. Когда есть свободное время?", id: "xizmatlar", icList: "✂️", icPeople: "💈", fill: ["💈", "🪒", "💇", "🧴", "✨"], nvKick: "Онлайн-очередь", nvH: "Займите очередь из дома", nvP: "Получите номер в Telegram и занимайтесь своими делами — когда очередь подойдёт, придёт сообщение.", nvBtn: "Занять очередь", nvNow: "Сейчас", nvWait: "Ожидают", nvClosed: "Сейчас онлайн-очередь не работает — запишитесь на месте." },
    en: { ...LC.en, courses: "Services", coursesH: "Services & prices", teachers: "Our team", why: "Why clients choose us", schedule: "Opening hours", steps: "How to book", enroll: "Book",
      pick: "Choose a service", nCourses: n => `${n} services`, nTeachers: n => `${n} masters`,
      msg: c => `Hello! I'd like to book "${c}". When are you free?`, msgAny: "Hello! I'd like to book an appointment. When are you free?", id: "xizmatlar", icList: "✂️", icPeople: "💈", fill: ["💈", "🪒", "💇", "🧴", "✨"], nvKick: "Online queue", nvH: "Join the queue from home", nvP: "Get a number in Telegram and go about your day — you'll get a message when it's almost your turn.", nvBtn: "Join the queue", nvNow: "Now serving", nvWait: "Waiting", nvClosed: "The online queue is closed right now — please sign up on site." }
  };
  // Kafe / restoran menyusi: o'sha maketlar, har taom yonida «Buyurtma»
  const LK = {
    uz: { ...LC.uz, courses: "Menyu", coursesH: "Menyu va narxlar", why: "Nega bizni tanlashadi", schedule: "Ish vaqti", steps: "Qanday buyurtma beriladi", enroll: "Buyurtma",
      pick: "Menyuni ko'rish", nCourses: n => `${n} ta taom`, delivery: "Yetkazib berish",
      msg: c => `Assalomu alaykum! «${c}» buyurtma qilmoqchiman.`, msgAny: "Assalomu alaykum! Buyurtma bermoqchiman.", id: "menyu", icList: "🍽", icPeople: "👨‍🍳", fill: ["🍲", "🥗", "🍢", "☕", "🍰", "🥟", "🍞"] },
    ru: { ...LC.ru, courses: "Меню", coursesH: "Меню и цены", why: "Почему выбирают нас", schedule: "Время работы", steps: "Как заказать", enroll: "Заказать",
      pick: "Смотреть меню", nCourses: n => `Блюд: ${n}`, delivery: "Доставка",
      msg: c => `Здравствуйте! Хочу заказать «${c}».`, msgAny: "Здравствуйте! Хочу сделать заказ.", id: "menyu", icList: "🍽", icPeople: "👨‍🍳", fill: ["🍲", "🥗", "🍢", "☕", "🍰", "🥟", "🍞"] },
    en: { ...LC.en, courses: "Menu", coursesH: "Menu & prices", why: "Why guests love us", schedule: "Opening hours", steps: "How to order", enroll: "Order",
      pick: "See the menu", nCourses: n => `${n} dishes`, delivery: "Delivery",
      msg: c => `Hello! I'd like to order "${c}".`, msgAny: "Hello! I'd like to place an order.", id: "menyu", icList: "🍽", icPeople: "👨‍🍳", fill: ["🍲", "🥗", "🍢", "☕", "🍰", "🥟", "🍞"] }
  };
  // «Yozilish»: Telegram bo'lsa — xabar tayyor holda ochiladi; bo'lmasa — qo'ng'iroq; ikkalasi ham bo'lmasa — tugma chiqmaydi
  function enrollHref(c, msg) {
    if (c.telegram) return `https://t.me/${esc(c.telegram)}?text=${encodeURIComponent(msg)}`;
    if (c.phone) return `tel:${esc(tel(c.phone))}`;
    return "";
  }
  const ext = h => /^https:/.test(h) ? ' target="_blank" rel="noopener"' : "";
  const first = s => { const g = SEGT ? (SEGT.segment(String(s).trim())[Symbol.iterator]().next().value || {}).segment : [...String(s).trim()][0]; return (g || "?").toUpperCase(); };
  const SEGT = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;

  function centerCss(p, ly, lay) {
    const r = ly.radius;
    const tints = ["#ffe3d6", "#d9f1ff", "#e4f8d9", "#fff1c7", "#efe2ff", "#ffdbe8"];
    const common = `
body{font-family:"${ly.body}",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.top{max-width:1100px;margin:0 auto;padding:16px 20px;display:flex;align-items:center;gap:12px}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-family:"${ly.font}",system-ui,sans-serif;font-weight:${ly.w};font-size:19px;min-width:0}
.brand span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.brand img,.brand i{width:38px;height:38px;border-radius:${Math.min(r, 14)}px;object-fit:cover;flex:none;display:grid;place-items:center;font-style:normal;font-size:22px;background:${p.soft}}
.top .btn{margin-left:auto;min-height:42px;padding:0 18px;font-size:15px;flex:none}
.hero{padding-top:40px}
.hero-in{grid-template-columns:1.05fr .95fr}
.eyebrow{display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:14px;color:${p.accent};background:${p.soft};padding:6px 14px;border-radius:999px;margin-bottom:18px}
.lead{font-size:clamp(16px,2vw,18px);color:${p.muted};margin:14px 0 0;max-width:540px}
.facts{display:grid;gap:10px;margin:0;padding:22px;list-style:none;background:${p.card};border-radius:${r}px;box-shadow:0 20px 50px rgba(0,0,0,.08);border:1px solid ${p.soft}}
.facts li{display:flex;gap:12px;align-items:center;font-weight:700;overflow-wrap:anywhere}
.facts li span{width:40px;height:40px;border-radius:12px;background:${p.soft};display:grid;place-items:center;flex:none;font-size:20px}
.courses{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:18px}
.course{display:flex;flex-direction:column;gap:12px;background:${p.card};border-radius:${r}px;padding:24px;border:1px solid ${p.soft};box-shadow:0 12px 34px rgba(0,0,0,.06);min-width:0}
.c-top{display:flex;gap:14px;align-items:center;min-width:0}
.c-ic{width:56px;height:56px;border-radius:${Math.min(r, 18)}px;display:grid;place-items:center;font-size:28px;flex:none;background:${p.soft}}
.course h3{font-size:21px;overflow-wrap:anywhere}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.chips span{font-size:13px;font-weight:700;padding:3px 10px;border-radius:999px;background:${p.bg};border:1px solid ${p.soft};color:${p.muted}}
.course p{margin:0;color:${p.muted}}
.pts{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.pts li{display:flex;gap:8px;font-weight:600;font-size:15px}.pts li::before{content:"✓";color:${p.accent};font-weight:900}
.c-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:12px;border-top:1px dashed ${p.soft};flex-wrap:wrap}
.c-price{font-family:"${ly.font}",system-ui,sans-serif;font-weight:${ly.w};font-size:20px;color:${p.ink}}
.c-price small{display:block;font:600 12px/1.2 "${ly.body}",system-ui,sans-serif;color:${p.muted}}
.btn.sm{min-height:44px;padding:0 20px;font-size:15px}
.teachers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}
.t-card{display:flex;gap:14px;align-items:center;background:${p.card};border-radius:${r}px;padding:18px;border:1px solid ${p.soft};min-width:0}
.av{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;flex:none;font-family:"${ly.font}",system-ui,sans-serif;font-weight:${ly.w};font-size:24px;color:#fff;background:linear-gradient(135deg,${p.accent},${p.accent2})}
.t-card b{display:block;font-size:17px;overflow-wrap:anywhere}.t-card small{display:block;color:${p.accent};font-weight:700}.t-card p{margin:4px 0 0;color:${p.muted};font-size:14px}
.how{display:grid;grid-template-columns:1.3fr .7fr;gap:18px;align-items:start}
.steps{list-style:none;margin:0;padding:0;display:grid;gap:12px;counter-reset:s}
.steps li{counter-increment:s;display:flex;gap:16px;align-items:flex-start;background:${p.card};border-radius:${r}px;padding:18px 20px;border:1px solid ${p.soft}}
.steps li::before{content:counter(s);width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:900;background:${p.accent};color:#fff}
.steps b{display:block;font-size:17px}.steps p{margin:2px 0 0;color:${p.muted};font-size:15px}
.sched{background:${p.dark};color:#fff;border-radius:${r}px;padding:24px}
.sched span{font-size:13px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;opacity:.7}.sched p{margin:8px 0 0;font-size:20px;font-weight:800;line-height:1.35;overflow-wrap:anywhere}
.faq{display:grid;gap:10px;max-width:820px}
.faq details{background:${p.card};border-radius:${Math.min(r, 16)}px;border:1px solid ${p.soft};padding:0 20px}
.faq summary{cursor:pointer;font-weight:800;padding:18px 0;list-style:none;display:flex;justify-content:space-between;gap:12px}
.faq summary::-webkit-details-marker{display:none}.faq summary::after{content:"+";font-size:22px;line-height:1;color:${p.accent}}
.faq details[open] summary::after{content:"–"}.faq details p{margin:0 0 18px;color:${p.muted}}
.end{text-align:center;background:linear-gradient(135deg,${p.accent},${p.accent2});color:#fff;border-radius:${r + 6}px;padding:44px 24px;width:calc(100% - 40px);max-width:1000px}
.nv-in{display:flex;align-items:center;justify-content:space-between;gap:20px 32px;flex-wrap:wrap;background:${p.card};border:2px solid ${p.accent};border-radius:${r + 6}px;padding:28px}
.nv-txt{flex:1 1 320px;min-width:0}.nv-txt h2{margin:6px 0 8px}.nv-txt p{margin:0;color:${p.muted}}
.nv-live{margin-top:14px!important;display:inline-flex;gap:6px;flex-wrap:wrap;padding:8px 14px;border-radius:999px;background:${p.soft};color:${p.ink}!important;font-weight:600}.nv-live b{color:${p.accent}}
.end h2{color:#fff;margin-bottom:10px}.end p{margin:0 auto 22px;max-width:520px;opacity:.92}
.end .btn{background:#fff;color:${p.accent};border-color:#fff}
.menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:16px;align-items:start}
.menu .cat{margin:0;border:1px solid ${p.soft};border-radius:${r}px;box-shadow:0 12px 34px rgba(0,0,0,.05);min-width:0}
.cat h3{display:flex;align-items:center;gap:10px;color:${p.ink};font-size:22px;margin-bottom:4px}
.cat h3 span{width:42px;height:42px;border-radius:${Math.min(r, 14)}px;background:${p.soft};display:grid;place-items:center;font-size:22px;flex:none}
.dishes{list-style:none;margin:0;padding:0}
.dishes li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 0;border-top:1px dashed ${p.soft}}
.dishes li:first-child{border-top:0}
.d-txt b{display:block;font-size:17px;overflow-wrap:anywhere}.d-txt small{display:block;color:${p.muted};font-size:14px;margin-top:2px}
.d-end{display:flex;align-items:center;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.d-buy{text-decoration:none;font-weight:800;font-size:14px;min-height:36px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;border:1.5px solid ${p.accent};color:${p.accent}}
.d-buy:hover{background:${p.accent};color:#fff}
.tabs a{font-size:15px}
.sched .s2{display:block;margin-top:18px}
@media (min-width:760px){.courses.n4{grid-template-columns:repeat(2,minmax(0,1fr))}}
.c-row{padding:14px;gap:12px}.c-row .ic{width:44px;height:44px;font-size:22px;border-radius:12px}
@media (max-width:759px){.d-end{flex-direction:column;align-items:flex-end;gap:6px}.menu .cat{padding:18px}.hero-in,.how{grid-template-columns:1fr!important}.top .btn{display:none}.course{padding:20px}.collage{max-width:300px;gap:10px}.orbit{max-width:260px}.orbit i{width:48px;height:48px;font-size:22px;border-radius:14px}.hero{padding-bottom:40px}}`;
    if (lay === "jiddiy") return common + `
body{background:#fbfaf7}
.top{border-bottom:1px solid ${p.soft};max-width:none;padding-left:max(20px,calc(50% - 530px));padding-right:max(20px,calc(50% - 530px))}
.hero{background:none}.hero .blob{display:none}
h1{font-size:clamp(36px,6.4vw,62px);font-weight:700}
.eyebrow{background:none;padding:0;border-radius:0;letter-spacing:.14em;text-transform:uppercase;font-size:12.5px;border-bottom:2px solid ${p.accent};padding-bottom:4px}
.facts{border-radius:4px;box-shadow:none;border:1px solid ${p.soft};border-top:4px solid ${p.accent}}
.facts li span{background:none;border:1px solid ${p.soft};border-radius:50%}
.courses{grid-template-columns:1fr;gap:0;border-top:1px solid ${p.soft}}
.course{border-radius:0;border:0;border-bottom:1px solid ${p.soft};box-shadow:none;background:none;padding:22px 4px;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto;gap:8px 28px;align-items:center}
.course .c-ic{background:none;border:1px solid ${p.soft};border-radius:50%;width:48px;height:48px;font-size:22px}
.course .pts{grid-column:2;grid-row:1/span 2}.course>p{grid-column:1}
.c-foot{border:0;padding:0;margin:0;grid-column:3;grid-row:1/span 2;flex-direction:column;align-items:flex-end;text-align:right}
.btn{border-radius:6px;box-shadow:none}
.t-card,.steps li,.faq details{border-radius:4px}.av{border-radius:50%;background:${p.ink}}
.sched{background:${p.ink};border-radius:4px}
.end{border-radius:4px;background:${p.ink}}.end .btn{color:${p.ink}}
.why{background:${p.ink};border-radius:4px}
@media (max-width:759px){.course{grid-template-columns:1fr}.course .pts,.course>p,.c-foot{grid-column:1;grid-row:auto}.c-foot{flex-direction:row;align-items:center;text-align:left}}`;
    if (lay === "zamonaviy") return common + `
.top .brand{color:#fff}
.hero{background:radial-gradient(120% 90% at 85% 0%,${p.accent2}55 0%,transparent 55%),radial-gradient(90% 80% at 0% 100%,${p.accent}66 0%,transparent 60%),${p.bg}}
.hero .blob{display:none}
h1{font-size:clamp(34px,6.6vw,64px);letter-spacing:-.03em;background:linear-gradient(100deg,#fff 30%,${p.accent});-webkit-background-clip:text;background-clip:text;color:transparent}
.eyebrow{background:rgba(255,255,255,.08);color:${p.accent};border:1px solid rgba(255,255,255,.14)}
.orbit{position:relative;aspect-ratio:1;max-width:420px;margin:0 auto;width:100%;border-radius:50%;border:1px dashed rgba(255,255,255,.18);display:grid;place-items:center}
.orbit>b{font-size:clamp(80px,14vw,130px);filter:drop-shadow(0 20px 40px ${p.accent}88)}
.orbit i{position:absolute;width:64px;height:64px;border-radius:20px;display:grid;place-items:center;font-style:normal;font-size:30px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(6px);animation:float 7s ease-in-out infinite}
.course,.t-card,.steps li,.faq details,.facts{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.1);box-shadow:none}
.course:hover{border-color:${p.accent2}88}
.c-ic{background:linear-gradient(135deg,${p.accent}55,${p.accent2}33)}
.chips span{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.1)}
.c-price{color:#fff}
.sched{background:linear-gradient(135deg,${p.accent},${p.accent2})}
.why{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
.c-row{background:rgba(255,255,255,.05)!important;box-shadow:none!important}
.btn.ghost{background:transparent!important;color:#fff!important;border-color:rgba(255,255,255,.35)!important}
.bar{background:#000;border:1px solid rgba(255,255,255,.12)}`;
    // yorqin
    return common + `
.hero{background:linear-gradient(180deg,${p.soft} 0%,${p.bg} 100%)}
h1{font-size:clamp(38px,7.4vw,66px)}
.collage{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;max-width:440px;margin:0 auto;width:100%}
.collage i{aspect-ratio:1;border-radius:${r}px;display:grid;place-items:center;font-style:normal;font-size:clamp(36px,6vw,54px);box-shadow:0 14px 30px rgba(0,0,0,.08);animation:pop .7s both}
.collage i:nth-child(odd){transform:rotate(-4deg)}.collage i:nth-child(even){transform:rotate(3deg) translateY(10px)}
${tints.map((t, i) => `.collage i:nth-child(${i + 1}),.courses .course:nth-child(6n+${i + 1}) .c-ic{background:${t}}`).join("\n")}
.course{border:2px solid ${p.soft}}.course:hover{transform:translateY(-4px)}
.steps li::before{background:${p.accent2};color:${p.dark}}`;
  }

  function buildCenter(d, c = {}, opts = {}) {
    const badge = opts.badge !== false, m = opts.media || {};
    const lay = LAYOUTS[opts.layout] ? opts.layout : "yorqin", ly = LAYOUTS[lay];
    const lang = LC[d.lang] ? d.lang : "uz", t = L[lang], k = (opts.kind === "sartarosh" ? LS : opts.kind === "menyu" ? LK : LC)[lang];
    let p = PALETTES[d.palette] && d.palette !== "charcoal" ? PALETTES[d.palette] : PALETTES.navy;
    if (lay === "jiddiy") p = { ...p, bg: "#fbfaf7", card: "#ffffff" };
    if (lay === "zamonaviy") p = { ...p, bg: p.dark, card: "rgba(255,255,255,.05)", ink: "#f6f3ee", muted: "#bdb7ae", soft: "rgba(255,255,255,.12)", accent: p.accent2, accent2: p.accent };
    const courses = d.courses || d.services || [], teachers = d.teachers || d.masters || [], sched = d.schedule || d.hours || "";
    const cats = (d.categories || []).filter(x => (x.items || []).length), nDish = cats.reduce((n, x) => n + x.items.length, 0);
    const anyHref = enrollHref(c, k.msgAny);
    const photo = (m.images || []).find(okImg);
    const brandIc = okImg(m.logo) ? `<img src="${m.logo}" alt="">` : `<i aria-hidden="true">${esc(d.emoji || k.icList)}</i>`;

    const factsList = [
      courses.length ? [k.icList, k.nCourses(courses.length)] : null,
      nDish ? [k.icList, k.nCourses(nDish)] : null,
      sched ? ["🕒", sched] : null,
      d.delivery ? ["🛵", d.delivery] : null,
      teachers.length ? [k.icPeople, k.nTeachers(teachers.length)] : null,
      c.address ? ["📍", c.address] : null
    ].filter(Boolean);
    const icons = [...courses, ...cats].map(x => x.icon).filter(Boolean).slice(0, 6);
    let visual;
    if (photo) visual = `<div class="hero-photo"><img src="${photo}" alt=""></div>`;
    else if (lay === "jiddiy") visual = factsList.length ? `<ul class="facts">${factsList.map(([i, x]) => `<li><span aria-hidden="true">${esc(i)}</span>${esc(x)}</li>`).join("")}</ul>` : "";
    else if (lay === "zamonaviy") visual = `<div class="orbit" aria-hidden="true"><b>${esc(d.emoji || k.icList)}</b>${icons.map((x, i) => { const a = (i / Math.max(icons.length, 1)) * 2 * Math.PI - Math.PI / 2; return `<i style="left:${(50 + Math.cos(a) * 44).toFixed(1)}%;top:${(50 + Math.sin(a) * 44).toFixed(1)}%;translate:-50% -50%;animation-delay:${(i * .7).toFixed(1)}s">${esc(x)}</i>`; }).join("")}</div>`;
    else visual = `<div class="collage" aria-hidden="true">${[...new Set([...icons, d.emoji || k.icList, ...k.fill])].slice(0, 6).map((x, i) => `<i style="animation-delay:${(i * .08).toFixed(2)}s">${esc(x)}</i>`).join("")}</div>`;

    // Navbat (faqat sartaroshxona): server mavjud joyni tekshirib beradi; shablon ham havola shaklini tekshiradi
    const okUrl = u => /^https?:\/\/[^\s"'<>\\]+$/.test(String(u || ""));
    const nv = opts.kind === "sartarosh" && c.navbat && okUrl(c.navbat.link) && okUrl(c.navbat.api) ? c.navbat : null;
    const btns = [
      nv ? `<a class="btn" href="${esc(nv.link)}" target="_blank" rel="noopener">🎫 ${esc(k.nvBtn)}</a>` : "",
      courses.length || cats.length ? `<a class="btn${nv ? " ghost" : ""}" href="#${k.id}">${esc(k.pick)}</a>` : "",
      nv ? "" : c.telegram ? `<a class="btn ghost" href="https://t.me/${esc(c.telegram)}" target="_blank" rel="noopener">✈️ Telegram</a>` : c.phone ? `<a class="btn ghost" href="tel:${esc(tel(c.phone))}">📞 ${esc(t.call)}</a>` : ""
    ].join("");
    let body = `<nav class="top"><a class="brand" href="#">${brandIc}<span>${esc(d.name)}</span></a>${anyHref ? `<a class="btn" href="${anyHref}"${ext(anyHref)}>${esc(k.enroll)}</a>` : ""}</nav>
<header class="hero split${photo ? " has-photo" : ""}"><div class="blob b1"></div><div class="blob b2"></div>
  <div class="hero-in"><div class="hero-copy"><span class="eyebrow">${esc(d.emoji || k.icList)} ${esc(d.tagline)}</span><h1>${esc(d.name)}</h1>${d.about ? `<p class="lead">${esc(d.about)}</p>` : ""}${btns ? `<div class="cta">${btns}</div>` : ""}</div>${visual}</div></header>`;
    if (nv) {
      const js = v => JSON.stringify(v).replace(/</g, "\\u003c");
      body += `<section class="nv rise" id="navbat"><div class="nv-in"><div class="nv-txt"><span class="kicker">🎫 ${esc(k.nvKick)}</span><h2>${esc(k.nvH)}</h2><p>${esc(k.nvP)}</p><p class="nv-live" id="nv-live" aria-live="polite" hidden></p></div><a class="btn" href="${esc(nv.link)}" target="_blank" rel="noopener">🎫 ${esc(k.nvBtn)}</a></div></section>
<script>(function(){var u=${js(nv.api)},L=${js({ now: k.nvNow, wait: k.nvWait, closed: k.nvClosed })},el=document.getElementById("nv-live");
function b(x){var e=document.createElement("b");e.textContent=String(x);return e}
function f(){fetch(u,{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){if(!j)return;el.textContent="";
if(!j.faol||!j.ochiq)el.textContent=L.closed;else el.append(L.now+": ",b(j.joriy||"—")," · "+L.wait+": ",b(Number(j.kutmoqda)||0));el.hidden=false}).catch(function(){})}
f();setInterval(f,30000)})();</script>`;
    }

    if (courses.length) body += `<section id="${k.id}"><span class="kicker">${esc(k.courses)}</span><h2>${esc(k.coursesH)}</h2><div class="courses${courses.length === 4 ? " n4" : ""}">${courses.map((x, i) => {
      const href = enrollHref(c, k.msg(x.title));
      const chips = [x.age ? `<span title="${esc(k.age)}">👤 ${esc(x.age)}</span>` : "", x.duration ? `<span title="${esc(k.dur)}">⏱ ${esc(x.duration)}</span>` : ""].join("");
      const foot = (x.price ? `<b class="c-price"><small>${esc(k.price)}</small>${esc(x.price)}</b>` : "<span></span>") + (href ? `<a class="btn sm" href="${href}"${ext(href)}>${esc(k.enroll)}</a>` : "");
      return `<article class="course rise" style="animation-delay:${(0.06 * i).toFixed(2)}s"><div class="c-top"><span class="c-ic" aria-hidden="true">${esc(x.icon)}</span><div style="min-width:0"><h3>${esc(x.title)}</h3>${chips ? `<div class="chips">${chips}</div>` : ""}</div></div>${x.text ? `<p>${esc(x.text)}</p>` : ""}${(x.points || []).length ? `<ul class="pts">${x.points.map(q => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}${x.price || href ? `<div class="c-foot">${foot}</div>` : ""}</article>`;
    }).join("")}</div></section>`;
    if (cats.length) body += `<section id="${k.id}"><span class="kicker">${esc(k.courses)}</span><h2>${esc(k.coursesH)}</h2>${cats.length > 1 ? `<nav class="tabs" aria-label="${esc(k.courses)}">${cats.map((x, i) => `<a href="#cat-${i}">${x.icon ? `${esc(x.icon)} ` : ""}${esc(x.title)}</a>`).join("")}</nav>` : ""}<div class="menu">${cats.map((x, ci) =>
      `<div class="cat rise" id="cat-${ci}"><h3>${x.icon ? `<span aria-hidden="true">${esc(x.icon)}</span>` : ""}${esc(x.title)}</h3><ul class="dishes">${x.items.map(i => {
        const href = enrollHref(c, k.msg(i.name));
        return `<li><div class="d-txt"><b>${esc(i.name)}</b>${i.desc ? `<small>${esc(i.desc)}</small>` : ""}</div><div class="d-end">${i.price ? `<span class="price">${esc(i.price)}</span>` : ""}${href ? `<a class="d-buy" href="${href}"${ext(href)} aria-label="${esc(k.enroll)}: ${esc(i.name)}">${esc(k.enroll)}</a>` : ""}</div></li>`;
      }).join("")}</ul></div>`).join("")}</div></section>`;
    if ((d.highlights || []).length) body += `<section class="why"><h2>${esc(k.why)}</h2><div class="grid">${cards(d.highlights, "hl")}</div></section>`;
    if (teachers.length) body += `<section id="ustozlar"><span class="kicker">${esc(k.teachers)}</span><h2>${esc(k.teachers)}</h2><div class="teachers">${teachers.map(x => `<div class="t-card rise"><span class="av" aria-hidden="true">${esc(first(x.name))}</span><div style="min-width:0"><b>${esc(x.name)}</b>${x.subject ? `<small>${esc(x.subject)}</small>` : ""}${x.note ? `<p>${esc(x.note)}</p>` : ""}</div></div>`).join("")}</div></section>`;
    const side = (sched ? `<span>🕒 ${esc(k.schedule)}</span><p>${esc(sched)}</p>` : "") + (d.delivery ? `<span${sched ? ' class="s2"' : ""}>🛵 ${esc(k.delivery || "")}</span><p>${esc(d.delivery)}</p>` : "");
    if ((d.steps || []).length || side) body += `<section><h2>${esc(k.steps)}</h2><div class="how">${(d.steps || []).length ? `<ol class="steps">${d.steps.map(x => `<li><div><b>${esc(x.icon)} ${esc(x.title)}</b>${x.text ? `<p>${esc(x.text)}</p>` : ""}</div></li>`).join("")}</ol>` : "<div></div>"}${side ? `<div class="sched">${side}</div>` : ""}</div></section>`;
    body += gallery(m, t) + videoBlock(m, t) + fileBlock(m, t);
    if ((d.faq || []).length) body += `<section><h2>${esc(k.faq)}</h2><div class="faq">${d.faq.map(x => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join("")}</div></section>`;
    if (anyHref) body += `<section class="end rise"><h2>${esc(d.name)}</h2><p>${esc(d.tagline)}</p><a class="btn" href="${anyHref}"${ext(anyHref)}>${esc(k.enroll)}</a></section>`;
    body += contactBlock(c, t);
    const fonts = [...new Set([ly.font, ly.body])].map(f => `family=${encodeURIComponent(f)}:wght@400;600;700;800${f === ly.font && ly.w > 800 ? ";900" : ""}`).join("&");
    return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.name)}</title>
<meta name="description" content="${esc(d.tagline)}">
<meta name="theme-color" content="${p.accent}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${fonts}&display=swap" rel="stylesheet">
<style>
${css(p, ly)}
${centerCss(p, ly, lay)}
</style>
</head>
<body class="ly-${lay}">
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
.cover:not(.end)[style]{background:linear-gradient(180deg,rgba(0,0,0,.6),rgba(0,0,0,.85)),var(--bg) center/cover}.cover h1,.cover .tg{text-shadow:0 4px 24px rgba(0,0,0,.45)}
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

  // Ichki yordamchilar — studio-video.js ishlatadi
  const _h = { okImg, loadImg, loadFont, rr, wrap, fitText };
  const api = { buildSite, buildSlides, drawPost, PALETTES, STYLES, LAYOUTS, LC, LS, LK, esc, _h };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StudioTemplate = api;
})(typeof window !== "undefined" ? window : globalThis);
