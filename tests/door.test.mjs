// What an AI app is told (../ask.mjs): the app's own search, sides and picks over a small made-up page.
import test from 'node:test';
import assert from 'node:assert/strict';

const NOW = Date.now();
const H = 3_600_000;
const it = (o, t, h = 1) => [o, t, `https://example.com/${o}/${h}`, NOW - h * H];
const tw = (id, title, items, more = {}) => ({ id, title, by: items[0][0], sum: `${title}的摘要`, sumBy: items[0][0], at: items[0][3], first: items.at(-1)[3], n: items.length, m: items.length, days: [], sides: { g: 0, c: 0, b: 0, ...more.sides }, topics: ['pol'], imp: 20, clips: [], items, ...more, ...(more.sides ? { sides: { g: 0, c: 0, b: 0, ...more.sides } } : {}) });
const page = {
  built: NOW - 60_000,
  tw: [
    tw('a1', '示範法案三讀', [it('ltn', '示範法案過了', 1), it('udn', '示範法案爭議多', 2), it('tvbs', '示範法案三讀通過', 3), it('cna', '示範法案三讀', 20)], { sides: { g: 1, c: 1, b: 2 }, ai: { t: '立院三讀示範法案', p: ['贊成 60 票'] }, live: 1, clips: [['tvbs', 'abcdefghijk', 'https://www.youtube.com/watch?v=abcdefghijk', '現場', '']] }),
    tw('a2', '藍營批示範預算', [it('udn', '批示範預算', 2), it('tvbs', '示範預算遭批', 3), it('chinatimes', '示範預算之亂', 4)], { sides: { b: 3 }, blind: 'g' }),
    tw('a3', '示範隊奪冠', [it('cna', '示範隊奪冠', 5)], { topics: ['sport'] })
  ],
  intl: [{ ...tw('w1', 'Example summit opens', [it('bbc', 'Example summit opens', 2)]), sides: { l: 0, c: 1, r: 0 }, topics: ['world'], ai: { t: 'Summit opens', p: ['Day one'], tz: '示範峰會開幕', pz: ['第一天'] } }]
};
const asked = [];
globalThis.fetch = async u => {
  const url = String(u?.url || u);
  asked.push(url);
  if (url.includes('news/index.json')) return new Response(JSON.stringify(page));
  if (url.includes('news/past.json')) return new Response(JSON.stringify({ built: NOW, tw: [tw('old', '去年的示範大事', [it('cna', '去年的示範大事', 900)])], intl: [] }));
  return new Response('', { status: 404 });
};
const { default: ask } = await import('../ask.mjs');

test('a search finds words in any outlet’s headline, old stories, topics and outlets', async () => {
  const s = await ask.search({ q: '爭議多' });
  assert.deepEqual([s.stories[0].id, s.stories[0].foundIn], ['a1', '聯合報: 示範法案爭議多']);
  assert.equal((await ask.search({ q: '去年' })).stories[0].id, 'old');
  assert.equal((await ask.search({ q: '示範峰會' })).stories[0].id, 'w1');
  assert.deepEqual((await ask.search({ topic: '運動' })).stories.map(x => x.id), ['a3']);
  assert.equal((await ask.search({ q: '自由時報' })).outlets[0].id, 'ltn');
  assert.match((await ask.search({ q: '毫無結果' })).note, /Nothing/);
  await assert.rejects(ask.search({ topic: '不存在' }), e => e.say && /pol 政治/.test(e.message));
});

test('a story in full: every side’s headlines, clips, and no sides where none are taken', async () => {
  const s = await ask.story({ id: 'a1' });
  assert.equal(s.title, '立院三讀示範法案');
  assert.equal(s.outletsTitle, '示範法案三讀');
  assert.deepEqual(s.bySide.map(x => [x.side.split(' ')[0], x.count]), [['偏綠', 1], ['中間', 1], ['偏藍', 2]]);
  assert.equal(s.clips[0].url, 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(s.breaking, true);
  const g = await ask.story({ q: '奪冠' });
  assert.equal(g.bySide, undefined);
  assert.equal(g.headlines[0].outlet, '中央社');
  assert.equal((await ask.story({ id: 'w1' })).pointsZh[0], '第一天');
  await assert.rejects(ask.story({ id: 'zzz' }), e => e.say);
});

test('the picks: today’s five, what’s followed, what their side leaves out, breaking, clips', async () => {
  assert.ok((await ask.pick({ what: 'five' })).stories.length >= 3);
  const f = await ask.pick({ what: 'follows', follow: ['w:示範預算'] });
  assert.deepEqual(f.stories.map(s => [s.id, s.because]), [['a2', '你追蹤的 示範預算']]);
  const taps = { [new Date(NOW + 8 * H).toISOString().slice(0, 10)]: { ltn: 8, cna: 1 } };
  const m = await ask.pick({ what: 'missed', taps });
  assert.match(m.mostlyRead, /偏綠/);
  assert.deepEqual(m.theirSideLeftOut.map(s => s.id), ['a2']);
  assert.match((await ask.pick({ what: 'missed' })).note, /too little/);
  assert.deepEqual((await ask.pick({ what: 'breaking' })).stories.map(s => s.id), ['a1']);
  assert.equal((await ask.pick({ what: 'video' })).clips.length, 1);
});

test('an outlet’s owner, place and why; every outlet by place', async () => {
  const o = await ask.outlet({ name: '自由時報' });
  assert.match(o.place, /深綠/);
  assert.ok(o.why.length && o.carriesNow === 1);
  assert.ok(Object.keys((await ask.outlet({})).outlets).length > 6);
  await assert.rejects(ask.outlet({ name: '不存在的報' }), e => e.say);
});

test('no AI is asked and nothing about who asks is sent', () => {
  assert.ok(asked.every(u => /news\/(index|past)\.json/.test(u) && !/qt=|follow|ltn/.test(u)));
});
