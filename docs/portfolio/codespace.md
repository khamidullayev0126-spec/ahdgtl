# CodeSpace — a safe coding platform for my coding class

**CodeSpace** is a private platform for the students of my programming group at CoddyCamp.
Students write code in the browser, share projects, learn from each other and chat —
in a place that is **safe for children**: AI checks every message, and teachers stay in control.

**Status:** live on a server. It is private (invite-only), so there is no public sign-up.

---

## The problem

Kids in a coding class need a place to practice between lessons, show their projects and ask questions.
Big platforms are in English, open to strangers, and their chats are not made for 10-year-olds.
Teachers also need to see who is learning what, without reading every message.

## The solution

| Part | What it does |
|---|---|
| **Code editor** | Write and run code in the browser: HTML/CSS/JavaScript, TypeScript, Python, SQL, Lua. More languages (Java, C++, C#, Go, Kotlin…) run on a separate, isolated code server. Live preview in phone, tablet and desktop sizes, autocomplete, an HTML starter template with `!` + Enter. |
| **Projects** | Students publish projects (by code, link or file). Likes, comments and **Remix**: copy someone's project and change it — the original author is always shown. |
| **Safe chat** | Group chat and private messages. AI checks every message: insults are hidden, the student gets a warning, and after 3 warnings the teacher is told. Only a teacher can remove a warning (if the AI made a mistake). |
| **AI helper** | Points to the mistake in your code but **never writes the answer for you**. 15 questions per hour; teachers can read the questions. |
| **Skills path** | The real CoddyCamp Junior course: 11 modules, 158 lessons (Scratch, Figma, HTML, CSS, JavaScript, Telegram bots…). Lessons with code tasks are checked automatically; the teacher marks the rest. |
| **Teacher and admin panels** | Students, warnings, hidden messages, skills table, AI questions, announcements, server health and error log. |
| **Three languages** | Uzbek (in the new 2026 Uzbek alphabet), English and Russian. Project titles are translated by AI, with a "show original" button. |

## Safety and privacy rules
- No public sign-up: only the owner, an admin or a teacher can add a user. **No phone numbers of children are collected.**
- Login tabs for Student / Teacher / Admin; the server checks the role.
- The AI helper is designed to teach, not to do homework.
- Before starting, the teacher and the parents must agree, and the rules say that AI checks the chats.
- Planned: a Telegram Mini App for parents — they see their child's projects, skills and warnings, but **never the chats**.

## Tech stack
- **Backend:** Node.js, Express, JSON data store
- **Frontend:** HTML, CSS, JavaScript; in-browser runtimes for Python, SQL, Lua, TypeScript
- **Code server:** Piston (isolated containers) for compiled languages
- **AI:** Claude API — chat moderation, coding hints, code completion, translation
- **Hosting:** Render
- **57** automated tests (API, roles, translations, code server, deployment)

## Impact
CodeSpace is built and running, but it is **not used by the class yet** — so far there is 1 published project.
My teacher looked at it and said it was very good. The next step is to start using it with the group,
with the teacher's and parents' agreement.

## How it was built
I built CodeSpace with an **AI coding assistant (Claude)**. My role:
- **The idea** — a safe place for my own coding group.
- **Rules and product decisions** — what the AI checks, who can see what, why the AI helper must not give answers, what parents can and cannot see.
- **Design**, testing with real users, finding bugs.

## Challenges & what I learned
- **The hardest part** was the server side and the infrastructure, and fixing mistakes in the design and how pages looked.
- **What I learned:** before building something for other people, you have to think about how it will help them
  and what its consequences will be.

## Author
Abdulhamid, 11 — student at CoddyCamp (Junior group), founder of AHdigital.
