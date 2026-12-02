# 🎬 Movie Tracker & Watchlist

A local-first movie & TV tracker built with **Next.js (App Router)** and **TypeScript** using the TMDB API.  
It helps you keep a personal watchlist, mark watched titles, and export your library fast.

No authentication.  
No backend.  
Your data stays in your browser.

---

## 🚀 Features

- 🔎 Search movies & TV (TMDB API)
- ➕ Add to watchlist
- 👁 Watched / Watchlist status
- ⭐ Rating (1–10)
- 🎲 Random suggestion from watched list
- 📤 Export (JSON & CSV)
- 📥 Import JSON (duplicate-safe)
- 💾 LocalStorage persistence
- 📱 Responsive UI

---

## 🛠️ Tech Stack

- Next.js 16 (App Router)
- TypeScript
- TMDB API
- Context API
- CSS Modules

---

## 📦 Setup & Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Keremunce/random-film-suggester.git
   cd random-film-suggester
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Add environment variable:**
   Create `.env.local`:
   ```bash
   TMDB_API_KEY=your_key_here
   ```
4. **Run the app:**
   ```bash
   npm run dev
   ```

## ⚠️ Notes

- Data is stored locally in the browser (single device only).
- TMDB API key is required for search and new releases.

## 🛡️ Hosting notes

**Images.** Posters, backdrops and cast photos load directly from TMDB's CDN
(`image.tmdb.org`) at TMDB's pre-rendered widths, chosen per screen size by a
custom `next/image` loader (`src/lib/tmdbImageLoader.ts`). Vercel Image
Optimization is not used, so browsing doesn't consume that quota.

**Rate limiting.** `src/proxy.ts` limits each client (by IP) per minute:

| Routes | Limit |
| --- | --- |
| `/api/search` | 40 |
| `/api/media/*` (My List genre filter) | 400 |
| `/api/movie-genres` (fans out to TMDB) | 30 |
| all other `/api/*` | 120 |

Over the limit, the API answers `429` with `Retry-After`. TMDB responses are
also cached server-side (1 h for lists and details, 24 h for genres, 10 min
for search), so repeated requests rarely reach TMDB.

**Limitation:** the counters are kept in memory by whichever server instance
handles a request. On Vercel, requests can be spread over several instances
and instances restart, so the limit is a brake on abuse rather than an exact
global quota. A strict global limit needs a shared store (e.g. Redis) or the
hosting platform's firewall rules.
