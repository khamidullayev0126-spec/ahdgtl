// AHdigital AI studiya — Reels video (1080×1920, 30 kadr/s). Brauzerda ishlaydi; serverda faqat vaqt hisoblari test qilinadi.
// Claude ssenariy beradi (sahnalar, diktor gaplari), server ElevenLabs'dan ovoz va so'z vaqtlarini beradi,
// video esa shu yerda chiziladi:
//   • har kadr faqat vaqtga (t) bog'liq — bir xil ma'lumotdan har doim bir xil video;
//   • kinetik matn (so'zma-so'z, ajratilgan so'z), 4 xil o'tish, stikerlar, bezaklar, karaoke subtitr;
//   • fon musiqasi shu yerda sintez qilinadi (litsenziya muammosi yo'q) + effekt tovushlari + diktor;
//   • eksport: WebCodecs (H.264 + AAC, MP4) — kadr tashlamaydi, real vaqtdan tezroq; bo'lmasa — MediaRecorder.
(function (root) {
  const T = typeof module !== "undefined" && module.exports ? require("./studio-template") : root.StudioTemplate;
  const { PALETTES, STYLES } = T;
  const { okImg, loadImg, loadFont, rr, wrap, fitText } = T._h;

  const W = 1080, H = 1920, FPS = 30, INTRO = 2.8, SCENE = 3.4, OUTRO = 3.8, LEAD = .5, TR = .45;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
  const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const easeBack = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

  // ---------------- Vaqt rejasi ----------------
  // timing (ixtiyoriy): { starts: [har bo'lak boshlanishi, s], total } — diktor ovoziga moslash uchun
  function videoPlan(d, timing) {
    const segs = [{ type: "intro", dur: INTRO }];
    (d.scenes || []).forEach((sc, k) => segs.push({ type: "scene", dur: SCENE, sc, k }));
    segs.push({ type: "outro", dur: OUTRO });
    if (timing && timing.starts && timing.starts.length === segs.length) {
      segs.forEach((g, i) => { g.start = timing.starts[i]; g.dur = (i < segs.length - 1 ? timing.starts[i + 1] : timing.total) - g.start; });
      return { segs, total: timing.total };
    }
    let t = 0; for (const g of segs) { g.start = t; t += g.dur; }
    return { segs, total: t };
  }
  // Ovoz gaplari boshlanishidan sahna vaqtlari: sahna gapidan biroz oldin boshlanadi, kamida 1.8 s turadi
  function voiceTiming(marks, dur) {
    const starts = marks.map((m, i) => i === 0 ? 0 : Math.max(0, LEAD + m - .25));
    for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1] + 1.8);
    return { starts, total: Math.max(LEAD + dur + 1.4, starts[starts.length - 1] + 3) };
  }
  // So'z vaqtlari (ovoz vaqtida) → video vaqtidagi so'zlar. Vaqt kelmasa — gap uzunligiga qarab taqsimlanadi.
  function voiceWords(voice, marks, dur) {
    let words = Array.isArray(voice.words) && voice.words.length ? voice.words : null;
    if (!words) {
      words = [];
      (voice.lines || []).forEach((line, li) => {
        const a = marks[li], b = li + 1 < marks.length ? marks[li + 1] : dur, ws = line.split(/\s+/).filter(Boolean), sum = ws.reduce((x, w) => x + w.length + 1, 0) || 1;
        let acc = 0; for (const w of ws) { words.push({ w, line: li, t: a + (b - a) * .92 * acc / sum }); acc += w.length + 1; }
      });
    }
    return words.map(x => ({ w: x.w, line: x.line, t: LEAD + x.t }));
  }

  // ---------------- Bezaklar (bir marta tayyorlanadi) ----------------
  function makeGrain() {
    const c = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }), x = c.getContext("2d"), img = x.createImageData(256, 256), r = rng(7);
    for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0); return c;
  }
  function makeDecor(seed, n) {
    const r = rng(seed), list = [];
    for (let i = 0; i < n; i++) list.push({ kind: ["ring", "dot", "plus", "spark", "ring"][Math.floor(r() * 5)], x: r(), y: r(), s: 18 + r() * 70, sp: .2 + r() * .6, rot: r() * 6, a: .12 + r() * .22 });
    return list;
  }

  // ---------------- Bitta bo'lakni chizish ----------------
  function drawBg(ctx, V, i, lt) {
    const { p, imgs } = V, g = V.plan.segs[i], k = clamp(lt / g.dur), t = g.start + lt;
    const im = imgs.length ? imgs[i % imgs.length] : null;
    if (im) {
      const sc = Math.max(W / im.width, H / im.height) * (1.08 + .12 * k), dx = (i % 2 ? -1 : 1) * 50 * (k - .5), dy = (i % 3 - 1) * 30 * k;
      ctx.drawImage(im, (W - im.width * sc) / 2 + dx, (H - im.height * sc) / 2 + dy, im.width * sc, im.height * sc);
      ctx.fillStyle = hexA(p.dark, .42); ctx.fillRect(0, 0, W, H);   // matn o'qilsin: rasm biroz qorong'ilashadi
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, "rgba(0,0,0,.5)"); gr.addColorStop(.25, "rgba(0,0,0,.05)"); gr.addColorStop(.5, hexA(p.dark, .55)); gr.addColorStop(1, hexA(p.dark, .97));
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    } else {
      const gr = ctx.createLinearGradient(0, 0, W, H), alt = i % 2;
      gr.addColorStop(0, alt ? p.accent : p.dark); gr.addColorStop(1, alt ? p.dark : p.accent);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      const blob = (x, y, rad, col, a) => { const rg = ctx.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, hexA(col, a)); rg.addColorStop(1, hexA(col, 0)); ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
      blob(W * (.78 + .1 * Math.sin(t * .7)), H * (.18 + .05 * Math.cos(t * .9)), 700, p.accent2, .55);
      blob(W * (.15 + .1 * Math.cos(t * .5)), H * (.72 + .06 * Math.sin(t * .8)), 650, alt ? p.dark : p.accent, .6);
      blob(W * .5, H * (.45 + .05 * Math.sin(t * 1.1)), 500, "#ffffff", .08);
    }
    // bezaklar — sekin suzadi
    ctx.save();
    for (const o of V.decor[i % V.decor.length]) {
      const x = o.x * W + Math.sin(t * o.sp + o.rot) * 40, y = ((o.y - t * o.sp * .02) % 1 + 1) % 1 * H, a = o.a * (im ? .6 : 1);
      ctx.globalAlpha = a; ctx.strokeStyle = ctx.fillStyle = "#fff"; ctx.lineWidth = 5;
      ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot + t * o.sp);
      if (o.kind === "ring") { ctx.beginPath(); ctx.arc(0, 0, o.s, 0, 7); ctx.stroke(); }
      else if (o.kind === "dot") { ctx.beginPath(); ctx.arc(0, 0, o.s * .18, 0, 7); ctx.fill(); }
      else if (o.kind === "plus") { ctx.fillRect(-o.s * .4, -4, o.s * .8, 8); ctx.fillRect(-4, -o.s * .4, 8, o.s * .8); }
      else { ctx.beginPath(); for (let j = 0; j < 8; j++) { const rad = j % 2 ? o.s * .12 : o.s * .45, an = j * Math.PI / 4; ctx.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); } ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  // So'zma-so'z chiqadigan sarlavha. hi — ajratiladigan so'z (marker bilan). Natija: matnning yuqori va pastki chegarasi.
  function kinetic(ctx, V, text, { x, y, maxW, maxLines, size, min, align = "left", lt, delay = 0, hi = -1, color = "#fff", font }) {
    const fit = fitText(ctx, text, font, V.st.w, maxW, maxLines, size, min), lh = fit.px * 1.1;
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    let yy = y, wi = 0;
    for (const line of fit.lines) {
      const ws = line.split(" "), total = ctx.measureText(line).width;
      let cx = align === "center" ? x - total / 2 : x;
      for (const w of ws) {
        const a = clamp((lt - delay - wi * .07) / .35), e = easeBack(a), ww = ctx.measureText(w).width, sp = ctx.measureText(" ").width;
        if (a > 0) {
          ctx.save(); ctx.translate(cx + ww / 2, yy - fit.px * .35); ctx.scale(.6 + .4 * e, .6 + .4 * e); ctx.translate(0, (1 - e) * 40);
          ctx.globalAlpha = clamp(a * 2);
          if (wi === hi) {   // marker: chapdan o'ngga chiziladi
            const m = easeOut((lt - delay - wi * .07 - .25) / .4);
            ctx.fillStyle = V.p.accent2; rr(ctx, -ww / 2 - 14, -fit.px * .62, (ww + 28) * m, fit.px * 1.02, 14); ctx.fill();
            ctx.fillStyle = m > .5 ? V.p.dark : color;
          } else { ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6; }
          ctx.fillText(w, -ww / 2, fit.px * .35); ctx.shadowColor = "transparent";
          ctx.restore();
        }
        cx += ww + sp; wi++;
      }
      yy += lh;
    }
    ctx.globalAlpha = 1;
    return { top: y - fit.px, bottom: y + (fit.lines.length - 1) * lh, px: fit.px };
  }
  const hiIndex = text => { const ws = String(text).split(/\s+/); let best = -1, len = 3; ws.forEach((w, i) => { const l = w.replace(/[^\p{L}\d]/gu, "").length; if (l > len) { len = l; best = i; } }); return best; };

  function sticker(ctx, V, emoji, x, y, size, lt, delay, t) {
    const a = clamp((lt - delay) / .55); if (a <= 0) return;
    const e = easeBack(a), wob = Math.sin(t * 3.2) * .06, fl = Math.sin(t * 2.1) * 10;
    ctx.save(); ctx.translate(x, y + fl); ctx.rotate(wob + (1 - e) * -.6); ctx.scale(e, e);
    ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.beginPath(); ctx.arc(0, 0, size * .62, 0, 7); ctx.fill(); ctx.shadowColor = "transparent";
    ctx.font = `${size * .72}px ${V.I}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText(emoji, 0, size * .04);
    ctx.restore(); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  }
  function burst(ctx, x, y, lt, delay, col) {   // emoji chiqqanda halqalar
    const a = (lt - delay) / .8; if (a <= 0 || a >= 1) return;
    ctx.save(); ctx.strokeStyle = col; for (let j = 0; j < 2; j++) { const q = clamp(a - j * .15); ctx.globalAlpha = (1 - q) * .8; ctx.lineWidth = 10 * (1 - q); ctx.beginPath(); ctx.arc(x, y, 120 + 260 * easeOut(q), 0, 7); ctx.stroke(); } ctx.restore();
  }
  function pill(ctx, V, text, x, y, lt, delay, align = "left") {
    const a = easeOut((lt - delay) / .45); if (a <= 0) return;
    ctx.font = `600 44px ${V.I}`; const lines = wrap(ctx, text, W - 220).slice(0, 2);
    lines.forEach((l, j) => {
      const tw = ctx.measureText(l).width, bx = align === "center" ? x - tw / 2 - 30 : x, by = y + j * 78 + (1 - a) * 30;
      ctx.globalAlpha = a; ctx.fillStyle = "rgba(255,255,255,.16)"; rr(ctx, bx, by - 50, tw + 60, 70, 35); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(l, bx + 30, by);
    });
    ctx.globalAlpha = 1;
  }
  // Karaoke subtitr: joriy gapning 4 so'zlik bo'lagi, aytilayotgan so'z ajratiladi
  function subtitles(ctx, V, i, t) {
    const ws = V.words.filter(w => w.line === i); if (!ws.length || t < ws[0].t - .1) return;
    const chunks = []; let cur = [];
    for (const w of ws) { if (cur.length >= 4 || cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length > 24) { chunks.push(cur); cur = []; } cur.push(w); }
    if (cur.length) chunks.push(cur);
    let ch = chunks[0]; for (const c of chunks) if (c[0].t <= t) ch = c;
    const active = ch.filter(w => w.t <= t).length - 1;
    ctx.font = `800 64px ${V.I}`; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
    const sp = ctx.measureText(" ").width, total = ch.reduce((n, w) => n + ctx.measureText(w.w.toUpperCase()).width, 0) + sp * (ch.length - 1);
    const lines = total > W - 140 ? [ch.slice(0, Math.ceil(ch.length / 2)), ch.slice(Math.ceil(ch.length / 2))] : [ch];
    lines.forEach((ln, li) => {
      const lw = ln.reduce((n, w) => n + ctx.measureText(w.w.toUpperCase()).width, 0) + sp * (ln.length - 1);
      let x = (W - lw) / 2; const y = H - 380 + li * 84;
      for (const w of ln) {
        const txt = w.w.toUpperCase(), ww = ctx.measureText(txt).width, on = ch.indexOf(w) === active, pop = on ? 1 + .1 * (1 - clamp((t - w.t) / .2)) : 1;
        ctx.save(); ctx.translate(x + ww / 2, y); ctx.scale(pop, pop);
        ctx.lineWidth = 14; ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.strokeText(txt, -ww / 2, 0);
        ctx.fillStyle = on ? V.p.accent2 : ch.indexOf(w) < active ? "#fff" : "rgba(255,255,255,.8)"; ctx.fillText(txt, -ww / 2, 0);
        ctx.restore(); x += ww + sp;
      }
    });
  }

  function drawSeg(ctx, V, i, lt) {
    const { d, c, p, st, plan } = V, g = plan.segs[i], t = g.start + lt, F = V.F, I = V.I, P = 80;
    const beat = Math.exp(-((t % V.beat) / .12));   // musiqa zarbiga mos «puls»
    drawBg(ctx, V, i, lt);
    if (g.type === "intro") {
      const cy = 640;
      burst(ctx, W / 2, cy, lt, .15, V.p.accent2);
      if (V.logo) {
        const e = easeBack((lt - .1) / .6); ctx.save(); ctx.translate(W / 2, cy + Math.sin(t * 2) * 10); ctx.scale(e, e);
        ctx.fillStyle = "#fff"; rr(ctx, -150, -150, 300, 300, 70); ctx.fill(); const s2 = Math.min(240 / V.logo.width, 240 / V.logo.height);
        ctx.drawImage(V.logo, -V.logo.width * s2 / 2, -V.logo.height * s2 / 2, V.logo.width * s2, V.logo.height * s2); ctx.restore();
      } else sticker(ctx, V, d.emoji || "✨", W / 2, cy, 330, lt, .1, t);
      ctx.font = `${st.w} 130px ${F}`;
      kinetic(ctx, V, d.name, { x: W / 2, y: 1040, maxW: W - 2 * P, maxLines: 3, size: 150, min: 84, align: "center", lt, delay: .45, hi: hiIndex(d.name), font: F });
      if (d.tagline) { ctx.textAlign = "left"; pill(ctx, V, d.tagline, W / 2, 1330, lt, 1.05, "center"); }
    } else if (g.type === "scene") {
      const sc = g.sc, left = g.k % 2 === 0, hasImg = V.imgs.length > 0;
      // sahna raqami
      const na = easeOut((lt - .05) / .4);
      ctx.globalAlpha = na; ctx.font = `${st.w} 54px ${F}`; ctx.fillStyle = V.p.accent2;
      const no = String(g.k + 1).padStart(2, "0"); ctx.textAlign = left ? "left" : "center"; ctx.fillText(no, left ? P : W / 2, hasImg ? 1010 : 790); ctx.globalAlpha = 1; ctx.textAlign = "left";
      // stiker
      if (left) sticker(ctx, V, sc.emoji, W - 260, hasImg ? 420 : 520, 300 * (1 + .03 * beat), lt, .05, t);
      else sticker(ctx, V, sc.emoji, W / 2, hasImg ? 420 : 520, 300 * (1 + .03 * beat), lt, .05, t);
      ctx.font = `${st.w} 120px ${F}`;
      const r = kinetic(ctx, V, sc.title, { x: left ? P : W / 2, y: hasImg ? 1130 : 950, maxW: W - 2 * P, maxLines: 3, size: 128, min: 76, align: left ? "left" : "center", lt, delay: .25, hi: hiIndex(sc.title), font: F });
      const la = easeOut((lt - .5) / .4);
      ctx.fillStyle = V.p.accent2; ctx.globalAlpha = la; rr(ctx, left ? P : W / 2 - 80, r.bottom + 50, 160 * la, 14, 7); ctx.fill(); ctx.globalAlpha = 1;
      if (V.words.length) subtitles(ctx, V, i, t);
      else if (sc.text) { ctx.font = `600 44px ${I}`; pill(ctx, V, sc.text, left ? P : W / 2, r.bottom + 170, lt, .8, left ? "left" : "center"); }
    } else {
      ctx.font = `${st.w} 110px ${F}`;
      if (V.logo) { const e = easeBack(lt / .5); ctx.save(); ctx.translate(W / 2, 330); ctx.scale(e, e); ctx.fillStyle = "#fff"; rr(ctx, -95, -95, 190, 190, 46); ctx.fill(); const s2 = Math.min(150 / V.logo.width, 150 / V.logo.height); ctx.drawImage(V.logo, -V.logo.width * s2 / 2, -V.logo.height * s2 / 2, V.logo.width * s2, V.logo.height * s2); ctx.restore(); }
      else sticker(ctx, V, d.emoji || "✨", W / 2, 330, 200, lt, 0, t);
      kinetic(ctx, V, d.name, { x: W / 2, y: 640, maxW: W - 2 * P, maxLines: 2, size: 120, min: 72, align: "center", lt, delay: .15, hi: -1, font: F });
      if (d.cta) {
        const a = easeBack((lt - .55) / .5), pulse = 1 + .05 * beat;
        ctx.font = `800 64px ${I}`; const tw = ctx.measureText(d.cta).width, bw = tw + 150, bh = 150;
        if (a > 0) {
          ctx.save(); ctx.translate(W / 2, 900); ctx.scale(a * pulse, a * pulse);
          ctx.shadowColor = hexA(p.accent2, .6); ctx.shadowBlur = 50; ctx.fillStyle = p.accent2; rr(ctx, -bw / 2, -bh / 2, bw, bh, 75); ctx.fill(); ctx.shadowColor = "transparent";
          ctx.fillStyle = p.dark; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(d.cta, 0, 4); ctx.restore();
          // bosayotgan barmoq
          const tap = Math.max(0, Math.sin((t - .55) * 5)); ctx.font = `110px ${I}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.globalAlpha = clamp((lt - 1) / .3); ctx.fillStyle = "#000";
          ctx.fillText("👆", W / 2 + bw / 2 - 40, 1010 + tap * 24); ctx.globalAlpha = 1; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
        }
      }
      const lines = [c.phone && ["📞", c.phone], c.telegram && ["✈️", "@" + c.telegram], c.instagram && ["📸", "@" + c.instagram], c.address && ["📍", c.address]].filter(Boolean);
      lines.forEach(([ic, tx], j) => {
        const a = easeOut((lt - 1.1 - j * .15) / .45); if (a <= 0) return;
        const y = 1180 + j * 140, x = P + (1 - a) * -120;
        ctx.globalAlpha = a; ctx.fillStyle = "rgba(255,255,255,.14)"; rr(ctx, x, y - 70, W - 2 * P, 112, 30); ctx.fill();
        ctx.font = `52px ${I}`; ctx.fillStyle = "#000"; ctx.textBaseline = "middle"; ctx.fillText(ic, x + 36, y - 12);
        ctx.font = `700 46px ${I}`; ctx.fillStyle = "#fff"; ctx.fillText(String(tx).slice(0, 34), x + 120, y - 12); ctx.textBaseline = "alphabetic";
      });
      ctx.globalAlpha = 1;
    }
  }

  // ---------------- Butun kadr: o'tishlar, hikoya chiziqlari, don ----------------
  function videoFrame(ctx, t, V) {
    const { plan } = V;
    ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 1; ctx.lineJoin = "round";
    ctx.fillStyle = V.p.dark; ctx.fillRect(0, 0, W, H);   // oldingi kadr qolmasin (shaffof o'tishlarda)
    let i = plan.segs.findIndex(g => t >= g.start && t < g.start + g.dur); if (i < 0) i = plan.segs.length - 1;
    const g = plan.segs[i], lt = t - g.start;
    if (i > 0 && lt < TR) {
      const k = easeInOut(lt / TR), prev = plan.segs[i - 1], plt = prev.dur + lt, kind = i % 4;
      if (kind === 0) {            // diagonal parda
        drawSeg(ctx, V, i - 1, plt);
        const x = W * 1.6 * k, sl = W * .6;
        ctx.save(); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(x, 0); ctx.lineTo(x - sl, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.clip(); drawSeg(ctx, V, i, lt); ctx.restore();
        ctx.fillStyle = V.p.accent2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 70 - sl, H); ctx.lineTo(x - sl, H); ctx.closePath(); ctx.fill();
      } else if (kind === 1) {     // doira ochiladi
        drawSeg(ctx, V, i - 1, plt);
        ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H * .45, Math.hypot(W, H) * k, 0, 7); ctx.clip(); drawSeg(ctx, V, i, lt); ctx.restore();
      } else if (kind === 2) {     // yuqoriga surish
        ctx.save(); ctx.translate(0, -H * k); drawSeg(ctx, V, i - 1, plt); ctx.restore();
        ctx.save(); ctx.translate(0, H * (1 - k)); drawSeg(ctx, V, i, lt); ctx.restore();
      } else {                     // kattalashib chaqnash
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(W / 2, H / 2); ctx.scale(1 + .25 * k, 1 + .25 * k); ctx.translate(-W / 2, -H / 2); drawSeg(ctx, V, i - 1, plt); ctx.restore();
        ctx.save(); ctx.globalAlpha = k; ctx.translate(W / 2, H / 2); ctx.scale(1.15 - .15 * k, 1.15 - .15 * k); ctx.translate(-W / 2, -H / 2); drawSeg(ctx, V, i, lt); ctx.restore();
        ctx.fillStyle = `rgba(255,255,255,${.5 * Math.sin(Math.PI * k)})`; ctx.fillRect(0, 0, W, H);
      }
    } else drawSeg(ctx, V, i, lt);
    // don (plyonka effekti)
    if (V.grain) { ctx.globalAlpha = .05; ctx.globalCompositeOperation = "overlay"; const off = Math.floor(t * FPS) * 37 % 256; ctx.translate(-off, -off); ctx.fillStyle = V.grainPat; ctx.fillRect(off, off, W, H); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; }
    // hikoya chiziqlari va nom
    const n = plan.segs.length, gap = 10, bw = (W - 2 * 44 - gap * (n - 1)) / n;
    for (let j = 0; j < n; j++) {
      const x = 44 + j * (bw + gap), f = j < i ? 1 : j > i ? 0 : clamp(lt / g.dur);
      ctx.fillStyle = "rgba(255,255,255,.3)"; rr(ctx, x, 40, bw, 8, 4); ctx.fill();
      if (f > 0) { ctx.fillStyle = "#fff"; rr(ctx, x, 40, Math.max(8, bw * f), 8, 4); ctx.fill(); }
    }
    if (g.type !== "intro") {
      let nx = 44;
      if (V.logo) { ctx.save(); rr(ctx, 44, 78, 76, 76, 22); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); const s2 = Math.min(62 / V.logo.width, 62 / V.logo.height); ctx.drawImage(V.logo, 44 + (76 - V.logo.width * s2) / 2, 78 + (76 - V.logo.height * s2) / 2, V.logo.width * s2, V.logo.height * s2); ctx.restore(); nx = 136; }
      ctx.font = `700 38px ${V.I}`; ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.fillText(String(V.d.name || "").slice(0, 28), nx, 117); ctx.textBaseline = "alphabetic";
    }
    if (V.badge) { ctx.font = `600 28px ${V.I}`; ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.textAlign = "right"; ctx.fillText(g.type === "outro" ? "AHdigital AI studiyasida yasalgan" : "AHdigital AI", W - 44, H - 50); ctx.textAlign = "left"; }
    ctx.restore();
  }

  // ---------------- Tovush: musiqa (sintez), effektlar, diktor ----------------
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  const PROG = [[0, 7, 9, 5], [9, 5, 0, 7], [0, 5, 9, 7], [0, 9, 5, 7]];   // I–V–vi–IV va boshqalar (bosqichlar, yarim tonda)
  function buildAudio(ac, dest, V, t0, { music = true, sfx = true, voice = null } = {}) {
    const plan = V.plan, total = plan.total, r = rng(V.seed + 11), beat = V.beat, bar = beat * 4, voiced = !!voice;
    const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = noise.getChannelData(0); const nr = rng(3); for (let j = 0; j < nd.length; j++) nd[j] = nr() * 2 - 1;
    const master = ac.createGain(); master.gain.value = .9; master.connect(dest);
    const env = (node, at, a, peak, rel) => { node.gain.setValueAtTime(0, at); node.gain.linearRampToValueAtTime(peak, at + a); node.gain.exponentialRampToValueAtTime(.0001, at + a + rel); };
    if (music) {
      const mus = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5200; mus.connect(lp).connect(master);
      const lvl = voiced ? .32 : .6;
      mus.gain.setValueAtTime(0, t0); mus.gain.linearRampToValueAtTime(lvl, t0 + .6); mus.gain.setValueAtTime(lvl, t0 + total - 1.4); mus.gain.linearRampToValueAtTime(0, t0 + total);
      const root = 57 + Math.floor(r() * 5), prog = PROG[Math.floor(r() * PROG.length)], drumsFrom = plan.segs[1] ? plan.segs[1].start : bar;
      const nBars = Math.ceil(total / bar) + 1;
      for (let b = 0; b < nBars; b++) {
        const at = t0 + b * bar; if (at > t0 + total) break;
        const deg = prog[b % 4], minor = deg === 9 || deg === 4, chord = [0, minor ? 3 : 4, 7, 12].map(x => root + deg + x);
        // pad
        for (const nt of chord) for (const det of [-6, 6]) {
          const o = ac.createOscillator(), gn = ac.createGain(); o.type = "triangle"; o.frequency.value = NOTE(nt); o.detune.value = det;
          gn.gain.setValueAtTime(0, at); gn.gain.linearRampToValueAtTime(.022, at + .35); gn.gain.setValueAtTime(.022, at + bar - .3); gn.gain.linearRampToValueAtTime(0, at + bar + .05);
          o.connect(gn).connect(mus); o.start(at); o.stop(at + bar + .1);
        }
        // bas va baraban (1-sahnadan boshlab)
        for (let q = 0; q < 8; q++) {
          const tq = at + q * beat / 2; if (tq > t0 + total - .3) break;
          const on = tq >= t0 + drumsFrom - .01;
          if (q % 2 === 0) { const o = ac.createOscillator(), gn = ac.createGain(); o.type = "sine"; o.frequency.value = NOTE(root + deg - 24 + (q === 6 ? 7 : 0)); env(gn, tq, .01, on ? .26 : .12, beat * .9); o.connect(gn).connect(mus); o.start(tq); o.stop(tq + beat); }
          if (!on) continue;
          if (q === 0 || q === 4 || (q === 7 && b % 2)) { const o = ac.createOscillator(), gn = ac.createGain(); o.frequency.setValueAtTime(130, tq); o.frequency.exponentialRampToValueAtTime(42, tq + .18); env(gn, tq, .003, .75, .28); o.connect(gn).connect(mus); o.start(tq); o.stop(tq + .35); }
          if (q === 2 || q === 6) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = .7; env(gn, tq, .002, .22, .16); s.connect(f).connect(gn).connect(mus); s.start(tq, r() * .5); s.stop(tq + .2); }
          { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = noise; f.type = "highpass"; f.frequency.value = 7500; env(gn, tq + (q % 2 ? 0 : 0), .001, q % 2 ? .07 : .04, .05); s.connect(f).connect(gn).connect(mus); s.start(tq, r() * .5); s.stop(tq + .08); }
          // yengil arpedjio
          if (!voiced || q % 2) { const o = ac.createOscillator(), gn = ac.createGain(); o.type = "triangle"; o.frequency.value = NOTE(chord[[0, 1, 2, 3, 2, 1, 2, 3][q]] + 12); env(gn, tq, .005, .035, .22); o.connect(gn).connect(mus); o.start(tq); o.stop(tq + .3); }
        }
      }
    }
    if (sfx) {
      const fx = ac.createGain(); fx.gain.value = voiced ? .5 : .9; fx.connect(master);
      plan.segs.forEach((g, i) => {
        const at = t0 + g.start;
        if (i > 0) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = noise; f.type = "bandpass"; f.Q.value = .9; f.frequency.setValueAtTime(350, at - .05); f.frequency.exponentialRampToValueAtTime(3800, at + .32); env(gn, at - .05, .12, .3, .3); s.connect(f).connect(gn).connect(fx); s.start(at - .05); s.stop(at + .5); }
        const pt = at + (g.type === "intro" ? .2 : g.type === "scene" ? .15 : .6), o = ac.createOscillator(), gn = ac.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(g.type === "outro" ? 660 : 420, pt); o.frequency.exponentialRampToValueAtTime(g.type === "outro" ? 1320 : 840, pt + .08); env(gn, pt, .005, .28, .16);
        o.connect(gn).connect(fx); o.start(pt); o.stop(pt + .25);
      });
    }
    if (voice) { const s = ac.createBufferSource(), gn = ac.createGain(); gn.gain.value = 1.15; s.buffer = voice; s.connect(gn).connect(master); s.start(t0 + LEAD); }
  }

  // ---------------- Eksport ----------------
  const MR_TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1.4D401F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a", "video/mp4;codecs=h264,aac", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  const AVC = ["avc1.640028", "avc1.4D0028", "avc1.42E028", "avc1.640032", "avc1.4D0032"];
  const hasMR = () => typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement !== "undefined" && !!HTMLCanvasElement.prototype.captureStream && MR_TYPES.some(t => MediaRecorder.isTypeSupported(t));
  const hasWC = () => typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined" && !!root.Mp4Muxer;
  function videoSupported() { return hasWC() || hasMR(); }
  async function pickCodecs(withAudio) {
    let video = null;
    for (const codec of AVC) { try { const s = await VideoEncoder.isConfigSupported({ codec, width: W, height: H, bitrate: 9e6, framerate: FPS }); if (s.supported) { video = codec; break; } } catch (e) {} }
    if (!video) return null;
    if (!withAudio) return { video, audio: null };
    if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") return null;
    for (const [codec, mux] of [["mp4a.40.2", "aac"], ["opus", "opus"]]) {
      try {
        const s = await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 });
        if (!s.supported) continue;
        // AAC bo'lmasa, lekin MediaRecorder MP4+AAC yoza olsa — o'shani afzal ko'ramiz (Instagram uchun eng ishonchli)
        if (mux === "opus" && hasMR() && MR_TYPES.slice(0, 4).some(t => MediaRecorder.isTypeSupported(t))) return null;
        return { video, audio: codec, mux };
      } catch (e) {}
    }
    return null;
  }
  const tick = () => new Promise(r => setTimeout(r, 0));
  async function encodeWebCodecs(V, ctx, cv, audioBuf, codecs, onProgress) {
    const M = root.Mp4Muxer;
    const muxer = new M.Muxer({ target: new M.ArrayBufferTarget(), fastStart: "in-memory", firstTimestampBehavior: "offset",
      video: { codec: "avc", width: W, height: H, frameRate: FPS }, audio: audioBuf ? { codec: codecs.mux, numberOfChannels: 2, sampleRate: 48000 } : undefined });
    let err = null;
    const ve = new VideoEncoder({ output: (ch, meta) => muxer.addVideoChunk(ch, meta), error: e => { err = e; } });
    ve.configure({ codec: codecs.video, width: W, height: H, bitrate: 9e6, framerate: FPS, latencyMode: "quality" });
    const frames = Math.ceil(V.plan.total * FPS);
    for (let f = 0; f < frames; f++) {
      if (err) throw err;
      videoFrame(ctx, f / FPS, V);
      const vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      ve.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
      while (ve.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2));
      if (f % 6 === 0) { if (onProgress) onProgress(f / frames * (audioBuf ? .92 : 1)); await tick(); }
    }
    await ve.flush(); ve.close();
    if (err) throw err;
    if (audioBuf) {
      const ae = new AudioEncoder({ output: (ch, meta) => muxer.addAudioChunk(ch, meta), error: e => { err = e; } });
      ae.configure({ codec: codecs.audio, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 });
      const L = audioBuf.getChannelData(0), R = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : L, N = 1024;
      for (let off = 0; off < L.length; off += N) {
        const n = Math.min(N, L.length - off), data = new Float32Array(n * 2); data.set(L.subarray(off, off + n), 0); data.set(R.subarray(off, off + n), n);
        const ad = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(off * 1e6 / 48000), data });
        ae.encode(ad); ad.close();
        if (off % (N * 200) === 0) { if (onProgress) onProgress(.92 + .08 * off / L.length); await tick(); }
      }
      await ae.flush(); ae.close();
      if (err) throw err;
    }
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: "video/mp4" });
  }
  async function recordRealtime(V, ctx, cv, ac, audioOpts, onProgress) {
    const stream = cv.captureStream(FPS);
    let startAt = 0;
    if (ac) { try { await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 600))]); const dest = ac.createMediaStreamDestination(); startAt = ac.currentTime + .1; buildAudio(ac, dest, V, startAt, audioOpts); dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr)); } catch (e) {} }
    const mime = MR_TYPES.find(t => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 }), chunks = [];
    rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
    const done = new Promise(res => { rec.onstop = res; });
    rec.start(250);
    const t0 = performance.now(), clock = ac && ac.state === "running";
    await new Promise(resolve => {
      const step = () => {
        const t = clock ? Math.max(0, ac.currentTime - startAt) : (performance.now() - t0) / 1000;
        videoFrame(ctx, Math.min(t, V.plan.total - .001), V);
        if (onProgress) onProgress(clamp(t / V.plan.total));
        if (t >= V.plan.total) return resolve();
        if (document.hidden) setTimeout(step, 33); else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    rec.stop(); await done; stream.getTracks().forEach(tr => tr.stop());
    const type = mime.split(";")[0];
    return new Blob(chunks, { type });
  }

  // d — Claude mazmuni, c — aloqa; opts: { media, sound, music, voice: { audio (base64), mime, marks, words, lines }, audioContext, badge, onProgress }
  // → { blob, ext, mime, duration, voiced, poster, engine }
  async function renderVideo(d, c = {}, opts = {}) {
    if (!videoSupported()) throw new Error("Bu brauzer video yozishni qo'llamaydi. Chrome yoki Safari'ning yangi versiyasida oching.");
    const m = opts.media || {}, p = PALETTES[d.palette] || PALETTES.plum, st = STYLES[d.style] || STYLES.bold;
    await loadFont(st);
    try { await Promise.race([document.fonts.load(`800 64px Inter`), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    const imgs = []; for (const u of (m.images || []).filter(okImg)) { try { imgs.push(await loadImg(u)); } catch (e) {} }
    const logo = okImg(m.logo) ? await loadImg(m.logo).catch(() => null) : null;
    // diktor ovozi
    let voiceBuf = null;
    if (opts.voice && opts.voice.audio) {
      try {
        const bin = atob(opts.voice.audio), bytes = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
        const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, dc = new OAC(2, 48000, 48000);
        voiceBuf = await new Promise((res, rej) => { const pr = dc.decodeAudioData(bytes.buffer, res, rej); if (pr && pr.then) pr.then(res, rej); });
      } catch (e) { voiceBuf = null; }
    }
    let timing = null, words = [];
    const segN = (d.scenes || []).length + 2;
    if (voiceBuf) {
      let marks = opts.voice.marks;
      if (!marks || marks.length !== segN) {
        const ls = opts.voice.lines || [], sum = ls.reduce((a, l) => a + l.length, 0) || 1; let acc = 0;
        marks = ls.map(l => { const mm = voiceBuf.duration * acc / sum; acc += l.length; return mm; });
      }
      if (marks.length === segN) { timing = voiceTiming(marks, voiceBuf.duration); words = voiceWords(opts.voice, marks, voiceBuf.duration); }
    }
    const seed = hash(d.name + (d.scenes || []).map(s => s.title).join("|"));
    const plan = videoPlan(d, timing), bpm = 100 + (seed % 19), beat = 60 / bpm;
    const cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), ctx = cv.getContext("2d");
    const grain = makeGrain();
    const V = { d, c, p, st, imgs, logo, plan, words, seed, beat, badge: opts.badge !== false, grain: true, grainPat: ctx.createPattern(grain, "repeat"),
      decor: [0, 1, 2, 3].map(j => makeDecor(seed + j * 101, 9)), F: `"${st.font}", Inter, system-ui, sans-serif`, I: `Inter, system-ui, sans-serif` };
    const audioOpts = { music: opts.music !== false, sfx: opts.sound !== false, voice: voiceBuf };
    const needAudio = audioOpts.music || audioOpts.sfx || !!voiceBuf;
    let blob = null, engine = "webcodecs";
    if (hasWC()) {
      try {
        const codecs = await pickCodecs(needAudio);
        if (codecs) {
          let audioBuf = null;
          if (needAudio) {
            const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oac = new OAC(2, Math.ceil(plan.total * 48000), 48000);
            buildAudio(oac, oac.destination, V, 0, audioOpts); audioBuf = await oac.startRendering();
          }
          blob = await encodeWebCodecs(V, ctx, cv, audioBuf, codecs, opts.onProgress);
        }
      } catch (e) { console.warn("WebCodecs:", e && e.message); blob = null; }
    }
    if (opts.audioContext && blob) { try { opts.audioContext.close(); } catch (e) {} }
    if (!blob) {
      if (!hasMR()) throw new Error("Video yozilmadi. Chrome yoki Safari'ning yangi versiyasida qayta urinib ko'ring.");
      engine = "mediarecorder";
      let ac = opts.audioContext || null;
      if (!ac && needAudio && (window.AudioContext || window.webkitAudioContext)) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
      blob = await recordRealtime(V, ctx, cv, needAudio ? ac : null, audioOpts, opts.onProgress);
      if (ac) ac.close().catch(() => {});
    }
    videoFrame(ctx, Math.max(1.2, Math.min(2.2, plan.segs[0].dur - .3)), V);   // muqova kadr
    const poster = cv.toDataURL("image/jpeg", .8);
    const type = blob.type || "video/mp4";
    return { blob, ext: /mp4/.test(type) ? "mp4" : "webm", mime: type, duration: plan.total, voiced: !!voiceBuf, poster, engine };
  }

  const api = { renderVideo, videoFrame, videoPlan, voiceTiming, voiceWords, videoSupported, buildAudio, W, H, FPS, LEAD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StudioVideo = api;
})(typeof window !== "undefined" ? window : globalThis);
