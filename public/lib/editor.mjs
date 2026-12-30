// Orbit News' editor as someone reads (Orbit-Core builders/news-edit.js editOnOpen, the
// proxy's POST /news-edit; Jay 12-28: "一個月125有點貴 … 我其實不常上去"). Made over on 12-31
// (Jay: "sometimes it doesn't do the news I am looking at first, and it's drawing too much
// unrelated ones"): there is no list of stories waiting any more. Each time there's room to
// ask, what's in front of the reader right then is looked up: the story open in its sheet,
// always at once; else the headlines really on the screen (nothing over them, not read yet),
// once the page has been still a moment, the one under the pointer and then the top first. One
// scrolled past, in another tab or under a sheet is never asked for. One story an ask, so
// each is back as soon as it's written. Meanwhile it says so (Jay: "the skeleton of knowing
// whether it's drawing is bad"): on a row, a light running over the headline and 「AI 整理中」
// beside its topic; in the sheet, views/story.mjs. The editor's own fades in over it in
// place, nothing redrawn. What came is kept for the page's next builds until the desk has it.
import { workerJson } from '#kit/orbit.mjs';
import { h, icons } from '#kit/ui.mjs';
import { state, W } from '../shell.mjs';
import { titleOf, zhReader, lineOf, pointsOf, pointsLang } from './lines.mjs';

// The list's stories written at once (an open story has its own place beside them): what has
// been sent is paid for even if the reader scrolls on, so never many.
export const AT_ONCE = 2;
// The page still this long, its headlines are being read, not scrolled past.
export const STILL_MS = 450;
// One that failed is asked again this much later, if it's still being looked at; twice in all.
const AGAIN_MS = 45_000;
const TRIES = 2;
// The proxy writes nothing for now (not signed in, paused, the day's ceiling): asked again after this.
const OFF_MS = 10 * 60_000;
// (An answer quicker than this, one kept already, comes in with nothing said first.)
const SAY_MS = 250;
const TITLES = '.nw-row-title, .nw-card-title, .nw-lead-title, .nw-brief-title, .nw-v-title';
// The one line under a title (the lead's, 影音's): the editor's first point, swapped with the title
// (Jay 12-28: a world story's title came in Chinese, its line stayed English).
const LINES = '.nw-lead-sum, .nw-v-line';

const got = new Map(); // id → { t, p } | { x: 1 }: written since the page was built
const writing = new Map(); // id → said yet
const tries = new Map(); // id → { n, at }: asked and nothing came
let offUntil = 0;
let onNote = () => {};
let onState = () => {};

// (The page's nodes; none where there's no page, a test's.)
const doc = () => globalThis.document;
const esc = id => (globalThis.CSS?.escape ? CSS.escape(id) : String(id).replace(/["\\]/g, '\\$&'));
const nodes = sel => [...(doc()?.querySelectorAll?.(sel) || [])];

// The headlines on the screen now, not read yet, in the order to write them. A headline counts
// when its middle is on the screen with nothing over it: a sheet, the tab bar, a slide off to
// the side and a tab not shown all fail that by themselves. (搜尋's found rows are as the
// search found them: their words marked, never swapped.)
function onScreen() {
  const [w, tall] = [globalThis.innerWidth || 0, globalThis.innerHeight || 0];
  const out = [];
  for (const el of nodes(`[data-story]:not(.is-read) :is(${TITLES})`)) {
    const r = el.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    if (!r.width || x < 0 || y < 0 || x > w || y > tall) continue;
    const row = el.closest('[data-story]');
    if (row.closest('dialog, .nw-results') || !row.contains(doc().elementFromPoint(x, y))) continue;
    out.push({ id: row.dataset.story, over: row.matches(':hover, :focus-visible'), y: r.top, x: r.left });
  }
  return out.sort((a, b) => b.over - a.over || a.y - b.y || a.x - b.x).map(o => o.id);
}
// The story open in its sheet, the top one if several.
const openNow = () => nodes('dialog.q-sheet[open] .nw-story[data-sheet-story]').pop()?.dataset.sheetStory || null;

// (The ask itself: the proxy's, signed with the app's session; what's looked at. A test's stand-ins.)
export const io = {
  send: id => workerJson('/news-edit', 'v=1', { body: JSON.stringify({ ids: [id] }), timeout: 30_000 }),
  seen: onScreen,
  open: openNow
};

// (A note as the story carries it: a world story's Chinese beside its English, 12-28.)
const noteOf = e => ({ t: e.t, p: e.p, ...(e.tz ? { tz: e.tz, pz: e.pz } : {}) });
const storiesOf = page => [...(page?.tw || []), ...(page?.intl || [])];
const storyOf = id => storiesOf(state.page).find(s => s.id === id);
// (A world story read in Chinese whose note has no Chinese yet, one from before 12-28, asked for too.)
const wantsZh = s => s.region === 'intl' && zhReader() && Boolean(s.ai) && !s.ai.tz;
const needs = s => Boolean(s) && (!s.ai || wantsZh(s)) && !got.has(s.id);
const due = id => {
  const t = tries.get(id);
  return !writing.has(id) && needs(storyOf(id)) && (!t || (t.n < TRIES && Date.now() - t.at >= AGAIN_MS));
};
// (A test's page, the kit's 測試工具 or the showcase's demo: nothing asked of the Worker.)
const quiet = () => Boolean(globalThis.ORBIT_TEST?.flags && Object.values(globalThis.ORBIT_TEST.flags).some(Boolean)) || Boolean(globalThis.__DEMO);
const away = () => doc()?.visibilityState === 'hidden';

// The page as read, with the notes this phone has had since (a new build without them yet);
// one the editor called junk left off, as the desk's next build will.
export function withNotes(page) {
  if (!page || !got.size) return page;
  const put = list => (list || []).filter(s => !(got.get(s.id)?.x && !s.ai)).map(s => ((!s.ai || (!s.ai.tz && got.get(s.id)?.tz)) && got.get(s.id)?.t ? { ...s, ai: noteOf(got.get(s.id)) } : s));
  return { ...page, tw: put(page.tw), intl: put(page.intl) };
}

// `fn(story)`: a note has come for a story; `said(id, state)`: it's being written, failed, or neither (the open sheet's to show).
export const onEdited = (fn, said = () => {}) => ((onNote = fn), (onState = said));
// 'writing', 'failed' (nothing came, and it could be tried again) or '' (nothing to say).
export const stateOf = id => (writing.get(id) ? 'writing' : !writing.has(id) && tries.has(id) && Number.isFinite(tries.get(id).n) && needs(storyOf(id)) ? 'failed' : '');

// ---- What to write next ----
let still = 0;
// (The page moved, or was drawn: looked at again once it has been still a moment.)
function settle(ms = STILL_MS) {
  clearTimeout(still);
  still = setTimeout(() => ((still = 0), next()), ms);
}
// What's in front of the reader now, asked for as far as there's room: looked up anew each time.
export function next() {
  if (quiet() || away() || Date.now() < offUntil) return;
  const open = io.open();
  if (open && due(open)) send(open);
  if (still || writing.size >= AT_ONCE) return;
  for (const id of io.seen()) {
    if (writing.size >= AT_ONCE) return;
    if (due(id)) send(id);
  }
}
// 再試 on a story that failed.
export function again(id) {
  tries.delete(id);
  offUntil = 0;
  next();
}

function send(id) {
  writing.set(id, false);
  const say = setTimeout(() => writing.has(id) && (writing.set(id, true), show(id)), SAY_MS);
  const failed = n => tries.set(id, { n: n ?? (tries.get(id)?.n || 0) + 1, at: Date.now() });
  Promise.resolve(io.send(id))
    .catch(() => null)
    .then(res => {
      const e = res?.edits?.[id];
      if (e && (e.x || e.t)) tries.delete(id), land(id, e);
      // (Off the front since: nothing to write, never asked again.)
      else if (res?.missing?.includes(id)) failed(Infinity);
      // (Nothing is written for now, no fault of this story's.)
      else if (res && (!res.edits || res.off || res.capped)) offUntil = Date.now() + OFF_MS;
      else failed();
    })
    .finally(() => {
      clearTimeout(say);
      writing.delete(id);
      show(id);
      next();
    });
}

// A note come: on the story, and over its headline wherever it's drawn, faded in.
function land(id, e) {
  got.set(id, e);
  const s = storyOf(id);
  if (!s || e.x || (s.ai && !(wantsZh(s) && e.tz))) return;
  const old = titleOf(s).text;
  const oldLine = lineOf(s);
  s.ai = noteOf(e);
  const shown = titleOf(s);
  const line = { text: lineOf(s), lang: pointsOf(s).length ? pointsLang(s) : s.region === 'intl' ? 'en' : 'zh-Hant' };
  const swap = (el, to) => {
    el.textContent = to.text;
    el.setAttribute('lang', to.lang);
    el.classList.remove('nw-fade-in');
    void el.offsetWidth;
    el.classList.add('nw-fade-in');
  };
  // (Only a headline still the outlets' own, or the line it was: a clip's own title stays.)
  for (const el of nodes(`[data-story="${esc(id)}"] :is(${TITLES})`)) if (el.textContent === old && old !== shown.text) swap(el, shown);
  if (line.text) for (const el of nodes(`[data-story="${esc(id)}"] :is(${LINES})`)) if (el.textContent === oldLine && oldLine !== line.text) swap(el, line);
  onNote(s);
}

// A row being written: the light over its headline, and the words beside its topic.
const tagOf = () => h('span', { class: 'nw-writing-tag', 'aria-hidden': 'true' }, [h('span', { class: 'q-ai-mark', html: icons.ai || icons.spark }), W('AI 整理中', 'AI writing')]);
function show(id) {
  const on = Boolean(writing.get(id));
  for (const row of nodes(`[data-story="${esc(id)}"]`)) {
    row.classList.toggle('nw-editing', on);
    const tag = row.querySelector?.('.nw-writing-tag');
    if (!on) tag?.remove();
    else if (!tag) row.querySelector?.('.nw-kicker')?.prepend(tagOf());
  }
  onState(id, stateOf(id));
}

// A list just drawn: the rows being written say so again, and what's on the screen looked at.
export function watch() {
  if (quiet()) return;
  for (const [id, said] of writing) if (said) show(id);
  settle();
}
// (Scrolled, down or a carousel's side to side; the page turned or resized; a sheet closed; something opened under a tap; back in view.)
doc()?.addEventListener?.('scroll', () => settle(), { passive: true, capture: true });
doc()?.addEventListener?.('close', () => settle(), true);
doc()?.addEventListener?.('click', () => settle(), true);
doc()?.addEventListener?.('visibilitychange', () => settle());
globalThis.addEventListener?.('resize', () => settle());
