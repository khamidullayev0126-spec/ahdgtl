# AHdigital AI studiya — kelishilgan qarorlar (2026-12-01)

> Abdulhamid tasdiqlagan. 2-bosqichdan boshlab shu fayl bo'yicha qilinadi.

## G'oya
Mijoz bitta gap yozadi → sayt o'zi tayyorlaydi (Claude mazmunni yozadi, sayt AHdigital dizaynida natijaga aylantiradi).
Studiyada: 🎬 video · 📊 slayd · 🖼 post · 💳 vizitka sayt · 🍽 menyu sayt.
**Katta haqiqiy sayt studiyada YO'Q** — avvalgidek buyurtma, Abdulhamid o'zi qiladi.

## Bepul limit
- Har bir turdan **bir umrga 3 tadan** (5 tur × 3 = 15 ta).
- Faqat Telegram orqali kirgan akkauntga (kabinet / auth.js).
- Ekranda hisoblagich: «Vizitka: 2/3 qoldi».
- Bepul natijada kichik belgi: «AHdigital AI bilan yasalgan».

## Vizitka va menyu sayt — qanday beriladi
- Sayt serverda **saqlanmaydi** va internetga joylanmaydi: mijozga tayyor **HTML fayl** beriladi (yuklab oladi).
- Sayt pastida **«Domen olish»** tugmasi → Abdulhamidga bog'lanadi (domen va joylash — alohida pullik xizmat).
- Shuning uchun «30 kundan keyin o'chirish» kerak emas.

## Limit tugagach
1. **Pro va Max obunachilari** (plans.js): avtomat yaratish obuna ichida.
   - Pro — oyiga **50 ta**
   - Max — oyiga **200 ta**
2. **Kredit paketlar** (Click/Payme, payments.js):
   - 10 kredit — **20 000 so'm**
   - 30 kredit — **50 000 so'm** (chegirma)
   - 100 kredit — **180 000 so'm**
   - ⚠️ Eslatma: 100 talik paketda 1 kredit = 1 800 so'm — 30 talikdan (1 667) qimmat. Abdulhamid hozircha shunday qoldirdi; o'zgartirsa — shu yerda yangilansin.
   - Video/post/slayd/vizitka/menyu — 1 kredit (studio.js → COST).
   - Qaytarish: pul avtomatik qaytarilmaydi. «Men» sahifasi pastida «Kreditlarni bekor qilish» tugmasi: qolgan kreditlar o'chadi, so'rov Abdulhamidga Telegram'da boradi, qarorni u qiladi.
   - Tartib: avval bepul (har turdan 3) → Pro/Max oylik limiti (Toshkent vaqti bo'yicha oy) → kreditlar.
   - Kredit paketini faqat kirgan foydalanuvchi oladi; to'liq to'langach (Click/Payme yoki admin «to'landi») kreditlar avtomatik qo'shiladi, bir buyurtma — bir marta.

## Xarajat va himoya
- Har yaratish Claude'ga ~1–5 sent, video (ovoz bilan) ~15–30 sent.
- Oylik umumiy byudjet chegarasi (masalan $20) — oshsa, bepul yaratish vaqtincha to'xtaydi. Admin → «AI xarajatlari» (ai-usage.js).
- Firibgarlik, soxta bank/brend sahifalari va taqiqlangan kontent yaratilmaydi.

## Bosqichlar
1. ✅ Narx kalkulyatori (ilova), portfolio, «Yangiliklar» — 2026-12-01
2. ✅ Vizitka sayt + menyu sayt (HTML yuklab olish, «Domen olish» tugmasi), bepul limit va hisoblagich — 2026-12-01 (studio.js, studio-template.js, ilova #studiya; model: AI_MODEL sozlamasidan, effort low, fallback)
3. ✅ (2026-12-08 da olib tashlandi, 9-bandga qarang) Post (1080×1350 PNG brauzerda chiziladi + matn va heshteglar) + slayd (HTML taqdimot, ← →, P — PDF), kredit paketlar, Pro/Max bilan ulash — 2026-12-01
4. ✅ Video — 2026-12-01: Claude ssenariy yozadi (4–5 sahna, CTA, matn, heshteg), video telefonning o'zida canvas + MediaRecorder bilan yoziladi (720×1280, 13–20 s, MP4 yoki WebM, sintez effekt tovushlari). Server yuklanmaydi, ElevenLabs ishlatilmaydi. 1 kredit. Diktor ovozi (2026-12-01 qo'shildi): Claude har sahnaga gap yozadi, server ElevenLabs'dan ovoz oladi (ELEVENLABS_API_KEY; ovoz STUDIO_VOICE_ID yoki ELEVENLABS_VOICE_ID, model STUDIO_VOICE_MODEL yoki eleven_v3; with-timestamps bilan sahnalar ovozga moslanadi). Oylik chegara STUDIO_TTS_CHARS (standart 50 000 belgi ≈ 150–200 video); oshsa yoki xato bo'lsa — video ovozsiz. Narx o'zgarmadi: 1 kredit.
   - Video 2-versiya (2026-12-01): studio-video.js — 1080×1920, kinetik matn, ajratilgan so'z, stikerlar, 4 xil o'tish, karaoke subtitr (ElevenLabs so'z vaqtlari), sintez fon musiqasi (litsenziyasiz, har videoga o'z kuyi), WebCodecs + vendor/mp4-muxer.js bilan H.264 MP4 (AAC, bo'lmasa Opus; Firefox ham MP4). WebCodecs bo'lmasa — MediaRecorder.
   - Video 3-versiya (2026-12-02): AHdigital Reels uslubi — och fon, burchakda doiralar, qalin chiziqli kartalar, yuqorida bosqich yorlig'i, pastda qora subtitr. Claude har sahnaga label va visual tanlaydi: stat, vs, checklist, chat, progress, steps, emoji, card, photo (rasm yuklangan bo'lsa).
5. ✅ O'quv markazi sayti (`markaz`) — 2026-12-08: mijoz anketa to'ldiradi (markaz nomi, kurslar: nomi — kim uchun — narxi — davomiyligi, ustozlar, dars vaqti, aloqa). Claude (effort medium) kurs tavsifi, afzalliklar, «Qanday boshlanadi» va savol-javob yozadi. Narx, yosh va muddat faqat mijoz yozgan raqamlardan bo'lsa qoladi (studio.js → fromClient), aks holda bo'sh. 3 maket: yorqin, jiddiy, zamonaviy — natijada almashtiriladi, AI qayta chaqirilmaydi. «Yozilish» tugmasi: Telegram bo'lsa — tayyor xabar bilan (t.me/…?text=), bo'lmasa — telefon; ikkalasi ham bo'lmasa tugma chiqmaydi. 1 kredit.
   - Model nomi kodda yo'q: AI_MODEL (studiya, admin agenti), AI_MODEL_FAST (sayt chati, Telegram bot; bo'lmasa AI_MODEL). Sozlama bo'lmasa AI funksiyalari o'chiq (ai-model.js).
6. ✅ Sartaroshxona sayti (`sartarosh`) — 2026-12-08: o'quv markazi bilan bir xil shablon (buildCenter), yorliqlari boshqa: «Xizmatlar va narxlar», «Ustalar», «Ish vaqti», «Qanday yoziladi». Anketa: nomi, xizmatlar (nomi — narxi — necha daqiqa), ustalar, ish vaqti. Narx va vaqt faqat mijoz yozgan bo'lsa qoladi. «Yozilish» xabari: «… xizmatiga yozilmoqchiman. Qachon bo'sh vaqt bor?». 3 maket, 1 kredit.
7. ✅ Kafe va menyu sayti (`menyu` turi yangilandi) — 2026-12-08: endi o'sha 3 maketli shablonda. Anketa: nomi, taomlar va narxlar, ish vaqti, yetkazib berish. Claude taomlarni bo'limlarga ajratadi (har bo'limga emoji), afzalliklar, «Qanday buyurtma beriladi», savol-javob yozadi. Taom narxi faqat mijoz yozgan raqamdan bo'lsa qoladi (fromClient). Har taom yonida «Buyurtma»: Telegram bo'lsa «… buyurtma qilmoqchiman» xabari bilan, bo'lmasa telefon. 1 kredit.
8. ✅ Sartaroshxona + Navbat — 2026-12-08: anketada ixtiyoriy «Onlayn navbat» maydoni (Navbat botidagi yoki QR plakatdagi havola, yoki joy ID). Server joy mavjudligini tekshiradi; topilmasa 400 va imkoniyat sarflanmaydi. Saytga faqat joy ID, bot havolasi (t.me/…?start=nv_<id>) va ochiq API manzili tushadi — boshqaruv kaliti hech qachon. Saytda: hero'da «🎫 Navbat olish», alohida «Onlayn navbat» bo'limi va jonli yozuv «Hozir: N · Kutayotganlar: M» (har 30 soniyada /api/navbat/<id> dan; joy yopiq yoki obuna tugagan bo'lsa — «Hozir onlayn navbat olinmayapti»). /api/navbat/<id> boshqa domendan o'qiladi (Access-Control-Allow-Origin: *); unda ism va chat ID yo'q. Navbat joylarini hozirgidek egasi botda /yangi bilan ochadi (30 kun bepul, keyin 99 000 so'm/oy).
9. ✅ Instagram post va slaydlar olib tashlandi — 2026-12-08: AI studiyada endi 5 tur: Reels video, vizitka, kafe/menyu, o'quv markazi, sartaroshxona. /api/studio/post va /api/studio/slayd → 404. «Slayd va Postlar» xizmati `hidden: true` (eski buyurtmalar admin'da ko'rinadi, yangisi berilmaydi). Talaba slaydi qoladi. Pro/Max/Jamoa tariflarida raqam va narx o'zgarmadi, faqat «video» deb yoziladi. Eski yangiliklar tarix sifatida qoldirildi.
   - ✅ Navbatni avtomatik ochish — 2026-12-08: anketada «Navbat tizimim yo'q — yangisini ochib bering» belgisi. Sayt muvaffaqiyatli yasalgandan keyin (imkoniyat sarflangach) server foydalanuvchi uchun Navbat joyini ochadi: nomi — sayt nomi, 30 kun bepul, keyin 99 000 so'm/oy, `manba: "studio"`. Foydalanuvchi yozuviga faqat joy ID saqlanadi. Boshqaruv havolasi (kalit bilan) faqat shu javobda bir marta beriladi — saytga, /api/studio'ga va egaga xabarga tushmaydi. Qayta yasashda o'sha joy ulanadi, kalit o'zgarmaydi. Havola yo'qolsa: Men sahifasidagi «Onlayn navbat» kartasi → «Yangisini olish» (POST /api/studio/navbat-kalit, faqat o'z joyi; eski havola ishlamay qoladi). Havola yozilgan bo'lsa — o'sha ulanadi, yangi joy ochilmaydi. Egaga Telegram'ga «AI studiyadan yangi Navbat joyi» xabari (faqat birinchi ochilishda); botdagi /joylar ro'yxatida «AI studiyadan» belgisi. Muddatni uzaytirish avvalgidek: to'lovdan keyin /uzaytir <id> <oy>.
10. ✅ Do'kon sayti (`dokon`) — 2026-12-09: kafe/menyu bilan bir xil 3 maketli shablon (buildCenter, LD yorliqlari): «Mahsulotlar va narxlar», «Nega bizdan xarid qilishadi», «Qanday buyurtma beriladi». Anketa: do'kon nomi, mahsulotlar va narxlar (har qatorda: nomi — narxi), ish vaqti, yetkazib berish, to'lov usullari (masalan naqd, Click, Payme). Claude mahsulotlarni bo'limlarga ajratadi (har bo'limga emoji), afzalliklar, buyurtma bosqichlari va savol-javob yozadi; brend, kafolat, chegirma, «original» kabi da'volarni o'ylab topmaydi. Narx faqat mijoz yozgan raqamdan bo'lsa qoladi (fromClient). To'lov yoki yetkazib berish anketada yozilmagan bo'lsa, saytda chiqmaydi (server AI javobini bo'shatadi). Har mahsulot yonida «Buyurtma»: Telegram bo'lsa «Assalomu alaykum! «…» olmoqchiman. Bormi?» xabari bilan, bo'lmasa telefon. 1 kredit, 3 ta bepul.
