// A story's sheet: its picture and summary (credited to their outlets), its
// coverage (how many outlets of each side, which parties its headlines
// name, a bar a day), the outlets' clips, and every
// outlet's headlines side by side: one column a side (偏綠 · 中間 · 偏藍, or
// left · centre · right, China's state media apart), one over the other on a
// phone. A headline opens the outlet's own page. A swipe sideways (or ‹ ›,
// or the arrow keys) goes to the story beside it in the list it came from.
import { h, sheet, moreToggle } from '#kit/ui.mjs';
import * as kitUI from '#kit/ui.mjs';
import { PARTY_WORDS } from '#kit/news-outlets.mjs';
import { state, hooks, W, en, sideFull, ago, outletName, outletMark, outletLink, regionName, topicName, openOut, pastOld } from '../shell.mjs';
import { storyById, bySide, barOf, stateMedia, sidesTaken, daysOf, picturesOf, relatedOf, timelineOf } from '../lib/stories.mjs';
import { followKey } from '../lib/reading.mjs';
import { followPill, wordsKey } from './follows.mjs';
import { sized } from '../lib/pics.mjs';
import { bar, marks, clipCard, playMark, shownTitle, shownSum, said, storyList, followedFirst, followsOutlet, followMark, titleSpan } from './parts.mjs';
import { itemOf } from '../lib/brief.mjs';
import { pointsOf, pointsLang, titleOf } from '../lib/lines.mjs';
import { next as writeNext, again as writeAgain, stateOf } from '../lib/editor.mjs';
import * as kitAi from '#kit/ai.mjs';

// A YouTube clip in YouTube's own player (its privacy-enhanced address:
// no cookie until it plays); counted for 我的閱讀 as its outlet's. Should
// YouTube refuse to play it here (its owner allows it only on YouTube, or
// it's gone), the player says so and opens it there (Jay 11-10: clips that
// won't play).
// `start`: the second to start at; `onTime(seconds)` as it plays, `onEnd()`
// once it has played to its end (views/video.mjs: on to the next story).
// Out of sight (another app shown in Orbit, whose frame keeps running and
// sounding; a locked phone pauses it anyway): a clip playing is paused, and
// goes on from that second once News is back (2026-11-17: it played on
// behind the other app, as 拼字比賽 in Words kept talking over it).
const players = new Set();
const command = (frame, func) => frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
document.addEventListener('visibilitychange', () => {
  const away = document.visibilityState === 'hidden';
  for (const p of [...players]) {
    if (!p.box.isConnected) players.delete(p);
    // (Paused or played out by the person: left as it is, never started on return.)
    else if (away && p.state !== 0 && p.state !== 2) (command(p.frame, 'pauseVideo'), (p.held = true));
    else if (!away && p.held) (command(p.frame, 'playVideo'), (p.held = false));
  }
});
// `count`: a clip the person chose, counted in 我的閱讀 (not one that plays
// on by itself at the last one's end, or goes on in the story's sheet).
export function player(clip, { start = 0, onTime = null, onEnd = null, count = true } = {}) {
  if (count) hooks.read(clip[0]);
  const from = start > 0 ? `&start=${Math.floor(start)}` : '';
  const frame = h('iframe', {
    src: `https://www.youtube-nocookie.com/embed/${clip[1]}?autoplay=1&playsinline=1&rel=0&enablejsapi=1${from}&origin=${encodeURIComponent(location.origin)}`,
    title: clip[3] || 'YouTube',
    allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
    allowfullscreen: true,
    referrerpolicy: 'strict-origin-when-cross-origin'
  });
  const box = h('div', { class: 'nw-player' }, [frame]);
  const me = { box, frame, state: -1, held: false };
  players.add(me);
  const refused = () =>
    box.replaceChildren(
      h('a', { class: 'nw-player-out', href: `https://www.youtube.com/watch?v=${clip[1]}`, target: '_blank', rel: 'noopener' }, [
        clip[4] ? h('img', { src: clip[4], alt: '', referrerpolicy: 'no-referrer' }) : null,
        h('span', { text: W('這段影片只能在 YouTube 看 ›', 'This clip plays only on YouTube ›') })
      ])
    );
  // (YouTube's player tells the page it's in what happens, once asked to: an
  // error 100, 101 or 150 is a clip that won't play here.)
  const hear = e => {
    if (e.source !== frame.contentWindow) return;
    let m = e.data;
    try {
      m = typeof m === 'string' ? JSON.parse(m) : m;
    } catch {
      return;
    }
    if (m?.event === 'onError' && [2, 5, 100, 101, 150, 153].includes(Number(m.info))) (removeEventListener('message', hear), refused());
    // (Where it is, and its end: state 0.)
    if (m?.event === 'onStateChange' && Number.isFinite(Number(m.info))) me.state = Number(m.info);
    if (m?.event === 'infoDelivery' && Number.isFinite(m.info?.playerState)) me.state = m.info.playerState;
    const t = Number(m?.info?.currentTime);
    if (onTime && m?.event === 'infoDelivery' && Number.isFinite(t)) onTime(t);
    const ended = (m?.event === 'onStateChange' && Number(m.info) === 0) || (m?.event === 'infoDelivery' && m.info?.playerState === 0);
    if (ended && onEnd && !box.__ended) ((box.__ended = true), onEnd());
    if (!box.isConnected) removeEventListener('message', hear);
  };
  addEventListener('message', hear);
  frame.addEventListener('load', () => frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: clip[1], channel: 'widget' }), '*'));
  return box;
}

// The editor's points under the title (Orbit-Core builders/news-edit.js,
// from the outlets' headlines and summary only), marked as Orbit AI's; the
// outlet's own summary where it has none.
const pointsList = story => {
  const points = pointsOf(story);
  if (!points.length) return null;
  const lang = pointsLang(story);
  return h('div', { class: 'nw-points' }, [
    h('ul', { lang }, points.map(p => h('li', { text: p }))),
    kitAi.aiNote(W('Orbit AI 依各家標題整理', 'Orbit AI, from the outlets’ headlines'))
  ]);
};

// A story's summary as its outlet wrote it.
const sumSaid = story => {
  const t = shownSum(story);
  return h('span', { lang: t.lang, text: t.text });
};

let shown = null;
const docked = s => Boolean(s?.el?.classList.contains('q-docked'));
// Where the points will be, while the editor writes them (lib/editor.mjs stateOf; Jay 12-31: "the
// skeleton of knowing whether it's drawing is bad"): said in words, with their lines' own shape
// under it, over the outlet's summary, which stays to read; failed, a way to ask again.
function pointsWait(id) {
  const now = stateOf(id);
  if (now === 'writing')
    return h('div', { class: 'nw-writing', role: 'status' }, [kitAi.aiThinking(W('Orbit AI 正在整理重點', 'Orbit AI is writing the key points')), h('div', { class: 'nw-writing-lines', 'aria-hidden': 'true' }, [0, 1, 2].map(() => h('i', { class: 'q-skel' })))]);
  if (now === 'failed') return h('p', { class: 'nw-writing nw-writing-failed', role: 'status' }, [h('span', { text: W('重點這次沒整理出來。', 'The key points didn’t come through.') }), h('button', { type: 'button', class: 'q-btn small', onclick: () => writeAgain(id), text: W('再試一次', 'Try again') })]);
  return null;
}
const sheetOf = id => document.querySelector(`dialog.q-sheet[open] .nw-story[data-sheet-story="${CSS.escape(id)}"]`);
// A story being written, failed or neither: said in its open sheet.
export function noteSaid(id) {
  const body = sheetOf(id);
  if (!body) return;
  body.classList.toggle('nw-editing', stateOf(id) === 'writing');
  body.querySelector('.nw-writing')?.remove();
  const wait = pointsWait(id);
  if (wait) body.querySelector('.nw-story-title')?.after(wait);
}
// The editor's note come while the story's sheet is open (lib/editor.mjs): its headline and
// points faded in over the outlets' own, in place.
export function noteCame(story) {
  const body = sheetOf(story.id);
  if (!body || !story.ai) return;
  body.classList.remove('nw-editing');
  body.querySelector('.nw-writing')?.remove();
  const fade = el => (el.classList.remove('nw-fade-in'), void el.offsetWidth, el.classList.add('nw-fade-in'));
  const title = body.querySelector('.nw-story-title');
  const shown = titleOf(story);
  if (title && title.textContent !== shown.text) ((title.textContent = shown.text), title.setAttribute('lang', shown.lang), fade(title));
  const points = pointsList(story);
  if (!points) return;
  // (The outlet's summary, or the English points of a world story now read in Chinese.)
  const sum = body.querySelector('.nw-story-text > .nw-points, .nw-story-text > .nw-sum');
  if (sum) sum.replaceWith(points);
  else title?.after(points);
  fade(points);
}
// A story's sheet. `clip`: a YouTube id to play at its head at once; `list`:
// the stories it was opened from, in their order (else its region's page).
export function openStory(id, { clip = '', list = null, via = '', start = 0, goesOn = false } = {}) {
  const find = () => storyById(state.page, id, state.past);
  const story = find();
  // (An older story, from a link: the past read first.)
  // (Gone from all, or the older ones unreadable: said, never a tap that does nothing.)
  const gone = () => kitUI.toast(state.pastFailed ? W('暫時讀不到這則新聞，稍後再試。', 'Can’t get this story right now. Try again shortly.') : W('這則新聞已經不在了。', 'This story is no longer available.'), { ms: 2400 });
  const again = () => (find() ? openStory(id, { clip, list, via, start, goesOn }) : gone());
  // (Read again when it was read beside an older front: the story may have
  // left the front since. Not found then, gone.)
  const past = () => (state.past && !pastOld() ? gone() : hooks.past().then(again));
  if (!story) return void past();
  // (A world story told as Taiwan's, one event: lib/stories.mjs oneEvent.)
  id = story.id;
  kitUI.usageCount?.('topic', story.topics?.[0] || 'none');
  kitUI.usageCount?.('region', story.region);
  kitUI.usageCount?.('from', via || 'list');
  // (What's opened teaches 今天五則: from it, or from anywhere else.)
  state.fb?.picked?.('news', itemOf(story), Date.now(), { from: via === 'brief' ? 'list' : 'elsewhere' });
  // (One beside the list: the next one takes its place, or opens over it from inside.)
  if (!docked(shown)) shown?.close?.();
  const from = (list?.length ? list : state.page?.[story.region] || []).filter(Boolean);
  const order = from.some(s => s.id === id) ? from : [story];
  let at = order.findIndex(s => s.id === id);
  const body = h('div', { class: 'nw-story' });
  // (The way to the stories beside it stays at the sheet's foot: ‹ 上一則 3 / 20 下一則 ›.)
  const foot = order.length > 1 ? footOf(order, d => step(d)) : null;
  // (Where the list was: given back on close, below.)
  const page = document.scrollingElement;
  const was = page?.scrollTop || 0;
  // (Full height, side to side: nothing of the page behind showing down its
  // edges, Jay 11-14: "the edge is the thing behind the sheet".)
  const sh = sheet({ title: regionName(story.region), cls: 'q-sheet-wide nw-story-sheet', detent: 'large', beside: true, body: [body], foot, label: shownTitle(story).text, onClose: () => {
      // (Another story in its place, or under it: the page is theirs now.)
      if (shown !== sh) return;
      shown = [...document.querySelectorAll('dialog.nw-story-sheet.q-docked[open]')].map(d => d.__nwSheet).filter(s => s && s !== sh).pop() || null;
      if (shown) return;
      // (The link's #s= let go: the same link opens it again.)
      if (/^#s=/.test(location.hash)) history.replaceState(history.state, '', `#${state.tab}`);
      // Closed (a swipe down, ✕): the list just where it was (Jay 11-13: a
      // swipe off "will scroll back to the top", iPhone's Safari redrawing
      // the list under a sheet). After the redraw the close brings
      // (app.mjs quietRefresh); stepped on to another story, its row in view.
      // (Beside the list, the list never moved: left where the reader has it.)
      if (docked(sh)) return;
      setTimeout(() => requestAnimationFrame(() => keepPlace(page, was, order[at]?.id !== id && order[at]?.id)));
    } });
  // Reading position belongs to this story, not the page behind the sheet.
  const header = sh.el.querySelector('.q-sheet-head');
  const measure = () => {
    const range = sh.el.scrollHeight - sh.el.clientHeight;
    header?.style.setProperty('--read', range < 24 ? 0 : Math.min(1, Math.max(0, sh.el.scrollTop / range)));
  };
  sh.el.addEventListener('scroll', measure, {passive:true});
  sh.el.addEventListener('load', measure, true);
  shown = sh;
  sh.el.__nwSheet = sh;
  const draw = (i, opts = {}) => {
    at = i;
    const s = order[i];
    // (Read: its row quieter once the sheet closes; big news since, 新進展.)
    hooks.opened(s);
    body.replaceChildren(...storyParts(s, opts));
    // (No note yet: written at once, ahead of the list's, its headline and points put in when they come, noteCame.)
    body.dataset.sheetStory = s.id;
    noteSaid(s.id);
    writeNext();
    sh.el.setAttribute('aria-label', shownTitle(s).text);
    foot?.paint(i);
    requestAnimationFrame(measure);
  };
  // The story beside: drawn at the sheet's top (the kit's own swipe slides it in).
  const step = (dir, { top = true } = {}) => {
    const i = at + dir;
    if (i < 0 || i >= order.length) return false;
    draw(i);
    if (top && kitUI.freshScreen) kitUI.freshScreen(sh.el);
    else if (top) sh.el.scrollTo?.(0, 0);
    return true;
  };
  draw(at, { clip, start, goesOn });
  // (The sheet's own: never the page's touches under it, page: false.)
  kitUI.daySwipe(body, dir => step(dir), { page: false });
  sh.el.addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, iframe') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') step(e.key === 'ArrowRight' ? 1 : -1) && e.preventDefault();
  });
}

// The list put back under a closed sheet: at `was`, or with `moved`'s row
// (the story the reader stepped on to) in view; never while another sheet
// is open (a related story's, opened from this one).
function keepPlace(page, was, moved) {
  if (!page || document.querySelector('dialog.q-sheet[open]')) return;
  const view = globalThis.innerHeight || 0;
  const row = moved && [...document.querySelectorAll(`#panel-${state.tab} [data-story="${moved}"]`)].find(n => n.getClientRects().length);
  if (row) {
    const r = row.getBoundingClientRect();
    if (r.top < 0 || r.bottom > view) page.scrollTo?.({ top: Math.max(0, page.scrollTop + r.top - view / 3) });
    return;
  }
  if (Math.abs(page.scrollTop - was) > 2) page.scrollTo?.({ top: was });
}

// A story's clip played from a list (a tap on its picture's play mark).
hooks.play = (id, clip, list) => openStory(id, { clip, list });

// The sheet's foot: ‹ the one before, where it is (3 / 20), the one after ›;
// on a wide sheet each says its headline (Jay 11-10: hard to get around).
function footOf(order, step) {
  const go = dir => {
    const t = h('span', { class: 'nw-foot-t' });
    const b = h('button', { type: 'button', class: `nw-foot-go nw-foot-${dir > 0 ? 'next' : 'prev'}`, onclick: () => step(dir) }, [
      h('b', { text: dir > 0 ? W('下一則 ›', 'Next ›') : W('‹ 上一則', '‹ Previous') }),
      t
    ]);
    return Object.assign(b, { t });
  };
  const prev = go(-1);
  const next = go(1);
  const at = h('small', { class: 'nw-foot-at', 'aria-live': 'polite' });
  const nav = h('nav', { class: 'q-sheet-foot nw-story-foot', 'aria-label': W('上一則、下一則', 'Previous and next') }, [h('div', { class: 'nw-foot-bar' }, [prev, at, next])]);
  return Object.assign(nav, {
    paint(i) {
      prev.disabled = i <= 0;
      next.disabled = i >= order.length - 1;
      // (In the reader's language, as the lists have them.)
      prev.t.replaceChildren(...(order[i - 1] ? [titleSpan(order[i - 1], '')] : []));
      next.t.replaceChildren(...(order[i + 1] ? [titleSpan(order[i + 1], '')] : []));
      at.textContent = `${i + 1} / ${order.length}`;
    }
  });
}

// One story's parts, top to bottom.
// The sheet's headline: the AI's in the reader's language over the outlets'
// own (a world story on a Chinese phone), the Orbit AI mark beside the line above it.
function storyTitle(story) {
  return [
    // (The title alone: the outlets' own headlines are each side's, below.
    // Jay 11-13: the English original and a note under it were text
    // scattered over the story. Its translation swapped in as it comes: a
    // story opened from a link or 相關新聞 before its row's had come kept
    // the other language's, 11-17.)
    titleSpan(story, 'nw-story-title', 'h2')
  ];
}

function storyParts(story, { clip = '', start = 0, goesOn = false } = {}) {
  const groups = bySide(story);
  const sides = [...Object.keys(groups).filter(k => k !== 'none' && k !== 'free'), 'none'];
  // (A kind sides don't take, a game or a storm: one list of every outlet, never
  // under 偏綠 · 中間 · 偏藍; Jay 11-13 "if this kind of news has no spectrum
  // then don't list them like spectrum".)
  const cards = sidesTaken(story)
    ? sides.filter(s => groups[s].length || s !== 'none').map(s => sideCard(s, groups[s], story))
    : [sideCard('all', story.items.filter(it => !groups.none.includes(it)), story, { most: 6 }), groups.none.length ? sideCard('none', groups.none, story) : null].filter(Boolean);
  // The head's picture, or the clip playing; a story with a clip shows its
  // picture with a play mark, and a tap plays it there. The picture is an
  // outlet's photo (Jay 11-13, never a clip's thumbnail while one gave a
  // photo), most often another outlet's than the clip's: each credited for
  // its own, 圖：壹蘋 · ▶ 中天的影片, never the photo called the clip (Jay
  // 11-13: the title video wasn't the one listed).
  // (The outlets the reader follows first, each marked ★ 追蹤.)
  const yt = followedFirst((story.clips || []).filter(c => c[1]), c => c[0]);
  const youtube = c => h('a', { href: `https://www.youtube.com/watch?v=${c[1]}`, target: '_blank', rel: 'noopener', text: W('在 YouTube 看', 'Watch on YouTube') });
  const photoBy = by => W(`圖：${outletName(by)}`, `Photo: ${outletName(by)}`);
  // (Playing, or its own still: 影片：中天 · 在 YouTube 看.)
  const credit = c => h('figcaption', {}, [h('span', {}, [W(`影片：${outletName(c[0])}`, `Video: ${outletName(c[0])}`), followsOutlet(c[0]) ? followMark() : null]), youtube(c)]);
  // (A photo; a clip to play beside it named for its own outlet.)
  const photoCredit = (by, c) =>
    h('figcaption', {}, [
      by ? h('span', { text: photoBy(by) }) : h('span'),
      c ? h('button', { type: 'button', class: 'nw-pic-clip', onclick: () => playIn(c), text: W(`▶ ${outletName(c[0])}的影片`, `▶ ${outletName(c[0])}’s clip`) }) : null
    ]);
  const media = h('figure', { class: 'nw-story-pic' });
  // (The clip at the head marked in the 影音 row under it.)
  let rail = null;
  const mark = id =>
    rail?.querySelectorAll('.nw-clip').forEach(b => {
      const on = !!id && b.dataset.clip === id;
      b.classList.toggle('on', on);
      b.querySelector('.nw-clip-on')?.remove();
      if (on) b.querySelector('.nw-clip-src')?.append(h('small', { class: 'nw-clip-on', text: W('播放中', 'Playing') }));
    });
  const playIn = c => (media.replaceChildren(player(c), credit(c)), mark(c[1]));
  const pics = picturesOf(story);
  const still = pics[0]?.[0] || yt[0]?.[4];
  const atHead = (clip && yt.find(c => c[1] === clip)) || yt[0] || null;
  if (clip && atHead?.[1] === clip) media.replaceChildren(player(atHead, { start, count: !goesOn }), credit(atHead));
  else if (still) {
    // (One that won't load gives way to another outlet's, then the clip's
    // own still; the credit follows it. Each asked at a sheet's size first,
    // lib/pics.mjs, then as given.)
    const next = [...pics, ...(yt[0]?.[4] ? [[yt[0][4], '']] : [])].flatMap(a => [[sized(a[0], 'l'), a[1]], a]).filter((a, i, all) => all.findIndex(b => b[0] === a[0]) === i);
    next.shift();
    const capOf = by => (by ? photoCredit(by, yt[0]) : yt.length ? credit(yt[0]) : null);
    let capBy = pics[0]?.[1] || '';
    let cap = capOf(capBy);
    const img = h('img', {
      src: sized(still, 'l'),
      alt: '',
      decoding: 'async',
      referrerpolicy: 'no-referrer',
      onerror: () => {
        const alt = next.shift();
        if (!alt) return void (yt.length ? img.remove() : media.remove());
        img.src = alt[0];
        // (The clip's own still at last: credited as the clip.)
        if (cap && alt[1] !== capBy) cap.replaceWith((cap = capOf((capBy = alt[1])) || h('span')));
      }
    });
    media.append(yt.length ? h('button', { type: 'button', class: 'nw-story-play', 'aria-label': W('播放影片', 'Play the clip'), onclick: () => playIn(yt[0]) }, [img, playMark()]) : img, cap || '');
  }
  const pic = media.childNodes.length ? media : null;
  // Every clip (and outlets' own video pages): a row of their own, the one
  // at the head among them, marked once it plays (so 影音 2 is both). One
  // clip alone, playing at the head, isn't listed again.
  const all = followedFirst(story.clips || [], c => c[0]);
  const listed = all.length > 1 || (all[0] && !all[0][1]) || !pic ? all : [];
  const clipRow = listed.length
    ? h('section', { class: 'nw-story-clips' }, [
        h('h3', {}, [W('影音', 'Video'), h('small', { text: ` ${listed.length}` })]),
        (rail = kitUI.rail(
          listed.map(c => {
            const card = clipCard({ story, clip: c }, ({ clip: x }) => (x[1] ? (playIn(x), media.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })) : (hooks.read(x[0]), openOut(x[2]))));
            if (c[1]) card.dataset.clip = c[1];
            return card;
          })
        ))
      ])
    : null;
  if (clip && atHead?.[1] === clip) mark(clip);
  const topics = (story.topics || []).map(t => topicName(t, story.region)).filter(Boolean);
  const d = daysOf(story);
  const about = [...topics, d > 1 ? W(`報導 ${d} 天`, `${d} days`) : ''].filter(Boolean).join(' · ');
  // The picture and the words beside it on a wide sheet, one over the other on a phone.
  const head = h('div', { class: 'nw-story-head' }, [
    pic,
    h('div', { class: 'nw-story-text' }, [
      about ? h('small', { class: 'nw-kicker', text: about }) : null,
      ...storyTitle(story),
      pointsList(story) || (story.sum ? h('p', { class: 'nw-sum' }, [sumSaid(story), story.sumBy ? h('small', { text: ` — ${outletName(story.sumBy)}` }) : null]) : null),
      h('p', { class: 'nw-story-line' }, [marks(story, 6), h('span', { text: [W(`${story.n} 家`, `${story.n} outlets`), W(`${story.m || story.items.length} 則`, `${story.m || story.items.length} reports`), ago(story.at)].join(' · ') })]),
      followRow(story)
    ])
  ]);
  // (Its other clips right under it: watching is part of the story.)
  // Then who carries it, each side's outlets and how they put it, Taiwan's
  // outlets on a world story, and how it grew a day at a time.
  return [
    head,
    fullLink(story),
    clipRow,
    spectrum(story),
    h('section', { class: 'nw-sides-sec' }, [
      h('h3', { class: 'nw-story-h', text: sidesTaken(story) ? W('各邊怎麼下標', 'How each side puts it') : W('各家怎麼下標', 'How each outlet puts it') }),
      h('div', { class: 'q-sheet-cols nw-sides' }, cards)
    ]),
    story.region === 'intl' ? otherPart(story.tw, 'tw', W('台灣媒體怎麼報', 'How Taiwan’s outlets put it')) : otherPart(story.intl, 'intl', W('國際媒體怎麼報', 'How the world’s outlets put it')),
    worldLink(story),
    timeline(story),
    growthOf(story),
    relatedPart(story),
    h('p', { class: 'nw-foot', text: W('標題、摘要和圖片屬於各家媒體；點標題到原網站看全文。', 'Headlines, summaries and pictures are each outlet’s own; tap one to read it on its site.') })
  ].filter(Boolean); // (replaceChildren would write a missing part as "null")
}

// Who carries it: the bar with each side's count under it (and China's
// state media apart), the parties its headlines name, how coverage grew a
// day at a time. For a kind sides don't take (a game, a storm), only the
// outlets and the days.
function spectrum(story) {
  const { parts } = barOf(story);
  const sm = stateMedia(story);
  const taken = sidesTaken(story);
  const parties = story.parties?.length ? W(`標題提到 ${story.parties.map(p => PARTY_WORDS[p][0]).join('、')}`, `Headlines name the ${story.parties.map(p => PARTY_WORDS[p][1]).join(', ')}`) : '';
  // (Each side's count in one line under the bar: ● 偏綠 3 ● 中間 7 ● 偏藍 2.)
  const legend = h('p', { class: 'nw-legend' }, [
    ...parts.map(p => h('span', { class: 'nw-legend-part' }, [h('i', { class: `nw-dot nw-s-${p.side}`, 'aria-hidden': 'true' }), sideFull(p.side), h('b', { text: String(p.n) })])),
    sm ? h('span', { class: 'nw-legend-part' }, [h('i', { class: 'nw-dot nw-s-none', 'aria-hidden': 'true' }), W('中國官媒', 'China state media'), h('b', { text: String(sm) })]) : null
  ]);
  // (No sides to count: the outlets' list below says who covers it.)
  if (!taken) return null;
  return h('section', { class: 'nw-spec' }, [
    h('div', { class: 'nw-spec-head' }, [h('b', { text: W('各邊的報導', 'Coverage by side') }), h('small', { text: W(`${story.n} 家`, `${story.n} outlets`) })]),
    bar(story, { big: true }),
    legend,
    parties ? h('p', { class: 'nw-spec-say', text: parties }) : null
  ]);
}

// A Taiwan story on a world story that isn't its event (another part of a
// run, lib/stories.mjs oneEvent): the way to it. (Its event's, the world's
// outlets are in the story: otherPart.)
function worldLink(story) {
  const w = !story.intl && story.world && storyById(state.page, story.world, state.past);
  if (!w || w.id === story.id) return null;
  return h('button', { type: 'button', class: 'nw-world-go', onclick: () => openStory(w.id) }, [
    h('small', { text: W(`國際相關報導 · ${w.intl?.n || w.n} 家`, `Related in world outlets · ${w.intl?.n || w.n}`) }),
    titleSpan(w, ''),
    h('b', { 'aria-hidden': 'true', text: '›' })
  ]);
}

// The way to the whole report on the outlet's own site (iOS's quick view in
// the app, closed back to the story; the Safari app when the person chose it
// on the Pass). Never an article copied here.
function fullLink(story) {
  const lead = story.items.find(it => it[0] === story.by) || story.items[0];
  if (!lead) return null;
  return h('div', { class: 'nw-full-row' }, [outletLink(lead, [h('span', { text: W(`到${outletName(lead[0])}看全文`, `Read it on ${outletName(lead[0])}`) }), h('b', { 'aria-hidden': 'true', text: ' ›' })], 'nw-full')]);
}

// 追蹤: the story's topic and the parties its headlines name, each a follow
// (their stories then rise through 頭條, tagged).
function followRow(story) {
  const t = story.topics?.[0];
  const pills = [
    t && topicName(t, story.region) ? followPill(followKey('t', t), { label: W(`追蹤${topicName(t, story.region)}`, `Follow ${topicName(t, story.region)}`) }) : null,
    ...(story.parties || []).filter(p => PARTY_WORDS[p]).map(p => followPill(wordsKey(PARTY_WORDS[p][0]), { label: W(`追蹤${PARTY_WORDS[p][0]}`, `Follow the ${PARTY_WORDS[p][1]}`) }))
  ].filter(Boolean);
  return pills.length ? h('div', { class: 'nw-follow-pills' }, pills) : null;
}

// 來龍去脈: how the story went, a line a turn (its first report, then each
// day's or few hours' headline that added the most; lib/stories.mjs
// timelineOf), each opening the outlet's report.
function timeline(story) {
  const turns = timelineOf(story);
  if (turns.length < 2) return null;
  const when = at => {
    const d = new Date(at);
    const day = d.toLocaleDateString(en ? 'en-GB' : 'zh-TW', { month: 'numeric', day: 'numeric' });
    const hm = d.toLocaleTimeString(en ? 'en-GB' : 'zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${day} ${hm}`;
  };
  return h('section', { class: 'nw-timeline' }, [
    h('h3', { class: 'nw-story-h', text: W('來龍去脈', 'How it unfolded') }),
    h('ol', { class: 'nw-turns' }, turns.map(t => h('li', { class: 'nw-turn' }, [
      h('small', { class: 'nw-turn-when' }, [h('span', { class: 'num', text: when(t.at) }), t.n > 1 ? h('span', { text: W(` · ${t.n} 則`, ` · ${t.n}`) }) : null]),
      outletLink([t.outlet, t.title, t.url], [outletMark(t.outlet, 18), said('span', { lang: story.region === 'intl' ? 'en' : 'zh-Hant' }, t.title)], 'nw-turn-head')
    ])))
  ]);
}

// 相關新聞: the stories nearest this one (lib/stories.mjs relatedOf), each
// opening in this sheet's place.
function relatedPart(story) {
  const near = relatedOf(story, [state.page, state.past]).map(x => x.story);
  if (!near.length) return null;
  return h('section', { class: 'nw-related' }, [h('h3', { class: 'nw-story-h', text: W('相關新聞', 'Related stories') }), storyList(near, s => openStory(s.id, { list: near }))]);
}

// How coverage grew, a bar a day (only past its first day). Most stories
// last a few days (Jay 11-12: three bars in a width laid out for weeks):
// up to a week a row a day, its bar across the width and its count; longer,
// columns sharing the width.
const ROWS_UP_TO = 7;
function growthOf(story) {
  if (!(story.days?.length > 1)) return null;
  const peak = Math.max(1, ...story.days.map(x => x[1]));
  const day = x => x.replace(/^0?(\d+)-0?(\d+)$/, '$1/$2');
  const pct = n => `${Math.max(4, (n / peak) * 100)}%`;
  const rows = story.days.length <= ROWS_UP_TO;
  return h('section', { class: `nw-days${rows ? ' nw-days-rows' : ''}`, role: 'img', 'aria-label': story.days.map(([x, n]) => `${x} ${n}`).join(', ') }, [
    h('h3', { class: 'nw-story-h', text: W('每天的報導', 'Reports a day') }),
    rows
      ? h('span', { class: 'nw-days-list' }, story.days.map(([x, n]) => h('span', { class: 'nw-day-row' }, [h('small', { class: 'nw-day-k', text: day(x) }), h('span', { class: 'nw-day-track' }, [h('i', { style: { width: pct(n) } })]), h('b', { class: 'nw-day-n', text: W(`${n} 則`, String(n)) })])))
      : h('span', { class: 'nw-days-bars' }, story.days.map(([x, n]) => h('span', { class: 'nw-day' }, [h('i', { style: { height: pct(n) } }), h('small', { text: day(x) })])))
  ]);
}

// The other region's outlets on a story, their own bar and headlines beside
// its own: Taiwan's on a world story (the builder's `tw`, Jay 11-10), the
// world's on a Taiwan story of one event with theirs (`intl`, lib/stories.mjs
// oneEvent, Jay 12-08).
function otherPart(c, region, words) {
  if (!c?.items?.length) return null;
  const fake = { region, sides: c.sides, n: c.n, items: c.items, pool: c.pool };
  const groups = bySide(fake);
  const cards = Object.keys(groups)
    .filter(k => k !== 'none' && k !== 'free' && groups[k].length)
    .map(k => sideCard(k, groups[k], fake, { most: 3 }));
  return h('section', { class: 'nw-sides-sec nw-tw-sec' }, [
    h('h3', { class: 'nw-story-h' }, [words, h('small', { text: W(` ${c.n} 家`, ` ${c.n}`) })]),
    h('div', { class: 'nw-spec nw-tw-spec' }, [bar(fake, { big: true }), h('p', { class: 'nw-legend' }, barOf(fake).parts.map(p => h('span', { class: 'nw-legend-part' }, [h('i', { class: `nw-dot nw-s-${p.side}`, 'aria-hidden': 'true' }), sideFull(p.side), h('b', { text: String(p.n) })])))]),
    h('div', { class: 'q-sheet-cols nw-sides' }, cards)
  ]);
}

// One side's column: its name and count, then each outlet once, its
// newest headline (its others folded under it), `most` outlets at first
// (Jay 11-10: 80 headlines in a row were hard to get through); a side with
// none says so (that's the point of the page).
function sideCard(side, items, story, { most = 4 } = {}) {
  const lang = story.region === 'intl' ? 'en' : 'zh-Hant';
  const by = new Map();
  for (const it of [...items].sort((a, b) => b[3] - a[3])) by.set(it[0], [...(by.get(it[0]) || []), it]);
  // (Every outlet of a story with no sides: those that wrote it up most first, then the newest.)
  // (And the outlets the reader follows ahead of the rest, marked: Jay 11-14.)
  const outlets = followedFirst(side === 'all' ? [...by].sort((a, b) => b[1].length - a[1].length) : [...by], ([o]) => o);
  const head = h('div', { class: 'nw-side-head' }, [
    side === 'all' ? null : h('i', { class: `nw-dot nw-s-${side}`, 'aria-hidden': 'true' }),
    h('b', { text: side === 'all' ? W('報導的媒體', 'Who covers it') : side === 'none' ? W('中國官媒', 'China state media') : sideFull(side) }),
    h('small', { text: W(`${outlets.length} 家`, `${outlets.length}`) })
  ]);
  const line = (it, first) =>
    outletLink(it, [
      first ? h('span', { class: 'nw-hl-src' }, [outletMark(it[0], 20), h('span', { text: outletName(it[0]) }), followsOutlet(it[0]) ? followMark() : null, h('small', { text: ago(it[3]) })]) : h('small', { class: 'nw-hl-when', text: ago(it[3]) }),
      said('span', { class: 'nw-hl-t', lang }, it[1])
    ], first ? 'nw-hl' : 'nw-hl nw-hl-also');
  const group = ([o, [first, ...also]]) => {
    const box = h('div', { class: 'nw-hl-group' }, [line(first, true)]);
    if (also.length) {
      const b = h('button', { type: 'button', class: 'nw-hl-more', text: W(`${outletName(o)}還有 ${also.length} 則`, `${also.length} more from ${outletName(o)}`), onclick: () => b.replaceWith(...also.map(it => line(it, false))) });
      box.append(b);
    }
    return box;
  };
  const card = h('section', { class: `nw-side nw-side-${side}` });
  const none = !items.length ? h('p', { class: 'nw-side-none', text: W(`沒有${sideFull(side)}的媒體報這則。`, `No ${sideFull(side).toLowerCase()} outlet carries this.`) }) : null;
  const draw = all => {
    const rest = outlets.length - most;
    card.replaceChildren(
      ...[head, none, ...outlets.slice(0, all ? outlets.length : most).map(group), rest > 0 ? moreToggle({ more: W(`再看 ${rest} 家`, `${rest} more outlets`), less: W('收起', 'Fewer'), open: all, onToggle: draw, cls: 'nw-side-more' }) : null].filter(Boolean)
    );
  };
  draw(false);
  return card;
}
