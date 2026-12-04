// Reels 28 seriya «2045-yildan xat» — umumiy yordamchilar (baza.js dan keyin ulanadi). Har kadr faqat t ga bog'liq.
(function () {
  let s = 2045; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const box = document.getElementById("stars"), st = [];
  for (let i = 0; i < 110; i++) {
    const e = document.createElement("i"), r = 1.5 + rnd() * 4;
    e.style.cssText = `left:${rnd() * 1200}px;top:${rnd() * 2600}px;width:${r}px;height:${r}px`;
    box.appendChild(e); st.push([e, rnd() * 6.28, .6 + rnd() * 1.8, .25 + rnd() * .6, 6 + rnd() * 16]);
  }
  window.stars = t => st.forEach(([e, ph, f, a, v]) => { e.style.opacity = (a * (.55 + .45 * Math.sin(t * f + ph))).toFixed(3); e.style.transform = `translate3d(0,${(-t * v).toFixed(2)}px,0)`; });
})();
// Panel: paydo bo'lish / ketish (yuqoriga yengil suzib)
function show(el, t, a, b, from = 90, scaleFrom = .92) {
  const p = ease(lin(t, a, a + .45)) * (1 - ease(lin(t, b - .35, b)));
  el.style.opacity = p;
  el.style.transform = `translate(-50%,-50%) translateY(${(1 - p) * from}px) scale(${scaleFrom + (1 - scaleFrom) * p}) ${fl(t, a)}`;
  return p;
}
// Vaqt glitch'i: matnni rang bo'yicha ajratib titratadi
function glitchText(el, t, a, b) {
  const on = t >= a && t < b, k = on ? Math.max(0, Math.sin(t * 53) * Math.sin(t * 17)) : 0;
  el.style.textShadow = on ? `${(k * 14).toFixed(1)}px 0 rgba(255,60,90,.85), ${(-k * 14).toFixed(1)}px 0 rgba(60,200,255,.85)` : "none";
  el.style.transform += on ? ` translateX(${(Math.sin(t * 91) * k * 10).toFixed(1)}px)` : "";
}
// Konvertni ochish: muhr kichrayadi, qopqoq ko'tariladi
function envOpen(el, t, a) {
  const p = ease(lin(t, a, a + .5));
  const seal = el.querySelector(".seal"); if (seal) { seal.style.transform = `translate(-50%,-50%) scale(${1 - p}) rotate(${p * 90}deg)`; }
  el.style.setProperty("--o", p);
  return p;
}
function common(t, from, to) {   // fon ham sekin kattalashadi — kadr hech qachon qotib qolmaydi
  ambient(t); stars(t); subtitle(t, from, to);
  document.getElementById("bg").style.transform += ` scale(${(1 + t * .004).toFixed(4)}) rotate(${(Math.sin(t * .2) * .6).toFixed(3)}deg)`;
}
