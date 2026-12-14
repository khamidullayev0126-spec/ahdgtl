# Qisqa manzillar: app.ah-digital.uz va admin.ah-digital.uz

Maqsad: `app.ah-digital.uz` ilovani, `admin.ah-digital.uz` admin panelni ochsin.

Kod tayyor (`server.js`, «Qisqa manzillar» bo'limi): bu manzillarga kirgan odam
`https://www.ah-digital.uz/app.html` va `https://www.ah-digital.uz/admin.html` ga yo'naltiriladi.
Kirish (Telegram, Google, email) bitta domenda qolgani uchun hech narsa buzilmaydi.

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
