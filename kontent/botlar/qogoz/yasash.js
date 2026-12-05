// Qog'oz e'lonni yig'ish: QR va yirtiladigan bo'laklarni qo'yib, A4 PDF va PNG ko'rinish chiqaradi.
// Ishga tushirish: node kontent/botlar/qogoz/yasash.js [vaqtinchalik-papka]
const fs = require("fs"), os = require("os"), path = require("path"), { chromium } = require("playwright");
const dir = __dirname, root = path.resolve(dir, "../../..");
const tmpDir = process.argv[2] || os.tmpdir();
const tabs = (a, b) => Array.from({ length: 8 }, () => `<div class="tab"><div><b>${a}</b>${b}</div></div>`).join("");
const qr = f => fs.readFileSync(path.join(dir, f), "utf8").replace(/<\?xml[^>]*>/, "");
const html = fs.readFileSync(path.join(dir, "elon.html"), "utf8")
  .replace(/url\(\.\.\/\.\.\/\.\.\/([^)]+)\)/g, (_, f) => `url(file://${path.join(root, f)})`)
  .replace("__QR_NAVBAT__", qr("qr-navbat.svg")).replace("__QR_OILA__", qr("qr-oila.svg"))
  .replace("__TABS_NAVBAT__", tabs("Elektron navbat", "1 oy bepul · ah-digital.uz"))
  .replace("__TABS_OILA__", tabs("Oila xotira kitobi", "3 hikoya bepul · ah-digital.uz"));
const tmp = path.join(tmpDir, "navbat-oila-elon.html");
fs.writeFileSync(tmp, html);

(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
    await p.goto("file://" + tmp);
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: path.join(dir, "navbat-oila-elon-A4.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  } finally { await b.close(); }
  // PNG ko'rinish PDF'ning o'zidan olinadi (ekrandagi bilan bir xil bo'lishi uchun)
  const { execFileSync } = require("child_process");
  const pdf = path.join(dir, "navbat-oila-elon-A4.pdf");
  [["1", "navbat-elon"], ["2", "oila-elon"]].forEach(([n, f]) =>
    execFileSync("pdftoppm", ["-r", "150", "-png", "-f", n, "-l", n, "-singlefile", pdf, path.join(dir, f)]));
  console.log("tayyor");
})();
