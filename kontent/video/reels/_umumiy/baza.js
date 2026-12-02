// Reels 25–27 umumiy yordamchilar: vaqtga bog'liq animatsiya (har kadr faqat t ga bog'liq)
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lin = (t, a, b) => cl((t - a) / (b - a));
const ease = x => 1 - Math.pow(1 - x, 3);
const back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const $ = id => document.getElementById(id);
let B = {}; window.setBeats = b => (B = b);
// Doimiy yengil harakat: hech bir kadr «qotib» qolmasin (karta suzadi, sekin kattalashadi)
const fl = (t, a = 0) => `translateY(${Math.sin(t * 1.7 + a) * 9}px) rotate(${Math.sin(t * .95 + a) * .45}deg) scale(${1 + .018 * Math.sin(t * .8 + a) + .02 * lin(t, a, a + 4)})`;
function panel(el, t, a, b, rot = 0) {
  const p = ease(lin(t, a, a + .4)) * (1 - ease(lin(t, b - .3, b)));
  el.style.opacity = p; el.style.transform = `translate(-50%,-50%) translateY(${(1 - p) * 110}px) rotate(${(1 - p) * rot}deg) scale(${.92 + .08 * p}) ${fl(t, a)}`;
  return p;
}
function ambient(t) {   // fon doiralari va to'r sekin siljiydi, yorliq yengil tebranadi
  const bg = $("bg"); bg.style.transform = `translate(${Math.sin(t * .45) * 22}px, ${Math.cos(t * .38) * 18}px) scale(${1.03 + .012 * Math.sin(t * .6)})`;
  const ch = $("chip"); if (ch) ch.style.transform = `translateX(-50%) translateY(${Math.sin(t * 2.2) * 5}px)`;
}
const pop = (el, t, a, from = 30) => { const p = lin(t, a, a + .3); el.style.opacity = ease(p); el.style.transform = `translateY(${(1 - ease(p)) * from}px) scale(${.9 + .1 * back(p)})`; };
function chips(t, list) {   // list: [[matn, boshi, oxiri], ...]
  let c = 0; for (const [txt, a, b] of list) if (t >= a && t < b) { $("chip").textContent = txt; c = ease(lin(t, a, a + .3)) * (1 - ease(lin(t, b - .25, b))); }
  $("chip").style.opacity = c;
}
// Subtitr: diktor aytayotgan so'z rangli (so'z vaqti — gap ichida harflar soniga qarab)
function subtitle(t, from, to) {
  const s = (B.subs || []).filter(x => t >= x.t && t < x.e).pop(), sub = $("sub");
  if (!s) { sub.style.opacity = 0; return; }
  const ws = s.text.split(" "), tot = ws.reduce((n, w) => n + w.length + 1, 0), k = lin(t, s.t, s.e - .15) * tot;
  let acc = 0, cur = -1; ws.forEach((w, i) => { if (acc <= k) cur = i; acc += w.length + 1; });
  sub.firstChild.innerHTML = ws.map((w, i) => `<b style="color:${i === cur ? "#ffc6a5" : i < cur ? "#f5ead8" : "rgba(245,234,216,.55)"};display:inline-block;margin:0 .14em;transform:scale(${i === cur ? 1.06 : 1})">${w.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))}</b>`).join("");
  sub.style.opacity = t >= from && t < to ? ease(lin(t, s.t, s.t + .2)) : 0;
  sub.style.transform = `translateY(${Math.sin(t * 2) * 3}px)`;
}
function typed(el, text, t, a, b) { const n = Math.round(text.length * lin(t, a, b)); el.textContent = text.slice(0, n); el.classList.toggle("caret", t >= a - .2 && t < b + .15); }
window.ready = new Promise(r => addEventListener("load", () => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.complete ? 1 : new Promise(q => (i.onload = q)))]).then(() => r(true))));
