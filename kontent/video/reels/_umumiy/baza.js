// Reels 25–27 umumiy yordamchilar: vaqtga bog'liq animatsiya (har kadr faqat t ga bog'liq)
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lin = (t, a, b) => cl((t - a) / (b - a));
const ease = x => 1 - Math.pow(1 - x, 3);
const back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const $ = id => document.getElementById(id);
let B = {}; window.setBeats = b => (B = b);
function panel(el, t, a, b, rot = 0) {
  const p = ease(lin(t, a, a + .4)) * (1 - ease(lin(t, b - .3, b)));
  el.style.opacity = p; el.style.transform = `translate(-50%,-50%) translateY(${(1 - p) * 110}px) rotate(${(1 - p) * rot}deg) scale(${.92 + .08 * p})`;
  return p;
}
const pop = (el, t, a, from = 30) => { const p = lin(t, a, a + .3); el.style.opacity = ease(p); el.style.transform = `translateY(${(1 - ease(p)) * from}px) scale(${.9 + .1 * back(p)})`; };
function chips(t, list) {   // list: [[matn, boshi, oxiri], ...]
  let c = 0; for (const [txt, a, b] of list) if (t >= a && t < b) { $("chip").textContent = txt; c = ease(lin(t, a, a + .3)) * (1 - ease(lin(t, b - .25, b))); }
  $("chip").style.opacity = c;
}
function subtitle(t, from, to) {
  const s = (B.subs || []).filter(x => t >= x.t && t < x.e).pop(), sub = $("sub");
  sub.firstChild.textContent = s ? s.text : "";
  sub.style.opacity = s && t >= from && t < to ? ease(lin(t, s.t, s.t + .2)) : 0;
}
function typed(el, text, t, a, b) { const n = Math.round(text.length * lin(t, a, b)); el.textContent = text.slice(0, n); el.classList.toggle("caret", t >= a - .2 && t < b + .15); }
window.ready = new Promise(r => addEventListener("load", () => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.complete ? 1 : new Promise(q => (i.onload = q)))]).then(() => r(true))));
