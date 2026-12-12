// Qayta ishlatiladigan personajlar: Ali va Vali (kodda chizilgan SVG — kredit sarflanmaydi).
// Ishlatish:  const ali = Personaj.qoy($("joy"), "ali", { qish: true, sumka: true });
//             ali.poza(t, { kayfiyat: "xursand", yur: 1.6, qolR: 150, titra: 1, bosh: 5 });
// Kayfiyatlar: oddiy, xursand, xafa, hayron, muzlagan, uyqu, zerikkan
// Har kadr faqat t ga bog'liq (render.js kadrma-kadr suratga oladi).
(function () {
  const S = "#201e1d"; // chiziq rangi (Reels uslubi: qalin qora chiziq)
  const TUR = {
    ali: { ism: "Ali", teri: "#f2c59f", soch: "#2b211c", kiyim: "#f08a3c", kiyimQ: "#c96a24", shim: "#2f3e63", oyoq: "#201e1d",
      shapka: "#ffcf4a", shapkaQ: "#e9a91c", sharf: "#e5484d", sumka: "#56633f", kozoynak: false, soch_tur: "tik", tez: 0 },
    vali: { ism: "Vali", teri: "#d9a179", soch: "#4a2f22", kiyim: "#3b82c4", kiyimQ: "#2a5f94", shim: "#3a3532", oyoq: "#201e1d",
      shapka: "#e5484d", shapkaQ: "#b8323a", sharf: "#ffcf4a", sumka: "#7a4f9a", kozoynak: true, soch_tur: "jingalak", tez: 1.7 },
  };

  function soch(c) {
    if (c.soch_tur === "tik")
      return `<path d="M96,196 Q96,92 200,90 Q304,92 304,196 Q290,150 262,138 L254,150 L236,126 L218,148 L200,122 L182,148 L164,126 L148,150 L138,134 Q108,156 96,196 Z" fill="${c.soch}" stroke="${S}" stroke-width="6" stroke-linejoin="round"/>`;
    let o = `<path d="M98,196 Q98,96 200,94 Q302,96 302,196 Q250,150 200,152 Q150,150 98,196 Z" fill="${c.soch}" stroke="${S}" stroke-width="6"/>`;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.08 + i * 0.105), x = 200 + Math.cos(a) * 100, y = 196 + Math.sin(a) * 100;
      o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="28" fill="${c.soch}" stroke="${S}" stroke-width="6"/>`;
    }
    return o + `<path d="M104,190 Q200,120 296,190 L296,170 Q200,92 104,170 Z" fill="${c.soch}"/>`;
  }

  function svg(c, o) {
    const qish = !!o.qish, sumka = !!o.sumka;
    const qolRang = qish ? c.sharf : c.teri;
    return `<svg viewBox="0 0 400 700" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible">
<ellipse class="soya" cx="200" cy="660" rx="112" ry="14" fill="rgba(32,30,29,.16)"/>
<g class="tana">
 ${sumka ? `<rect x="104" y="330" width="192" height="150" rx="34" fill="${c.sumka}" stroke="${S}" stroke-width="6"/>` : ""}
 <g class="oyoqL"><rect x="152" y="480" width="40" height="150" rx="16" fill="${c.shim}" stroke="${S}" stroke-width="6"/><rect x="134" y="618" width="62" height="32" rx="15" fill="${c.oyoq}"/></g>
 <g class="oyoqR"><rect x="208" y="480" width="40" height="150" rx="16" fill="${c.shim}" stroke="${S}" stroke-width="6"/><rect x="204" y="618" width="62" height="32" rx="15" fill="${c.oyoq}"/></g>
 <g class="qolL"><rect x="98" y="316" width="46" height="152" rx="23" fill="${c.kiyim}" stroke="${S}" stroke-width="6"/><circle cx="121" cy="476" r="23" fill="${qolRang}" stroke="${S}" stroke-width="6"/></g>
 <g class="qolR"><rect x="256" y="316" width="46" height="152" rx="23" fill="${c.kiyim}" stroke="${S}" stroke-width="6"/><circle cx="279" cy="476" r="23" fill="${qolRang}" stroke="${S}" stroke-width="6"/></g>
 <path d="M114,362 Q114,310 166,310 L234,310 Q286,310 286,362 L286,492 Q286,508 270,508 L130,508 Q114,508 114,492 Z" fill="${c.kiyim}" stroke="${S}" stroke-width="6" stroke-linejoin="round"/>
 <path d="M150,478 L162,432 L238,432 L250,478" fill="none" stroke="${c.kiyimQ}" stroke-width="6" stroke-linecap="round"/>
 <path d="M200,330 L200,425" stroke="${c.kiyimQ}" stroke-width="5" stroke-linecap="round"/>
 ${sumka ? `<rect x="134" y="312" width="16" height="122" rx="6" fill="${c.sumka}" stroke="${S}" stroke-width="4"/><rect x="250" y="312" width="16" height="122" rx="6" fill="${c.sumka}" stroke="${S}" stroke-width="4"/>` : ""}
 <g class="bosh">
  <rect x="180" y="288" width="40" height="34" fill="${c.teri}" stroke="${S}" stroke-width="6"/>
  <circle cx="96" cy="214" r="22" fill="${c.teri}" stroke="${S}" stroke-width="6"/><circle cx="304" cy="214" r="22" fill="${c.teri}" stroke="${S}" stroke-width="6"/>
  <circle cx="200" cy="200" r="106" fill="${c.teri}" stroke="${S}" stroke-width="6"/>
  ${qish ? "" : soch(c)}
  <g class="lunj"><circle cx="134" cy="252" r="17" fill="#ff8f7a" opacity=".45"/><circle cx="266" cy="252" r="17" fill="#ff8f7a" opacity=".45"/></g>
  <g class="koz-oddiy"><g class="qorachiq"><ellipse cx="160" cy="215" rx="12" ry="16" fill="${S}"/><circle cx="164" cy="209" r="4.5" fill="#fff"/><ellipse cx="240" cy="215" rx="12" ry="16" fill="${S}"/><circle cx="244" cy="209" r="4.5" fill="#fff"/></g>
   <g class="qovoq" style="display:none"><path d="M144,214 A16,17 0 0 1 176,214 Z" fill="${c.teri}" stroke="${S}" stroke-width="5"/><path d="M224,214 A16,17 0 0 1 256,214 Z" fill="${c.teri}" stroke="${S}" stroke-width="5"/></g></g>
  <g class="koz-xursand" style="display:none" fill="none" stroke="${S}" stroke-width="7" stroke-linecap="round"><path d="M146,222 Q160,202 174,222"/><path d="M226,222 Q240,202 254,222"/></g>
  <g class="koz-yumuq" style="display:none" fill="none" stroke="${S}" stroke-width="7" stroke-linecap="round"><path d="M146,214 Q160,226 174,214"/><path d="M226,214 Q240,226 254,214"/></g>
  <g class="koz-katta" style="display:none"><circle cx="160" cy="212" r="20" fill="#fff" stroke="${S}" stroke-width="5"/><circle cx="160" cy="214" r="9" fill="${S}"/><circle cx="240" cy="212" r="20" fill="#fff" stroke="${S}" stroke-width="5"/><circle cx="240" cy="214" r="9" fill="${S}"/></g>
  <g class="koz-qisiq" style="display:none" fill="none" stroke="${S}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M148,204 L172,215 L148,226"/><path d="M252,204 L228,215 L252,226"/></g>
  ${c.kozoynak ? `<g fill="rgba(255,255,255,.22)" stroke="${S}" stroke-width="6"><circle cx="160" cy="214" r="28"/><circle cx="240" cy="214" r="28"/><path d="M188,212 Q200,204 212,212" fill="none"/></g>` : ""}
  <path class="qoshL" d="M142,178 L178,178" stroke="${S}" stroke-width="8" stroke-linecap="round"/>
  <path class="qoshR" d="M222,178 L258,178" stroke="${S}" stroke-width="8" stroke-linecap="round"/>
  <path class="burun" d="M194,238 Q200,246 206,238" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>
  <circle class="burun-qizil" cx="200" cy="240" r="12" fill="#ff6b6b" stroke="${S}" stroke-width="4" style="display:none"/>
  <g class="ogiz" fill="none" stroke="${S}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
   <path class="o-kulgu" d="M178,258 Q200,278 222,258"/>
   <path class="o-katta" d="M172,254 Q200,256 228,254 Q226,292 200,292 Q174,292 172,254 Z" fill="#8a2f2f" style="display:none"/>
   <path class="o-xafa" d="M180,276 Q200,258 220,276" style="display:none"/>
   <ellipse class="o-o" cx="200" cy="268" rx="12" ry="15" fill="#8a2f2f" style="display:none"/>
   <path class="o-titroq" d="M174,266 l9,-8 l9,8 l9,-8 l9,8 l9,-8" style="display:none"/>
   <path class="o-tekis" d="M184,266 L216,266" style="display:none"/>
   <ellipse class="o-kichik" cx="200" cy="268" rx="7" ry="8" fill="#8a2f2f" style="display:none"/>
  </g>
  ${qish ? `<path d="M90,178 Q92,80 200,78 Q308,80 310,178 Z" fill="${c.shapka}" stroke="${S}" stroke-width="6"/>
  <path d="M130,170 L140,100 M170,172 L174,86 M230,172 L226,86 M270,170 L260,100" stroke="${c.shapkaQ}" stroke-width="6" stroke-linecap="round"/>
  <rect x="84" y="156" width="232" height="40" rx="20" fill="${c.shapkaQ}" stroke="${S}" stroke-width="6"/>
  <circle cx="200" cy="74" r="27" fill="${c.shapkaQ}" stroke="${S}" stroke-width="6"/>` : ""}
 </g>
 ${qish ? `<path d="M136,298 Q200,328 264,298 L268,332 Q200,364 132,332 Z" fill="${c.sharf}" stroke="${S}" stroke-width="6" stroke-linejoin="round"/>
 <rect x="222" y="328" width="36" height="96" rx="12" fill="${c.sharf}" stroke="${S}" stroke-width="6" transform="rotate(-8 240 330)"/>` : ""}
</g>
</svg>`;
  }

  const KOZ = { oddiy: "oddiy", xursand: "xursand", xafa: "oddiy", hayron: "katta", muzlagan: "qisiq", uyqu: "yumuq", zerikkan: "oddiy" };
  const OGIZ = { oddiy: "kulgu", xursand: "katta", xafa: "xafa", hayron: "o", muzlagan: "titroq", uyqu: "kichik", zerikkan: "tekis" };
  // qosh: [chap burchak, o'ng burchak, yuqoriga siljish]
  const QOSH = { oddiy: [0, 0, 0], xursand: [0, 0, -8], xafa: [-16, 16, 0], hayron: [0, 0, -18], muzlagan: [-18, 18, 2], uyqu: [0, 0, 6], zerikkan: [6, -6, 4] };

  function qoy(joy, tur, o = {}) {
    const c = TUR[tur];
    joy.innerHTML = svg(c, o);
    const q = s => joy.querySelector(s);
    const r = {}; ["tana", "oyoqL", "oyoqR", "qolL", "qolR", "bosh", "qoshL", "qoshR", "qorachiq", "qovoq", "burun", "burun-qizil", "lunj", "o-titroq"].forEach(k => (r[k] = q("." + k)));
    const kozlar = ["oddiy", "xursand", "yumuq", "katta", "qisiq"].map(k => [k, q(".koz-" + k)]);
    const ogizlar = ["kulgu", "katta", "xafa", "o", "titroq", "tekis", "kichik"].map(k => [k, q(".o-" + k)]);
    const set = (el, tr) => el.setAttribute("transform", tr);
    return {
      ism: c.ism,
      poza(t, p = {}) {
        const k = p.kayfiyat || "oddiy", sp = p.yur || 0, ph = (t + c.tez) * sp * Math.PI * 2, sw = sp ? Math.sin(ph) : 0;
        const legA = 24 * sw;
        set(r.oyoqL, `rotate(${legA.toFixed(2)} 172 490)`); set(r.oyoqR, `rotate(${(-legA).toFixed(2)} 228 490)`);
        const aL = (p.qolL ?? 6) - 22 * sw, aR = (p.qolR ?? 6) + 22 * sw;
        set(r.qolL, `rotate(${aL.toFixed(2)} 121 330)`); set(r.qolR, `rotate(${(-aR).toFixed(2)} 279 330)`);
        const bob = sp ? -Math.abs(Math.cos(ph)) * 10 : Math.sin(t * 2 + c.tez) * 3;
        const tit = (p.titra || 0) * (Math.sin(t * 71) * 4 + Math.sin(t * 53 + 1) * 3);
        set(r.tana, `translate(${tit.toFixed(2)} ${(bob - (p.sakra || 0)).toFixed(2)})`);
        const ba = p.bosh ?? Math.sin(t * 1.3 + c.tez) * 3;
        set(r.bosh, `rotate(${ba.toFixed(2)} 200 300)`);
        // ko'z (oddiy ko'zlar vaqti-vaqti bilan pirpiraydi)
        let kz = KOZ[k] || "oddiy";
        if (kz === "oddiy" && (t + c.tez * 1.9) % 3.4 < 0.12) kz = "yumuq";
        kozlar.forEach(([n, el]) => (el.style.display = n === kz ? "" : "none"));
        r.qovoq.style.display = k === "zerikkan" ? "" : "none";
        const qx = (p.qara || 0) * 6, qy = k === "xafa" ? 5 : 0;
        set(r.qorachiq, `translate(${qx} ${qy})`);
        const og = OGIZ[k] || "kulgu";
        ogizlar.forEach(([n, el]) => (el.style.display = n === og ? "" : "none"));
        if (og === "titroq") set(r["o-titroq"], `translate(0 ${Math.sin(t * 40) > 0 ? 0 : 4})`);
        const [l, rr, up] = QOSH[k] || QOSH.oddiy;
        set(r.qoshL, `translate(0 ${up}) rotate(${l} 160 178)`); set(r.qoshR, `translate(0 ${up}) rotate(${rr} 240 178)`);
        const sovuq = k === "muzlagan";
        r["burun-qizil"].style.display = sovuq ? "" : "none"; r.burun.style.display = sovuq ? "none" : "";
        r.lunj.style.opacity = sovuq ? 1.6 : 1;
      },
    };
  }
  window.Personaj = { qoy, TUR };
})();
