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

// 12-28, Jay: "一個月125有點貴 … 我其實不常上去": the editor writes only what's read
// (Orbit-Core builders/news-edit.js editOnOpen): the rows on screen with no note asked,
// eight an ask, the top first, each once; what comes put on the story and kept for the
// page's next builds until the desk has it.
test('the editor is asked for the stories on screen that have no note, and its notes kept on the page', async () => {
  const { state } = await import('../public/shell.mjs');
  const ed = await import('../public/lib/editor.mjs');
  const story = (id, ai) => ({ ...raw, id, title: `標題${id}`, ...(ai ? { ai } : {}) });
  state.page = { built: 1, tw: [story('a'), story('b', { t: '已有', p: ['x'] }), ...Array.from({ length: 10 }, (_, i) => story(`c${i}`)), story('j')], intl: [] };
  const sent = [];
  const came = [];
  ed.onEdited(s => came.push(s.id));
  ed.io.send = async ids => (sent.push(ids), { edits: Object.fromEntries(ids.map(id => [id, id === 'j' ? { x: 1 } : { t: `新${id}`, p: ['點'] }])) });
  ed.ask(['a', 'b', 'nope', ...Array.from({ length: 10 }, (_, i) => `c${i}`), 'j']);
  await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(sent[0], ['a', 'c0', 'c1', 'c2'], 'the top four first; b has its note, nope is no story');
  assert.deepEqual(sent.flat(), ['a', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'j']);
  assert.ok(sent.every(ids => ids.length <= ed.ASK_MOST));
  assert.deepEqual(state.page.tw[0].ai, { t: '新a', p: ['點'] }, 'put on the story at once');
  assert.ok(came.includes('a') && !came.includes('j'));
  // Asked again: nothing (each once).
  const asks = sent.length;
  ed.ask(['a', 'c0']);
  await new Promise(r => setTimeout(r, 10));
  assert.equal(sent.length, asks);
  // The next build, before the desk has the notes: they're put on it, junk left off.
  const next = ed.withNotes({ built: 2, tw: [story('a'), story('j'), story('c9', { t: '桌上的', p: [] })], intl: [] });
  assert.deepEqual(next.tw.map(s => s.ai?.t), ['新a', '桌上的'], 'the desk’s own note wins; j is junk');
});

test('a showcase demo or the 測試工具 asks the Worker nothing', async () => {
  const ed = await import('../public/lib/editor.mjs');
  const { state } = await import('../public/shell.mjs');
  state.page = { built: 3, tw: [{ ...raw, id: 'demo1' }], intl: [] };
  const sent = [];
  ed.io.send = async ids => (sent.push(ids), {});
  globalThis.__DEMO = true;
  ed.ask(['demo1']);
  delete globalThis.__DEMO;
  globalThis.ORBIT_TEST = { flags: { newsEmpty: true } };
  ed.ask(['demo1']);
  delete globalThis.ORBIT_TEST;
  await new Promise(r => setTimeout(r, 10));
  assert.equal(sent.length, 0);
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
  const { state } = await import('../public/shell.mjs');
  const ed = await import('../public/lib/editor.mjs');
  const w = id => ({ ...raw, id, region: 'intl', title: `T${id}`, ai: { t: `E${id}`, p: ['e'] } });
  state.page = { built: 9, tw: [], intl: [w('zh1'), w('en1')] };
  const sent = [];
  ed.io.send = async ids => (sent.push(ids), { edits: Object.fromEntries(ids.map(id => [id, { t: `E${id}`, p: ['e'], tz: `中${id}`, pz: ['中'] }])) });
  const was = globalThis.document;
  try {
    globalThis.document = { documentElement: { lang: 'en' }, querySelectorAll: () => [] };
    ed.ask(['en1']);
    await new Promise(r => setTimeout(r, 10));
    assert.equal(sent.length, 0, 'an English reader has the English');
    globalThis.document = { documentElement: { lang: 'zh-Hant' }, querySelectorAll: () => [] };
    ed.ask(['zh1']);
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(sent, [['zh1']]);
    assert.equal(titleOf(state.page.intl[0]).text, '中zh1');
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
    ed.io.send = async ids => ({ edits: { [ids[0]]: { t: w.ai.t, p: w.ai.p, tz: '議員要求公布檔案', pz: ['議員質疑政府立場'] } } });
    ed.ask(['line1']);
    await new Promise(r => setTimeout(r, 10));
    assert.equal(title.textContent, '議員要求公布檔案');
    assert.equal(line.textContent, '議員質疑政府立場', 'the line under the title too');
    assert.equal(line.attrs.lang, 'zh-Hant');
  } finally {
    globalThis.document = was;
  }
});
