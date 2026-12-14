# TreeMap — let's make Tashkent green together

**TreeMap** is a website that shows, on a map, the parts of Tashkent where there are too few trees.
People plant a tree in one of these zones and take a photo of it. The photo is checked by AI and an admin,
and the person gets points. A month later, a new photo showing that the tree is still alive gives more points.

**Live:** https://treemap.uz

> **Credit:** TreeMap is my older brother's project — the idea and the vision are his.
> I built the website and the server for it.

---

## The problem

Tashkent's summers are very hot and the air is often dusty. Some districts have far fewer trees than others,
but nobody can easily see *where* trees are missing. People who want to plant a tree don't know where it
would help most, and there is no way to check later whether the tree survived.

## The solution

| Part | What it does |
|---|---|
| **Tree map** | Shows tree cover for every district of Tashkent, calculated from a **1-metre satellite height map**, plus 24 "zones" where trees are needed most. |
| **Plant and prove** | A user plants a tree in a zone and uploads a photo. The server checks the photo type, that the place is inside the zone, and that the photo is not a duplicate. |
| **AI photo check** | An AI model looks at the photo: is there clearly a tree? If yes, it is approved. If it's unsure, the photo goes to a human admin. **The AI never rejects by itself.** |
| **Alive after 30 days** | A follow-up photo a month later gives extra points — this rewards trees that survive, not just planting. |
| **Leaderboard and gifts** | Monthly ranking; the admin can announce a gift of the month. |
| **Air quality** | A weekly dust (PM2.5) chart from public air-quality data. |
| **Where to buy seedlings** | A list of places in Tashkent that sell young trees. |
| **Admin panel** | Separate address; review queue with the photo and its place on the map, drawing and editing zones on the map, users, statistics. |

Languages: Uzbek, Russian and English. Can be installed on a phone's home screen.

## Working with real data
- **Tree cover:** Meta & World Resources Institute, *High Resolution Canopy Height Maps* (1 m). Python scripts
  (`rasterio`, `numpy`, `scipy`) calculate tree cover for each district and build a green-dots layer of 10×10 m cells.
- **Choosing zones:** ESA WorldCover 2021 (where there are buildings and asphalt but few trees).
- **District borders:** OpenStreetMap. **Air:** Open-Meteo (Copernicus CAMS) and the World Air Quality Index Project.
- All sources and their licenses are listed in the project.

## Privacy and safety
- Only trees in photos, **no people**.
- Visitors without an account see a planted tree's location only roughly (about 150 m); the exact place only for signed-in users.
- Photos are re-drawn in the browser before upload, so **no GPS data** stays inside them.
- Sign in with Telegram or Google; email addresses are not stored. Users can delete their account.
- Admin login is separate, with a block after 5 wrong passwords. A daily database backup is kept.

## Tech stack
- **Backend:** Node.js, SQLite (`node:sqlite`), photo upload, Telegram and Google sign-in
- **Frontend:** HTML, CSS, JavaScript, Leaflet maps
- **Data:** Python (rasterio, numpy, scipy) for satellite data
- **AI:** Claude API (photo check)
- **Hosting:** Render, domain treemap.uz (a move to a server in Uzbekistan is planned)
- **21** automated tests for the server

## Impact
TreeMap is live, but still at the very beginning: **6 registered users**, and **no trees added yet**.
The next step is to tell people about it so the first trees get planted.

## How it was built
I built TreeMap with an **AI coding assistant (Claude)**, for my brother's idea. My role:
- **Turning the idea into a product** — pages, points system, rules for photos and privacy.
- **Working with my brother** — showing him versions, collecting his feedback (including his video comments) and changing the site.
- **Testing** on phone and computer, finding bugs.
- **Launch** — server, domain, sign-in setup.

## Challenges & what I learned
- **The hardest part** was the map — finding the trees accurately from satellite data.
- **My brother asked me to change the map and to add a donation section.** I made these changes,
  and doing it felt good.
- **What I learned:** it was my first time working on someone else's idea, and it was very exciting.

## Author
Website built by Abdulhamid, 11, for his brother's TreeMap project.
