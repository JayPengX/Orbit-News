<p align="center">
  <img src="public/icons/icon-192.png" width="96" height="96" alt="">
</p>

<h1 align="center">Orbit News</h1>

<p align="center">
  <b>One story, every side.</b><br>
  <a href="https://orbit.jaypengx.com/app/"><b>Use it in Orbit</b></a> · on its own at <a href="https://orbit.jaypengx.com/news/">orbit.jaypengx.com/news</a>
</p>

<p align="center">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=000"> <img alt="PWA" src="https://img.shields.io/badge/PWA-works_offline-5A0FC8?logo=pwa&logoColor=fff"> <img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=fff"> <img alt="Tests" src="https://img.shields.io/badge/Tests-node_--test-339933?logo=nodedotjs&logoColor=fff">
</p>

The news of Taiwan and the world, every outlet's report of the same event gathered into one story, with how many lean green, centre or blue (left, centre or right for English news). Part of **Orbit**, a family of apps for life in Taiwan that share one sign-in, the Orbit Pass.

> **Best in Orbit.** Add [Orbit](https://orbit.jaypengx.com/app/) to your home screen: every Orbit app in one, signed in once, switching between them without reloading. Orbit News also works on its own at [orbit.jaypengx.com/news](https://orbit.jaypengx.com/news/) if it's the only one you want.

<p align="center">
  <img src="docs/screenshots/news-1.webp" width="30%" alt="Every story, as every outlet tells it">
  <img src="docs/screenshots/news-2.webp" width="30%" alt="One story, each side's headline">
  <img src="docs/screenshots/news-3.webp" width="30%" alt="Every outlet's video news, in one place">
</p>

<p align="center">
  <img src="docs/screenshots/news-4.webp" width="30%" alt="Search any company or person, across every outlet">
  <img src="docs/screenshots/news-5.webp" width="30%" alt="118 outlets, each place sourced">
  <img src="docs/screenshots/news-6.webp" width="30%" alt="14 topics, ranked by importance">
</p>

<details>
<summary>中文畫面</summary>

<p align="center">
  <img src="docs/screenshots/news-1.zh.webp" width="30%" alt="每則新聞，各家怎麼報一次看">
  <img src="docs/screenshots/news-2.zh.webp" width="30%" alt="同一件事，偏綠、中間、偏藍怎麼下標">
  <img src="docs/screenshots/news-3.zh.webp" width="30%" alt="各家的影音新聞，一頁看">
</p>

<p align="center">
  <img src="docs/screenshots/news-4.zh.webp" width="30%" alt="搜尋任何公司、人物，所有媒體一起找">
  <img src="docs/screenshots/news-5.zh.webp" width="30%" alt="118 家媒體，立場都有出處">
  <img src="docs/screenshots/news-6.zh.webp" width="30%" alt="14 個主題，照重要程度排">
</p>

</details>

## Features

- **One story, every side:** each event is one story, with a bar of which side's outlets carry it and every headline side by side. A kind of news nobody takes sides on (a game, a storm) lists its outlets with no bar.
- **Taiwan and the world:** 14 topics, from politics, cross-strait and defence to health, science, culture and sport (sport by league). A world story Taiwan's press covers too is one story, with both.
- **What matters leads:** stories rank by how many outlets carry them, how much and for how long, not by the minute. A big one stays for weeks and grows; 快訊 marks one that many outlets picked up in the last two hours.
- **Plain titles:** an AI editor writes each story a short, factual title and two or three points from the outlets' own headlines and summaries, marked as Orbit AI's. The outlets' headlines stay exactly as written.
- **今天五則:** five stories past the headlines, picked for you each morning.
- **What you follow:** people, topics and outlets rise through every list, marked ★. What you hold in Orbit Securities or follow in Orbit Sports leads too, marked 持股 or 追蹤, worked out on the phone.
- **影音:** the day's news told by its clips, each playing in place, one story to the next.
- **媒體:** where each outlet stands and why, beside how your own reading leans, and 你可能錯過 for what your usual side left out.
- **搜尋:** any company, person or party, across every outlet, as you type.
- **看法案:** a law named in a Taiwan story opens in Orbit Law.
- **Every screen, either way up:** on a phone on its side, a tablet or a computer the lead sits beside the list, and a story opens beside it.

## Tech stack

| Layer | What |
| --- | --- |
| App | Plain JavaScript (ES modules), HTML and CSS; no framework, no build step, no dependencies |
| Platform | Installable web app with a service worker; opens at once on the last stories kept |
| Shared | The look, the Orbit Pass (which keeps your follows and read marks) and the table of outlets come from the kit in [Orbit-Core](https://github.com/JayPengX/Orbit-Core) |
| Data | More than 120 outlets' own RSS, Atom and sitemap feeds, grouped into stories every few minutes by Orbit-Core's builder (`builders/news.js`) and kept in Cloudflare R2 |
| AI | One job, the editor's titles and points, written only for stories someone has on screen (Orbit-Core `builders/news-edit.js`) |
| Hosting | Cloudflare (static files), at orbit.jaypengx.com |
| Tests | `node --test` |

## How it works

```
120+ outlets' feeds
   ▼
builders/news.js (Orbit-Core, on the proxy's cron)
   drop filler ─► group headlines into stories ─► rank by importance ─► R2
   ▼
api.jaypengx.com/data/news/index.json   the last 3 days
                       news/past.json   older stories, asked for only when needed
   ▼
頭條 · 台灣 · 國際 · 媒體 ── follows, read marks and search, all on the phone
```

- **Grouping is code, not AI:** headlines join a story only when they share enough of their rarer words, and what drifts from a story's core starts a story of its own.
- **A fair bar:** a story's two ends are weighed by how many outlets each side has, so the side with more outlets doesn't always look bigger. The counts in words are never weighed.
- **Nothing moves under your finger:** lists keep their order while you read, and rank again on a pull or when you come back.

Details and the decisions still in force: **[MAP.md](MAP.md)**. Every feature and the code behind it: **[FEATURES.md](FEATURES.md)**.

## Where the outlets' places come from

- **Taiwan's outlets** by published research (Chiang & Shih 2013 and TEDS; Chang & Fang 2023; Kao, APSR); newer web outlets by owner and stated stance, marked as weaker.
- **English outlets** by AllSides Media Bias Ratings™ (CC BY-NC 4.0), and by Media Bias/Fact Check where AllSides has none.
- **China's state media** aren't read, listed or counted.

Each outlet's sheet in the app says why it stands where it does.

## Fair use

Only headlines, links, and each outlet's own short summary and picture, always credited. A YouTube clip plays in YouTube's own player, and every tap opens the outlet's site; no article is ever copied.

## Project structure

```
public/
├── index.html, app.mjs, shell.mjs, news.css   the page, its tabs and its state
├── views/
│   ├── lists.mjs, parts.mjs       頭條, 台灣, 國際: rows, cards, the lead stories
│   ├── story.mjs, video.mjs       a story's sheet, 影音
│   └── outlets.mjs, search.mjs, follows.mjs   媒體, 搜尋, 我的追蹤
├── lib/
│   ├── stories.mjs, lines.mjs     the page as read, each story's title and points
│   ├── reading.mjs, follows.mjs   read marks, what you follow
│   ├── brief.mjs, leagues.mjs     今天五則, sport by league
│   └── editor.mjs, search.mjs, pics.mjs
└── sw.js
tests/                             node --test
MAP.md                             how it works
```

## Getting started

The app loads the shared kit from a sibling folder, so clone this repo next to [Orbit-Core](https://github.com/JayPengX/Orbit-Core):

```bash
git clone https://github.com/JayPengX/Orbit-Core.git
git clone https://github.com/JayPengX/Orbit-News.git
cd Orbit-News
```

Requirements: Node.js 22 or newer. There is nothing to install: no framework, no `node_modules`.

```bash
npm test   # links ../Orbit-Core/kit as .kit, then runs node --test
```

See it on a phone-sized screen, signed in with a made-up wallet and today's stories (needs Playwright):

```bash
# a screenshot, saved in /tmp/orbit-preview
node ../Orbit-Core/tools/preview.mjs news --live --width 375
# serve it, then open http://localhost:8123/Orbit-News/
node ../Orbit-Core/tools/preview.mjs news --live --serve --port 8123
```

`--dark`, `--lang en`, `--webkit` (Safari's engine) and the other flags are listed in [Orbit-Core/tools/README.md](https://github.com/JayPengX/Orbit-Core/blob/main/tools/README.md).

## Deploying

Push to `main`. GitHub Actions runs the tests here, and Orbit-Core's `news-site.yml` tests it again, stamps every file with its content hash (so a phone downloads only what changed) and publishes `public/` to Cloudflare at its orbit.jaypengx.com address within about 10 minutes. There are no pull requests or release branches.

## Part of Orbit

Every app below is in **[Orbit](https://orbit.jaypengx.com/app/)**, one home-screen app for them all; each also works on its own.

| App | What it is |
| --- | --- |
| [Orbit Sports](https://github.com/JayPengX/Orbit-Sports) | Every game you can watch in Taiwan, live |
| [Orbit Transit](https://github.com/JayPengX/Orbit-Transit) | Bus, train, metro and YouBike, planned and navigated |
| [Orbit Weather](https://github.com/JayPengX/Orbit-Weather) | One clear forecast, to the township |
| [Orbit Words](https://github.com/JayPengX/Orbit-Words) | English vocabulary that stays |
| [Orbit Securities](https://github.com/JayPengX/Orbit-Securities) | A Taiwan broker on play money |
| [Orbit Class](https://github.com/JayPengX/Orbit-Class) | Today's classes at a glance |
| [Orbit Beats](https://github.com/JayPengX/Orbit-Beats) | Endless music and your own beats |
| [Orbit Law](https://github.com/JayPengX/Orbit-Law) | Laws, rulings and bills, linked |
| [Orbit Money](https://github.com/JayPengX/Orbit-Money) | Your own books |
| [Orbit News](https://github.com/JayPengX/Orbit-News) | One story, every side |
| [Orbit-Core](https://github.com/JayPengX/Orbit-Core) | The kit, the Orbit Pass and the Workers behind them all |

How it was all built, in pictures and numbers: [jaypengx.com/showcase](https://jaypengx.com/showcase/).
