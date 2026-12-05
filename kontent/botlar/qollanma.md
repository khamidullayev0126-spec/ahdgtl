# Navbat Bot va Oila Bot — to'liq qo'llanma

## Umumiy tuzilma

Uchta bot bor, uchalasi ham saytning bitta serverida (Render) ishlaydi:

| Bot | Kim uchun | Nima qiladi |
|---|---|---|
| **Navbat Bot** (@navbatbot_bot) | sartaroshxona, ustaxona, poliklinika va ularning mijozlari | QR orqali elektron navbat |
| **Oila Bot** (@Oilakitobi_bot) | oilalar, buvi-buvalar | ovozli hikoyalardan oilaviy kitob |
| **Admin bot** (AHdigital) | siz va to'lov qiluvchilar | karta orqali to'lov, chekni tasdiqlash |

Render'dagi sozlamalar (ota-onangiz kiritgan): `NAVBAT_BOT_TOKEN`, `KITOB_BOT_TOKEN`, `KARTA_RAQAM`, `KARTA_EGASI`, `ELEVENLABS_API_KEY`.
Ma'lumotlar Upstash bazasida saqlanadi — server qayta ishga tushsa ham yo'qolmaydi.

---

## 1. Navbat Bot

### Siz (egasi) nima qilasiz
1. Navbat Botga yozasiz: `/yangi Sartaroshxona «Ali»`
2. Bot 4 ta havola yuboradi:
   - 🔑 **Boshqaruv** — faqat biznes egasiga beriladi (parol o'rnida, qayta ko'rsatilmaydi — xabarni saqlang);
   - 🖨 **QR plakat** (A4) — chop etib eshikka yopishtiriladi;
   - 📺 **Katta ekran** — televizor yoki planshetda ochib qo'yiladi;
   - 📱 **Mijoz havolasi** — QR shu havolaga olib boradi.
3. Boshqaruv havolasini biznes egasiga yuborasiz.

Buyruqlar (faqat sizda ishlaydi):
- `/joylar` — barcha joylar, id raqami, holati va muddati;
- `/uzaytir <id> [oy]` — to'lovdan keyin muddatni qo'lda uzaytirish (masalan `/uzaytir ab12cd34 3`).

### Mijoz nima qiladi
1. Eshikdagi QR kodni telefon kamerasi bilan skanerlaydi → Navbat Bot ochiladi → **Start**.
2. Bot raqam beradi: «Sizning raqamingiz: 7. Oldingizda: 3 kishi». Mijoz ketib qolishi mumkin.
3. Oldida **2 kishi** qolganda — «Yo'lga chiqing!» xabari keladi.
4. Navbati kelganda — «🔔 Navbatingiz keldi!».
5. Tugmalar: **🔄 Holatim** (oldida necha kishi) va **❌ Navbatdan chiqish**.

### Biznes egasi nima qiladi (boshqaruv sahifasi)
- **Keyingisi ▶** — navbatdagi odamni chaqiradi (unga xabar boradi);
- **+ Qo'lda raqam** — Telegram'i yo'q odamga raqam beradi (qog'ozga yozib beriladi);
- **Navbatni yopish / ochish** — masalan, tushlikda yangi raqam berilmaydi;
- kutayotganlar ro'yxati (faqat ismning birinchi so'zi), obuna muddati va «💳 To'lash» havolasi.

### Qoidalar
- Har kuni yarim tunda (Toshkent vaqti) navbat noldan boshlanadi.
- Bir kunda bitta joyga eng ko'pi 500 ta raqam.
- Saqlanadi: mijozning Telegram ID'si va ismi, faqat shu kun uchun.

### Narx va muddat
- Yangi joy — **1 oy bepul sinov**, keyin **99 000 so'm/oy**.
- Muddat tugasa: mijozlar yangi raqam ololmaydi («vaqtincha ishlamayapti»), qo'lda raqam ham berilmaydi; o'sha kuni navbatda turganlarni chaqirish ishlayveradi.
- Shunda sizga kuniga bir marta xabar keladi: «obuna muddati tugagan, mijoz raqam ololmadi».
- Narxlardan oldin yaratilgan joylarda muddat yo'q — ular cheklovsiz ishlaydi.

---

## 2. Oila Bot (Oila xotira kitobi)

### Siz (egasi) nima qilasiz
1. Oila Botga yozasiz: `/yangi Karimovlar oilasi`
2. Bot 2 ta havola yuboradi:
   - 📨 **Taklif havolasi** — buvi-buvalar va qarindoshlarga yuboriladi;
   - 🔑 **Kitob sahifasi** — faqat oilaga (o'qish, tuzatish, chop etish).

Buyruqlar (faqat sizda):
- `/kitoblar` — barcha kitoblar, id, a'zolar, hikoyalar soni, to'langanmi;
- `/tolandi <id>` — kitobni qo'lda ochish;
- `/kalit <id>` — kitob sahifasi havolasi yo'qolsa, yangisini olish (eski havola ishlamay qoladi).
- `/ochir <id>` — kitobni butunlay o'chirish (bot tasdiq so'raydi: `/ochir <id> ha`).

### Qarindosh nima qiladi
1. Taklif havolasini ochadi → Start → «Siz kitobga qo'shildingiz».
2. Ovozli xabarda hayotidan bir voqeani aytadi (bitta xabar 15 daqiqagacha).
3. Nima haqida gapirishni bilmasa — `/savol`: bot 15 ta savoldan birini beradi (bolalik, to'y, birinchi ish, nevaralarga maslahat…). Savol shu hikoyaning sarlavhasi bo'ladi.
4. Bot «⏳ matnga aylantiryapman» deydi va bir oz keyin matnni qaytaradi: «✅ Yozib oldim: …».
5. Yozib yuborsa ham bo'ladi (30 belgidan uzun matn hikoya bo'ladi).
6. `/chiqish` — kitobdan chiqish (hikoyalari kitobda qoladi). `/til` — tilni o'zgartirish.

Bir odam bir vaqtda faqat bitta kitobda bo'ladi.

### Kitob sahifasi
- Har bir hikoya — bitta bob: sarlavha va matnni tuzatish, **Saqlash**, **▶ Ovozini eshitish**, **↑ ↓** tartibni o'zgartirish, **O'chirish** (ikki marta bosiladi).
- **📖 Kitobni ko'rish va chop etish** — muqova, mundarija va boblar; brauzerdan PDF (A5) qilib saqlanadi va chop etiladi.

### Ovoz → matn
- ElevenLabs orqali (`ELEVENLABS_API_KEY`), qarindosh qaysi tilda gapirsa (o'zbek, rus, ingliz) — o'sha tilda.
- Matnga aylantirib bo'lmasa — hikoya saqlanadi, holati «✍️ matnini yozing», matnni sahifada qo'lda yoziladi.
- Har bir ovozli xabar ElevenLabs kreditini sarflaydi.

### Narx
- Dastlabki **3 ta hikoya bepul** (o'chirilganlari ham sanaladi).
- Keyin bot «Bepul sinov tugadi» deydi, narx (**149 000 so'm**) va «💳 To'lash» havolasini yuboradi; sizga ham bir marta xabar keladi.
- To'langandan keyin — jami **5 soatgacha** ovoz. Chegara tugasa, yozma hikoya yuborish mumkin.
- Bitta kitobda eng ko'pi 300 ta hikoya.
- Eski kitoblarga ham sinov qo'llanadi — o'z oilangiz kitobini `/tolandi <id>` bilan oching.

### Maxfiylik
- Ovozning o'zi Telegram'da qoladi, bizda faqat uning ID'si.
- Kitob sahifasini faqat kalitli havola egasi ochadi.

---

## 3. To'lov (admin bot orqali)

1. Mijoz «💳 To'lash» havolasini bosadi:
   - Navbat — boshqaruv sahifasida (sinov paytida va muddat tugaganda ko'rinadi);
   - Kitob — bepul sinov tugaganda Oila Botning xabarida.
2. Admin bot ochiladi va yuboradi: nima uchun, summa, karta(lar) raqami va egasining ismi.
3. Mijoz Click / Payme / bank ilovasidan o'tkazadi va **chek rasmini** admin botga yuboradi.
4. Sizga keladi: chek rasmi + **✅ To'lovni tasdiqlash** / **❌ Yo'q** tugmalari.
5. Bank ilovangizda pul tushganini tekshirib, ✅ bosasiz:
   - Navbat — muddat 1 oyga uzayadi;
   - Kitob — kitob ochiladi;
   - mijozga «✅ To'lov tasdiqlandi» xabari boradi.
6. ❌ bossangiz — mijozga «to'lov hali tasdiqlanmadi» xabari boradi.

Eslatmalar:
- Pulni bot o'zi yechmaydi va tekshirmaydi — tasdiq faqat sizdan.
- Mijoz chekni 48 soat ichida yuborishi kerak.
- Server qayta ishga tushsa, chek kutilayotgani unutiladi: chek sizga oddiy xabar bo'lib keladi (tugmasiz). Unda `/uzaytir` yoki `/tolandi` bilan qo'lda qilasiz.
- Bir nechta karta: `KARTA_RAQAM` va `KARTA_EGASI` ga nuqta-vergul (`;`) bilan yoziladi.

---

## 4. Tillar

- Botlar tilni Telegram tilidan aniqlaydi (rus → ruscha, ingliz → inglizcha, qolgani → o'zbekcha); `/til` bilan o'zgartiriladi va saqlanadi.
- Sahifalar brauzer tiliga qarab ochiladi; tepada **UZ · RU · EN** tugmalari; havolaga `?til=ru` qo'shish ham mumkin.
- Sizga keladigan xabarlar va sizning buyruqlaringiz — o'zbekcha.

---

## 5. Muammo bo'lsa

| Belgi | Sabab va yechim |
|---|---|
| Bot umuman javob bermaydi | Render'da token xato yoki server to'xtagan — Render → Logs: `🤖 [navbat] ... ishlayapti` qatori bormi |
| `/yangi` ishlamaydi | Faqat egasi (TELEGRAM_CHAT_ID) uchun; boshqa akkauntdan ishlamaydi |
| Mijoz raqam ololmayapti | Navbat yopiq yoki obuna muddati tugagan — `/joylar` |
| Ovoz matnga aylanmadi | ElevenLabs kaliti yo'q yoki krediti tugagan — matnni sahifada qo'lda yozing |
| To'lovda karta chiqmadi | Render'da `KARTA_RAQAM` yo'q |
| Chekda tugma yo'q | Server qayta ishga tushgan — `/uzaytir` yoki `/tolandi` |
