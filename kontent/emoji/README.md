# AHdigital Telegram emoji to'plami

To'plam: https://t.me/addemoji/ahdigital (2026-12-08 da @Stickers boti orqali yuklandi).

Maskot — AHdigital logosidagi terrakota doira (`#c67139`) va yashil nuqta (`#7a8a5e`) asosida chizilgan o'zimizning piksel maxluqcha.

## Fayllar
- `webm/` — Telegram'ga yuklangan harakatlanuvchi emojilar (100×100, 2 soniya, VP9, shaffof fon)
- `png/` — qimirlamaydigan nusxalar (100×100)
- `hammasi.png` — barcha emojilar bitta rasmda
- `gen.py` — hamma emojini chizadigan dastur

## Emoji ro'yxati (fayl → mos oddiy emoji)
```
01_salom.webm       👋
02_ok.webm          👌
03_rahmat.webm      🙏
04_xayr.webm        👋
05_yurak.webm       ❤️
06_olov.webm        🔥
07_kulgi.webm       😂
08_yiglash.webm     😢
09_oylash.webm      🤔
10_goya.webm        💡
11_kod.webm         💻
12_raketa.webm      🚀
13_bayram.webm      🎉
14_super.webm       👍
15_kutish.webm      ⏳
16_qor_qalpoq.webm  🎅
17_kozoynak.webm    😎
18_hayron.webm      😮
19_tayyor.webm      ✅
20_tolandi.webm     💰
```

## Yangi emoji qo'shish
1. `gen.py` da `@emo("21_nomi", "😀")` bilan yangi funksiya yozing (mavjudlaridan nusxa oling). Matnli lenta uchun `bubble(g, "SO'Z")`; harf yo'q bo'lsa `FONT` ga qo'shing.
2. `python3 gen.py chiqish`
3. Telegram'da @Stickers → `/addemoji` → `ahdigital` to'plamini tanlang → yangi `.webm` faylni yuboring → mos emojini yuboring.

Fayllarni bittalab yuborish kerak: avval fayl, keyin emoji.
