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
