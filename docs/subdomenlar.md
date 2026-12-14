# Qisqa manzillar: app.ah-digital.uz va admin.ah-digital.uz

Maqsad: `app.ah-digital.uz` ilovani, `admin.ah-digital.uz` admin panelni, `portfolio.ah-digital.uz` portfolioni ochsin.

Kod tayyor (`server.js`, «Qisqa manzillar» bo'limi): manzil satrida `app.ah-digital.uz` qoladi,
ilova (`app.html`) shu manzilning o'zida ochiladi. `admin.ah-digital.uz` da admin panel ochiladi.
Kirish (Telegram, Google, email) asosiy saytda (`www.ah-digital.uz/kabinet.html`) bo'ladi va keyin
subdomenga qaytaradi. Sessiya cookie'si butun `ah-digital.uz` uchun (`auth.js`), shuning uchun
bir marta kirish hamma joyda ishlaydi. Boshqa sahifalar (portfolio, shartlar) asosiy saytga o'tadi.

Ishlashi uchun 2 ta sozlama kerak. Ularni **ota-ona bilan birga** qiling (akkauntlar ularniki).

## 1. Render: domen qo'shish

1. Render.com → `ahdigital` servisi → **Settings** → **Custom Domains** → **Add Custom Domain**.
2. `app.ah-digital.uz` yozing → **Save**.
3. Yana **Add Custom Domain** → `admin.ah-digital.uz` → **Save**.
4. Render har biri uchun qanday DNS yozuv kerakligini ko'rsatadi (odatda **CNAME** va manzil `….onrender.com`). Shu sahifani ochiq qoldiring.

## 2. Domen paneli (DNS): 2 ta yozuv

Domen sotib olingan sayt panelida (DNS sozlamalari):

| Turi  | Nomi (Host) | Qiymati (Value / Target)                 |
|-------|-------------|------------------------------------------|
| CNAME | `app`       | Render ko'rsatgan `….onrender.com` manzil |
| CNAME | `admin`     | Render ko'rsatgan `….onrender.com` manzil |

Mavjud yozuvlarga (`@`, `www`) **tegmang** — asosiy sayt shular orqali ishlaydi.

## 3. Tekshirish

- DNS 5 daqiqadan bir necha soatgacha yangilanadi.
- Render'da ikkala domen yonida **Verified** va SSL sertifikat chiqqanini kuting.
- Brauzerda `app.ah-digital.uz` → ilova, `admin.ah-digital.uz` → admin panel ochilishi kerak.

## Eslatma

- Admin panelga kirish xavfsizligi o'zgarmaydi: baribir Telegram bilan yoki parol bilan kiriladi.
- Telegram bot sozlamalari (BotFather) va Google kirish sozlamalarini o'zgartirish **shart emas**.
