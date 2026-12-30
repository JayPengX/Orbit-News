// The news desk's editor (Orbit-Core builders/news-edit.js, Jay 12-15 "better
// headlines and short clear content"): its title over the outlets', its first
// point as a story's one line, its words found by 搜尋; none of it before the
// editor has written them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titleOf, pointsOf, lineOf } from '../public/lib/lines.mjs';
import { findStories } from '../public/lib/search.mjs';

const T = Date.parse('2026-12-15T03:00:00Z');
const raw = { id: 'a', title: '快新聞／竟然這樣！縣議會副議長補選 藍營嗆爆', sum: '宜蘭縣議會今天補選副議長。', region: 'tw', at: T, imp: 10, items: [['ltn', '快新聞／竟然這樣！縣議會副議長補選 藍營嗆爆', 'u', T]], topics: [], parties: [] };
const edited = { ...raw, ai: { t: '宜蘭縣議會補選副議長 國民黨候選人當選', p: ['無黨籍議員跑票 3 票', '議長稱將檢討黨紀'] } };

test('the editor’s title and first point over the outlets’ own', () => {
  assert.deepEqual(titleOf(edited), { text: '宜蘭縣議會補選副議長 國民黨候選人當選', lang: 'zh-Hant' });
  assert.deepEqual(pointsOf(edited), ['無黨籍議員跑票 3 票', '議長稱將檢討黨紀']);
  assert.equal(lineOf(edited), '無黨籍議員跑票 3 票');
});

test('before the editor has written: the outlets’ own title and summary', () => {
  assert.equal(titleOf(raw).text, raw.title);
  assert.deepEqual(pointsOf(raw), []);
  assert.equal(lineOf(raw), raw.sum);
  assert.equal(lineOf({ ...raw, sum: undefined }), '');
  // (A broken point is no point.)
  assert.deepEqual(pointsOf({ ...raw, ai: { t: 'x', p: [null, '', 3, '好'] } }), ['好']);
});

test('搜尋 finds a story by the editor’s words', () => {
  const page = { tw: [edited], intl: [] };
  const ctx = { now: T, outletName: () => '', topicName: () => '' };
  assert.deepEqual(findStories([page], '國民黨候選人', ctx).map(f => f.story.id), ['a']);
  assert.deepEqual(findStories([page], '跑票', ctx).map(f => f.story.id), ['a']);
});

// 12-28, Jay: "一個月125有點貴 … 我其實不常上去": the editor writes only what's read. 12-31, Jay:
// "sometimes it doesn't do the news I am looking at first, and it's drawing too much unrelated ones":
// what's in front of the reader is looked up each time there's room to ask, one story an ask.
const wait = (ms = 5) => new Promise(r => setTimeout(r, ms));
// A page of stories `ids`, the asks held until answered: { sent, answer(id, res), seen, open }.
async function desk(ids, more = {}) {
  const { state } = await import('../public/shell.mjs');
  const ed = await import('../public/lib/editor.mjs');
  const me = { ed, state, sent: [], seen: [...ids], open: null, held: new Map() };
  state.page = { built: 1, tw: ids.map(id => ({ ...raw, id, title: `標題${id}`, ...more[id] })), intl: [] };
  ed.io.seen = () => me.seen;
  ed.io.open = () => me.open;
  ed.io.send = id => (me.sent.push(id), new Promise(r => me.held.set(id, r)));
  me.answer = async (id, res = { edits: { [id]: { t: `新${id}`, p: ['點'] } } }) => (me.held.get(id)(res), me.held.delete(id), wait());
  me.done = async () => { me.seen = []; me.open = null; while (me.held.size) for (const id of [...me.held.keys()]) await me.answer(id); };
  return me;
}

test('the headlines on the screen, one an ask and two at once; one scrolled past is never asked for', async () => {
  const d = await desk(['a1', 'a2', 'a3', 'a4', 'a5', 'a6'], { a2: { ai: { t: '已有', p: ['x'] } } });
  d.ed.next();
  assert.deepEqual(d.sent, ['a1', 'a3'], 'the top first; a2 has its note');
  d.ed.next();
  assert.equal(d.sent.length, 2, 'no more until one is back');
  // (Scrolled on: a4 and a5 left the screen before their turn.)
  d.seen = ['a6'];
  await d.answer('a1');
  assert.deepEqual(d.sent, ['a1', 'a3', 'a6']);
  assert.deepEqual(d.state.page.tw[0].ai, { t: '新a1', p: ['點'] }, 'put on the story as soon as it’s back, a3 still being written');
  await d.done();
  assert.ok(!d.sent.includes('a4') && !d.sent.includes('a5'));
  // The next build, before the desk has the notes: they're put on it.
  const next = d.ed.withNotes({ built: 2, tw: [{ ...raw, id: 'a1' }, { ...raw, id: 'a3', ai: { t: '桌上的', p: [] } }], intl: [] });
  assert.deepEqual(next.tw.map(s => s.ai?.t), ['新a1', '桌上的'], 'the desk’s own note wins');
});

test('the story opened is written at once, ahead of every row, however many are out', async () => {
  const d = await desk(['b1', 'b2', 'b3', 'b4']);
  d.ed.next();
  assert.deepEqual(d.sent, ['b1', 'b2']);
  d.open = 'b4';
  d.seen = [];
  d.ed.next();
  assert.deepEqual(d.sent, ['b1', 'b2', 'b4']);
  await d.done();
});

test('it says a story is being written, and that it failed; 再試 asks again; junk and one off the front say nothing', async () => {
  const d = await desk(['c1', 'c2', 'c3']);
  const said = [];
  d.ed.onEdited(() => {}, (id, now) => said.push(`${id}:${now}`));
  d.seen = [];
  d.open = 'c1';
  d.ed.next();
  assert.equal(d.ed.stateOf('c1'), '', 'an answer kept already comes with nothing said first');
  await wait(300);
  assert.equal(d.ed.stateOf('c1'), 'writing');
  await d.answer('c1', null);
  assert.equal(d.ed.stateOf('c1'), 'failed');
  assert.deepEqual(said, ['c1:writing', 'c1:failed']);
  d.ed.next();
  assert.equal(d.sent.length, 1, 'not asked over and over by itself');
  d.ed.again('c1');
  assert.deepEqual(d.sent, ['c1', 'c1']);
  await d.answer('c1');
  assert.equal(d.ed.stateOf('c1'), '');
  d.open = 'c2';
  d.ed.next();
  await d.answer('c2', { edits: { c2: { x: 1 } } });
  d.open = 'c3';
  d.ed.next();
  await d.answer('c3', { edits: {}, missing: ['c3'] });
  assert.deepEqual([d.ed.stateOf('c2'), d.ed.stateOf('c3')], ['', '']);
  d.ed.next();
  assert.equal(d.sent.length, 4);
  d.ed.onEdited(() => {});
});

test('a showcase demo or the 測試工具 asks the Worker nothing', async () => {
  const d = await desk(['demo1']);
  globalThis.__DEMO = true;
  d.ed.next();
  delete globalThis.__DEMO;
  globalThis.ORBIT_TEST = { flags: { newsEmpty: true } };
  d.ed.next();
  delete globalThis.ORBIT_TEST;
  assert.equal(d.sent.length, 0);
});

// 12-28, Jay "改成中文": a world story read in Chinese shows the editor's Chinese title and points;
// read in English, its English as before; the outlets' own words stay theirs.
test('a world story in Chinese for a Chinese reader, in English for an English one', () => {
  const w = { ...raw, region: 'intl', title: 'Fire in Hokkaido', ai: { t: 'Fire in Hokkaido town kills 2', p: ['Two dead'], tz: '北海道小鎮火災2死', pz: ['2人死亡'] } };
  const was = globalThis.document;
  try {
    globalThis.document = { documentElement: { lang: 'zh-Hant' } };
    assert.deepEqual(titleOf(w), { text: '北海道小鎮火災2死', lang: 'zh-Hant' });
    assert.deepEqual(pointsOf(w), ['2人死亡']);
    assert.equal(lineOf(w), '2人死亡');
    // (One written before 12-28, no Chinese yet: its English.)
    assert.equal(titleOf({ ...w, ai: { t: 'Old', p: ['x'] } }).text, 'Old');
    globalThis.document = { documentElement: { lang: 'en' } };
    assert.deepEqual(titleOf(w), { text: 'Fire in Hokkaido town kills 2', lang: 'en' });
    assert.deepEqual(pointsOf(w), ['Two dead']);
    // (Taiwan's stories are the same in both.)
    assert.equal(titleOf(edited).text, edited.ai.t);
  } finally {
    globalThis.document = was;
  }
});

test('a world story with an English note only is asked for its Chinese, for a Chinese reader only', async () => {
  const d = await desk([]);
  const w = id => ({ ...raw, id, region: 'intl', title: `T${id}`, ai: { t: `E${id}`, p: ['e'] } });
  d.state.page = { built: 9, tw: [], intl: [w('zh1')] };
  d.seen = ['zh1'];
  const was = globalThis.document;
  try {
    globalThis.document = { documentElement: { lang: 'en' }, querySelectorAll: () => [] };
    d.ed.next();
    assert.equal(d.sent.length, 0, 'an English reader has the English');
    globalThis.document = { documentElement: { lang: 'zh-Hant' }, querySelectorAll: () => [] };
    d.ed.next();
    assert.deepEqual(d.sent, ['zh1']);
    await d.answer('zh1', { edits: { zh1: { t: 'Ezh1', p: ['e'], tz: '中zh1', pz: ['中'] } } });
    assert.equal(titleOf(d.state.page.intl[0]).text, '中zh1');
  } finally {
    globalThis.document = was;
  }
});

// Jay 12-28: "Ai translated but didn't swaps the line under the title": the lead's line swaps with it.
test('a world story’s Chinese swaps its title and the line under it, in place', async () => {
  const { state } = await import('../public/shell.mjs');
  const ed = await import('../public/lib/editor.mjs');
  const w = { ...raw, id: 'line1', region: 'intl', title: 'Lawmaker presses for the files', ai: { t: 'Lawmaker presses for the files', p: ['A lawmaker disputes the position'] } };
  state.page = { built: 11, tw: [], intl: [w] };
  const el = text => ({ textContent: text, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, classList: { add() {}, remove() {}, toggle() {} }, offsetWidth: 0 });
  const title = el('Lawmaker presses for the files');
  const line = el('A lawmaker disputes the position');
  const was = globalThis.document;
  try {
    globalThis.document = { documentElement: { lang: 'zh-Hant' }, querySelectorAll: sel => (sel.includes('nw-lead-title') ? [title] : sel.includes('nw-lead-sum') ? [line] : []) };
    ed.io.open = () => 'line1';
    ed.io.send = async id => ({ edits: { [id]: { t: w.ai.t, p: w.ai.p, tz: '議員要求公布檔案', pz: ['議員質疑政府立場'] } } });
    ed.next();
    await new Promise(r => setTimeout(r, 10));
    assert.equal(title.textContent, '議員要求公布檔案');
    assert.equal(line.textContent, '議員質疑政府立場', 'the line under the title too');
    assert.equal(line.attrs.lang, 'zh-Hant');
  } finally {
    globalThis.document = was;
  }
});

// Nothing written for now (not signed in, paused, the day's ceiling): nothing said, no more asks for a while.
test('the proxy says it writes nothing for now: the phone stops asking, and no story is called failed', async () => {
  const d = await desk(['z1', 'z2', 'z3']);
  d.ed.next();
  await d.answer('z1', { edits: {}, off: true });
  assert.equal(d.ed.stateOf('z1'), '');
  await d.answer('z2', { edits: {}, off: true });
  d.ed.next();
  assert.deepEqual(d.sent, ['z1', 'z2']);
});
