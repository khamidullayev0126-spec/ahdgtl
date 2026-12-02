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

  // ---------------- Uslub: och fon, burchakda doiralar, qalin chiziqli kartalar (AHdigital Reels uslubi) ----------------
  const INK = "#1d1b1a", PAPER = "#fffdf8";
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
  const popS = (lt, delay, dur = .45) => easeBack((lt - delay) / dur);
  const fadeA = (lt, delay, dur = .3) => clamp((lt - delay) / dur);
  function withPop(ctx, cx, cy, s, a, fn) { if (s <= 0.001 || a <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(a); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); fn(); ctx.restore(); }
  function card(ctx, x, y, w, h, { fill = PAPER, r = 36, sh = 16, line = 6 } = {}) {
    ctx.fillStyle = INK; rr(ctx, x + sh, y + sh, w, h, r); ctx.fill();
    ctx.fillStyle = fill; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke();
  }
  function centerText(ctx, text, cx, cy, font, color, maxW) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let s = String(text); if (maxW) while (s.length > 3 && ctx.measureText(s).width > maxW) s = s.slice(0, -2) + "…";
    ctx.fillText(s, cx, cy); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  }
  // Bir necha qatorga sig'adigan matn (markazda). Qaytaradi: balandlik
  function block(ctx, text, cx, top, { font, weight, size, min, maxW, maxLines, color, lh = 1.12 }) {
    const fit = fitText(ctx, text, font, weight, maxW, maxLines, size, min);
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "top";
    fit.lines.forEach((l, j) => ctx.fillText(l, cx, top + j * fit.px * lh));
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    return fit.lines.length * fit.px * lh;
  }
  function chip(ctx, V, text, cx, cy, { fill = V.chipFill, color = V.chipInk, size = 38, a = 1, mono = false } = {}) {
    if (a <= 0 || !text) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.font = `700 ${size}px ${mono ? "ui-monospace, Menlo, monospace" : V.I}`;
    const tw = Math.min(ctx.measureText(text).width, W - 200), h = size * 1.9, w = tw + size * 1.6;
    ctx.fillStyle = fill; rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
    centerText(ctx, text, cx, cy + 2, `700 ${size}px ${mono ? "ui-monospace, Menlo, monospace" : V.I}`, color, W - 200);
    ctx.restore();
  }
  // Sarlavha: so'zma-so'z chiqadi, asosiy so'z rangli
  function title(ctx, V, text, cy, lt, delay, { size = 112, min = 64, maxLines = 3 } = {}) {
    const F = V.F, fit = fitText(ctx, text, F, V.st.w, W - 160, maxLines, size, min), lh = fit.px * 1.1, hi = hiIndex(text);
    let y = cy - (fit.lines.length - 1) * lh / 2, wi = 0;
    for (const line of fit.lines) {
      const ws = line.split(" "), sp = ctx.measureText(" ").width, total = ctx.measureText(line).width;
      let x = W / 2 - total / 2;
      for (const w of ws) {
        const ww = ctx.measureText(w).width, a = clamp((lt - delay - wi * .06) / .3), e = easeBack(a);
        if (a > 0) { ctx.save(); ctx.globalAlpha *= clamp(a * 1.5); ctx.translate(x + ww / 2, y); ctx.scale(.7 + .3 * e, .7 + .3 * e); ctx.translate(0, (1 - e) * 30);
          ctx.font = `${V.st.w} ${fit.px}px ${F}`; ctx.textBaseline = "middle"; ctx.fillStyle = wi === hi ? V.p.accent : V.ink; ctx.fillText(w, -ww / 2, 0); ctx.restore(); }
        x += ww + sp; wi++;
      }
      y += lh;
    }
    return { top: cy - (fit.lines.length - 1) * lh / 2 - fit.px / 2, bottom: cy + (fit.lines.length - 1) * lh / 2 + fit.px / 2 };
  }
  const hiIndex = text => { const ws = String(text).split(/\s+/); let best = -1, len = 3; ws.forEach((w, i) => { const l = w.replace(/[^\p{L}\d%]/gu, "").length + (/\d/.test(w) ? 10 : 0); if (l > len) { len = l; best = i; } }); return best; };
  function emojiAt(ctx, V, e, x, y, size) { ctx.font = `${size}px ${V.I}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText(e, x, y + size * .05); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; }
  function photoFit(ctx, im, x, y, w, h) { const s = Math.max(w / im.width, h / im.height); ctx.save(); rr(ctx, x, y, w, h, 22); ctx.clip(); ctx.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); ctx.restore(); }

  function drawBg(ctx, V, t) {
    const { p } = V;
    ctx.fillStyle = V.bg; ctx.fillRect(0, 0, W, H);
    const wob = Math.sin(t * .9) * 18;
    ctx.fillStyle = hexA(p.accent2, V.dark ? .35 : .55); ctx.beginPath(); ctx.arc(W + 30, -30, 360 + wob, 0, 7); ctx.fill();
    ctx.fillStyle = hexA(p.accent, V.dark ? .3 : .22); ctx.beginPath(); ctx.arc(-50, H + 40, 400 - wob, 0, 7); ctx.fill();
    ctx.fillStyle = hexA(p.accent, .1); ctx.beginPath(); ctx.arc(W - 120, H * .62 + wob, 90, 0, 7); ctx.fill();
  }

  // ---------------- Vizual elementlar (Claude har sahnaga bittasini tanlaydi) ----------------
  const AREA = { cx: W / 2, cy: 1030, w: 900, h: 620 };
  function vStat(ctx, V, v, lt) {
    const w = 780, h = 460, x = W / 2 - w / 2, y = AREA.cy - h / 2 - 20;
    withPop(ctx, W / 2, AREA.cy, popS(lt, .3), fadeA(lt, .3), () => {
      card(ctx, x, y, w, h);
      const m = String(v.big).match(/^([^\d]*)(\d+(?:[.,]\d+)?)(.*)$/), k = easeOut((lt - .45) / .9);
      let big = v.big;
      if (m) { const n = parseFloat(m[2].replace(",", ".")), dec = (m[2].split(/[.,]/)[1] || "").length; big = m[1] + (n * k).toFixed(dec).replace(".", m[2].includes(",") ? "," : ".") + m[3]; }
      ctx.font = `${V.st.w} 200px ${V.F}`; let px = 200; while (px > 90 && ctx.measureText(big).width > w - 100) { px -= 10; ctx.font = `${V.st.w} ${px}px ${V.F}`; }
      centerText(ctx, big, W / 2, y + h * .44, `${V.st.w} ${px}px ${V.F}`, INK);
      if (v.small) centerText(ctx, v.small, W / 2, y + h * .8, `600 42px ${V.I}`, "#6b625b", w - 80);
    });
    if (v.a) withPop(ctx, W / 2 + 300, AREA.cy - 250, popS(lt, 1.2, .4), 1, () => {
      ctx.save(); ctx.translate(W / 2 + 300, AREA.cy - 250); ctx.rotate(.12); ctx.font = `800 40px ${V.I}`;
      const tw = ctx.measureText(v.a).width + 60; ctx.fillStyle = V.p.accent; rr(ctx, -tw / 2, -40, tw, 80, 14); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(v.a, 0, 3); ctx.restore();
    });
  }
  function vVs(ctx, V, v, lt) {
    const w = 400, h = 430, y = AREA.cy - h / 2 - 20;
    const side = (x, text, dark, delay) => withPop(ctx, x + w / 2, y + h / 2, popS(lt, delay), fadeA(lt, delay), () => {
      card(ctx, x, y, w, h, { fill: dark ? (V.dark ? V.p.accent : INK) : PAPER });
      block(ctx, text, x + w / 2, y + 70, { font: V.F, weight: V.st.w, size: 76, min: 40, maxW: w - 60, maxLines: 4, color: dark ? (V.dark ? V.p.dark : "#fff") : INK });
    });
    side(W / 2 - w - 30, v.a || "", false, .3);
    side(W / 2 + 30, v.b || "", true, .75);
    withPop(ctx, W / 2, AREA.cy, popS(lt, .55, .35), 1, () => { ctx.fillStyle = V.p.accent; ctx.beginPath(); ctx.arc(W / 2, AREA.cy - 20, 56, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); centerText(ctx, "vs", W / 2, AREA.cy - 20, `900 48px ${V.I}`, "#fff"); });
    if (v.small) centerText(ctx, v.small, W / 2, y + h + 80, `600 40px ${V.I}`, V.muted, W - 160);
  }
  function vChecklist(ctx, V, v, lt) {
    const items = (v.items || []).slice(0, 4), rowH = 128, gap = 34, total = items.length * rowH + (items.length - 1) * gap, y0 = AREA.cy - total / 2 - 10;
    items.forEach((it, j) => {
      const y = y0 + j * (rowH + gap), d = .3 + j * .35, a = easeOut((lt - d) / .4);
      if (a <= 0) return;
      ctx.save(); ctx.globalAlpha *= a; ctx.translate((1 - a) * -120, 0);
      card(ctx, 90, y, 900, rowH, { r: 28, sh: 12 });
      const em = /^\p{Extended_Pictographic}/u.test(it) ? [...it][0] : null, txt = em ? it.slice(em.length).trim() : it;
      const ck = popS(lt, d + .25, .35);
      withPop(ctx, 170, y + rowH / 2, ck, 1, () => { ctx.fillStyle = V.p.accent2; ctx.beginPath(); ctx.arc(170, y + rowH / 2, 42, 0, 7); ctx.fill(); emojiAt(ctx, V, em || "✅", 170, y + rowH / 2, 48); });
      ctx.font = `700 44px ${V.I}`; ctx.fillStyle = INK; ctx.textBaseline = "middle"; let s = txt; while (s.length > 3 && ctx.measureText(s).width > 740) s = s.slice(0, -2) + "…"; ctx.fillText(s, 236, y + rowH / 2 + 2); ctx.textBaseline = "alphabetic";
      ctx.restore();
    });
  }
  function bubble(ctx, V, text, right, y, lt, delay) {
    const a = easeOut((lt - delay) / .35); if (a <= 0) return 0;
    ctx.font = `600 44px ${V.I}`; const lines = wrap(ctx, text, 620).slice(0, 3), tw = Math.max(...lines.map(l => ctx.measureText(l).width)), w = tw + 80, h = lines.length * 58 + 56;
    const x = right ? W - 90 - w : 90;
    withPop(ctx, right ? x + w : x, y + h, .8 + .2 * a, a, () => {
      card(ctx, x, y, w, h, { fill: right ? V.p.accent : PAPER, r: 34, sh: 10 });
      ctx.font = `600 44px ${V.I}`; ctx.fillStyle = right ? "#fff" : INK; lines.forEach((l, j) => ctx.fillText(l, x + 40, y + 70 + j * 58));
    });
    return h;
  }
  function vChat(ctx, V, v, lt) {
    const items = (v.items || []).slice(0, 3); let y = AREA.cy - 280;
    items.forEach((it, j) => {
      const d = .3 + j * .9;
      if (j > 0 && lt > d - .6 && lt < d) {   // yozmoqda… nuqtalari
        const x = j % 2 ? W - 90 - 170 : 90; card(ctx, x, y, 170, 90, { fill: j % 2 ? V.p.accent : PAPER, r: 45, sh: 8 });
        for (let q = 0; q < 3; q++) { ctx.fillStyle = j % 2 ? "#fff" : INK; ctx.globalAlpha = .4 + .6 * Math.max(0, Math.sin(lt * 9 - q)); ctx.beginPath(); ctx.arc(x + 50 + q * 35, y + 45, 10, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      const h = bubble(ctx, V, it, j % 2 === 1, y, lt, d); y += (h || 0) + 50;
    });
  }
  function vProgress(ctx, V, v, lt) {
    const w = 900, h = 320, x = 90, y = AREA.cy - h / 2 - 20, pct = clamp((v.pct || 0) / 100), k = easeOut((lt - .6) / 1.1);
    withPop(ctx, W / 2, AREA.cy, popS(lt, .3), fadeA(lt, .3), () => {
      card(ctx, x, y, w, h);
      ctx.font = `700 46px ${V.I}`; ctx.fillStyle = INK; let s = v.a || v.small || ""; while (s.length > 3 && ctx.measureText(s).width > w - 260) s = s.slice(0, -2) + "…"; ctx.fillText(s, x + 50, y + 90);
      centerText(ctx, Math.round((v.pct || 0) * k) + "%", x + w - 110, y + 78, `${V.st.w} 64px ${V.F}`, V.p.accent);
      ctx.fillStyle = hexA(V.p.accent, .18); rr(ctx, x + 50, y + 160, w - 100, 56, 28); ctx.fill();
      ctx.fillStyle = V.p.accent; rr(ctx, x + 50, y + 160, Math.max(56, (w - 100) * pct * k), 56, 28); ctx.fill();
      if (v.small && v.a) { ctx.font = `500 36px ${V.I}`; ctx.fillStyle = "#6b625b"; ctx.fillText(v.small, x + 50, y + 272); }
    });
  }
  function vSteps(ctx, V, v, lt) {
    const items = (v.items || []).slice(0, 3), n = items.length || 1, xs = items.map((_, j) => W / 2 + (j - (n - 1) / 2) * 310), y = AREA.cy - 90;
    const lk = easeOut((lt - .4) / (n * .45));
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.setLineDash([18, 16]); ctx.beginPath(); ctx.moveTo(xs[0], y); ctx.lineTo(xs[0] + (xs[n - 1] - xs[0]) * lk, y); ctx.stroke(); ctx.setLineDash([]);
    items.forEach((it, j) => {
      const d = .35 + j * .45;
      withPop(ctx, xs[j], y, popS(lt, d), fadeA(lt, d), () => {
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(xs[j] + 10, y + 10, 90, 0, 7); ctx.fill();
        ctx.fillStyle = j === n - 1 ? V.p.accent : PAPER; ctx.beginPath(); ctx.arc(xs[j], y, 90, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
        centerText(ctx, String(j + 1), xs[j], y + 4, `${V.st.w} 90px ${V.F}`, j === n - 1 ? "#fff" : INK);
        block(ctx, it, xs[j], y + 130, { font: V.I, weight: 700, size: 40, min: 30, maxW: 280, maxLines: 3, color: V.ink });
      });
    });
  }
  function vEmoji(ctx, V, v, sc, lt) {
    const e = [...String(v.big || sc.emoji || "⭐")].filter(ch => !/[\s\d]/.test(ch)).join("") || sc.emoji, n = Math.max(1, Math.min(12, Math.round(v.pct || 8))), cols = n > 8 ? 4 : n > 4 ? 4 : n, rows = Math.ceil(n / cols);
    const cw = 820, ch = rows * 170 + 80, x = W / 2 - cw / 2, y = AREA.cy - ch / 2 - 40;
    withPop(ctx, W / 2, AREA.cy, popS(lt, .2), fadeA(lt, .2), () => card(ctx, x, y, cw, ch));
    for (let j = 0; j < n; j++) {
      const cx = W / 2 + ((j % cols) - (cols - 1) / 2) * 180, cy = y + 40 + 85 + Math.floor(j / cols) * 170;
      withPop(ctx, cx, cy, popS(lt, .45 + j * .1, .3), 1, () => emojiAt(ctx, V, e, cx, cy, 110));
    }
    if (v.small) centerText(ctx, v.small, W / 2, y + ch + 90, `700 46px ${V.I}`, V.ink, W - 160);
  }
  function vCard(ctx, V, v, sc, lt) {
    const w = 820, h = 520, x = W / 2 - w / 2, y = AREA.cy - h / 2 - 20;
    withPop(ctx, W / 2, AREA.cy, popS(lt, .3), fadeA(lt, .3), () => {
      card(ctx, x, y, w, h);
      emojiAt(ctx, V, sc.emoji || "✨", W / 2, y + 130, 140);
      const top = y + 240;
      if (v.big) block(ctx, v.big, W / 2, top, { font: V.F, weight: V.st.w, size: 76, min: 44, maxW: w - 100, maxLines: 2, color: INK });
      if (v.small) centerText(ctx, v.small, W / 2, y + h - 70, `600 40px ${V.I}`, "#6b625b", w - 80);
    });
  }
  function vPhoto(ctx, V, v, sc, lt, k) {
    const im = V.imgs[k % V.imgs.length], w = 760, h = 700, x = W / 2 - w / 2, y = AREA.cy - h / 2 - 30, a = popS(lt, .25, .5);
    withPop(ctx, W / 2, AREA.cy, a, fadeA(lt, .25), () => {
      ctx.save(); ctx.translate(W / 2, AREA.cy); ctx.rotate((k % 2 ? 1 : -1) * .035); ctx.translate(-W / 2, -AREA.cy);
      card(ctx, x, y, w, h, { r: 30 });
      const z = 1 + .06 * clamp(lt / 3.4); ctx.save(); rr(ctx, x + 30, y + 30, w - 60, h - 150, 22); ctx.clip(); ctx.translate(W / 2, y + 30 + (h - 150) / 2); ctx.scale(z, z); ctx.translate(-W / 2, -(y + 30 + (h - 150) / 2)); photoFit(ctx, im, x + 30, y + 30, w - 60, h - 150); ctx.restore();
      centerText(ctx, v.small || v.big || "", W / 2, y + h - 62, `700 42px ${V.I}`, INK, w - 80);
      ctx.restore();
    });
  }
  function visual(ctx, V, sc, lt, k) {
    const v = sc.visual || {}, type = v.type === "photo" && !V.imgs.length ? "card" : v.type;
    if (type === "stat" && v.big) return vStat(ctx, V, v, lt);
    if (type === "vs" && v.a && v.b) return vVs(ctx, V, v, lt);
    if (type === "checklist" && (v.items || []).length) return vChecklist(ctx, V, v, lt);
    if (type === "chat" && (v.items || []).length) return vChat(ctx, V, v, lt);
    if (type === "progress" && v.pct) return vProgress(ctx, V, v, lt);
    if (type === "steps" && (v.items || []).length) return vSteps(ctx, V, v, lt);
    if (type === "emoji") return vEmoji(ctx, V, v, sc, lt);
    if (type === "photo") return vPhoto(ctx, V, v, sc, lt, k);
    if (V.imgs.length && !v.big) return vPhoto(ctx, V, { small: v.small }, sc, lt, k);
    return vCard(ctx, V, { big: v.big || sc.text, small: v.big ? v.small : "" }, sc, lt);
  }

  // Pastdagi qora subtitr: diktor aytayotgan so'z ajratiladi; ovoz bo'lmasa — sahna matni
  function caption(ctx, V, i, t, lt, text) {
    let words = null, active = -1;
    const ws = V.words.filter(w => w.line === i);
    if (ws.length) {
      if (t < ws[0].t - .1) return;
      const chunks = []; let cur = [];
      for (const w of ws) { if (cur.length >= 5 || cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length > 30) { chunks.push(cur); cur = []; } cur.push(w); }
      if (cur.length) chunks.push(cur);
      let ch = chunks[0]; for (const c of chunks) if (c[0].t <= t) ch = c;
      words = ch.map(w => w.w); active = ch.filter(w => w.t <= t).length - 1;
    } else if (text) { if (lt < .9) return; words = String(text).split(/\s+/); }
    if (!words) return;
    ctx.font = `800 50px ${V.I}`;
    const lines = []; let line = [];
    for (const [j, w] of words.entries()) { const tryL = [...line, w].join(" "); if (ctx.measureText(tryL).width > W - 260 && line.length) { lines.push(line); line = []; } line.push(w); line.idx = line.idx ?? j; }
    if (line.length) lines.push(line);
    const show = lines.slice(0, 2), h = show.length * 66 + 50, wMax = Math.max(...show.map(l => ctx.measureText(l.join(" ")).width)) + 90, y = 1560 - h / 2;
    ctx.fillStyle = V.chipFill; rr(ctx, W / 2 - wMax / 2, y, wMax, h, 26); ctx.fill();
    let gi = 0;
    show.forEach((l, li) => {
      const lw = ctx.measureText(l.join(" ")).width; let x = W / 2 - lw / 2; const yy = y + 58 + li * 66;
      for (const w of l) { ctx.fillStyle = gi === active ? V.p.accent2 : V.chipInk; ctx.fillText(w, x, yy); x += ctx.measureText(w + " ").width; gi++; }
    });
  }

  function drawSeg(ctx, V, i, lt) {
    const { d, c, plan } = V, g = plan.segs[i], t = g.start + lt;
    if (g.type === "intro") {
      if (V.logo || V.imgs.length) {
        const im = V.logo || V.imgs[0], logo = !!V.logo, s = 380;
        withPop(ctx, W / 2, 620, popS(lt, .1, .55), 1, () => {
          ctx.save(); ctx.translate(W / 2, 620); ctx.rotate(-.04 + .02 * Math.sin(t * 2)); ctx.translate(-W / 2, -620);
          if (logo) { card(ctx, W / 2 - s / 2, 620 - s / 2, s, s, { r: 60 }); const k2 = Math.min((s - 80) / im.width, (s - 80) / im.height); ctx.drawImage(im, W / 2 - im.width * k2 / 2, 620 - im.height * k2 / 2, im.width * k2, im.height * k2); }
          else { card(ctx, W / 2 - 330, 620 - 260, 660, 520, { r: 30 }); photoFit(ctx, im, W / 2 - 300, 620 - 230, 600, 460); }
          ctx.restore();
        });
      } else withPop(ctx, W / 2, 620, popS(lt, .1, .55), 1, () => {
        ctx.save(); ctx.translate(W / 2, 620); ctx.rotate(-.06 + .03 * Math.sin(t * 2)); ctx.translate(-W / 2, -620);
        card(ctx, W / 2 - 170, 620 - 170, 340, 340, { r: 70, fill: V.p.accent2 }); emojiAt(ctx, V, d.emoji || "✨", W / 2, 620, 190); ctx.restore();
      });
      title(ctx, V, d.name, 1030, lt, .45, { size: 140, min: 80 });
      chip(ctx, V, d.tagline, W / 2, 1290, { a: fadeA(lt, 1.0), size: 40 });
      caption(ctx, V, i, t, lt, "");
    } else if (g.type === "scene") {
      const sc = g.sc;
      chip(ctx, V, `${g.k + 1} · ${sc.label || sc.emoji}`, W / 2, 230, { a: fadeA(lt, .05), size: 36 });
      title(ctx, V, sc.title, 460, lt, .15, { size: 108, min: 64 });
      visual(ctx, V, sc, lt, g.k);
      caption(ctx, V, i, t, lt, sc.text);
    } else {
      const lines = [c.phone && "📞 " + c.phone, c.telegram && "@" + c.telegram, c.instagram && "📸 @" + c.instagram, c.address && "📍 " + c.address].filter(Boolean).slice(0, 3);
      const nf = fitText(ctx, d.name, V.F, V.st.w, 800, 2, 100, 60), nameH = nf.lines.length * nf.px * 1.12;
      const w = 900, h = 260 + nameH + 70 + (d.cta ? 210 : 0) + lines.length * 96 + 40, x = W / 2 - w / 2, y = Math.max(300, 860 - h / 2);
      withPop(ctx, W / 2, y + h / 2, popS(lt, .05, .5), fadeA(lt, .05), () => {
        card(ctx, x, y, w, h);
        if (V.logo) { const k2 = Math.min(150 / V.logo.width, 150 / V.logo.height); ctx.drawImage(V.logo, W / 2 - V.logo.width * k2 / 2, y + 150 - V.logo.height * k2 / 2, V.logo.width * k2, V.logo.height * k2); }
        else emojiAt(ctx, V, d.emoji || "✨", W / 2, y + 150, 130);
        const hh = block(ctx, d.name, W / 2, y + 260, { font: V.F, weight: V.st.w, size: 100, min: 60, maxW: w - 100, maxLines: 2, color: INK });
        let yy = y + 260 + hh + 70;
        if (d.cta) {
          const pulse = 1 + .045 * Math.exp(-((t % V.beat) / .12)); ctx.font = `800 54px ${V.I}`; const bw = ctx.measureText(d.cta).width + 120;
          withPop(ctx, W / 2, yy + 50, popS(lt, .6, .4) * pulse, 1, () => { ctx.fillStyle = INK; rr(ctx, W / 2 - bw / 2, yy, bw, 104, 52); ctx.fill(); centerText(ctx, d.cta, W / 2, yy + 54, `800 54px ${V.I}`, "#fff"); });
          if (lt > 1.1) { const tap = Math.max(0, Math.sin((t - 1.1) * 5)); emojiAt(ctx, V, "👆", W / 2 + bw / 2 - 30, yy + 140 + tap * 22, 90); }
          yy += 210;
        }
        lines.forEach((l, j) => chip(ctx, V, l, W / 2, yy + j * 96, { fill: INK, color: "#fff", size: 38, a: fadeA(lt, 1.1 + j * .15), mono: l.startsWith("@") }));
      });
      if (V.badge) centerText(ctx, "AHdigital AI studiyasida yasalgan", W / 2, H - 120, `600 30px ${V.I}`, V.muted);
      caption(ctx, V, i, t, lt, "");
    }
  }

  // ---------------- Butun kadr ----------------
  function videoFrame(ctx, t, V) {
    const { plan } = V;
    ctx.save(); ctx.globalAlpha = 1; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round"; ctx.setLineDash([]);
    let i = plan.segs.findIndex(g => t >= g.start && t < g.start + g.dur); if (i < 0) i = plan.segs.length - 1;
    const g = plan.segs[i], lt = t - g.start;
    drawBg(ctx, V, t);
    const OUT = .28;
    if (i > 0 && lt < OUT) {   // oldingi sahna yuqoriga ketadi, yangisi pastdan keladi
      const k = easeInOut(lt / OUT), prev = plan.segs[i - 1];
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(0, -70 * k); drawSeg(ctx, V, i - 1, prev.dur + lt); ctx.restore();
      ctx.save(); ctx.globalAlpha = k; ctx.translate(0, 60 * (1 - k)); drawSeg(ctx, V, i, lt); ctx.restore();
    } else drawSeg(ctx, V, i, lt);
    // hikoya chiziqlari va nom
    const n = plan.segs.length, gap = 10, bw = (W - 2 * 44 - gap * (n - 1)) / n;
    for (let j = 0; j < n; j++) {
      const x = 44 + j * (bw + gap), f = j < i ? 1 : j > i ? 0 : clamp(lt / g.dur);
      ctx.fillStyle = hexA(V.dark ? "#ffffff" : INK, .15); rr(ctx, x, 40, bw, 8, 4); ctx.fill();
      if (f > 0) { ctx.fillStyle = V.dark ? "#fff" : INK; rr(ctx, x, 40, Math.max(8, bw * f), 8, 4); ctx.fill(); }
    }
    if (g.type === "scene") { ctx.font = `700 34px ${V.I}`; ctx.fillStyle = V.muted; ctx.textBaseline = "middle"; ctx.fillText(String(V.d.name || "").slice(0, 30), 44, 100); ctx.textBaseline = "alphabetic"; }
    if (V.badge && g.type !== "outro") { ctx.font = `600 28px ${V.I}`; ctx.fillStyle = V.muted; ctx.textAlign = "right"; ctx.fillText("AHdigital AI", W - 44, H - 50); ctx.textAlign = "left"; }
    ctx.restore();
  }

  // Rang va shrift sozlamalari (renderVideo va testlar ishlatadi)
  function styleOf(V) {
    const dark = lum(V.p.bg) < .45;
    return Object.assign(V, { dark, bg: V.p.bg, ink: dark ? V.p.ink : INK, muted: dark ? hexA("#ffffff", .6) : "#6b625b", chipFill: dark ? V.p.accent2 : INK, chipInk: dark ? V.p.dark : "#fff",
      F: `"${V.st.font}", Inter, system-ui, sans-serif`, I: `Inter, system-ui, sans-serif` });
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
    const V = styleOf({ d, c, p, st, imgs, logo, plan, words, seed, beat, badge: opts.badge !== false });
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

  const api = { renderVideo, videoFrame, videoPlan, voiceTiming, voiceWords, videoSupported, buildAudio, styleOf, W, H, FPS, LEAD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StudioVideo = api;
})(typeof window !== "undefined" ? window : globalThis);
