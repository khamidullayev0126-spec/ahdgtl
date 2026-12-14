# Tekshir — scam checker for Uzbekistan

**Tekshir** (Uzbek for *"check it"*) helps people in Uzbekistan spot scams before they lose money.
You send it a suspicious link, message, file or phone number, and in a few seconds it answers in simple words:

- ✅ **No risk found** (but never a 100% guarantee)
- 🟡 **Suspicious** — be careful
- 🔴 **Dangerous** — don't open, don't install, never share a code

Languages: Uzbek (Latin and Cyrillic) and Russian.

**Live:** Web app — https://tekshir.ah-digital.uz · Telegram bot — running on Render · Android app — in Google Play review (not published yet)

![Tekshir Android app](../../tekshir-android/play-screenshots/play-2-natija.png)

---

## The problem

In Uzbekistan, a lot of fraud happens through Telegram and SMS: fake bank "support" asking for an SMS code,
fake payment sites that look like Click or Payme (`c1ick-uz.com`, `paymee.uz`), and `.apk` files sent as
"photos" that take over the phone. Many victims are older people who don't read English security warnings.
I wanted a tool that speaks their language and explains the risk in one sentence.

## The solution: one engine, five apps

All apps use **the same checking engine** (written once in JavaScript), so every app gives the same answer.
Automated tests compare the results between platforms.

| App | What it does | Tech |
|---|---|---|
| **Telegram bot** | Checks links, texts, files and numbers. Works in group chats too. Weekly family report. | Node.js, Telegram Bot API, SQLite |
| **Web app** | The same checks in the browser; installable on the phone (PWA). | HTML, CSS, JavaScript |
| **Android app** | Checks on the phone **without internet**. Warns automatically when a dangerous SMS or Telegram notification arrives, checks newly installed apps and APK files before install, reads text and QR codes from screenshots. | Kotlin, Jetpack Compose, Google ML Kit |
| **Browser extension** | Full-screen warning when a fake bank or payment site opens; marks bad links inside Telegram Web and WhatsApp Web. | Chrome Extension (Manifest V3) |
| **iPhone app** | Same checks, share-sheet extension and home-screen widget. Tested in the simulator. | SwiftUI, JavaScriptCore, Apple Vision |

### How a check works
1. **Rules** — fake domains that imitate real banks, shortened links, hidden letters (punycode), IP addresses, dangerous file types (`.apk`, double extensions like `photo.jpg.apk`).
2. **Text patterns** — 9 groups of scam phrases in 3 languages ("your card is blocked, tell me the code"…), including negations.
3. **Online databases** (links and files only) — Google Safe Browsing and VirusTotal. Files are sent only as a SHA-256 fingerprint, never the file itself.
4. **Optional AI explanation** — a language model explains *why* a message is risky.

### Privacy by design
- Message text is **never stored**. The database keeps only the result: level, score, reason codes and the website's domain.
- Phone and card numbers are stored only as hashes.
- The Android app and the browser extension check on the device; nothing is uploaded.

## Testing
- **237** automated tests for the bot (acceptance, privacy, group mode, files, family features).
- **43** shared test cases check that the Android (Kotlin) engine gives exactly the same result as the bot.
- The browser extension is tested in a real Chromium browser (Playwright).
- The Android app was tested on a real phone (Samsung Galaxy A17).

## Impact
<!-- REAL numbers only. Update once a month. -->
- Telegram bot (as of 14 December 2026): **14 users**, **101 checks**
  - ✅ safe: 72 (71%) · 🟡 suspicious: 11 (11%) · 🔴 dangerous: 18 (18%)
  - by type: 💬 text 87 · 📎 files 29 · 🔗 links 24 (one check can contain several)
- Web app visitors per month: **[fill in]**
- Instagram videos about Tekshir and online safety: **[fill in] views**

## How it was built
I built Tekshir with an **AI coding assistant (Claude)**. My role:
- **Idea and problem research** — which scams are common in Uzbekistan, what people actually receive.
- **Product decisions** — what each app should do, the 🔴/🟡/✅ system, simple language, privacy rules.
- **Testing on real devices** and with family members, finding bugs and asking for fixes.
- **Launch** — server deployment, Google Play preparation (with my parents' developer account), promotion on Instagram and Telegram.

## Challenges & what I learned
- **My data kept disappearing.** In the first version, the bot ran on a free server, and all saved data
  was deleted after about 15 minutes. I found the problem and fixed it by moving to a server with
  permanent storage — my dad helped me pay for it. Now the data is kept.
- **I met a real scam myself.** I received an SMS with a link and the words *"subscribe to the channel,
  all the information is there."* It showed me that this problem is real and that Tekshir is needed.
- **The hardest part** was the Android app and Google Play's rules for apps that read notifications and SMS.
- **What I learned:** building something real is not easy, and everything takes its own time.
  I had to be patient and solve problems step by step.

## Author
Abdulhamid, 11 — founder of AHdigital, student at CoddyCamp (Tashkent).
