// The pieces every list draws: a story's coverage (the outlets' marks, how
// many, and the bar of each side's count), its row, its card, the lead
// stories' carousel, and the line under a list.
import { h } from '#kit/ui.mjs';
import * as kitUI from '#kit/ui.mjs';
import { W, en, hooks, state, sideText, sideFull, ago, agoBrief, outletName, outletMark, topicName, readMark, isFollowing } from '../shell.mjs';
import { titleOf, lineOf, pointsOf, pointsLang } from '../lib/lines.mjs';
import { barOf, daysOf, outletsOf, sidesTaken, stateMedia, picturesOf, isLive } from '../lib/stories.mjs';
import { sized, fallback } from '../lib/pics.mjs';

// An outlet's picture, hotlinked (never kept), asked at the size it's shown
// (`size`: 's' a row's, 'l' a lead's; lib/pics.mjs `sized`), the address as
// given should that one fail. One that won't load gives way to the next
// outlet's (`alts`: [[picture, outlet]], the builder's); gone, with its
// card's has-pic, only when none load (Jay 11-11: an empty space where 32
// other outlets had one). `onBy(outlet)`: whose shows now ('' none). Its
// place is held at its shape, filled grey, and the picture fades in once
// it's there, decoded first so it never shows half drawn (one already
// loaded this visit is there at once: no fade, Jay 11-14 "image flashing").
const loadedPics = new Set();
export const picture = (src, cls, { eager = false, alts = [], onBy = null, size = 's' } = {}) => {
  if (!src) return null;
  const queue = [];
  const seen = new Set();
  // (Each address with its outlet and which picture it is: the smaller one and the one as given are one.)
  const add = (u, by, k) => u && !seen.has(u) && (seen.add(u), queue.push([u, by, k]));
  [[src, null], ...(alts || []).filter(a => a?.[0])].forEach(([u, by], k) => (add(sized(u, size), by, k), add(u, by, k)));
  const box = h('span', { class: cls });
  let by = null;
  // (The first of them this visit has shown, if any: that one straight away.)
  const known = queue.findIndex(([u]) => loadedPics.has(u));
  if (known > 0) queue.unshift(...queue.splice(known, 1));
  const was = known >= 0;
  const img = h('img', {
    alt: '',
    loading: eager || was ? 'eager' : 'lazy',
    fetchpriority: eager ? 'high' : null,
    decoding: was ? 'sync' : 'async',
    referrerpolicy: 'no-referrer',
    onload: () => {
      tries.loaded();
      loadedPics.add(img.getAttribute('src'));
      if (!box.classList.contains('nw-pic-wait')) return;
      const show = () => box.classList.remove('nw-pic-wait');
      img.decode ? img.decode().then(show, show) : show();
    },
    onerror: () => tries.failed()
  });
  // (Slow, the next outlet's asked beside it; failed, the next: lib/pics.mjs fallback.)
  const tries = fallback(img, queue, {
    show: q => q[1] !== null && q[1] !== by && onBy?.((by = q[1])),
    gone: () => {
      box.closest('.has-pic')?.classList.remove('has-pic');
      box.remove();
      onBy?.('');
    }
  });
  if (!was && !img.complete) box.classList.add('nw-pic-wait');
  box.append(img);
  if (eager || was) tries.start();
  else nearSoon(img, tries.start);
  return box;
};
// A picture a screen or so below asked for before it scrolls in: Safari waits
// till one is all but on the screen, so a quick scroll on a Mac met grey
// boxes fading in one after another (Jay 11-14).
// (`asked`: then, its clock for being slow starts.)
let near = null;
const askedOf = new WeakMap();
function nearSoon(img, asked) {
  if (typeof IntersectionObserver !== 'function') return asked();
  askedOf.set(img, asked);
  near ||= new IntersectionObserver(
    list => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        near.unobserve(e.target);
        e.target.loading = 'eager';
        askedOf.get(e.target)?.();
      }
    },
    { rootMargin: '1200px 0px 1200px 0px' }
  );
  near.observe(img);
}
// A story's picture with its others to fall back on.
const storyPicture = (story, cls, opts = {}) => {
  const [first, ...alts] = picturesOf(story, { light: (opts.size || 's') === 's' });
  return picture(first?.[0], cls, { ...opts, alts });
};
// A clip's mark on a picture: a play button.
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
export const playMark = () => {
  const i = h('i', { class: 'nw-play', 'aria-hidden': 'true' });
  i.innerHTML = PLAY;
  return i;
};
const withClip = (pic, story) => {
  if (pic && story.clips?.some(c => c[1])) pic.append(playMark());
  return pic;
};
// A tap on a story: on its picture with a play mark, its clip plays at the
// sheet's top (video and news one, Jay 11-10); elsewhere, the story opens.
const tapStory = (story, onOpen, list) => e => {
  const clip = e.target.closest?.('.nw-thumb, .nw-card-pic, .nw-lead-pic') && story.clips?.find(c => c[1])?.[1];
  return clip ? hooks.play(story.id, clip, list) : onOpen(story, list);
};
// The headline, summary and an outlet's words as the outlet wrote them (Jay
// 11-29: translation gone, too unreliable and too thin).
export const shownTitle = story => titleOf(story);
export const shownSum = story => ({ text: story.sum || '', lang: story.region === 'intl' ? 'en' : 'zh-Hant' });
export const said = (tag, attrs, src) => h(tag, attrs, [src]);
export const ownWords = (tag, attrs, src, story) => h(tag, { ...attrs, lang: attrs.lang || (story?.region === 'intl' ? 'en' : 'zh-Hant'), text: src });
export const titleSpan = (story, cls, tag = 'span') => {
  const t = titleOf(story);
  return ownWords(tag, { class: cls, lang: t.lang }, t.text, story);
};
// (The one line's language: a Chinese point's, a world story read in Chinese, 12-28.)
export const lineLang = story => (pointsOf(story).length ? pointsLang(story) : story?.region === 'intl' ? 'en' : 'zh-Hant');

// 快訊: a breaking story's mark before its kicker (a red dot that pulses).
export const liveTag = story => (isLive(story, state.page?.built) ? h('b', { class: 'nw-live-tag', text: W('快訊', 'Breaking') }) : null);
// 新進展: a story read before that has had a big development since (lib/reading.mjs readState).
export const newTag = story => (readMark(story) === 'new' ? h('b', { class: 'nw-new-tag', text: W('新進展', 'Updated') }) : null);
const kickerOf = (story, about, lead = null) => {
  const live = liveTag(story) || newTag(story);
  return live || lead || about ? h('small', { class: 'nw-kicker' }, [live, lead, about]) : null;
};
// How long ago, unless 快訊 or 新進展 already says it's now (the kicker one line at 320).
const whenShown = story => !isLive(story, state.page?.built) && readMark(story) !== 'new';
// A row or card read already (dimmed; Jay 11-13: "record what the user read"); one with news since isn't.
const readCls = story => (readMark(story) === 'read' ? ' nw-read' : '');
// What of theirs a story is about (追蹤 黃仁勳, 持股 台積電), on any list it's in (state.followed, lib/follows.mjs).
const followedWhy = story => state.followed?.get?.(story.id)?.why || null;

// What a story is about and how long it has run: 政治 · 報導 3 天; `when`
// adds how long ago it was last heard of.
export function aboutLine(story, { days = true, when = false, topic: withTopic = true } = {}) {
  const topic = withTopic && story.topics?.[0] ? topicName(story.topics[0], story.region) : '';
  const d = daysOf(story);
  const run = days && d > 1 ? W(`報導 ${d} 天`, `${d} days`) : '';
  return [topic, run, when ? ago(story.at) : ''].filter(Boolean).join(' · ');
}

// The bar: a segment for each side that carries the story, as long as its
// count, the ends weighed by their outlets (barOf; the counts in words for
// a screen reader: 偏綠 1、中間 4、偏藍 3).
export function bar(story, { big = false } = {}) {
  const { parts, rated } = barOf(story);
  const words = parts.map(p => `${sideFull(p.side)} ${p.n}`).join(W('、', ', '));
  const el = h('span', { class: `nw-bar${big ? ' big' : ''}${rated ? '' : ' none'}`, role: 'img', 'aria-label': rated ? words : W('沒有可分邊的媒體', 'No outlet on a side') });
  for (const p of parts) if (p.n) el.append(h('i', { class: `nw-s-${p.side}`, style: { flexGrow: String(Math.round(p.w * 100) / 100) } }));
  return el;
}
// Each side's count in words (綠 1 中 4 藍 3), China's state media apart
// (a reading's own count of them as `state`: it has no headlines).
export function counts(story, { full = false } = {}) {
  const { parts, rated } = barOf(story);
  const state = story.state ?? stateMedia(story);
  return h('span', { class: 'nw-counts' }, [
    ...parts.flatMap((p, i) => [i ? ' ' : '', h('b', { class: `nw-t-${p.side}`, text: full ? sideFull(p.side) : sideText(p.side) }), ` ${p.n}`]),
    full && state ? W(` 官媒 ${state}`, ` State media ${state}`) : '',
    !rated && !state ? W(`${story.n} 家`, `${story.n}`) : ''
  ]);
}
// The outlets carrying it: the first few marks, overlapping.
// (An outlet followed first: Jay 11-13, yours where it covers the story.)
export function marks(story, most = 4) {
  const all = outletsOf(story);
  const ids = [...all.filter(id => isFollowing(`o:${id}`)), ...all.filter(id => !isFollowing(`o:${id}`))].slice(0, most);
  return h('span', { class: 'nw-marks', 'aria-hidden': 'true' }, ids.map(id => outletMark(id, 18)));
}
// A story's coverage in a line: the marks, how many outlets, the bar (only
// for a kind sides take: the spectrum is one feature, Jay 11-10).
export function coverage(story, { bar: withBar = true } = {}) {
  return h('span', { class: 'nw-cover' }, [
    marks(story),
    h('span', { class: 'nw-n', text: W(`${story.n} 家媒體`, `${story.n} outlets`) }),
    withBar && sidesTaken(story) ? bar(story) : null
  ]);
}

// One story in a list: what it's about and when, its headline, its
// coverage; its picture beside it, a play mark on it when it has a clip.
// `onOpen(story, list)`: the list it's in goes along (the sheet swipes through it).
// `why(story)`: what of the person's it's about (持股 台積電, 追蹤 湖人), before the kicker; else what's followed (state.followed).
export function storyRow(story, onOpen, { list = null, why = null, mark = null, note = null } = {}) {
  const pic = withClip(storyPicture(story, 'nw-thumb'), story);
  const mine = why ? why(story) : followedWhy(story);
  // (What of theirs it's about stands for its topic: one line at 320, Jay's 11-12 rule.)
  const kicker = kickerOf(story, aboutLine(story, { days: false, when: whenShown(story), topic: !mine }), mine ? mineTag(mine) : null);
  // (`mark(text)`: the title's found words marked, a search's; `note(story)`: a line under it, why it was found.)
  const title = titleSpan(story, 'nw-row-title');
  const pieces = mark ? mark(title.textContent) : null;
  // (In one inline run: a clamped title's own children each take a line.)
  if (pieces) title.replaceChildren(h('span', {}, pieces));
  return h('button', { type: 'button', class: `nw-row${pic ? ' has-pic' : ''}${readCls(story)}`, 'data-story': story.id, onclick: tapStory(story, onOpen, list) }, [
    h('span', { class: 'nw-row-main' }, [kicker, title, note?.(story) || null, coverage(story)]),
    pic
  ]);
}
export const storyList = (stories, onOpen, opts = {}) => h('div', { class: 'nw-list' }, stories.map(s => storyRow(s, onOpen, { ...opts, list: stories })));

// 今天五則: five lines, numbered, each what it's about (or what of the
// person's: 持股 台積電) over its headline; no pictures, the brief reads at a glance.
// (A follow by its name alone, in the follow's colour: the kicker stays one line at 320.)
// An outlet the reader follows, put first inside a story (its headline, its
// clip) and said so: never lifted unseen (Jay 11-14: "mark it so user know
// they follow it and it's not secretly being push front causing bias reading").
export const followsOutlet = id => isFollowing(`o:${id}`);
export const followedFirst = (list, idOf) => [...list.filter(x => followsOutlet(idOf(x))), ...list.filter(x => !followsOutlet(idOf(x)))];
export const followMark = () => h('small', { class: 'nw-follow-mark', text: W('★ 追蹤', '★ Following') });
export const mineTag = mine => h('b', { class: `nw-mine-tag nw-mine-${mine.kind}`, text: mine.kind === 'hold' ? `${W('持股', 'Held')} ${mine.label}` : mine.label });
export function briefList(items, onOpen) {
  const list = items.map(x => x.story);
  return h(
    'ol',
    { class: 'nw-brief' },
    items.map(({ story, why }, i) =>
      h('li', {}, [
        h('button', { type: 'button', class: `nw-brief-row${readCls(story)}`, 'data-story': story.id, onclick: tapStory(story, onOpen, list) }, [
          h('span', { class: 'nw-brief-n', 'aria-hidden': 'true', text: String(i + 1) }),
          h('span', { class: 'nw-brief-main' }, [h('small', { class: 'nw-kicker' }, [newTag(story), why ? mineTag(why) : null, aboutLine(story, { days: false })]), titleSpan(story, 'nw-brief-title')])
        ])
      ])
    )
  );
}

// A story as a card (the front page's 要聞): its picture over its topic,
// headline and coverage on a wide page; a row with the picture beside it on
// a narrow one (by the grid's own width, news.css).
export function storyCard(story, onOpen, list = null) {
  const mine = followedWhy(story);
  const pic = withClip(storyPicture(story, 'nw-card-pic', { size: globalThis.innerWidth >= 600 ? 'l' : 's' }), story);
  return h('button', { type: 'button', class: `nw-card${pic ? ' has-pic' : ''}${readCls(story)}`, 'data-story': story.id, onclick: tapStory(story, onOpen, list) }, [
    pic,
    h('span', { class: 'nw-card-body' }, [kickerOf(story, aboutLine(story, { days: !mine, when: whenShown(story), topic: !mine }), mine ? mineTag(mine) : null), titleSpan(story, 'nw-card-title'), coverage(story)])
  ]);
}
export const storyCards = (stories, onOpen) => h('div', { class: 'nw-cards q-rows-full' }, stories.map(s => storyCard(s, onOpen, stories)));

// A clip in the 影音 row: the outlet's YouTube picture with a play mark,
// the outlet and its headline. `onPlay({ story, clip })`.
// How long ago a clip came out, as an article's time (Jay 11-15: "add how
// recent videos are like article does"); a build before 11-15 sent none.
export const clipAgo = clip => (clip?.[5] > 0 ? h('small', { class: 'nw-clip-ago', text: `· ${agoBrief(clip[5])}` }) : null);
export function clipCard(entry, onPlay) {
  const { story, clip } = entry;
  const pic = picture(clip[4] || story.img, 'nw-clip-pic', { size: 'l' }) || h('span', { class: 'nw-clip-pic' });
  pic.append(playMark());
  return h('button', { type: 'button', class: 'nw-clip', 'data-story': story.id, onclick: () => onPlay(entry) }, [
    pic,
    h('span', { class: 'nw-clip-src' }, [outletMark(clip[0], 18), h('span', { class: 'q-fit', text: outletName(clip[0]) }), followsOutlet(clip[0]) ? followMark() : null, clipAgo(clip), clip[1] ? null : h('small', { text: W('到網站看', 'On its site') })]),
    clip[3] ? ownWords('span', { class: 'nw-clip-title' }, clip[3], story) : titleSpan(story, 'nw-clip-title')
  ]);
}

// A topic's colour, one a topic everywhere (DESIGN §3): its own, for its mark, and the deep, low twin its lead story stands on as a hero, so
// the sides' bar and counts read on it (each side's light tint over 4.6:1,
// news.css .nw-lead). No topic: the app's violet. Never a side's green, blue
// or red for a topic sides take (Orbit 2 round two, Jay 12-22).
const TOPIC_COLORS = {
  pol: ['#7d5cc7', '#40385b'], cs: ['#c2410c', '#533025'], world: ['#0e7490', '#203f4b'], def: ['#57534e', '#343538'],
  eco: ['#b45309', '#4f3524'], tech: ['#0891b2', '#1e4755'], energy: ['#ca8a04', '#4f4022'], law: ['#9d174d', '#492438'],
  soc: ['#86198f', '#42244b'], life: ['#0d9488', '#1f4849'], health: ['#db2777', '#5a2844'], sci: ['#2563eb', '#263a66'],
  culture: ['#c026d3', '#53285e'], sport: ['#ea580c', '#5f3625']
};
const colorsOf = story => TOPIC_COLORS[story?.topics?.[0]] || TOPIC_COLORS.pol;
export const topicColor = story => colorsOf(story)[0];
export const deepColor = story => colorsOf(story)[1];

// A lead story, a hero in its topic's deep colour: its picture (the outlet's
// own, credited), what it's about, the headline at a title's size, the
// outlet's summary, its coverage.
export function leadCard(story, onOpen, { list = null, eager = true } = {}) {
  // (The credit follows the picture that loads, gone with the last.)
  const creditOf = by => W(`圖：${outletName(by)}`, `Photo: ${outletName(by)}`);
  const firstBy = picturesOf(story)[0]?.[1];
  const credit = firstBy ? h('small', { class: 'nw-credit', text: creditOf(firstBy) }) : null;
  const pic = withClip(storyPicture(story, 'nw-lead-pic', { size: 'l', eager, onBy: by => (by ? credit && (credit.textContent = creditOf(by)) : credit?.remove()) }), story);
  const mine = followedWhy(story);
  const about = aboutLine(story, { days: !mine, when: whenShown(story), topic: !mine });
  return h('button', { type: 'button', class: `nw-lead q-hero-card q-press${pic ? ' has-pic' : ''}${readCls(story)}`, style: kitUI.heroStyle?.(deepColor(story)) || null, 'data-story': story.id, onclick: tapStory(story, onOpen, list) }, [
    pic,
    h('span', { class: 'nw-lead-body' }, [
      kickerOf(story, about, mine ? mineTag(mine) : null),
      titleSpan(story, 'nw-lead-title'),
      lineOf(story) ? ownWords('span', { class: 'nw-lead-sum', lang: lineLang(story) }, lineOf(story), story) : null,
      h('span', { class: 'nw-lead-gap', 'aria-hidden': 'true' }),
      sidesTaken(story) ? h('span', { class: 'nw-lead-bar' }, [bar(story, { big: true }), counts(story, { full: true })]) : null,
      coverage(story, { bar: false }),
      credit
    ])
  ]);
}

// The front page's lead stories, one at a time, swiped sideways (a peek of
// the next one at its edge says there's more), with a dot each and ‹ › to
// step on a computer. Two at a time once the page is wide.
export function carousel(stories, onOpen) {
  const slides = stories.map((s, i) => h('div', { class: 'nw-hero-slide', role: 'group', 'aria-roledescription': W('頭條', 'lead story'), 'aria-label': `${i + 1} / ${stories.length}` }, [leadCard(s, onOpen, { list: stories, eager: i < 2 })]));
  const track = h('div', { class: 'nw-hero-track', 'data-noswipe': '' }, slides);
  const at = () => {
    const w = slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
    return Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / (w || 1))));
  };
  const go = i => {
    const s = slides[Math.max(0, Math.min(slides.length - 1, i))];
    track.scrollTo({ left: s.offsetLeft - slides[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const dots = stories.map((s, i) => h('button', { type: 'button', class: `nw-dotbtn${i ? '' : ' on'}`, 'aria-label': W(`第 ${i + 1} 則`, `Story ${i + 1}`), 'aria-current': i ? null : 'true', onclick: () => go(i) }));
  const step = d => h('button', { type: 'button', class: `nw-step nw-step-${d > 0 ? 'next' : 'prev'}`, 'aria-label': d > 0 ? W('下一則', 'Next') : W('上一則', 'Previous'), text: d > 0 ? '›' : '‹', onclick: () => go(at() + d) });
  const prev = step(-1);
  const next = step(1);
  let frame = 0;
  const mark = () => {
    frame = 0;
    const i = at();
    dots.forEach((d, k) => (d.classList.toggle('on', k === i), k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    prev.disabled = i === 0;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  track.addEventListener('scroll', () => (frame ||= requestAnimationFrame(mark)), { passive: true });
  prev.disabled = true;
  return h('section', { class: 'nw-hero', 'aria-label': W('頭條', 'Top stories') }, [track, stories.length > 1 ? h('div', { class: 'nw-hero-nav' }, [prev, h('span', { class: 'nw-dots' }, dots), next]) : null]);
}

// The page's foot: when the stories were gathered, and from whom.
export function builtLine(page) {
  if (!page?.built) return null;
  const t = new Date(page.built);
  const hm = t.toLocaleTimeString(en ? 'en-GB' : 'zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
  return h('p', { class: 'nw-foot', text: W(`${hm} 整理 · 大標和重點由 Orbit AI 依各家標題寫成；各家標題、摘要和圖片屬於各家媒體，點開到原網站看全文`, `Gathered at ${hm} · Titles and points written by Orbit AI from the outlets' headlines; each outlet's headlines, summaries and pictures are its own, a tap opens its site`) });
}
