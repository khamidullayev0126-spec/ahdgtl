// Avatarlarni PNG qilish: node render.js  → avatar-sage.png, avatar-peach.png, avatar-dark.png, taqqoslash.png
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const THREE_DIR = path.join(__dirname, "../../video/reels/19-buddy-1-uy-vazifa/node_modules");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".ttf": "font/ttf", ".svg": "image/svg+xml" };
const ROOT = path.join(__dirname, "../../..");
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = u.startsWith("/three/") ? path.join(THREE_DIR, u) : u.startsWith("/f/") ? path.join(ROOT, u.slice(3)) : path.join(__dirname, u);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); res.end(d); });
});
(async () => {
  await new Promise(r => srv.listen(0, r));
  const port = srv.address().port;
  const br = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await br.newPage({ viewport: { width: 1024, height: 1024 } });
  p.on("pageerror", e => console.error(e.message));
  for (const v of ["1", "2", "3"]) {
    await p.goto(`http://127.0.0.1:${port}/avatar2.html?v=${v}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(__dirname, `profil-${v}.png`) });
  }
  // Taqqoslash: Telegram chatlar ro'yxatida kanal logotipi va profil qanday ko'rinadi
  await p.setViewportSize({ width: 1080, height: 760 });
  await p.goto(`http://127.0.0.1:${port}/taqqoslash.html`);
  await p.waitForFunction(() => document.fonts.ready.then(() => true));
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(__dirname, "taqqoslash.png") });
  await br.close(); srv.close();
  console.log("✅ tayyor");
})();
