// AHdigital — xizmatlar va narxlar ro'yxati.
// Narxni o'zgartirish uchun faqat shu faylni tahrirlang:
// u asosiy saytda, portfoliodagi kalkulyatorda va serverda bir xil ishlatiladi.
// group: "once" — bir martalik, "plan" — obuna, "course" — o'quv kursi
// time — muddat (shartlar.html bilan bir xil bo'lsin!), result — mijoz nima oladi, sample — namuna havolasi

const SERVICES = [
  { id: "video", time: "1–2 ish kuni", result: "Joylashga tayyor reels yoki reklama videosi", sample: "index.html#ishlar", sampleText: "Videolarni ko'rish", group: "once", kicker: "Bir martalik", name: "Claude Video", price: 30000, period: "video",
    desc: "Claude yordamida tayyorlangan bitta sifatli video — reklama, reels yoki tushuntirish uchun.",
    features: ["Reklama, reels yoki tushuntirish videosi", "Ssenariy va matn AI yordamida", "Telegram orqali topshiriladi"] },
  { id: "vizitka", time: "2–3 ish kuni", result: "Telefonda chiroyli ochiladigan, mijoz bir bosishda qo'ng'iroq qiladigan sayt", sample: "index.html#sinov", sampleText: "Hoziroq sinab ko'rish", group: "once", kicker: "Bir martalik · Sayt", name: "Vizitka va Menyu sayt", price: 65000, period: "sayt",
    desc: "Bir sahifali vizitka sayt yoki kafe, restoran va do'kon uchun menyu sayt.",
    features: ["Bir sahifali chiroyli sayt", "Telefon va kompyuterga moslashgan", "Telefon, Telegram va Instagram havolalari"] },
  // Slayd va Postlar — 2026-12-08 dan sotilmaydi (hidden: eski buyurtmalar admin va hisobotlarda nomi bilan ko'rinsin)
  { id: "slayd", hidden: true, time: "1 ish kuni", result: "Brendingiz ranglarida tayyor slaydlar va postlar", group: "once", kicker: "Bir martalik", name: "Slayd va Postlar", price: 130000, period: "buyurtma",
    desc: "Taqdimot slaydlari va ijtimoiy tarmoqlar uchun tayyor dizayndagi postlar.",
    features: ["Taqdimot slaydlari", "Instagram va Telegram uchun postlar", "Brendingiz ranglarida"] },
  { id: "talaba-slayd", time: "1 ish kuni", result: "Referat, kurs ishi yoki himoya uchun tayyor taqdimot", group: "once", kicker: "Bir martalik · Talabalar uchun", name: "Talaba slaydi", price: 50000, period: "buyurtma",
    desc: "O'quvchi va talabalar uchun bitta taqdimot: matningiz asosida 10 tagacha slayd.",
    features: ["10 tagacha slayd", "Matningiz asosida tartibli tuzilma", "PowerPoint yoki PDF ko'rinishida"] },
  { id: "katta-sayt", time: "7–14 ish kuni", result: "Buyurtma, admin panel va backend bilan to'liq ishlaydigan sayt", sample: "ishlar/ahdigital.html", sampleText: "Namunani ko'rish", group: "once", kicker: "Bir martalik · Sayt", name: "Katta haqiqiy sayt", price: 1500000, period: "sayt",
    desc: "Ko'p sahifali to'liq sayt: buyurtma formasi, admin panel va backend bilan.",
    features: ["Bir nechta sahifa", "Buyurtma yoki aloqa formasi", "Admin panel va backend", "Internetga joylashda yordam"] },
  { id: "pro", time: "1–14 ish kuni (ish turiga qarab)", result: "Bir oy davomida kontent va sayt ishlari bir joyda", group: "plan", kicker: "1 oylik obuna", name: "Pro", price: 2150000, period: "oy", featured: true,
    desc: "Bir oy ichida 15 tagacha video yasatishingiz mumkin.",
    features: ["15 tagacha video", "Vizitka va menyu saytlar", "Oyiga 1 ta katta sayt"] },   // AI studiya yopiq: "AI studiyada oyiga 50 ta yaratish" — studiya ochilganda qaytariladi
  { id: "max", time: "1–14 ish kuni (ish turiga qarab)", result: "Butun yil kontent va saytlar — bitta to'lov bilan", group: "plan", kicker: "1 yillik obuna", name: "Max", price: 15000000, period: "yil",
    desc: "Butun yil davomida cheksiz video — bir vaqtda 2 tagacha buyurtma.",
    features: ["Cheksiz video", "Vizitka va menyu saytlar", "Yiliga 2 tagacha katta sayt", "Butun yil davomida"] },   // AI studiya yopiq: "AI studiyada oyiga 200 ta yaratish" — studiya ochilganda qaytariladi
  // Jamoa obunasi: narx HAR BIR XODIM uchun (perSeat), kamida minSeats kishi. "jamoa-yil" — shu kartaning yillik varianti (alohida karta bo'lib chiqmaydi).
  { id: "jamoa", time: "1–14 ish kuni (ish turiga qarab)", result: "Butun jamoangiz uchun kontent va sayt ishlari bitta kabinetda", group: "plan", kicker: "Jamoa obunasi", name: "Jamoa", price: 1400000, period: "oy", perSeat: true, minSeats: 3, maxSeats: 5,
    desc: "Kompaniyangiz uchun bitta obuna: ishlar butun jamoaga umumiy, har bir xodim o'zi buyurtma beradi. Hozir faqat 1 ta jamoa uchun joy bor.",
    features: ["Jamoaga oyiga 18 tagacha video (har qo'shimcha xodimga +4)", "1 ta vizitka yoki menyu sayt (5 kishida 2 ta)", "Katta sayt — 30% chegirma bilan", "Jamoa kabineti: hamma buyurtmalar bir joyda", "Har bir xodim o'zi buyurtma beradi", "Oylik hisobot", "3 tadan 5 kishigacha"] },
  { id: "jamoa-yil", variantOf: "jamoa", time: "1–14 ish kuni (ish turiga qarab)", result: "Butun yil jamoangiz uchun kontent va sayt ishlari bitta kabinetda", group: "plan", kicker: "Jamoa obunasi", name: "Jamoa (yillik)", price: 9800000, period: "yil", perSeat: true, minSeats: 3, maxSeats: 5,
    desc: "Yillik to'lovda har bir xodim uchun ~42% tejaysiz. Hajm har oy uchun bir xil. Hozir faqat 1 ta jamoa uchun joy bor.",
    features: ["Jamoaga oyiga 18 tagacha video (har qo'shimcha xodimga +4)", "1 ta vizitka yoki menyu sayt (5 kishida 2 ta)", "Katta sayt — 30% chegirma bilan", "Jamoa kabineti: hamma buyurtmalar bir joyda", "Har bir xodim o'zi buyurtma beradi", "Oylik hisobot", "3 tadan 5 kishigacha"] },
  // AI studiya kreditlari (studio.js): hidden — saytdagi ro'yxatda chiqmaydi, faqat AI studiya ichida sotiladi (server buyurtmani baribir qabul qiladi). To'lov — 100% oldindan.
  { id: "kredit-10", group: "credit", hidden: true, credits: 10, time: "darhol", result: "AI studiyada 10 ta yaratish", kicker: "AI studiya", name: "10 kredit", price: 20000, period: "paket",
    desc: "AI studiyada 10 ta yaratish: video, vizitka, menyu va boshqa saytlar.", features: ["Video yoki sayt — 1 kredit", "To'langach darhol hisobingizga tushadi", "Muddati yo'q"] },
  { id: "kredit-30", group: "credit", hidden: true, credits: 30, time: "darhol", result: "AI studiyada 30 ta yaratish", kicker: "AI studiya", name: "30 kredit", price: 50000, period: "paket",
    desc: "AI studiyada 30 ta yaratish — chegirma bilan.", features: ["Video yoki sayt — 1 kredit", "To'langach darhol hisobingizga tushadi", "Muddati yo'q"] },
  { id: "kredit-100", group: "credit", hidden: true, credits: 100, time: "darhol", result: "AI studiyada 100 ta yaratish", kicker: "AI studiya", name: "100 kredit", price: 180000, period: "paket",
    desc: "AI studiyada 100 ta yaratish.", features: ["Video yoki sayt — 1 kredit", "To'langach darhol hisobingizga tushadi", "Muddati yo'q"] },
  { id: "legends", time: "1 oy, 12 ta dars", result: "AI vositalari bilan mustaqil ishlay olasiz", group: "course", kicker: "O'quv kursi", name: "AI LEGENDS", price: 500000, period: "oy", legend: true, hidden: true,   // hozircha saytda ko'rsatilmaydi — qaytarish uchun shu qatorni o'chiring
    soon: "Darslar hali boshlanmagan — hozir oldindan yozilish ochiq. Boshlanish sanasini Telegram kanalda e'lon qilaman.", cta: "Oldindan yozilish",
    desc: "AI bilan ishlashni shaxsan o'zim o'rgataman — amaliy darslar va qo'llab-quvvatlash.",
    features: ["Amaliy darslar", "Claude va AI vositalari bilan ishlash", "Shaxsiy qo'llab-quvvatlash"] }
];

// Brauzerda: window.SERVICES, Node.js serverda: require("./public/services.js")
if (typeof module !== "undefined") module.exports = SERVICES;
else window.SERVICES = SERVICES.filter(s => !s.hidden);
