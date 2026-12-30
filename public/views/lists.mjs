// The story tabs: 頭條 (a front page: the lead stories swiped sideways, the
// top stories in pictures, the day's clips, the world's, each topic's, your
// reading in a line), 台灣 and 國際 (every story, most important first, by
// topic, a swipe to the next topic, then the older ones kept).
import { h, section, empty, moreToggle } from '#kit/ui.mjs';
import * as kitUI from '#kit/ui.mjs';
import * as kitNews from '#kit/news-outlets.mjs';
import * as kitSport from '../lib/leagues.mjs';
import { state, hooks, W, en, sideFull, regionName, today, topicName, openOut, outletName, wordName, onBoard } from '../shell.mjs';
import { liveOf, oneASaga, worldZh, onTopic, topicsIn, clipsOf, asTopic, TAB_MIN, isLive, steady } from '../lib/stories.mjs';
import { balanceOf, leanOf, followKey, followsOf, sunk } from '../lib/reading.mjs';
import { followFinds, followedOf, lifted, missedOf } from '../lib/follows.mjs';
import { followPill, openFollows, followName } from './follows.mjs';
import { dayBrief, itemOf } from '../lib/brief.mjs';
import { storyList, briefList, storyCards, clipCard, leadCard, carousel, builtLine, bar } from './parts.mjs';
import { openStory } from './story.mjs';
import { withSearch } from './search.mjs';
import { renderVideo, videoStories } from './video.mjs';

// A story opened, with the list it was in (its sheet swipes through it).
const open = (story, list) => openStory(story.id, { list });
const goTab = tab => () => hooks.tab(tab);
// A clip played: a YouTube one in its story's sheet, an outlet's own video
// page on its site (counted for 我的閱讀).
export function play({ story, clip }) {
  if (clip[1]) return openStory(story.id, { clip: clip[1] });
  hooks.read(clip[0]);
  openOut(clip[2]);
}
// The topics in their table's order (政治 first), those with stories.
const topicOrder = () => (kitNews.TOPICS || []).filter(t => t.on !== false).map(t => t.id);
const go = (region, topic) => () => {
  state.topic[region] = topic;
  state.shown[region] = 20;
  hooks.tab(region);
};

// Nothing read yet, or the read failed with nothing kept.
function notYet(box) {
  if (state.page) return false;
  box.replaceChildren(
    state.failed
      ? empty({
          cls: 'nw-unavailable', icon: 'list',
          title: W('讀不到新聞', 'Couldn’t get the news'),
          // (Online, it's the news' source not answering: never "once you're online", and it's read again on its own, app.mjs.)
          body: navigator.onLine === false ? W('連上網路後再試一次。', 'Try again once you’re online.') : W('暫時讀不到，稍後會自動再試。', 'Not answering right now; trying again shortly.'),
          action: { label: W('再試一次', 'Try again'), onTap: () => hooks.reload() }
        })
      : kitUI.waiting(h('div', { class: 'nw-wait' }, [h('div', { class: 'nw-lead' }, [h('span', { class: 'nw-lead-pic' }), h('span', { class: 'nw-lead-body' }, [h('span', { class: 'nw-lead-title', text: W('今天的頭條新聞標題，兩行左右的長度', 'Today’s top headline, about two lines long') })])]), storyList([], open)]))
  );
  return true;
}

// The way on to a whole tab, at a section's foot.
const more = (words, to) => {
  const onTap = typeof to === 'function' ? to : goTab(to);
  return kitUI.goBar(words, onTap) || h('button', { type: 'button', class: 'q-more', onclick: onTap, text: words });
};

// The lead stories: Taiwan's top three and the world's top two, Taiwan's first.
// (快訊 first, two at most, a Taiwan story before its world one: what's
// breaking now leads, then the day's usual five; each saga once.)
// (A world story's Chinese words: lib/stories.mjs worldZh.)
const zhOf = s => worldZh(s, () => null);
const leadsOf = (tw, intl, live = []) => {
  const first = oneASaga([...live].sort((a, b) => (a.region === 'tw' ? 0 : 1) - (b.region === 'tw' ? 0 : 1)), [], zhOf).slice(0, 2);
  // (The usual five: Taiwan's two, the world's, Taiwan's, the world's; then on in turn should a saga be skipped.)
  const rest = [tw[0], tw[1], intl[0], tw[2], intl[1]];
  for (let i = 3, j = 2; i < tw.length || j < intl.length; i++, j++) rest.push(tw[i], intl[j]);
  return [...first, ...oneASaga(rest, first, zhOf)].slice(0, 5);
};
// The line under a tab's title (DESIGN §1: facts only). 頭條: Taiwan's today
// as every header tells it (the kit's, 週三 12/23) and how many stories;
// 台灣 and 國際: how many, and when they were gathered.
export function topLine() {
  const n = (state.page?.tw?.length || 0) + (state.page?.intl?.length || 0);
  return [kitUI.dayLine?.(), n ? W(`${n} 則`, `${n} stories`) : ''].filter(Boolean).join(' · ');
}
export function regionLine(region) {
  const n = state.page?.[region]?.length || 0;
  const at = state.page?.built ? new Date(state.page.built).toLocaleTimeString(en ? 'en-GB' : 'zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
  return [n ? W(`${n} 則`, `${n} stories`) : '', at ? W(`${at} 整理`, `gathered ${at}`) : ''].filter(Boolean).join(' · ');
}

// What's followed on the page (lib/follows.mjs followedOf), kept in state
// for every list's tag.
export function followedNow() {
  const outlets = followsOf(state.log).filter(f => f.kind === 'o').map(f => f.id);
  state.followed = followedOf(state.page, {
    finds: followFinds(state.log, state.page, { outletName, topicName, wordName }),
    outlets,
    log: state.log,
    live: s => isLive(s, state.page.built)
  });
  return state.followed;
}

// 頭條's 運動: Taiwan's sports stories and the world's sports outlets' in
// turn (Jay 11-13: "our sport news is … all about Taiwanese outlet": ESPN,
// The Athletic, Sky Sports and the rest beside 中職), each list's own order.
function bothSides(tw, intl, ok) {
  const a = tw.filter(ok);
  const b = intl.filter(ok);
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) out.push(...[a[i], b[i]].filter(Boolean));
  return out;
}
export function renderTop(box) {
  if (notYet(box)) return;
  // What's followed rises through the whole front (Jay 11-13: "more
  // integrated rather than just an independent section"): each list in its
  // order with followed stories lifted (lib/follows.mjs lifted), tagged
  // with what of theirs it's about; the outlets followed lead each story's
  // marks. What's followed, in a line under the date.
  const followed = followedNow();
  const theirs = [...followed].filter(([, f]) => f.why).map(([id, f]) => ({ story: byId(id), why: f.why })).filter(x => x.story);
  // (What's been seen goes further down, what's been read furthest: lib/reading.mjs sunk.)
  const unseen = list => sunk(list, state.log, { live: s => isLive(s, state.page.built) });
  const tw = steady(state.held, 'tw', lifted(unseen(state.page.tw), followed));
  const intl = steady(state.held, 'intl', lifted(unseen(state.page.intl), followed));
  const leads = leadsOf(tw, intl, liveOf(state.page));
  const seen = new Set(leads.map(s => s.id));
  const top = oneASaga(tw.filter(s => !seen.has(s.id)), leads, zhOf).slice(0, 6);
  for (const s of top) seen.add(s.id);
  // 今天五則 (past the top: five more, picked for this person, kept all day
  // from 7:00; lib/brief.mjs), each story once on the page.
  const brief = briefNow(theirs, seen);
  for (const x of brief) seen.add(x.story.id);
  const board = onBoard();
  const clips = clipsOf([...tw.slice(0, 40), ...intl.slice(0, 20)], 12);
  const world = oneASaga(intl.filter(s => !seen.has(s.id)), [...leads, ...top], zhOf).slice(0, 5);
  // Each topic's most important not shown above, three at a time (國際's
  // own section above stands for the world: one 國際 on the page).
  const topicLists = topicOrder()
    .filter(t => !(t === 'world' && world.length))
    .map(t => [t, t === 'sport' ? bothSides(tw, intl, s => s.topics?.[0] === t && !seen.has(s.id)) : tw.filter(s => s.topics?.[0] === t && !seen.has(s.id))])
    .filter(([, list]) => list.length >= 2);
  const topics = topicLists.map(([t, list]) =>
      section(topicName(t, 'tw'), [withMore(storyList(list.slice(0, board ? 6 : 3), s => open(s, list)), 3), more(W(`更多${topicName(t, 'tw')}新聞`, `More ${topicName(t, 'tw').toLowerCase()}`), go('tw', t))], { cls: 'nw-topic-sec' })
    );
  const mine = balanceOf(state.log, 'tw', today());
  for (const [, list] of topicLists) for (const s of list.slice(0, 3)) seen.add(s.id);
  // 你可能錯過: what the side they mostly read leaves out (lib/follows.mjs missedOf).
  const missed = missedOf(state.page, state.log, today(), { skip: seen });
  // (Wide: the first lead two columns across, the others in a list beside it, none out of sight.)
  const front = board && leads.length > 1 ? h('div', { class: 'q-board nw-board' }) : null;
  const hero = h('div', { class: 'nw-front' }, [
    followLine(),
    front || (leads.length ? carousel(leads, open) : null),
    top.length ? section(W('要聞', 'Top stories'), [storyCards(top, open)], { cls: 'nw-top-sec' }) : null,
    clips.length ? section(W('影音', 'Video'), [kitUI.rail(clips.map(c => clipCard(c, play))), more(W('看影音新聞', 'Watch the news'), go('tw', 'video'))], { cls: 'nw-clips-sec' }) : null
  ]);
  const parts = [
    brief.length
      ? section(W('今天五則', 'Today’s five'), [briefList(brief, (s, list) => openStory(s.id, { list, via: 'brief' })), h('p', { class: 'nw-foot', text: W('頭條之外再五則，你常點開的主題排前面，每天早上 7 點換。', 'Five past the headlines, the topics you open first; new each morning at 7.') })], { cls: 'nw-brief-sec', ai: true })
      : null,
    world.length ? section(regionName('intl'), [withMore(storyList(board ? [...world, ...oneASaga(intl.filter(s => !seen.has(s.id) && !world.includes(s)), [...leads, ...top, ...world], zhOf).slice(0, 3)] : world, s => open(s, intl)), world.length), more(W(`國際全部 ${intl.length} 則`, `All ${intl.length} world stories`), 'intl')]) : null,
    ...topics,
    section(W('我的閱讀', 'Your reading'), [readingLine(mine), missed ? missedPart(missed) : null, more(W('看各家媒體的位置', 'Where each outlet stands'), 'outlets')])
  ];
  // (Under 搜尋's field, kept in place: views/search.mjs.)
  const rest = h('div', { class: board ? 'q-board nw-board' : 'q-flow nw-flow' }, board ? [] : parts.filter(Boolean));
  withSearch(box, [hero, rest, builtLine(state.page)]);
  if (!board) return kitUI.flowColumns(box);
  if (front) {
    // (The first with a picture leads, as in 台灣 and 國際.)
    const big = leads.slice(0, 3).find(s => s.img) || leads[0];
    const lead = h('div', { class: 'nw-region-lead q-fill' }, [leadCard(big, open, { list: leads })]);
    const others = storyList(leads.filter(s => s !== big), s => open(s, leads));
    kitUI.board({ phone: [lead, others], cols3: [{ span: 2, parts: [lead] }, [others]], cols2: [[lead], [others]] }, front);
  }
  const [five, abroad, ...others] = parts;
  const mineSec = others.pop();
  const every = (n, i) => others.filter((_, k) => k % n === i);
  kitUI.board({ phone: parts.filter(Boolean), cols3: [[five, ...every(3, 0), mineSec], [abroad, ...every(3, 1)], every(3, 2)], cols2: [[five, ...every(2, 0), mineSec], [abroad, ...every(2, 1)]] }, rest);
}
// Rows past `n` in a list: shown only where the board has a column to even out.
function withMore(list, n) {
  [...list.children].slice(n).forEach(r => r.classList.add('q-extra'));
  return list;
}

// 今天五則, the day's: the five kept since the first look after 7:00 (on
// this phone), each noted as shown so what's passed over teaches the picks.
const BRIEF_KEY = 'orbit-news.brief.v1';
function briefNow(mine, skip) {
  let kept = null;
  try {
    kept = JSON.parse(localStorage.getItem(BRIEF_KEY) || 'null');
  } catch {}
  const fb = state.fb;
  const b = dayBrief(state.page, kept, Date.now(), { skip, mine, lift: fb?.lifter ? fb.lifter('news') : undefined });
  if (!b) return [];
  if (kept?.day !== b.day || String(kept.ids) !== String(b.ids)) {
    try {
      localStorage.setItem(BRIEF_KEY, JSON.stringify({ day: b.day, ids: b.ids }));
    } catch {}
  }
  fb?.shown?.('news', b.list.map(x => itemOf(x.story)));
  return b.list;
}

// What's followed, in a line under the date: a tap
// opens 我的追蹤. Nothing followed, nothing shown: each topic, outlet and
// search has its own follow button.
const byId = id => state.page.tw.find(s => s.id === id) || state.page.intl.find(s => s.id === id);
function followLine() {
  const names = followsOf(state.log).map(followName);
  if (!names.length) return null;
  return h('button', { type: 'button', class: 'nw-follow-line', onclick: openFollows }, [
    h('span', { class: 'nw-follow-line-k', text: W('追蹤', 'Following') }),
    h('span', { class: 'nw-follow-line-v', text: names.join(W('、', ', ')) }),
    h('span', { class: 'nw-follow-line-go', 'aria-hidden': 'true', text: '›' })
  ]);
}

// 你可能錯過: two stories the side they mostly read leaves out or barely carries.
function missedPart(m) {
  return h('div', { class: 'nw-missed' }, [h('h3', { class: 'nw-story-h', text: W('你可能錯過', 'You may have missed') }), storyList(m.stories, s => open(s, m.stories))]);
}

// 我的閱讀 in a line: your bar and what it says, or how it starts.
export function readingLine(b) {
  const { lean } = leanOf(b);
  const words =
    lean === null
      ? b.total
        ? W(`近 30 天點開 ${b.total} 則台灣新聞，再多一些就看得出偏向。`, `${b.total} Taiwan stories opened in 30 days; a few more and the lean shows.`)
        : W('點開新聞的標題，這裡就算出你讀的多半是哪一邊的媒體。', 'Open any headline and this shows which side’s outlets you mostly read.')
      : lean
        ? W(`近 30 天點開的台灣新聞，多半是${sideFull(lean)}的媒體。`, `Most Taiwan news you opened in 30 days: ${sideFull(lean).toLowerCase()} outlets.`)
        : W('近 30 天點開的台灣新聞，各邊都有。', 'The Taiwan news you opened in 30 days comes from every side.');
  return h('div', { class: 'nw-mine' }, [b.total ? bar({ region: 'tw', sides: b.sides, n: b.total }, { big: true }) : null, h('p', { text: words })]);
}

// 台灣 or 國際: every story, most important first, 20 at a time; a topic's
// text tabs (全部, 政治, 兩岸…, 影音), a swipe across the list to the next
// one; the topic's lead story in its picture, then the rest; past the list,
// the older stories kept.
export function renderRegion(box, region) {
  if (notYet(box)) return;
  const tabs = tabsOf(region);
  const topic = tabs.includes(state.topic[region]) ? state.topic[region] : 'all';
  const chips = chipRow(region, tabs, topic);
  swipeTabs(box, region, () => tabsOf(region), () => (state.shown[region] = 20));
  showTab(chips);
  // (影音: the stories told by their clips, views/video.mjs; drawn each time, a clip may be playing.)
  if (topic === 'video') {
    return renderVideo(box, region, storiesOf(region), { chips, foot: builtLine(state.page) });
  }
  // (Each topic's list kept as drawn: going back to one shows the very same
  // rows and pictures, nothing drawn again, nothing fading in again (Jay 11-14:
  // "switching between type of news is laggy", pictures flashing). Drawn anew
  // only when the stories, the reading or what's shown changed.)
  const body = bodyOf(region, topic);
  // (The row of topics left in place, where it was scrolled: only the list under it changes.)
  if (chips.parentNode === box) {
    for (const n of [...box.children]) if (n !== chips && n !== body) n.remove();
    if (chips.nextSibling !== body) chips.after(body);
  } else box.replaceChildren(chips, body);
  const dir = slideNext;
  slideNext = 0;
  if (dir) kitUI.glideIn?.(body, dir);
  // (Then the topics either side drawn ahead, while the phone is idle: a tap or a swipe to them is instant.)
  drawAhead(box, region, tabs, topic);
}
// A topic's list as last drawn, by region and topic, with what it was drawn from.
const bodies = new Map();
const MAX_KEPT = 12;
// (再看 and a league opened change a kept list in place: not here.)
const sigOf = () => [hooks.stamp?.() ?? 0, en, state.past ? 1 : 0, state.pastFailed ? 1 : 0].join('|');
// (The region's stories, most important first, what's followed risen and tagged, as on 頭條: once a drawing.)
let storiesKept = { sig: '', region: '', list: [] };
function storiesOf(region) {
  const sig = sigOf(region);
  if (storiesKept.sig !== sig || storiesKept.region !== region) storiesKept = { sig, region, list: steady(state.held, region, lifted(sunk(state.page[region], state.log, { live: s => isLive(s, state.page.built) }), followedNow())) };
  return storiesKept.list;
}
function bodyOf(region, topic) {
  const key = `${region}:${topic}`;
  const sig = sigOf(region);
  const kept = bodies.get(key);
  if (kept?.sig === sig) {
    bodies.delete(key);
    bodies.set(key, kept);
    return kept.node;
  }
  const node = regionBody(region, topic, storiesOf(region));
  bodies.delete(key);
  bodies.set(key, { sig, node });
  while (bodies.size > MAX_KEPT) bodies.delete(bodies.keys().next().value);
  return node;
}
// The lists kept but not on the page (app.mjs dims the stories just read in them too).
export const keptLists = () => [...bodies.values()].map(b => b.node).filter(n => !n.isConnected);
let ahead = 0;
function drawAhead(box, region, tabs, topic) {
  const idle = globalThis.requestIdleCallback || (fn => setTimeout(fn, 120));
  const cancel = globalThis.cancelIdleCallback || clearTimeout;
  if (ahead) cancel(ahead);
  const i = tabs.indexOf(topic);
  const next = [tabs[i + 1], tabs[i - 1]].filter(t => t && t !== 'video');
  const step = () => {
    ahead = 0;
    const t = next.shift();
    if (!t || box.hidden || state.tab !== region || state.topic[region] !== topic) return;
    bodyOf(region, t);
    if (next.length) ahead = idle(step, { timeout: 1500 });
  };
  ahead = idle(step, { timeout: 1500 });
}
// A topic tapped: its list comes in from the side of its tab (the kit's
// glideIn, as a swipe's does with daySwipe).
let slideNext = 0;
// A topic's list: its lead story in its picture, then the rest, more on a
// tap, then the older ones kept (運動 by league).
function regionBody(region, topic, stories) {
  const name = t => (t === 'all' ? W('全部', 'All') : topicName(t, region));
  const all = onTopic(stories, topic).map(s => asTopic(s, topic));
  // (運動 by league, as Orbit Sports has them, Jay 11-14: "sport news should
  // sort by league which matches the sports app more".)
  // (Led like every topic by its biggest story in its picture, Jay 12-18: "Sport News is
  // … the weakest of all", it opened on whichever league came first in Sports' order.)
  if (topic === 'sport' && kitSport.leagueOf && all.length) {
    const follow = h('div', { class: 'nw-topic-follow' }, [followPill(followKey('t', topic), { label: W(`追蹤${name(topic)}`, `Follow ${name(topic)}`) })]);
    const lead = all.slice(0, 3).find(s => s.img) || all[0];
    return h('div', { class: 'nw-region' }, [
      follow,
      lead ? h('div', { class: 'nw-region-lead' }, [leadCard(lead, open, { list: all })]) : null,
      ...byLeague(all.filter(s => s !== lead)),
      pastPart(region, topic),
      builtLine(state.page)
    ]);
  }
  const shown = all.slice(0, state.shown[region]);
  const left = all.length - shown.length;
  // (Its first story with a picture leads, else its first, a hero either way; the rest in their order.)
  const lead = shown.slice(0, 3).find(s => s.img) || shown[0] || null;
  const after = shown.filter(s => s !== lead);
  // (Wide: the four after the lead in a list beside it.)
  const near = lead && onBoard() && after.length >= 6 ? after.slice(0, 4) : [];
  const rest = after.slice(near.length);
  // (A topic's tab: follow it, its stories then rise through 頭條.)
  const follow = topic !== 'all' && topic !== 'video' ? h('div', { class: 'nw-topic-follow' }, [followPill(followKey('t', topic), { label: W(`追蹤${name(topic)}`, `Follow ${name(topic)}`) })]) : null;
  const list = all.length ? storyListIn(rest, all) : empty({ icon: 'list', title: W('還沒有新聞', 'No stories yet'), body: W('兩家以上在報的新聞會出現在這裡。', 'Stories two outlets or more carry show here.') });
  // 再看 20 則: the next twenty put under the ones there, the page not drawn
  // again (Jay 11-14: it "jump[ed] the UI": every row and picture made anew).
  // (Counted by this list itself: it's kept, and comes back as it was left.)
  let upto = shown.length;
  const pager = left > 0 ? moreToggle({ more: moreWords(left), less: null, onToggle: () => {
    const from = upto;
    upto += 20;
    state.shown[region] = upto;
    pageOn(list, pager, storyListIn(all.slice(from, upto).filter(s => s !== lead), all), all.length - upto, () => pastPart(region, topic));
  } }) : null;
  return h('div', { class: 'nw-region' }, [
    follow,
    lead ? besideLead(h('div', { class: 'nw-region-lead' }, [leadCard(lead, open, { list: all })]), near.length ? storyListIn(near, all) : null) : null,
    list,
    pager,
    left > 0 ? null : pastPart(region, topic),
    builtLine(state.page)
  ]);
}
// A region's lead with the next stories in a list beside it.
const besideLead = (lead, list) => (list ? h('div', { class: 'nw-region-top' }, [lead, list]) : lead);
// A region's row of topic tabs, kept: a tap moves its mark, the row stays
// where it was scrolled (drawn anew only when the topics themselves change).
const chipRows = {};
function chipRow(region, tabs, topic) {
  const name = t => (t === 'all' ? W('全部', 'All') : topicName(t, region));
  const key = `${en}|${tabs.join()}`;
  let row = chipRows[region];
  if (row?.key !== key) {
    const pick = t => () => {
      const now = tabs.includes(state.topic[region]) ? state.topic[region] : 'all';
      if (t === now) return;
      slideNext = Math.sign(tabs.indexOf(t) - tabs.indexOf(now));
      kitUI.usageCount?.('topic-tab', t);
      state.topic[region] = t;
      state.shown[region] = 20;
      hooks.render();
    };
    row = chipRows[region] = { key, el: textTabs(tabs, topic, name, pick) };
  }
  for (const b of row.el.children) {
    const on = b.dataset.tab === topic;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  }
  return row.el;
}
// 運動's leagues, each a section, the league of the biggest news first (12-18: in Sports'
// order a league's one small story stood over the day's biggest; Sports' order breaks a
// tie), its stories by importance, four shown, the rest a tap away.
const LEAGUE_SHOWN = 4;
function byLeague(stories) {
  const groups = new Map();
  for (const s of stories) {
    const k = kitSport.leagueOf(s);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s);
  }
  const order = kitSport.LEAGUE_ORDER || [];
  const sportsOrder = k => order.indexOf(k) + 1 || 99;
  const first = k => stories.indexOf(groups.get(k)[0]);
  // ('other' last: a league is what a reader looks for.)
  const keys = [...groups.keys()].sort((a, b) => (a === 'other') - (b === 'other') || first(a) - first(b) || sportsOrder(a) - sportsOrder(b));
  state.leaguesOpen ||= new Set();
  return keys.map(k => {
    const list = groups.get(k);
    const wide = state.leaguesOpen.has(k);
    const shown = wide ? list : list.slice(0, LEAGUE_SHOWN);
    const rest = list.length - LEAGUE_SHOWN;
    // (Opened and closed in place, the page not drawn again.)
    const rows = storyList(shown, s => open(s, list));
    const toggle = rest > 0 ? moreToggle({ more: W(`再看 ${rest} 則`, `${rest} more`), less: W('收起', 'Less'), open: wide, onToggle: on => {
      state.leaguesOpen[on ? 'add' : 'delete'](k);
      if (on) {
        const more = storyList(list.slice(LEAGUE_SHOWN), s => open(s, list));
        rows.append(...more.children);
      }
      else while (rows.children.length > LEAGUE_SHOWN) rows.lastElementChild.remove();
    } }) : null;
    return section(kitSport.leagueName(k, en ? 'en' : 'zh'), [rows, toggle], { cls: 'nw-league-sec' });
  });
}
// Rows that open with the whole topic's list (not only those shown).
const storyListIn = (shown, all) => storyList(shown, story => open(story, all));
// A region's tabs: 全部, its topics in the table's order (those with
// TAB_MIN stories at least: a tab of one story isn't a tab, Jay 11-10),
// 影音 when it has clips.
function tabsOf(region) {
  const stories = state.page?.[region] || [];
  const have = new Set(topicsIn(stories).filter(([, n]) => n >= TAB_MIN).map(([t]) => t));
  return ['all', ...topicOrder().filter(t => have.has(t) && topicName(t, region)), ...(videoStories(stories).length ? ['video'] : [])];
}
// A row of text tabs, the chosen one marked (it stays as the list slides).
const textTabs = (tabs, on, name, pick) =>
  h('div', { class: 'q-chips q-texttabs nw-topics q-day-still q-slim-rest', role: 'tablist' }, tabs.map(t => h('button', { type: 'button', class: `q-chip${on === t ? ' on' : ''}`, role: 'tab', 'aria-selected': String(on === t), 'data-tab': t, onclick: pick(t), text: name(t) })));
// The chosen tab in view, as a swipe moves it past the row's edge.
function showTab(chips) {
  if (!chips) return;
  requestAnimationFrame(() => {
    const on = chips.querySelector('.on');
    if (on && chips.scrollWidth > chips.clientWidth) chips.scrollTo({ left: Math.max(0, chips.scrollLeft + on.getBoundingClientRect().left - chips.getBoundingClientRect().left - (chips.clientWidth - on.offsetWidth) / 2), behavior: 'smooth' });
  });
}
// A swipe across 台灣 or 國際 goes to the tab beside (the kit's
// daySwipe: the list follows the finger and slides in; the title and tabs
// stay). `key`: the tab's place in state.topic.
function swipeTabs(box, key, tabsNow, reset) {
  if (box.dataset.swipe) return;
  box.dataset.swipe = '1';
  kitUI.daySwipe(box, dir => {
    const tabs = tabsNow();
    const i = tabs.indexOf(tabs.includes(state.topic[key]) ? state.topic[key] : 'all') + dir;
    if (i < 0 || i >= tabs.length) return false;
    state.topic[key] = tabs[i];
    reset?.();
    hooks.render();
    return true;
  });
}

// The older stories kept (news/past.json): asked for at a list's end, then
// a topic's, most important first.
function pastPart(region, topic) {
  if (!state.past)
    return h('button', { type: 'button', class: 'nw-past-ask', onclick: e => ((e.currentTarget.disabled = true), hooks.past().then(() => hooks.render())) }, [
      h('b', { text: state.pastFailed ? W('讀不到更早的新聞，再試一次', 'Couldn’t get older stories; try again') : W('更早的重要新聞', 'Older important stories') }),
      h('small', { text: W('過去一個月仍值得一看的報導', 'Stories from the past month still worth a look') })
    ]);
  const list = onTopic(state.past[region] || [], topic).map(s => asTopic(s, topic));
  if (!list.length) return null;
  const shown = list.slice(0, 20);
  const left = list.length - shown.length;
  const rows = storyList(shown, open);
  let upto = shown.length;
  const pager = left > 0 ? moreToggle({ more: moreWords(left), less: null, onToggle: () => {
    const from = upto;
    upto += 20;
    state.shownPast = { ...state.shownPast, [region]: upto };
    pageOn(rows, pager, storyList(list.slice(from, from + 20), open), list.length - from - 20);
  } }) : null;
  return section(W('更早', 'Earlier'), [rows, pager]);
}
const moreWords = left => W(`再看 ${Math.min(20, left)} 則`, `${Math.min(20, left)} more`);
// The next rows moved under a list's own, its 再看 then saying how many are
// left, or gone (and what comes after a list's end, `after`, put in its place).
function pageOn(list, pager, more, left, after) {
  list.append(...more.children);
  if (left > 0) return pager.set(false, moreWords(left), null);
  const next = after?.();
  next ? pager.replaceWith(next) : pager.remove();
}

