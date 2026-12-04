// Kichik Telegram bot «qobig'i» — AHdigital loyiha botlari uchun (Navbat, Oila kitobi).
// Har bir loyiha o'z tokeni bilan alohida bot, lekin sayt serverining o'zida ishlaydi:
//   Render'da — webhook: <PUBLIC_URL>/telegram/<nom>; kompyuterda — polling.
// Admin bot (bot.js) bilan aralashmaydi.

const crypto = require("crypto");

function createMiniBot({ token, name, publicUrl = "", allowed = ["message", "callback_query"], onUpdate, commands = null, commandsByLang = null, ownerCommands = null, ownerId = "" }) {
  if (!token) return null;
  const secret = crypto.createHash("sha256").update(token).digest("hex").slice(0, 32);
  let username = "";

  const api = async (method, body = {}) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({ ok: false, description: "javob o'qilmadi" }));
    if (!data.ok) console.error(`[${name}] Telegram ${method} xatosi:`, data.description);
    return data;
  };
  /** html=true — matnda faqat esc() qilingan foydalanuvchi ma'lumoti bo'lishi kerak */
  const send = (chatId, text, extra = {}) => api("sendMessage", { chat_id: chatId, text, disable_web_page_preview: true, ...extra });

  // Telegram'dagi faylni (ovoz, audio) yuklab olish — 20 MB gacha (Bot API chegarasi)
  const TYPES = { oga: "audio/ogg", ogg: "audio/ogg", opus: "audio/ogg", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav" };
  async function downloadFile(fileId) {
    try {
      const f = await api("getFile", { file_id: fileId });
      if (!f.ok || !f.result.file_path || (f.result.file_size || 0) > 20 * 1024 * 1024) return null;
      const fname = String(f.result.file_path).split("/").pop(), ext = fname.split(".").pop().toLowerCase();
      const res = await fetch(`https://api.telegram.org/file/bot${token}/${f.result.file_path}`);
      if (!res.ok) return null;
      return { buf: Buffer.from(await res.arrayBuffer()), name: fname, type: TYPES[ext] || "application/octet-stream" };
    } catch (e) { console.error(`[${name}] Faylni yuklab bo'lmadi:`, e.message); return null; }
  }

  const handle = update => Promise.resolve(onUpdate(update)).catch(err => console.error(`[${name}] xato:`, err.message));

  async function start(app) {
    const me = await api("getMe");
    if (!me.ok) return console.error(`❌ [${name}] tokeni noto'g'ri — bot ishlamaydi.`);
    username = me.result.username;
    app.post(`/telegram/${name}`, (req, res) => {
      if (req.get("x-telegram-bot-api-secret-token") !== secret) return res.sendStatus(401);
      res.sendStatus(200);
      handle(req.body);
    });
    if (commands) await api("setMyCommands", { commands });
    for (const [language_code, list] of Object.entries(commandsByLang || {})) await api("setMyCommands", { commands: list, language_code });
    if (ownerCommands && ownerId) await api("setMyCommands", { commands: ownerCommands, scope: { type: "chat", chat_id: Number(ownerId) } });
    if (publicUrl) {
      await api("setWebhook", { url: `${publicUrl}/telegram/${name}`, secret_token: secret, allowed_updates: allowed });
      console.log(`🤖 [${name}] @${username} ishlayapti (webhook)`);
    } else {
      await api("deleteWebhook");
      console.log(`🤖 [${name}] @${username} ishlayapti (polling)`);
      let offset = 0;
      (async function poll() {
        while (true) {
          try {
            const r = await api("getUpdates", { offset, timeout: 30, allowed_updates: allowed });
            for (const u of r.result || []) { offset = u.update_id + 1; await handle(u); }
          } catch { await new Promise(r => setTimeout(r, 5000)); }
        }
      })();
    }
  }

  return { api, send, downloadFile, start, handle, username: () => username, secret };
}

module.exports = { createMiniBot };
