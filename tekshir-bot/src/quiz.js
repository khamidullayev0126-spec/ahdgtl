// /viktorina — "Firibgarlikni top" o'yini (Demo Day uchun).
//
//  • 10 ta namuna xabar: har birida "✅ Xavfsiz" yoki "🔴 Firibgarlik" ni tanlaysiz.
//  • Javobdan keyin qisqa tushuntirish, oxirida ball va nishon.
//  • HOLATSIZ: qadam va ball tugma ichida (callback_data) saqlanadi — bazaga hech narsa yozilmaydi,
//    shaxsiy ma'lumot to'planmaydi. Bot qayta ishga tushsa ham o'yin buzilmaydi.
//  • Matnlar o'zbekcha (lotin) va ruscha; kirill — lotindan avtomatik (toCyr).
//  • Barcha namunalar o'ylab topilgan o'quv matnlari, haqiqiy odamlar yoki raqamlar emas.

const { toCyr } = require("./tips");

const Q = [
  { a: "f",
    uz: { m: "Hurmatli mijoz! Kartangiz vaqtincha bloklandi. Blokdan chiqarish uchun SMS kodni bank xavfsizlik xizmatiga yuboring.", x: "Bank hech qachon SMS kodni so'ramaydi. Kod — sizning imzoingiz." },
    ru: { m: "Уважаемый клиент! Ваша карта временно заблокирована. Чтобы разблокировать, отправьте SMS-код в службу безопасности банка.", x: "Банк никогда не просит SMS-код. Код — это ваша подпись." } },
  { a: "s",
    uz: { m: "Salom! Ertaga dars soat 9 da boshlanadi, kitobingni olib kel.", x: "Hech narsa so'ramaydi: na kod, na pul, na havola. Oddiy xabar." },
    ru: { m: "Привет! Завтра урок начинается в 9, возьми учебник.", x: "Ничего не просят: ни кода, ни денег, ни ссылки. Обычное сообщение." } },
  { a: "f",
    uz: { m: "Tabriklaymiz! Siz iPhone yutib oldingiz! Yetkazib berish uchun 50 000 so'm to'lang: yutuq-sovga.top", x: "Ishtirok etmagan tanlovda yutib bo'lmaydi. «Yutuq uchun to'lov» — firibgarlik belgisi." },
    ru: { m: "Поздравляем! Вы выиграли iPhone! Оплатите доставку 50 000 сумов: yutuq-sovga.top", x: "Нельзя выиграть в конкурсе, в котором не участвовали. «Оплата за приз» — признак мошенничества." } },
  { a: "s",
    uz: { m: "Hisobingiz 25 000 so'mga to'ldirildi. Rahmat!", x: "Hech narsa so'ralmayapti va havola yo'q. Shubha bo'lsa, ilovani o'zingiz ochib tekshiring." },
    ru: { m: "Ваш счёт пополнен на 25 000 сумов. Спасибо!", x: "Ничего не просят, ссылок нет. Если сомневаетесь — сами откройте приложение и проверьте." } },
  { a: "f",
    uz: { m: "Salom, men Telegram xavfsizlik xizmatidanman. Akkauntingiz o'chiriladi! To'xtatish uchun kelgan kodni menga yuboring.", x: "Telegram xodimlari shaxsiy xabarda kod so'ramaydi. Kodni bersangiz, akkauntingizni olib qo'yishadi." },
    ru: { m: "Здравствуйте, я из службы безопасности Telegram. Ваш аккаунт будет удалён! Чтобы остановить, пришлите мне код.", x: "Сотрудники Telegram не просят код в личных сообщениях. Отдадите код — потеряете аккаунт." } },
  { a: "f",
    uz: { m: "To'ydagi rasmlarni ko'ring 😊 📎 Rasmlar.apk", x: "Rasm .apk bo'lmaydi. .apk — bu dastur: o'rnatsangiz, telefoningizni boshqarib olishi mumkin." },
    ru: { m: "Посмотри фото со свадьбы 😊 📎 Rasmlar.apk", x: "Фото не бывает в формате .apk. Это программа: установив её, можно отдать управление телефоном." } },
  { a: "s",
    uz: { m: "Uyga kelayotganda non olib kel, iltimos.", x: "Oddiy oilaviy iltimos: kod, pul yoki havola so'ralmayapti." },
    ru: { m: "Купи хлеба по дороге домой, пожалуйста.", x: "Обычная семейная просьба: никто не просит код, деньги или ссылку." } },
  { a: "f",
    uz: { m: "Xaridor pulni yubordi! Pulni olish uchun karta raqami va CVV ni kiriting: olx-pay-uz.com", x: "Pul olish uchun CVV kerak emas. Soxta sayt manzili va CVV so'rash — firibgarlik." },
    ru: { m: "Покупатель отправил деньги! Чтобы получить их, введите номер карты и CVV: olx-pay-uz.com", x: "Для получения денег CVV не нужен. Поддельный адрес и запрос CVV — мошенничество." } },
  { a: "f",
    uz: { m: "Tanlovda qatnashyapman, iltimos shu havola orqali menga ovoz bering: vote-konkurs.xyz", x: "«Ovoz bering» havolalari ko'pincha Telegram akkauntini o'g'irlash uchun. Kirib kod kiritmang." },
    ru: { m: "Участвую в конкурсе, проголосуй за меня по ссылке: vote-konkurs.xyz", x: "Ссылки «проголосуй» часто ведут к краже аккаунта Telegram. Не вводите там код." } },
  { a: "s",
    uz: { m: "Ertaga ota-onalar yig'ilishi soat 18:00 da bo'ladi.", x: "Faqat ma'lumot: hech narsa to'lash yoki kiritish so'ralmayapti." },
    ru: { m: "Завтра в 18:00 родительское собрание.", x: "Только информация: ничего не просят оплатить или ввести." } }
];

const UI = {
  uz: {
    intro: "🎯 <b>Viktorina: firibgarlikni top!</b>\n\n10 ta xabar ko'rsataman. Har birida tanlang: <b>✅ Xavfsiz</b> yoki <b>🔴 Firibgarlik</b>.\n\n<i>Bular o'quv namunalari — haqiqiy emas.</i>",
    start: "▶️ Boshlash", q: "Savol", safe: "✅ Xavfsiz", scam: "🔴 Firibgarlik",
    right: "✅ <b>To'g'ri!</b>", wrong: "❌ <b>Noto'g'ri.</b>", was_safe: "Bu xavfsiz xabar.", was_scam: "Bu firibgarlik.",
    next: "Keyingi ➡️", result: "Natija", again: "🔁 Qayta o'ynash",
    badges: ["🌱 O'rganyapman", "🥉 Yaxshi", "🥈 Ziyrak", "🥇 Firibgar ovchisi"],
    end: "Shubhali xabar kelsa — menga yuboring, tekshirib beraman."
  },
  ru: {
    intro: "🎯 <b>Викторина: найди мошенника!</b>\n\nПокажу 10 сообщений. В каждом выберите: <b>✅ Безопасно</b> или <b>🔴 Мошенничество</b>.\n\n<i>Это учебные примеры — не настоящие.</i>",
    start: "▶️ Начать", q: "Вопрос", safe: "✅ Безопасно", scam: "🔴 Мошенничество",
    right: "✅ <b>Верно!</b>", wrong: "❌ <b>Неверно.</b>", was_safe: "Это безопасное сообщение.", was_scam: "Это мошенничество.",
    next: "Дальше ➡️", result: "Результат", again: "🔁 Сыграть ещё",
    badges: ["🌱 Учусь", "🥉 Хорошо", "🥈 Внимательный", "🥇 Охотник на мошенников"],
    end: "Пришло подозрительное сообщение — перешлите мне, я проверю."
  }
};

const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const base = lang => (lang === "ru" ? "ru" : "uz");
// Kirillcha: faqat matnni o'giramiz, HTML teglar (<b>, <i>) va emoji o'z holicha qoladi
// "ch" ni oldindan "ч" qilamiz (toCyr "c" li so'zlarni brend deb o'girmaydi), brend nomlari lotincha qoladi
const KEEP = /(iPhone|Telegram|CVV|SMS)/;
const cyrText = s => s.split(KEEP).map(p => KEEP.test(p) ? p : toCyr(p.replace(/ch/g, "ч").replace(/Ch/g, "Ч").replace(/yo'/g, "йў").replace(/Yo'/g, "Йў"))).join("");
const cyrHtml = s => s.split(/(<[^>]+>)/).map(p => p.startsWith("<") ? p : cyrText(p)).join("");
const fit = (lang, s) => (lang === "uz-cyrl" ? cyrHtml(s) : s);
const ui = (lang, k) => { const v = UI[base(lang)][k]; return Array.isArray(v) ? v.map(x => fit(lang, x)) : fit(lang, v); };

function badge(lang, score) {
  const b = ui(lang, "badges");
  return score >= 10 ? b[3] : score >= 8 ? b[2] : score >= 5 ? b[1] : b[0];
}
const kb = rows => ({ inline_keyboard: rows });

function intro(lang) {
  return { text: ui(lang, "intro"), markup: kb([[{ text: ui(lang, "start"), callback_data: "qzn:0:0" }]]) };
}

function question(lang, step, score) {
  const q = Q[step][base(lang)];
  const text = `🎯 <b>${ui(lang, "q")} ${step + 1}/${Q.length}</b>\n\n<blockquote>${fit(lang, esc(q.m))}</blockquote>`;
  return { text, markup: kb([[
    { text: ui(lang, "safe"), callback_data: `qz:${step}:${score}:s` },
    { text: ui(lang, "scam"), callback_data: `qz:${step}:${score}:f` }
  ]]) };
}

function answer(lang, step, score, ans) {
  const item = Q[step];
  const ok = ans === item.a;
  const newScore = score + (ok ? 1 : 0);
  const q = item[base(lang)];
  const text = `${ok ? ui(lang, "right") : ui(lang, "wrong")} ${item.a === "s" ? ui(lang, "was_safe") : ui(lang, "was_scam")}\n\n<blockquote>${fit(lang, esc(q.m))}</blockquote>\n💡 ${fit(lang, esc(q.x))}`;
  const last = step + 1 >= Q.length;
  return { ok, score: newScore, text, markup: kb([[{ text: ui(lang, "next"), callback_data: last ? `qze:${newScore}` : `qzn:${step + 1}:${newScore}` }]]) };
}

function finish(lang, score) {
  const text = `🏁 <b>${ui(lang, "result")}: ${score}/${Q.length}</b>\n${badge(lang, score)}\n\n${ui(lang, "end")}`;
  return { text, markup: kb([[{ text: ui(lang, "again"), callback_data: "qzn:0:0" }]]) };
}

// callback_data'ni tekshiramiz: soxta yoki eski tugmalar o'yinni buzmasin
const valid = (step, score) => Number.isInteger(step) && Number.isInteger(score) && step >= 0 && step < Q.length && score >= 0 && score <= step;

module.exports = { Q, intro, question, answer, finish, badge, valid };
