# AI content — Instagram Reels made with code and AI

I make short educational and entertaining videos (Reels) in Uzbek about technology, AI, online safety
and school life. Instead of a video editor, each video is **a small web page that is animated with code
and rendered frame by frame into an MP4**. AI helps with voices and pictures.

**Instagram:** AHdigital account · about **36 Reels** made so far

---

## Results (real numbers from Instagram Insights)

| Video | Views | Notes |
|---|---|---|
| **Winter: 1st shift vs 2nd shift** | **47.5K** | 1,223 likes · **457 comments** · **513 shares** · 51 saves · 99.9% of viewers were not followers |
| 5 hidden Telegram features | 11.1K | |
| 11-year-old developer's day | 1.3K | |

- The account has about 115 followers, so almost all views came from people who didn't know me before.
- **What the numbers taught me:** the winter video got many comments and shares because the topic was
  something every student lives through. But only 26 people followed after watching — a big video is not
  the same as a loyal audience. My next videos need a clear reason to follow.

## How a video is made

1. **Idea and script** — a hook in the first 3 seconds, one clear idea, a question at the end for comments.
2. **Scene as code** — every video is an HTML/CSS/JavaScript page. Cards, numbers, subtitles and animations are
   written as functions of time `t`, so any moment of the video can be drawn exactly.
3. **AI voice** — the narrator's voice is generated with ElevenLabs from the Uzbek script. The tool returns
   word timings, which are used to cut the voice into parts and match each part to its scene.
4. **AI pictures** — for story videos, characters are generated from one character sheet so they look the same in every scene.
5. **Sound effects in code** — pops, whooshes and ticks are generated with Python and placed at the exact moments.
6. **Rendering** — Playwright opens the page in a headless browser, takes a screenshot of every frame,
   and FFmpeg joins them into a 1080×1920 video, mixes voice and effects, and normalizes the loudness.

One shared toolkit (`render.js`, `baza.js`, `sfxlib.py`) is reused for every video, so a new video only needs
its own scene and script.

## Honesty rules
- Every caption says when the **voice is AI** and when the **pictures are AI**, and Instagram's AI label is turned on.
- In "I asked 5 AIs the same question" videos, the answers are **real screenshots**, not invented.
- No private information on screen: no phone numbers, addresses, other people's usernames or faces without permission.

## Tech stack
HTML, CSS, JavaScript · Playwright (headless Chromium) · FFmpeg · Python · ElevenLabs (voice and images) · Claude (script help and code)

## How it was built
I built the video system and the videos with an **AI coding assistant (Claude)**. My role:
- **Ideas and topics** — what my audience (students and parents in Uzbekistan) cares about.
- **Scripts and decisions** — what to show, what to cut, which version is better.
- **Checking the result** and asking for changes until the video is right.
- **Publishing and reading the numbers** — Instagram Insights, replying to comments.

## Challenges & what I learned
- **The hardest part was the script** — deciding what to say and how, in a few seconds.
- **Why the winter video worked:** the situation is familiar to everyone.
- **What I learned about my audience:** videos need to be as real as possible — close to people's real life.

## Author
Abdulhamid, 11 — founder of AHdigital, student at CoddyCamp (Tashkent).
