// Rasmdagi QR kodni o'qish — butunlay shu serverda, internetsiz va AI'siz.
// Firibgarlar ko'pincha havolani QR kod ichiga yashiradi («to'lov uchun skanerlang»).
// Rasm XOTIRADA o'qiladi, diskka yozilmaydi. Juda katta rasmlar (xotirani to'ldirish hujumi) rad etiladi.

const jsQR = require("jsqr");
const jpeg = require("jpeg-js");
const { PNG } = require("pngjs");

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 4096;

function isJpeg(b) { return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; }
function isPng(b) { return b.length > 24 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a; }

// Rasm → { width, height, data (RGBA) } yoki null
function decode(buf) {
  if (!Buffer.isBuffer(buf) || buf.length > MAX_BYTES) return null;
  try {
    if (isJpeg(buf)) {
      const img = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 16, maxMemoryUsageInMB: 128 });
      return img.width <= MAX_SIDE && img.height <= MAX_SIDE ? img : null;
    }
    if (isPng(buf)) {
      const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);       // IHDR — o'qishdan OLDIN o'lchamni tekshiramiz
      if (!w || !h || w > MAX_SIDE || h > MAX_SIDE) return null;
      const img = PNG.sync.read(buf);
      return { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data.buffer, img.data.byteOffset, img.data.length) };
    }
  } catch { /* buzilgan rasm — QR yo'q deb hisoblaymiz */ }
  return null;
}

// Rasm ichidagi QR kod matni (odatda havola) yoki null
function readQr(buf) {
  const img = decode(buf);
  if (!img) return null;
  try {
    const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
    const text = r && String(r.data || "").trim();
    return text ? text.slice(0, 2000) : null;
  } catch { return null; }
}

module.exports = { readQr, decode, isJpeg, isPng };
