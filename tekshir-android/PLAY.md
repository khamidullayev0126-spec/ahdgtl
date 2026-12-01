# Tekshir → Google Play (8-bosqich)

> ⚠️ Play Console hisobi, to'lov ($25) va shaxsni tasdiqlash — **dadangiz nomidan**, dadangiz qiladi.
> Shartnomalarni (Developer Distribution Agreement) ham dadangiz o'qib, o'zi qabul qiladi.

## 1. Imzolangan AAB yaratish (Android Studio)
1. `app/build.gradle.kts` → `defaultConfig`: `versionCode = 1`, `versionName = "1.0"` (har yangilanishda versionCode +1).
2. **Build → Generate Signed App Bundle or APK → Android App Bundle → Create new…** (kalit yaratish).
   - Kalit faylini (`tekshir-upload.jks`) **GitHub'ga yuklamang** va papkadan tashqarida, zaxira nusxa bilan saqlang (masalan fleshka).
   - Parolni dadangiz bilan birga xavfsiz joyga yozib qo'ying. Yo'qolsa — ilovani yangilab bo'lmaydi.
3. **release** → Create. Natija: `app/release/app-release.aab`.
4. Play Console → Setup → **App signing**: Google'ning imzosi yoqilgan bo'lsin (standart).

## 2. Do'kon sahifasi
Matnlar: **`tekshir-android/play-listing.md`** (yangi, Android ilova uchun). Ikonka va banner: `tekshir-bot/play-store/`.
**Skrinshotlar — yangi, haqiqiy ilovadan oling** (Himoya, Tekshirish natijasi, Ilovalar tekshiruvi, Xavfsizlik bali, Oila himoyasi).
Telefonda: ekran tugmasi + ovoz pasaytirish. Skrinshotlarda shaxsiy xabar va raqamlar ko'rinmasin.

## 3. Ruxsatlar deklaratsiyasi (Play Console → App content)
| Ruxsat | Nima deb javob berish |
|---|---|
| `QUERY_ALL_PACKAGES` | **Permitted use: Antivirus / security / device-search**. Izoh: «Tekshir is an anti-fraud security app. It scans installed apps on-device to detect apps installed outside of app stores that request SMS reading, accessibility control or device admin — typical banking trojans in Uzbekistan. The app list never leaves the device.» Video: ilovada «Hamma ilovalarni tekshirish» va natija (30 soniya). |
| Notification listener | Maxsus deklaratsiya yo'q, lekin **ilovada tushuntirish oynasi bor** («Tekshir qanday ma'lumot ishlatadi» — rozilikdan keyin). Data safety'da ko'rsatiladi. |
| Call screening roli | Restricted permission emas (CALL_LOG so'ralmaydi). Data safety'da «Phone number — processed, not stored». |
| `POST_NOTIFICATIONS` | Oddiy ruxsat — ogohlantirishlar uchun. |

## 4. Data safety (Ma'lumotlar xavfsizligi) javoblari
- **Data collected / shared:**
  - *Messages → Other in-app messages*: **No** (bildirishnoma matni telefonda qayta ishlanadi, yuborilmaydi — «processed ephemerally on device» Data safety'ga kirmaydi).
  - *App activity → Installed apps*: **No** (telefondan chiqmaydi).
  - *Web browsing → URLs*: **Collected, not shared**, ephemeral (havolalar tekshiruv uchun serverga, saqlanmaydi). Purpose: *Fraud prevention, security*.
  - *Personal info → Phone number*: **Collected**, ephemeral, not stored (qo'ng'iroq qilgan notanish raqam — shikoyatlarni tekshirish). Purpose: *Fraud prevention, security*.
  - *Files and docs*: **No** (faqat SHA-256 hash — fayl emas).
  - *Device or other IDs*: **No** (oila himoyasi kaliti tasodifiy, qurilma ID'si emas).
  - *Photos and videos*: **No** (9-bosqich: skrinshot telefonda ML Kit bilan o'qiladi, hech qayerga yuborilmaydi — «processed on device» Data safety'ga kirmaydi). Galereya ruxsati yo'q (Photo Picker), kamera ruxsati yo'q (Google code scanner).
- **Encrypted in transit:** Yes (HTTPS).
- **Users can request deletion:** Yes — tarix ilovada o'chiriladi; oila — «Uzish» yoki /oila_ochir; so'rov: Telegram @Abdulkhamid_2905.
- **Privacy policy URL:** `https://tekshir.ah-digital.uz/maxfiylik.html`

## 5. Boshqa savollar
- **Target audience:** 18+ (ilova kattalar uchun — bolalarga mo'ljallanmagan). 
- **Ads:** No. **App access:** hamma imkoniyat login'siz ochiq.
- **Content rating:** so'rovnoma — zo'ravonlik/qimor yo'q → «Everyone / 3+».
- **Category:** Tools. **Contact email:** dadangizning emaili.

## 6. Sinovchilar (yangi shaxsiy hisob uchun majburiy)
- **Testing → Closed testing**: kamida **12 kishi** ketma-ket **14 kun** ilovani o'rnatib turishi kerak (oila, qarindoshlar guruhi, sinfdoshlar — ota-onasi ruxsati bilan).
- Keyin **Production** ga ariza.

## 7. Chiqarishdan oldin tekshiruv ro'yxati
- [x] Telefonda hamma bosqichlar sinab ko'rildi (Galaxy A17)
- [ ] Tushuntirish oynasi chiqadi (Sozlama → Xabarlarni kuzatish → Yoqish)
- [ ] Maxfiylik siyosati ochiladi (Sozlama → Maxfiylik siyosati)
- [x] 1.0 (versionCode 1) imzolangan AAB yaratildi, kalit fleshkada zaxirada — 2026-11-19
- [ ] Keyingi versiyalarda versionCode oshiriladi (1.0 hali yuklanmagan — 9-bosqich bilan AAB'ni **qayta yarating**, versionCode 1 qolaveradi; Play'ga yuklangandan keyingi har yangilanishda +1)
- [x] 9-bosqich telefonda sinaldi: 📸 skrinshot, 🔳 QR, 🆘, ✈️, 🎓 — 2026-12-01
- [x] 1.0 (versionCode 1) AAB **qayta yaratildi** (9-bosqich + yangi firibgarlik turlari, soxta «yordam», ovozli xabar) — 2026-12-01
- [ ] Sinovdan keyin telefonda **USB debugging o'chirildi** va **Auto Blocker yoqildi**

## 8. Holat (2026-12-01)
- Oyimning pasporti Play Console'ga yuklandi (2026-12-01), Google tekshiryapti. Keyin: telefon raqamini tasdiqlash → Users and permissions → AAB yuklash → 12 sinovchi × 14 kun.

## 8a. Oldingi holat (2026-11-19)
- Birinchi Play hisobi xato bilan voyaga yetmagan akkauntda ochilgan → Google support'ga yopish va $25 qaytarish so'rovi yuborildi.
- Yangi hisob — oyimning (hisob egasi) Google akkauntida, to'lov profili ham o'zida. To'lov eski $25 qaytgach qilinadi.
- Hisob tasdiqlangach: Users and permissions → meni qo'shish → ilovani yuklash → 12 sinovchi × 14 kun.
