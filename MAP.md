# Orbit News: the map

Taiwan's and the world's news, each event gathered into one story with every
outlet that carries it, counted by side: Taiwan's 偏綠 · 中間 · 偏藍, the
English left · centre · right. The spectrum is one feature, not a filter.
Signs in with the Orbit Pass; 我的閱讀, the read marks and the follows sync on it. Started 2026-11-10.
Live: https://orbit.jaypengx.com/news/

## Rules

Jay's, dated (Taiwan day; 11-10's by the hour), newest wins; the family's are in Orbit-Core `docs/RULEBOOK.md`.

- 11-10 Taiwan's and English news grouped into stories, each outlet's side shown (藍綠 and 統獨 for Taiwan, US left/right for English). "Like Ground News but for Taiwan" is the idea only, never its name, look or words.
- 11-10 An outlet's place comes from a published source (`kit/news-outlets.mjs` `BASIS`), or its owner's stated stance marked weaker; never our own reading of its stories. No outlet placed 白: stories name the parties instead. Every outlet has a place (AllSides, else Media Bias/Fact Check).
- 11-10 Headlines, links, the outlet's short summary and feed picture only, each credited; every tap opens the outlet; never a whole article, never a picture or clip kept. No AI in the builder's grouping or placing (12-15: the editor writes titles and points only).
- 11-10 Cloudflare goes out from Orbit-Core: News's site is published by Orbit-Core's `news-site.yml` with Orbit-Core's token.
- 11-10 A hub for any story outlets could take sides on (politics in the wide sense, tech, the economy, society); (08:08) life, health, science, culture and sport too (`TOPICS` `spectrum: false`: never one-sided, no bar, sport and culture ranked lighter). A story of no topic (a game of Pokémon) stays out; the topics are one table, so widening is a line.
- 11-10 Stories rank by importance (outlets, how much they wrote, for how many days), not newness; a big story stays for weeks (`keepFor`), its page growing.
- 11-10 Filler is left out (gossip, fortune, lottery, viral, clickbait, promos: `fillerOf`, `softOf`). Every story with a picture shows it; a picture that won't load falls back to the next outlet's (`alts`). An outlet's own YouTube clip plays in YouTube's player; never a channel's page read.
- 11-10 (08:08) Swipe: 頭條's lead stories, 台灣 and 國際 from topic to topic, a story's sheet from story to story.
- 11-10 (22:51) A world story shows how Taiwan's outlets put it (their bar and headlines, `tw`, joined by a word list `builders/news-words.js`, never AI); the big world outlets are in, each placed by AllSides. A site that refuses non-browsers is read through Bing News' feed of it (Google News refuses Cloudflare); 民視 through its YouTube channel.
- 11-10 (22:53) A story's first topic is what most of its headlines name, a second only where 40% name it; in a topic's tab a story's tag is that topic; a tab needs 3 stories; each topic keeps its best 12 past the front's cap; a kind past the sides forms from 2 outlets.
- 11-10 (22:57) YouTube Shorts are left out; a clip YouTube won't play here says so and opens YouTube; a channel is read only if its clips play elsewhere and aren't mostly Shorts.
- 11-10 (22:58) A story's sheet keeps ‹ 上一則 · n / N · 下一則 › at its foot; each outlet once a side (its other headlines folded), four a side at first; one company's monthly report is never another's story.
- 11-10 No one-line AI summary under a headline (it only said the headline again). 11-11 News isn't passive: 頭條 opens on its search (12-22: under its title and line, as every tab).
- 11-13 More outlets, Taiwan's and the world's (Jay: "adding even more news outlet from Taiwan and international"), each placed by a source like the rest; Taiwan's places checked against the studies (Jay: "Taiwan news outlet sit majority in middle, that's probably not so true"): TVBS and 東森 moved to 偏藍, 民視 and 三立 to 深綠 by how TEDS 2019's voters see each channel (`teds2019`), 關鍵評論網 to 偏綠 by Media Bias/Fact Check's Taiwan ratings (`mbfc-tw`: its Left-Center is 偏綠, Right-Center 偏藍); an outlet no study has rated stays 中間 marked 依據較弱, never placed by our reading.
- 11-13 A story's picture is an outlet's photo, never a video's thumbnail while any outlet gave one (Jay: "don't use thumbnail with text"; a channel's frame carries its words burned in): Orbit-Core `THUMB_PIC`.
- 11-13 A story's head credits its photo and its clip each to its own outlet (圖：壹蘋 · ▶ 中天的影片), never the photo called the clip; its 影音 row lists every clip, the head's among them, marked 播放中 while it plays (Jay 11-13: "the title video and the only video listed is not the same").
- 11-12 The videos inside the articles count (Jay: "get the video embedded in a news web page … Taiwanese news site is the weak spot"): a story's clip may come from its outlets' own pages, only the article's own (never the box beside every article, never a Short); one on the outlet's own player opens on its site.
- 11-13 Personal like Sports (Jay: "we never really consider orbit news as a reader … kind of like sports's design idea"): what you follow (people and any words, topics, outlets) rises through 頭條 and each list, tagged ★ with what of yours it's about (Jay 11-13: "more integrated rather than just an independent section": no separate 你關心的 block), your outlets first in a story's marks; a story read is dimmed, and marked 新進展 when it has big news since; 我的閱讀 nudges toward what your usual side leaves out (你可能錯過). All of it on the phone and the person's own Pass, never sent elsewhere.
- 11-13 Reading kept in the app (Jay: "just make it more in app"): a story's sheet carries each side's headlines, its clips, 來龍去脈 and 相關新聞; the whole report opens on the outlet's own site (iOS's quick view, closed back to the story). Never an article's text copied: outlets mark them 禁止轉載.
- 11-13 One story, one event (Jay: "spread text about the news and not so helpful trying to understand it", a world story of 38 outlets over four days holding Pence's 2028 run and Mark Kelly's beside Trump ending the Iran talks): a story keeps the headlines near its core, what drifted from it starts a story of its own where enough outlets carry it. Its title names the event, who did what (never a topic: 伊朗議題受關注), alone in the sheet with the Orbit AI mark; a political story is never also 運動 or 生活 by a word in it (Jay: "why is this sport").
- 11-13 A kind with no sides (a game, a storm) lists its outlets in one card, those that wrote most first, never under 偏綠 · 中間 · 偏藍 (Jay: "if this kind of news has no spectrum then don't list them like spectrum"). The world's sports stories are 運動 by their teams and players (the Curry injury was 科技), and Taiwan's sports story joins the world's only a game to a game (the English names Sports' AI gave, `news/sport-who.json`, went 11-17 with the AI made ahead) (Jay: "why is this Taiwan outlet only"). A foreign person in Chinese only by the name Taiwan's press fixes (translate.js `KNOWN`), anyone else in English (Scott Colom, never 史考特科洛姆).
- 11-13 What's on screen never moves by itself (Jay: opening News "get stuck a few seconds then reshuffle"): lists hold their first-drawn order for the opening (`steady`), new stories slotting in; only a pull, a follow or the next opening ranks anew. Reads that land together are drawn once.
- 11-14 影音 is the news told by its clips, not a list of videos (Jay: "Video is basically a list of video super unhelpful … improve it significantly so it's actually about using video to look for news"): a story a card, its best clip playing in place, its title and one line, every outlet's clip on it beside, the whole story a tap away at the same second; one ends, the next story's begins. No second row of kinds under the tabs (it said the tabs again).
- 11-15 Headlines are one story only where they share two words or more apart, or name the same game, never one word (Jay: piano pianos and a councillor quitting the KMT joined by 鄭朝方; an engineer's affair, a building firm's win and OpenAI's tools by 工程師; San Antonio's and Tottenham's Spurs): Orbit-Core `twoWords`, a place's name no word of it. A story's title is the news, never a question, an essay or a column (`ANGLE`).
- 11-15 What you haven't seen comes first (Jay: "everytime you open the news it's about what you haven't seen … whether the user actually clicked in any of the article"): back after a while away, a story whose sheet was only opened sits a little lower and rises again with the hours; one whose article was opened goes far down for a day and a half (`lib/reading.mjs` `sinkOf`); never reordered while reading. A story is about a holding or a follow by its title or enough of its headlines, never one in passing (`lib/mine.mjs` `about`).
- 11-14 No Chinese state media (環球時報, CGTN, 新華社), not read, listed or counted (Jay: "remove 中國官媒 we don't need dictatorship to tell us what news is"). Stories about China come from everyone else's reporting.
- 11-14 AI only for what someone asks for (Jay: "only spend it as I use it but kept fast enough"; later: "make AI feature like this a button to click like we do in orbit law, never spend a penny on AI on things user didn't interact with"): nothing is made ahead, on opening a story or on a finger touching it. (12-15: News's editor is made ahead.)
- 11-14 Nothing is drawn anew under a finger or while the page still moves (Jay: "I can't hold the side bar to scroll … it's refusing my hold"): `quietRefresh` waits till the page has been still 0.7 s; a story sheet's swipe listens on the sheet alone (`page: false`).
- 11-14 A row's coverage is its marks, its outlets and its bar, never how many of Taiwan's outlets carry a world story (Jay: "no need to tell me how many Taiwan outlet is reporting this"); the sheet's 台灣媒體怎麼報 shows them.
- 11-17 No Orbit Words in News (Jay: "Remove Orbit Words from Orbit News"): no words picked from stories, underlined or linked into Words; the family's notebook's `vocab.learning` isn't read.
- 11-17 No 重點整理 or 各方怎麼說 (Jay: "Remove 各方怎麼說、重點整理 AI from Orbit News"): a story's sheet has no AI part to tap; who covers it (each side's count, bar and outlets, 報導的媒體) is code's.
- 11-17 No AI made ahead at all (the ultra stable cut): 預測市場 went (its pairs were the AI's, paused since 11-14, so it had stopped showing anything new) and so did the AI's titles. (12-15: titles are the editor's again.)
- 11-29 No translation (Jay: "too unreliable and not having good coverage"): every summary and outlet's words as the outlet wrote them; the editor writes a story in its own language, never translates. (12-28, Jay "改成中文": the editor writes a world story's title and points in Chinese too, in the same answer, `ai.tz`, `ai.pz`, shown to a Chinese reader by `lib/lines.mjs`; the outlets' own words stay as they wrote them.)
- 11-17 No 單邊 (Jay: "Remove 單邊 tab as it's really useless"): no tab, no 頭條 section, no 偏藍沒報 mark on a row and no line of who carried it in a story's sheet; the other tabs keep their order and 頭條 still opens first. The builder's `blind` is read only by 你可能錯過.
- 11-17 Orbit Sports' 相關新聞 no longer opens here: News reads no `news/sport.json`; a story still opens by `#s=<id>` (Securities' and Law's links).
- 11-17 A story's bar weighs its two ends by how many outlets each has on the page (`barOf`, `story.pool` from `cleanPage`), as if both had as many; the counts in words stay the outlets' own, the middle as counted (Jay: "left news outlet is more than right so often time it looked like all news lean left": the world's 37 left to 23 right made 145 of 223 stories look left, 26 right; weighed, 74 · 80 even · 69). A reading's own bar (你讀的媒體) as counted.
- 12-08 One event, one story (Jay: "same thing should only have one place"): a Taiwan story the builder finds a world story's own event (`same`, each the other's: near enough, and near by that event's own words, not the names a run of stories shares; of a run, the clear nearest; and near the world story's own headline, the builder's `oneTitle`) is one story: the Taiwan story, its sheet's 國際媒體怎麼報 the world's outlets by side, the world's clips and pictures in it, gone from 國際's list, the world's id opening it (`cleanPage` › `oneEvent`). Another part of the run keeps its 國際相關報導 card. A picture slow past 2.5 s has the next outlet's asked beside it, the first to come shown (`lib/pics.mjs` `fallback`).
- 12-15 An editor makes the news readable (Jay: "a few stories, there and done, and some are junk … give it real quality, better headlines and short clear content"; for News the AI-behind-a-tap rule is dropped, "just keep it cost efficient"): every half hour Orbit-Core `builders/news-edit.js` writes the new and grown stories a plain wire-style title (who did what, no 快新聞／, 竟, 嗆, ！) and two or three points, from the outlets' headlines and summary alone (a number not in them is thrown out), in the story's own language, and marks junk (opinion, a pundit's advice with nothing done, gossip, promos) off the page until it grows. A story's `ai: { t, p }`: its title on every row (`lib/lines.mjs` `titleOf`), its first point the lead's and 影音's one line, its points in the sheet with the Orbit AI mark (`views/story.mjs` `pointsList`); before it is edited, the outlets' own. The outlets' headlines stay each theirs in the sheet. Capped by the admin's 新聞 AI 編輯 (0 pauses it).
- 12-28 The editor writes only what's read (Jay: "一個月125有點貴 … 我其實不常上去"; it had written every half hour, read or not): `lib/editor.mjs` asks Orbit-Core's `/news-edit`; notes come since the last build are put on the next (`withNotes`).
- 12-31 And only what's looked at, that first (Jay: "sometimes it doesn't do the news I am looking at first, and it's drawing too much unrelated ones and the skeleton of knowing whether it's drawing is bad"; a minute's scroll had written some 60 stories): no waiting list. The story open is written at once; else the headlines really on the screen (`onScreen`: nothing over them, not read yet) once it has been still a moment, the top first, two at a time, one story an ask; nothing below the screen, scrolled past, in 搜尋 or ahead from Orbit's home. One being written says so: a light over its headline and 「AI 整理中」 on its row, 「Orbit AI 正在整理重點」 over the points' own lines in its sheet, 再試一次 when it failed; one only waiting says nothing.
- 12-18 運動 and every title made true (Jay: "Sport News is fucked and the weakest of all, improve them significantly and also … all other genres"): a sports report that tells no news is filler (a fan site's power rankings, mailbag, picks and odds, player ratings and grades, podcasts, takes, the weekly injury report, listicles: Orbit-Core `fanOf`, sport's only), a headline in Spanish too; a team's name with its city is no two words (`TEAM_NAME_EN`, `TEAM_ZH`: a team's week was a story); a team inside a person's name is none (盧特尼克's hearing was five 運動 stories); a bill or a court case about sport is politics' or the law's where 40% of its headlines say so. The editor's title is the story's only while half the headlines it read are still in it (`staleEdit`: an id kept while its headlines turned to another event showed "Putin tells G20…" over Lutnick's hearing); else the outlets' own until it writes again; it writes every story on the page, 運動's too. 運動 leads with its biggest story, the league of the biggest news first.
- The sides' colours are their own (`--nw-g` `--nw-c` `--nw-b` `--nw-l` `--nw-r`), never the app's violet, and a place on 媒體's line is a tile in its side's colour.
- 12-22 (Orbit 2 round two, Jay: "UI is what bring them up") Every tab opens on its title and a line of facts (頭條: the day and how many stories). 12-29 (Jay: "Hate the colors, remove that or improve the looks") A lead story and 我的閱讀 sit on the page's own card, as every row does; the picture and the sides' bar are the only colours (no topic colours). 媒體 opens on your reading (a picture until you've read), then each place on the two lines as a tile (how many outlets, how many stories they carry), a tap listing its outlets.

## Where the stories come from

- **The builder** (Orbit-Core `builders/news.js`, on the Runner's :00 :10 :18
  :30 :40 :50 slots) reads every outlet's RSS, Atom or Google-News sitemap
  (`FEEDS`, 165 of them for 122 outlets: an outlet's main feed every build,
  the outlets added 11-10 every 2nd, the sections beside a main feed every
  3rd, the outlets added 11-13 every 6th, `feedsDue`, under 90 a build; an
  unchanged feed answers 304), keeps 48
  hours of headlines, leaves filler out (gossip, fortune, lottery, viral,
  clickbait, promos: `fillerOf`, `softOf`; sport and health are news), groups them into stories (TF-IDF over
  two-character pieces for Chinese, stemmed words and summaries for English;
  `groupStories`) and adds each group to the story it continues (`deskOf`;
  each story kept to the headlines near its core, `keptOf`, what drifted
  starting its own),
  so a story is kept for days or weeks (3, 14 or 30 days after its last
  headline, by how many outlets carried it), growing as coverage comes. A
  story of no topic (the kit's `TOPICS`: a game of Pokémon) isn't shown.
  Ranked by importance (outlets, headlines 4 an outlet, days, a kind's
  `weight`: culture 0.8, sport 0.6), fading by half in 36 hours. Each build reads 12 of the top stories'
  pages once (`pageOf`) for the outlet's picture (og:image) where the feed
  gave none, and 12 more of Taiwan's outlets' (`CLIPS_AT`: 公視, 華視, 中天,
  東森, 中央社, 聯合, TVBS, 三立, ETtoday, 中時…) for a story with fewer than 2
  clips: the video in the article, a YouTube clip (VideoObject, og:video, the
  article's player, late-loaded too) or else the outlet's own player (三立's,
  中天's, 聯合影音's: a clip with id '', opened on its site). A clip on a page of
  another story is the box beside every article, dropped; each new YouTube id
  is asked once whether it's a Short (`shortOf`). A story shows up to 6
  clips (`CLIPS_SHOWN`): those that play here first (its articles' own, then
  the channels' matched by `matchClips`: near the story's middle, or a little
  less near and near one headline too, `CLIP_LOOSE`), each outlet once before
  twice, then the outlets' own video pages to fill. Writes
  `news/index.json` (stories heard of in 3 days, 180 Taiwan's, 140 the
  world's) and `news/past.json` (older ones by importance, each outlet's
  newest headline); its state in R2 `private/news/items.json.gz`. No AI in
  it; the editor's words join as `ai: { t, p }` (12-15 rule). A story: `{ id, title, by, sum, sumBy, img, imgBy, at, first, n, m, days,
  sides, blind, parties, topics, imp, clips: [[outlet, youtubeId or '', url,
  title, picture, at]], items: [[outlet, headline, url, at, video?]], alts:
  [[picture, outlet]] (other outlets', tried in turn when img won't load),
  world, same (a world story's id: on it, its event) }`;
  `blind` is the side that left it out, or all but (`blindOf`, `oneSidedOf`:
  a topic sides take, 2 hours or more, 8 outlets or more, 4 or more on one
  end and a token one or two on the other, the lead past the day's front's,
  as important as the front's middle story or more; read by 你可能錯過).
- **The outlets** (Orbit-Core `kit/news-outlets.mjs`, one table for the
  builder and the app): each outlet's name, site, owner, kind, its place on
  藍綠 (`tw`), 統獨 (`cs`) or left–right (`lr`: AllSides', else Media
  Bias/Fact Check's), and the sources for it (`BASIS`, `weak` where it rests
  on owner, group or stance alone; Taiwan's TV by TEDS 2019's question on
  each channel's colour, `teds2019`: deep where named as often as 中天,
  leaning where 5 points apart). Every outlet has a place (no 未評); China's
  state media aren't read at all. No outlet is placed 白: no study rates
  one so; a story names the parties its headlines name (`partiesIn`). Its
  `TOPICS` are what News covers: the sides' own (政治, 兩岸, 國際, 國防,
  經濟, 科技, 能源, 司法, 社會) and those past them (生活, 健康, 科學, 文化,
  運動: `spectrum: false`, never one-sided, no bar on their rows); one line
  widens it.
- **The phone** reads the page with the kit's `packJson` (the proxy's
  `/data/`, edge-cached 2 minutes), painting first from its own copy
  (`peekPack`: the front page is drawn once, again only when a newer build or a changed reading log comes), and again every 5 minutes in view and on return; the past
  only when asked (a list's end, an old story's link: `hooks.past`).

## Files (`public/`)

| File | What |
| --- | --- |
| `../ask.mjs` | What an AI app is told (Orbit-Core `mcp/news.js` asks it by name), deployed as `orbit-ask-news` (`deploy/ask-worker.mjs`); keeps nothing asked, runs no AI. A new feature gets its answer there too |
| `app.mjs`, `shell.mjs` | Start, reading the page (and the past when asked), the Pass sync, tabs and the address (`#tw`, `#s=<story id>`, `#q=<words>`); state, outlets' names and marks, `outletLink`, `openOut` (the kit's `openLink`) |
| `lib/stories.mjs` | The page as read (`cleanPage`), a story's bar, headlines by side, 官媒, topics, clips |
| `brief.mjs` | 今天五則 (code only, kit `feedback.mjs` as `news`) |
| `lib/lines.mjs` | The title a reader sees (the editor's, else the outlets' own), its points and one line |
| `lib/editor.mjs` | The editor asked for the story open, then those on the still screen (Orbit-Core `/news-edit`), said while it writes, its notes faded in and kept for the next build |
| `lib/search.mjs`, `views/search.mjs` | 搜尋, on the phone as each letter is typed (`findStories`, `fold`), recent searches |
| `lib/reading.mjs`, `pics.mjs` | 我的閱讀's log, the read marks (`markRead`, `readState`) and the follows (`setFollow`, keys `w:` words, `t:` topic, `o:` outlet), the Pass payload `{ v: 1, days, read, follow }`; an outlet's picture at the size shown (`sized`, `heavy`) |
| `lib/follows.mjs`, `views/follows.mjs` | What's followed (`followFinds`, `followedOf`, `lifted`; `yourStories` the five most important), 你可能錯過 (`missedOf`); 我的追蹤's sheet (`openFollows`) and the follow pill (kit `followButton`) |
| `views/video.mjs` | 影音: the region's stories with clips, a card each (best clip playing in place, title and one line, every outlet's clip, coverage, 完整報導 at the same second), 下一則 and on at a clip's end; `stopVideo`, `videoPlaying` (app.mjs holds redraws while one plays) |
| `views/parts.mjs`, `lists.mjs`, `story.mjs`, `outlets.mjs` | Rows, cards, the carousel (a phone's; a tablet and a computer: the kit's board, `shell.mjs onBoard`); 頭條, 台灣 / 國際 (each topic's list kept as drawn, the ones beside drawn ahead when idle: a switch moves kept rows, never draws or fades pictures again); a story's sheet (看全文, player, coverage, sides, 台灣媒體怎麼報, 來龍去脈 and 相關新聞 from `lib/stories.mjs` `timelineOf`, `relatedOf`, the foot); 媒體 |
| `lib/testing.mjs` | The 測試工具's News switches (kit `testtools.mjs`, unlocked on the Pass): `newsEmpty`, `newsFail`, `badClip`; applied in `app.mjs load` to what's drawn only |
| `news.css`, `sw.js` | The look; the kit's service worker (no `sw-images.js`: outlets' pictures are theirs, hotlinked) |

## Terms

Headlines, links, the outlet's own summary (≤ 80 Chinese characters, 160
English) and its picture (its feed's, or the one its page sets for sharing; asked at a smaller size from the outlet's own server where it makes one, `lib/pics.mjs`),
each credited (`by`, `sumBy`, `imgBy`); every tap opens the outlet's site. An
outlet's YouTube clip plays in YouTube's own player (youtube-nocookie.com),
credited, with a link to it on YouTube; nothing of it is kept. AllSides'
ratings are credited where shown (CC BY-NC 4.0: no money is made here).

## Deploying

`.github/workflows/deploy.yml` (Orbit-Core's `app-deploy.yml`) tests on every
push to main and would publish `public/` with this repo's own
`CLOUDFLARE_API_TOKEN`; it has none, so Orbit-Core's `news-site.yml` publishes it
with Orbit-Core's token: the news build (`newsSite`) starts it once for each
new commit here, within 10 minutes of a push; by hand too.

## Run and test

`npm test`. With today's stories: `ORBIT_DATA=<folder with news/index.json> node ../Orbit-Core/tools/preview.mjs news --width 375`, or `--live` once the builder has run (in Orbit-Core `node builders/run.js news` writes nothing locally).

## Adaptive preview

The story sheet tracks reading position under its header without changing the background list.
