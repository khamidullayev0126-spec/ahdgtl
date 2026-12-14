# AHdigital — an AI content studio for small businesses in Uzbekistan

**AHdigital** is my small digital business. It makes websites, Reels videos, slides and social media posts
for small businesses — quickly and cheaply, with the help of AI.
The website is not just a page: it is a full platform with orders, online payments, customer accounts,
a self-service AI studio and an admin panel.

**Live:** https://www.ah-digital.uz · App — https://app.ah-digital.uz · Instagram — AI-made Reels (top video: 47.5K views)

---

## The problem

Small businesses in Uzbekistan — a café, a barbershop, a learning center, a small shop — need a website,
a menu, a video for Instagram. Agencies are expensive and slow, and most owners don't know how to make
these things themselves. Many of them also run everything through Telegram, not through big platforms.

## The solution

| Part | What it does |
|---|---|
| **Website + price calculator** | Services with clear prices (video from 30,000 so'm), a calculator, portfolio, news. Uzbek, Russian and English. |
| **Orders and payments** | A customer orders online and pays in two parts (50% before, 50% after the work is done). Integration with **Click** and **Payme**, the main payment systems in Uzbekistan. |
| **Customer account** | Sign in with Telegram, Google or email. Order history, payment status, subscription. |
| **AI studio (self-service)** | The customer writes one sentence — the studio makes a video, slides, a post, a business-card website or a menu website in AHdigital's design. Also ready templates for a learning center, a barbershop and a shop. Free tries, then credits or a **Pro / Max** subscription. |
| **AI chat assistant** | Answers visitors' questions about services and prices, with limits so it can't be abused. |
| **Telegram bot + Mini App** | New orders and payments arrive in Telegram; the app also opens inside Telegram. |
| **QR queue (Navbat)** | An electronic queue for barbershops and workshops: a customer scans a QR code on the door, gets a number in Telegram and is notified when it's their turn. |
| **Admin panel** | Orders, news, promo codes, where customers come from, a content calendar, AI studio statistics, team members and a log of every admin action. |

## Tech stack
- **Backend:** Node.js, Express, a small JSON data store, Telegram Bot API
- **Frontend:** HTML, CSS, JavaScript (no framework), PWA (installable app)
- **AI:** Claude API (text and chat), ElevenLabs (voice for videos), browser video rendering (WebCodecs → MP4)
- **Payments:** Click and Payme merchant APIs
- **Hosting:** Render, custom domain with subdomains (`app.`, `admin.`)

## Security and quality
- Admin login: Telegram (owner) or password, with a block after 5 wrong tries and a log of every change.
- Sign-in cookies are signed; private pages need login; security headers on every page.
- Errors on the website are sent to me in Telegram automatically.
- **182** automated tests (orders, payments, promo limits, AI studio, queue, admin team, subdomains…) run before every change.

## Impact
AHdigital is at an early stage. The platform is built and live; finding customers is the part I am working on now.
- Instagram: top Reel **47.5K views**, 513 shares, 457 comments

## How it was built
I built AHdigital with an **AI coding assistant (Claude)**. My role:
- **Business idea** — services, prices, who the customers are.
- **Product decisions** — what the AI studio makes, free limits, credits and subscriptions, what the admin panel needs.
- **Design choices, testing** on my phone and computer, finding bugs.
- **Content and marketing** — Instagram Reels, Telegram posts.
- **Launch** — hosting, domain, payment setup together with my parents (they own the accounts).

## Challenges & what I learned
- **Fixing many small bugs.** The website and the app had many places where things broke on the screen:
  text going outside its box, parts that didn't fit on a phone. I found and fixed them one by one.
- **Marketing was hard.** Building the platform was one thing; coming up with ideas to bring people to it was harder.
- **My first order came from my mom** — I made a video for her.
- **What I learned:** always be honest — about prices and with customers.

## Author
Abdulhamid, 11 — founder of AHdigital, student at CoddyCamp (Tashkent).
