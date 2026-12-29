// Orbit News' editor as someone reads (Orbit-Core builders/news-edit.js editOnOpen, the
// proxy's POST /news-edit; Jay 12-28: "一個月125有點貴 … 我其實不常上去", it had written
// every half hour whether anyone looked). The stories on screen that have no note yet are
// asked for, the top first, four an ask, as the page draws and as rows scroll near; the
// outlets' own headline shows meanwhile, faintly pulsing, and the editor's fades in over it
// in place (nothing redrawn, the page never jumps). What came is kept for the page's next
// builds until the desk has it (its `ai`), and put on the story's sheet if it's open.
import { workerJson } from '#kit/orbit.mjs';
import { state } from '../shell.mjs';
import { titleOf, zhReader, lineOf, pointsOf, pointsLang } from './lines.mjs';

// (Four an ask, three asks out at once: each answer back in a few seconds, the screen's top
// first, and a fast scroll waits for one to come back.)
export const ASK_MOST = 4;
const ASKS_AT_ONCE = 3;
// A row this near the screen's bottom counts as on it (asked a little ahead of the finger).
const AHEAD = '0px 0px 400px 0px';
const TITLES = '.nw-row-title, .nw-card-title, .nw-lead-title, .nw-brief-title';
// The one line under a title (the lead's, 影音's): the editor's first point, swapped with the title
// (Jay 12-28: a world story's title came in Chinese, its line stayed English).
const LINES = '.nw-lead-sum, .nw-v-line';

const got = new Map(); // id → { t, p } | { x: 1 }: written since the page was built
const asking = new Set();
const tried = new Set(); // (asked once this session: a story the editor couldn't write isn't asked again and again)
const queue = [];
let out = 0;
let onNote = () => {};
// (The ask itself: the proxy's, signed with the app's session; a test's stand-in.)
export const io = { send: ids => workerJson('/news-edit', 'v=1', { body: JSON.stringify({ ids }), timeout: 30_000 }) };

// (The page's nodes; none where there's no page, a test's.)
const esc = id => (globalThis.CSS?.escape ? CSS.escape(id) : String(id).replace(/["\\]/g, '\\$&'));
const nodes = sel => globalThis.document?.querySelectorAll(sel) || [];
// (A note as the story carries it: a world story's Chinese beside its English, 12-28.)
const noteOf = e => ({ t: e.t, p: e.p, ...(e.tz ? { tz: e.tz, pz: e.pz } : {}) });
const storiesOf = page => [...(page?.tw || []), ...(page?.intl || [])];
const storyOf = id => storiesOf(state.page).find(s => s.id === id);
// (A world story read in Chinese whose note has no Chinese yet, one from before 12-28, asked for too.)
const wantsZh = s => s.region === 'intl' && zhReader() && Boolean(s.ai) && !s.ai.tz;
const needsNote = s => Boolean(s) && (!s.ai || wantsZh(s));
const needs = s => s && (!s.ai || wantsZh(s)) && !got.has(s.id) && !tried.has(s.id);
// (A test's page, the kit's 測試工具 or the showcase's demo: nothing asked of the Worker.)
const quiet = () => Boolean(globalThis.ORBIT_TEST?.flags && Object.values(globalThis.ORBIT_TEST.flags).some(Boolean)) || Boolean(globalThis.__DEMO);

// The page as read, with the notes this phone has had since (a new build without them yet);
// one the editor called junk left off, as the desk's next build will.
export function withNotes(page) {
  if (!page || !got.size) return page;
  const put = list => (list || []).filter(s => !(got.get(s.id)?.x && !s.ai)).map(s => ((!s.ai || (!s.ai.tz && got.get(s.id)?.tz)) && got.get(s.id)?.t ? { ...s, ai: noteOf(got.get(s.id)) } : s));
  return { ...page, tw: put(page.tw), intl: put(page.intl) };
}

// `fn(story)`: a note has come for a story (the open sheet redrawn with its points).
export const onEdited = fn => (onNote = fn);

// The stories named that need a note, asked for (the first ASK_MOST of them now, the rest next).
export function ask(ids) {
  if (quiet()) return;
  for (const id of ids) if (!queue.includes(id) && !asking.has(id) && needs(storyOf(id))) queue.push(id);
  pump();
}
function pump() {
  while (out < ASKS_AT_ONCE && queue.length) {
    const ids = queue.splice(0, ASK_MOST).filter(id => needs(storyOf(id)));
    if (!ids.length) continue;
    ids.forEach(id => (asking.add(id), tried.add(id), pending(id, true)));
    out++;
    Promise.resolve(io.send(ids))
      .then(res => Object.entries(res?.edits || {}).forEach(([id, e]) => land(id, e)))
      .catch(() => {})
      .finally(() => {
        out--;
        ids.forEach(id => (asking.delete(id), pending(id, false)));
        pump();
      });
  }
}

// A note come: on the story, and over its headline wherever it's drawn, faded in.
function land(id, e) {
  if (!e || (!e.x && !e.t)) return;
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
  // (Only a headline still the outlets' own, or the line it was: a clip's own title, a search's marked one, stay.)
  for (const el of nodes(`[data-story="${esc(id)}"] :is(${TITLES})`)) if (el.textContent === old && old !== shown.text) swap(el, shown);
  if (line.text) for (const el of nodes(`[data-story="${esc(id)}"] :is(${LINES})`)) if (el.textContent === oldLine && oldLine !== line.text) swap(el, line);
  onNote(s);
}
function pending(id, on) {
  const q = esc(id);
  for (const el of nodes(`[data-story="${q}"], [data-sheet-story="${q}"]`)) el.classList.toggle('nw-editing', on && needsNote(storyOf(id)));
}

// The rows of a list just drawn: each, as it comes near the screen, asked for if it needs a
// note (the top ones at once: they're on it).
let seen = null;
export function watch(box) {
  if (quiet() || !box) return;
  seen?.disconnect();
  const near = [];
  let soon = 0;
  const flush = () => {
    soon = 0;
    ask(near.splice(0));
  };
  seen = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(
        entries => {
          for (const en of entries) if (en.isIntersecting) (near.push(en.target.dataset.story), seen.unobserve(en.target));
          if (near.length && !soon) soon = setTimeout(flush, 120);
        },
        { rootMargin: AHEAD }
      )
    : null;
  const rows = [...box.querySelectorAll('[data-story]')];
  for (const row of rows) {
    if (asking.has(row.dataset.story)) row.classList.add('nw-editing');
    if (needs(storyOf(row.dataset.story))) seen ? seen.observe(row) : near.push(row.dataset.story);
  }
  if (!seen && near.length) flush();
}
