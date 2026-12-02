// Mijoz qayerdan keldi (Admin → Manbalar). Shaxsiy ma'lumot yig'ilmaydi — faqat kanal nomi (instagram, telegram…).
// Manba: ?ref= yoki ?utm_source= → bo'lmasa, qaysi saytdan o'tib kelgani (referrer) → Telegram mini-ilova / o'rnatilgan ilova.
// Birinchi aniq manba 30 kun eslab qolinadi va buyurtmaga qo'shiladi (window.AHD_SRC()). Tashrif sessiyada bir marta sanaladi.
(function () {
  const KEY = "ahd-src", DAY = 864e5;
  const MAP = [
    [/^(ig|insta|instagram)/, "instagram"], [/^(tg|telegram)/, "telegram"], [/^(yt|youtube)/, "youtube"], [/^(tt|tiktok)/, "tiktok"],
    [/^(fb|facebook)/, "facebook"], [/^google/, "google"], [/^(in|linkedin)/, "linkedin"], [/^(app|ilova)/, "ilova"]
  ];
  const HOSTS = [
    [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(t\.me|telegram\.org|telegram\.me)$/, "telegram"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
    [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)(facebook\.com|fb\.com)$/, "facebook"], [/(^|\.)google\.[a-z.]+$/, "google"], [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"]
  ];
  function detect() {
    try {
      const q = new URLSearchParams(location.search), p = String(q.get("ref") || q.get("utm_source") || "").toLowerCase();
      if (p) { const m = MAP.find(([re]) => re.test(p)); return m ? m[1] : "boshqa"; }
      if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initData) return "telegram";
      const r = document.referrer ? new URL(document.referrer).hostname : "";
      if (r && r !== location.hostname) { const m = HOSTS.find(([re]) => re.test(r)); return m ? m[1] : "boshqa"; }
      if (r === location.hostname) return "";               // sayt ichida yurish — yangi manba emas
      if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return "ilova";
      return "togridan";
    } catch (e) { return ""; }
  }
  const now = detect();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (saved && Date.now() - saved.at > 30 * DAY) saved = null;
  if (now && now !== "togridan" && (!saved || saved.src === "togridan" || saved.src === "ilova")) saved = { src: now, at: Date.now() };
  else if (!saved && now) saved = { src: now, at: Date.now() };
  try { if (saved) localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
  window.AHD_SRC = () => (saved && saved.src) || now || "togridan";
  // Tashrif: sessiyada bir marta
  try {
    if (now && !sessionStorage.getItem("ahd-v") && location.protocol !== "file:") {
      sessionStorage.setItem("ahd-v", "1");
      fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ src: now }), keepalive: true }).catch(() => {});
    }
  } catch (e) {}
})();
