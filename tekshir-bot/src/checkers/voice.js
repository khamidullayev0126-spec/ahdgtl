// Ovozli xabarni matnga aylantirish (ixtiyoriy). Kalit bo'lmasa — o'chiq: bot avvalgidek faqat yo'riqnoma beradi.
//
//  • Kalit va model nomi FAQAT muhit o'zgaruvchilarida (Render → Environment): STT_API_KEY, STT_MODEL.
//    Ikkalasi bo'lsa — yoqiladi. Kodda kalit ham, model nomi ham yo'q.
//  • Ovoz XOTIRADA ishlanadi: diskka yozilmaydi, bazaga saqlanmaydi. Matnga aylantirilgan matn ham saqlanmaydi.
//  • Ovoz matnga aylantirish xizmatiga (ElevenLabs Speech-to-Text) yuboriladi — maxfiylik siyosatida yozilgan.
//  • Cheklov: eng ko'pi MAX_SEC soniya va MAX_BYTES hajm (pul va vaqtni tejash uchun).

const MAX_SEC = Number(process.env.STT_MAX_SEC || 120);
const MAX_BYTES = 5 * 1024 * 1024;
const ENDPOINT = "https://api.elevenlabs.io/v1/speech-to-text";

const enabled = () => !!(process.env.STT_API_KEY && process.env.STT_MODEL);

/** Ovoz faylining ma'lumoti (voice / audio / video_note) yoki null. */
function voiceOf(m) {
  const v = m.voice || m.audio || m.video_note;
  if (!v) return null;
  return { fileId: v.file_id, duration: v.duration || 0, size: v.file_size || 0, mime: v.mime_type || (m.video_note ? "video/mp4" : "audio/ogg") };
}

/** Uzunlik va hajm chegarasidan o'tadimi. */
const fits = v => v.duration <= MAX_SEC && (!v.size || v.size <= MAX_BYTES);

/** Buffer → matn. Xato bo'lsa — istisno (bot yo'riqnomaga qaytadi). */
async function transcribe(buf, mime, { fetchImpl = fetch } = {}) {
  if (!buf || !buf.length || buf.length > MAX_BYTES) throw new Error("hajm");
  const fd = new FormData();
  fd.append("model_id", process.env.STT_MODEL);
  const ext = /mp4/.test(mime) ? "mp4" : /mpeg|mp3/.test(mime) ? "mp3" : "ogg";
  fd.append("file", new Blob([buf], { type: mime }), "voice." + ext);
  const res = await fetchImpl(ENDPOINT, { method: "POST", headers: { "xi-api-key": process.env.STT_API_KEY }, body: fd, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error("STT HTTP " + res.status);
  const j = await res.json();
  return String(j.text || "").replace(/\s+/g, " ").trim();
}

module.exports = { enabled, voiceOf, fits, transcribe, MAX_SEC };
