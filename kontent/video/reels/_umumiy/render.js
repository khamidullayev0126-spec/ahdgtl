// Reels 25–27 umumiy render. Reel papkasida: node ../_umumiy/render.js [fps] [masshtab] [boshlanish] [tugash]
//   tez ko'rish:  node render.js 6 0.5      kadrlar: node render.js kadr 1 5 9 ...
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const DIR = process.cwd(), NAME = path.basename(DIR);
const ROOT = path.join(__dirname, "../../../..");
const beats = JSON.parse(fs.readFileSync(path.join(DIR, "plan/beats.json"), "utf8"));
const MIME = { ".html": "text/html", ".css": "text/css", ".webp": "image/webp", ".js": "text/javascript", ".ttf": "font/ttf", ".jpg": "image/jpeg", ".png": "image/png" };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = u.startsWith("/three/") ? path.join(__dirname, "../19-buddy-1-uy-vazifa/node_modules", u) : u.startsWith("/f/") ? path.join(ROOT, u.slice(3)) : path.join(DIR, u);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); res.end(d); });
});
(async () => {
  await new Promise(r => srv.listen(0, r));
  const port = srv.address().port;
  const args = process.argv.slice(2);
  const stills = args[0] === "kadr" ? args.slice(1).map(Number) : null;
  const [fps = 30, scale = 1, t0 = 0, t1 = beats.end] = stills ? [] : args.map(Number);
  const br = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: stills ? 0.5 : scale });
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
  await p.goto(`http://127.0.0.1:${port}/sahna.html`);
  await p.waitForFunction(() => window.render && window.ready);
  await p.evaluate(b => window.setBeats(b), beats);
  await p.evaluate(() => window.ready);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), NAME + "-"));
  if (stills) {
    for (const t of stills) { await p.evaluate(tt => window.render(tt), t); await p.screenshot({ path: path.join(dir, `k-${String(t).padStart(5, "0")}.jpg`), type: "jpeg", quality: 85 }); }
    const out = path.join(DIR, "plan/kadrlar.jpg");
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-pattern_type", "glob", "-i", path.join(dir, "k-*.jpg"), "-vf", `tile=${Math.min(stills.length, 4)}x${Math.ceil(stills.length / 4)}`, out]);
    console.log("✅", out);
  } else {
    let n = 0;
    for (let t = t0; t < t1; t += 1 / fps) {
      await p.evaluate(tt => window.render(tt), t);
      await p.screenshot({ path: path.join(dir, String(n++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 90 });
    }
    const voice = path.join(DIR, "ref/ovoz.wav"), sfx = path.join(DIR, "ref/sfx.wav");
    const out = path.join(DIR, (scale < 1 ? "korish-" : "") + NAME + ".mp4");
    // Ovoz: effektlar diktor gapirganda pasayadi (sidechain), balandlik 2 bosqichda bir xil (linear) — "titrash"/pompalash yo'q
    const DUCK = process.env.DUCK !== "0";
    const mixF = `[1:a]volume=1.0,asplit=2[v][vk];[2:a]volume=0.5[s0];` + (DUCK ? `[s0][vk]sidechaincompress=threshold=0.02:ratio=4:attack=15:release=250[s]` : `[vk]anullsink;[s0]anull[s]`) + `;[v][s]amix=inputs=2:normalize=0:duration=first`;
    const meas = require("child_process").spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(t0), "-i", voice, "-ss", String(t0), "-i", sfx,
      "-filter_complex", mixF.replace("[1:a]", "[0:a]").replace("[2:a]", "[1:a]") + `,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json`, "-t", String(t1 - t0), "-f", "null", "-"]).stderr;
    const m = JSON.parse(String(meas).match(/\{[\s\S]*?\}/)[0]);
    const ln = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(dir, "%05d.jpg"),
      "-ss", String(t0), "-i", voice, "-ss", String(t0), "-i", sfx,
      "-filter_complex", mixF + `,${ln},aresample=48000,apad[a]`,
      "-map", "0:v", "-map", "[a]", "-t", String(t1 - t0), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", scale < 1 ? "28" : "18",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out]);
    console.log("✅", path.basename(out), n, "kadr");
  }
  if (errs.length) console.log("⚠️", errs.slice(0, 5));
  fs.rmSync(dir, { recursive: true }); await br.close(); srv.close();
})();
