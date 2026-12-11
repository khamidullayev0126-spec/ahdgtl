// Admin panel: AI studiya, Manbalar, Promokodlar, Yangiliklar, Kontent kalendari, Jamoa va tarix.
// admin.js dagi api(), h(), kpi(), sum(), esc(), toast(), fmtDate(), fmtDay(), SERVICES_LIST dan foydalanadi. Server: marketing.js.
(function () {
  const $ = id => document.getElementById(id);
  const R = window.EXTRA_RENDER;
  const SRC_NAME = { instagram: "Instagram", telegram: "Telegram", youtube: "YouTube", tiktok: "TikTok", facebook: "Facebook", google: "Google", linkedin: "LinkedIn", ilova: "Ilova", boshqa: "Boshqa" };
  const KIND = { video: "🎬 Video", vizitka: "💳 Vizitka", menyu: "🍽 Menyu", dokon: "🛍 Do'kon", markaz: "🎓 O'quv markazi", sartarosh: "💈 Sartaroshxona", post: "🖼 Post (olib tashlangan)", slayd: "📊 Slayd (olib tashlangan)" };
  const CAL_T = { reels: "🎬 Reels", post: "🖼 Post", karusel: "🗂 Karusel", stories: "⏱ Stories", youtube: "▶️ YouTube", boshqa: "📌 Boshqa" };
  const CAL_S = { reja: "Reja", yasalmoqda: "Yasalmoqda", tayyor: "Tayyor", joylandi: "Joylandi" };
  const PLAT = ["instagram", "telegram", "youtube", "tiktok", "facebook", "linkedin", "boshqa"];
  const table = (head, rows, empty) => rows.length
    ? h("table", { class: "table" }, h("thead", {}, h("tr", {}, head.map(([t, num]) => h("th", num ? { class: "num" } : {}, t)))), h("tbody", {}, rows))
    : h("p", { class: "empty" }, empty);
  const td = (x, num) => h("td", num ? { class: "num" } : {}, x);
  // Ikki marta bosiladigan xavfli tugma (tasodifan o'chmasin)
  function confirmBtn(label, onOk) {
    const b = h("button", { class: "btn btn-danger btn-sm", type: "button" }, label);
    b.addEventListener("click", () => {
      if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Rostdanmi?"; setTimeout(() => { b.dataset.confirm = ""; b.textContent = label; }, 3000); return; }
      onOk();
    });
    return b;
  }
  const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message || "Xatolik"); } };

  // ================= AI studiya =================
  R.studio = guard(async () => {
    const d = await api("api/admin/studio"), m = new Date().toISOString().slice(0, 7), cur = d.months.find(x => x.month === m) || {};
    const monthTotal = d.kinds.reduce((a, k) => a + (cur[k] || 0), 0);
    $("st-kpis").replaceChildren(
      kpi({ label: "Foydalanuvchilar", value: String(d.users), sub: "studiyani ishlatganlar", icon: "bolt", tone: "t-violet" }),
      kpi({ label: "Bu oy yaratildi", value: String(monthTotal), sub: `bepul ${cur.src_free || 0} · obuna ${cur.src_plan || 0} · kredit ${cur.src_credit || 0}`, icon: "bag", tone: "t-info" }),
      kpi({ label: "Kredit sotuvi", value: short(d.creditSales.revenue), unit: "so'm", sub: `${d.creditSales.orders} ta to'langan · ${d.creditSales.unpaid} ta kutilmoqda`, icon: "cash", tone: "t-ok" }),
      kpi({ label: "AI xarajati (bu oy)", value: "$" + d.spendUsd.toFixed(2), sub: `chegara $${d.budgetUsd} · ovoz ${short(d.ttsChars)}/${short(d.ttsCap)} belgi · qoldiq kredit ${d.credits}`, icon: "clock", tone: d.spendUsd > d.budgetUsd * .8 ? "t-bad" : "t-warn" }));
    const head = [["Oy"], ...d.kinds.map(k => [KIND[k] || k, 1]), ["Bepul", 1], ["Obuna", 1], ["Kredit", 1]];
    $("st-months").replaceChildren(table(head, d.months.slice().reverse().map(r => h("tr", {}, td(r.month), d.kinds.map(k => td(String(r[k] || 0), 1)), td(String(r.src_free || 0), 1), td(String(r.src_plan || 0), 1), td(String(r.src_credit || 0), 1))), "Hali yaratish yo'q."));
    const maxF = Math.max(1, d.users * 3);
    $("st-free").replaceChildren(...d.kinds.map(k => h("div", { class: "bar-row" }, h("div", { class: "bar-row-h" }, h("b", {}, KIND[k] || k), h("span", {}, `${d.free[k] || 0} ta`)),
      h("div", { class: "track" }, h("i", { style: `width:${Math.round(100 * (d.free[k] || 0) / maxF)}%` })))));
    $("st-cancels").replaceChildren(table([["Sana"], ["Foydalanuvchi"], ["Kreditlar", 1]], d.cancels.map(c => h("tr", {}, td(fmtDate(c.at)), td(h("span", {}, c.user, h("small", { class: "muted" }, " · ID " + c.userId))), td(String(c.credits), 1))), "Bekor qilish so'rovi yo'q."));
  });

  // ================= Manbalar =================
  let srcDays = 30;
  $("src-range").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; srcDays = Number(b.dataset.d); [...$("src-range").children].forEach(x => x.classList.toggle("on", x === b)); R.sources(); });
  R.sources = guard(async () => {
    const { rows } = await api("api/admin/sources?days=" + srcDays);
    const tot = rows.reduce((a, r) => ({ v: a.v + r.visits, o: a.o + r.orders, p: a.p + r.paidOrders, s: a.s + r.revenue }), { v: 0, o: 0, p: 0, s: 0 });
    const best = rows.filter(r => !["noma'lum", "qolda"].includes(r.src)).sort((a, b) => b.orders - a.orders)[0];
    $("src-kpis").replaceChildren(
      kpi({ label: "Tashriflar", value: String(tot.v), sub: `oxirgi ${srcDays} kun`, icon: "bolt", tone: "t-info" }),
      kpi({ label: "Buyurtmalar", value: String(tot.o), sub: tot.v ? `konversiya ${(100 * tot.o / tot.v).toFixed(1)}%` : "—", icon: "bag", tone: "t-violet" }),
      kpi({ label: "Tushum", value: short(tot.s), unit: "so'm", sub: `${tot.p} ta to'langan buyurtma`, icon: "cash", tone: "t-ok" }),
      kpi({ label: "Eng yaxshi manba", value: best ? best.name : "—", sub: best ? `${best.orders} ta buyurtma` : "ma'lumot yig'ilyapti", icon: "card", tone: "t-accent" }));
    $("src-table").replaceChildren(table([["Manba"], ["Tashrif", 1], ["Buyurtma", 1], ["Konversiya", 1], ["To'langan", 1], ["Tushum", 1]],
      rows.map(r => h("tr", {}, td(h("b", {}, r.name)), td(String(r.visits), 1), td(String(r.orders), 1), td(r.visits ? (100 * r.orders / r.visits).toFixed(1) + "%" : "—", 1), td(String(r.paidOrders), 1), td(sum(r.revenue) + " so'm", 1))),
      "Hali ma'lumot yo'q. Kuzatiladigan havolani (pastda) Instagram va Telegram'ga qo'ying."));
  });
  // Kuzatiladigan havola
  const pick = $("src-pick");
  pick.replaceChildren(...["instagram", "telegram", "youtube", "tiktok", "facebook", "linkedin"].map(k => h("option", { value: k }, SRC_NAME[k])));
  const makeLink = () => { const p = $("src-page").value, [path, hash] = p.split("#"); $("src-link").value = `${location.origin}${path}?ref=${pick.value}${hash ? "#" + hash : ""}`; };
  pick.addEventListener("change", makeLink); $("src-page").addEventListener("change", makeLink); makeLink();
  $("src-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("src-link").value); toast("Havola nusxalandi"); } catch { $("src-link").select(); } });

  // ================= Promokodlar =================
  $("pr-svcs").replaceChildren(...SERVICES_LIST.filter(s => !s.hidden || s.group === "credit").map(s => h("label", {}, h("input", { type: "checkbox", value: s.id }), s.name)));
  $("pr-form").addEventListener("submit", guard(async e => {
    e.preventDefault();
    const body = { code: $("pr-code").value, percent: $("pr-pct").value, maxUses: $("pr-max").value, expiresAt: $("pr-exp").value, note: $("pr-note").value,
      services: [...$("pr-svcs").querySelectorAll("input:checked")].map(i => i.value) };
    await api("api/admin/promos", { method: "POST", body: JSON.stringify(body) });
    $("pr-form").reset(); $("pr-pct").value = 10; $("pr-max").value = 0; toast("Promokod yaratildi"); R.promos();
  }));
  R.promos = guard(async () => {
    const list = await api("api/admin/promos"), today = new Date().toISOString().slice(0, 10);
    $("pr-table").replaceChildren(table([["Kod"], ["Chegirma", 1], ["To'langan", 1], ["Muddat"], ["Xizmatlar"], ["Chegirma summasi", 1], ["Holat"], [""]], list.map(p => {
      const expired = p.expiresAt && p.expiresAt < today, full = p.maxUses && p.used >= p.maxUses;
      const st = !p.active ? ["off", "O'chiq"] : expired ? ["off", "Muddati o'tgan"] : full ? ["off", "Limit tugagan"] : ["on", "Faol"];
      const toggle = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, p.active ? "O'chirish" : "Yoqish");
      toggle.addEventListener("click", guard(async () => { await api("api/admin/promos/" + p.code, { method: "PATCH", body: JSON.stringify({ active: !p.active }) }); R.promos(); }));
      return h("tr", {}, td(h("span", {}, h("b", {}, p.code), p.note ? h("small", { class: "muted", style: "display:block" }, p.note) : "")), td(p.percent + "%", 1),
        td(h("span", {}, `${p.used}${p.maxUses ? " / " + p.maxUses : ""}`, p.pending ? h("small", { class: "muted", style: "display:block" }, `+${p.pending} to'lanmagan`) : ""), 1), td(p.expiresAt ? fmtDay(p.expiresAt) : "muddatsiz"),
        td(p.services.length ? p.services.map(id => (SERVICES_LIST.find(s => s.id === id) || {}).name || id).join(", ") : "hammasi"),
        td(sum(p.stats.discount) + " so'm", 1), td(h("span", { class: "pill " + st[0] }, st[1])),
        td(h("div", { class: "mk-actions" }, toggle, confirmBtn("O'chirib tashlash", guard(async () => { await api("api/admin/promos/" + p.code, { method: "DELETE" }); R.promos(); })))));
    }), "Hali promokod yo'q."));
  });

  // ================= Yangiliklar =================
  let nwEdit = null;
  const nwFields = () => ({ date: $("nw-date").value, icon: $("nw-icon").value, link: $("nw-link").value, hidden: $("nw-hidden").checked,
    title: { uz: $("nw-t-uz").value, ru: $("nw-t-ru").value, en: $("nw-t-en").value }, text: { uz: $("nw-x-uz").value, ru: $("nw-x-ru").value, en: $("nw-x-en").value },
    linkText: { uz: $("nw-l-uz").value, ru: $("nw-l-ru").value, en: $("nw-l-en").value } });
  function nwFill(n) {
    nwEdit = n ? n.id : null;
    $("nw-date").value = n ? n.date : new Date().toISOString().slice(0, 10); $("nw-icon").value = n ? n.icon : "📰"; $("nw-link").value = n ? n.link : ""; $("nw-hidden").checked = !!(n && n.hidden);
    for (const l of ["uz", "ru", "en"]) { $("nw-t-" + l).value = n ? n.title[l] : ""; $("nw-x-" + l).value = n ? n.text[l] : ""; $("nw-l-" + l).value = n ? (n.linkText || {})[l] || "" : ""; }
    $("nw-title").textContent = n ? "Yangilikni tahrirlash" : "Yangilik qo'shish"; $("nw-save").textContent = n ? "💾 Saqlash" : "+ Yangilik qo'shish"; $("nw-cancel").hidden = !n;
  }
  nwFill(null);
  $("nw-cancel").addEventListener("click", () => nwFill(null));
  $("nw-form").addEventListener("submit", guard(async e => {
    e.preventDefault();
    await api(nwEdit ? "api/admin/news/" + nwEdit : "api/admin/news", { method: nwEdit ? "PUT" : "POST", body: JSON.stringify(nwFields()) });
    toast(nwEdit ? "Saqlandi" : "Yangilik qo'shildi — saytda chiqdi"); nwFill(null); R.news();
  }));
  R.news = guard(async () => {
    const list = await api("api/admin/news");
    $("nw-table").replaceChildren(table([["Sana"], ["Yangilik"], ["Tillar"], ["Holat"], [""]], list.map(n => {
      const edit = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "Tahrirlash");
      edit.addEventListener("click", () => { nwFill(n); scrollTo({ top: 0, behavior: "smooth" }); });
      const hide = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, n.hidden ? "Ko'rsatish" : "Yashirish");
      hide.addEventListener("click", guard(async () => { await api("api/admin/news/" + n.id, { method: "PUT", body: JSON.stringify({ ...n, hidden: !n.hidden }) }); R.news(); }));
      return h("tr", {}, td(fmtDay(n.date)), td(h("span", {}, `${n.icon} `, h("b", {}, n.title.uz), h("small", { class: "muted", style: "display:block" }, n.text.uz))),
        td(["uz", ...["ru", "en"].filter(l => n.title[l])].join(" · ")), td(h("span", { class: "pill " + (n.hidden ? "off" : "on") }, n.hidden ? "Yashirin" : "Saytda")),
        td(h("div", { class: "mk-actions" }, edit, hide, confirmBtn("O'chirish", guard(async () => { await api("api/admin/news/" + n.id, { method: "DELETE" }); if (nwEdit === n.id) nwFill(null); R.news(); })))));
    }), "Paneldan hali yangilik qo'shilmagan."));
  });

  // ================= Kontent kalendari =================
  let calEdit = null, calFilter = "all", calData = null;
  $("cal-type").replaceChildren(...Object.entries(CAL_T).map(([k, v]) => h("option", { value: k }, v)));
  $("cal-plat").replaceChildren(...PLAT.map(k => h("option", { value: k }, SRC_NAME[k] || k)));
  $("cal-status").replaceChildren(...Object.entries(CAL_S).map(([k, v]) => h("option", { value: k }, v)));
  function calFill(it) {
    calEdit = it ? it.id : null;
    $("cal-date").value = it ? it.date : ""; $("cal-type").value = it ? it.type : "reels"; $("cal-plat").value = it ? it.platform : "instagram";
    $("cal-status").value = it ? it.status : "reja"; $("cal-title").value = it ? it.title : ""; $("cal-link").value = it ? it.link : ""; $("cal-note").value = it ? it.note : "";
    $("cal-ftitle").textContent = it ? "Rejani tahrirlash" : "Reja qo'shish"; $("cal-save").textContent = it ? "💾 Saqlash" : "+ Qo'shish"; $("cal-cancel").hidden = !it;
  }
  calFill(null);
  $("cal-cancel").addEventListener("click", () => calFill(null));
  $("cal-form").addEventListener("submit", guard(async e => {
    e.preventDefault();
    const body = { date: $("cal-date").value, type: $("cal-type").value, platform: $("cal-plat").value, status: $("cal-status").value, title: $("cal-title").value, link: $("cal-link").value, note: $("cal-note").value };
    await api(calEdit ? "api/admin/calendar/" + calEdit : "api/admin/calendar", { method: calEdit ? "PUT" : "POST", body: JSON.stringify(body) });
    toast("Saqlandi"); calFill(null); R.calendar();
  }));
  $("cal-chips").addEventListener("click", e => { const c = e.target.closest("[data-f]"); if (!c) return; calFilter = c.dataset.f; drawCal(); });
  function drawCal() {
    const items = calData.items, today = new Date().toISOString().slice(0, 10), cnt = s => items.filter(x => x.status === s).length;
    const week = items.filter(x => x.date && x.date >= today && x.date <= new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10));
    $("cal-kpis").replaceChildren(
      kpi({ label: "Shu hafta", value: String(week.length), sub: week.filter(x => x.status === "joylandi").length + " tasi joylandi", icon: "clock", tone: "t-info" }),
      kpi({ label: "Rejada", value: String(cnt("reja") + cnt("yasalmoqda")), sub: `${cnt("yasalmoqda")} tasi yasalmoqda`, icon: "bolt", tone: "t-warn" }),
      kpi({ label: "Tayyor", value: String(cnt("tayyor")), sub: "joylashni kutyapti", icon: "card", tone: "t-violet" }),
      kpi({ label: "Joylandi", value: String(cnt("joylandi")), sub: "jami", icon: "bag", tone: "t-ok" }));
    $("cal-chips").replaceChildren(...[["all", "Hammasi", items.length], ...Object.entries(CAL_S).map(([k, v]) => [k, v, cnt(k)])].map(([k, v, n]) => h("button", { class: "chip" + (calFilter === k ? " on" : ""), type: "button", "data-f": k }, v, h("em", {}, String(n)))));
    const list = items.filter(x => calFilter === "all" || x.status === calFilter);
    $("cal-table").replaceChildren(table([["Sana"], ["Tur"], ["Nima haqida"], ["Platforma"], ["Holat"], [""]], list.map(it => {
      const sel = h("select", { class: "st-select" }, ...Object.entries(CAL_S).map(([k, v]) => { const o = h("option", { value: k }, v); if (k === it.status) o.selected = true; return o; }));
      sel.addEventListener("change", guard(async () => { await api("api/admin/calendar/" + it.id, { method: "PUT", body: JSON.stringify({ status: sel.value }) }); R.calendar(); }));
      const edit = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "Tahrirlash");
      edit.addEventListener("click", () => { calFill(it); scrollTo({ top: 0, behavior: "smooth" }); });
      return h("tr", it.date && it.date < today && it.status === "joylandi" ? { class: "mk-past" } : {}, td(it.date ? fmtDay(it.date) : "—"), td(CAL_T[it.type] || it.type),
        td(h("span", {}, h("b", {}, it.title), it.note ? h("small", { class: "muted", style: "display:block" }, it.note) : "", it.link ? h("a", { class: "link", href: it.link, target: "_blank", rel: "noopener" }, "Havola ↗") : "")),
        td(SRC_NAME[it.platform] || it.platform), td(sel),
        td(h("div", { class: "mk-actions" }, edit, confirmBtn("O'chirish", guard(async () => { await api("api/admin/calendar/" + it.id, { method: "DELETE" }); R.calendar(); })))));
    }), "Bu holatda reja yo'q."));
  }
  R.calendar = guard(async () => { calData = await api("api/admin/calendar"); drawCal(); });

  // ================= Jamoa va tarix =================
  R.team = guard(async () => {
    const d = await api("api/admin/team");
    $("tm-admins").replaceChildren(...d.admins.map(a => h("div", { class: "mk-member" }, h("span", { class: "avatar" }, initials(a.name)), h("span", {}, h("b", {}, a.name), h("small", {}, `${a.role} · ID ${a.id}`)))));
    $("tm-log").replaceChildren(table([["Vaqt"], ["Kim"], ["Amal"], ["So'rov"]], d.log.map(l => h("tr", {}, td(fmtDate(l.at)), td(l.name || l.who), td(l.action), td(h("code", {}, l.path)))), "Hali o'zgarish yo'q."));
  });

  // Panel ochilgan bo'limni chizish (admin.js render() ham chaqiradi)
  const v = location.hash.slice(1); if (R[v] && !document.getElementById("orders-box").hidden) R[v]();
})();
