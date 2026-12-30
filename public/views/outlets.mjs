// 媒體: your reading (近 30 天 by side, Taiwan's and the world's), then
// every outlet on its line: Taiwan's from 深綠 to 深藍, the English ones from
// left to right (AllSides', else Media Bias/Fact Check's: none unrated),
// China's state media apart. An outlet
// opens its sheet: its owner, its place on each line, why (each source
// linked), and the stories it's in today.
import { h, section, sheet, list, cell, empty } from '#kit/ui.mjs';
import * as kitUI from '#kit/ui.mjs';
import * as kitNews from '#kit/news-outlets.mjs';
import { OUTLETS, BASIS, placeWord, outletOf } from '#kit/news-outlets.mjs';
import { state, W, lang, en, today, outletName, outletMark, sideFull, regionName, isFollowing, onBoard } from '../shell.mjs';
import { balanceOf, leanOf } from '../lib/reading.mjs';
import { storiesWith } from '../lib/stories.mjs';
import { bar, storyList, counts } from './parts.mjs';
import { openStory } from './story.mjs';
import { followPill, openFollows, followName } from './follows.mjs';
import { followKey, followsOf } from '../lib/reading.mjs';

// Each line's places, end to end, with the side colour each stands on.
const TW_PLACES = [-2, -1, 0, 1, 2].map(v => ({ v, side: v < 0 ? 'g' : v > 0 ? 'b' : 'c', label: placeWord('tw', v, lang), of: o => o.region === 'tw' && o.tw === v }));
const INTL_PLACES = [
  ...[-2, -1, 0, 1, 2].map(v => ({ v, side: v < 0 ? 'l' : v > 0 ? 'r' : 'c', label: placeWord('lr', v, lang), of: o => o.region === 'intl' && o.lr === v }))
];
// (No Chinese state media, Jay 11-14: "we don't need dictatorship to tell us what news is".)
// The sports outlets: on no scale, a group of their own (Jay 11-14: "let them be alone").
const SPORTS = kitNews.SPORTS_OUTLETS || new Set();
const rated = () => Object.values(OUTLETS).filter(o => !SPORTS.has(o.id));

// The places as tiles (Orbit 2 round two, Jay 12-22): each place a tile in its
// side's colour, a far end full, a lean a lighter step (the dot's ring), the
// middle grey; its glyph the line with its own spot on it; how many outlets
// stand there, and how many stories on the page they carry. A tap: its
// outlets, each opening its own sheet.
const SIDE_HEX = { g: ['#1f9a52', '#79c297'], b: ['#2d62d6', '#81a1e6'], l: ['#2f7cf0', '#82b0f6'], r: ['#dc3b3f', '#ea898c'], c: ['#8e8e98', '#8e8e98'] };
const placeColor = p => SIDE_HEX[p.side][Math.abs(p.v) === 1 ? 1 : 0];
const placeGlyph = v => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 12h18"/>${[-2, -1, 0, 1, 2].map(x => `<circle cx="${12 + 4 * x}" cy="12" r="${x === v ? 3.4 : 1.4}" fill="currentColor" stroke="none"/>`).join('')}</svg>`;
// (Each outlet's stories on the page, counted once a drawing.)
const countsOf = page => {
  const by = new Map();
  for (const s of [...(page?.tw || []), ...(page?.intl || [])]) for (const it of s.items || []) (by.get(it[0]) || by.set(it[0], new Set()).get(it[0])).add(s.id);
  return by;
};
const carried = (by, outlets) => new Set(outlets.flatMap(o => [...(by.get(o.id) || [])])).size;
function placeTiles(list, by) {
  const all = rated();
  const items = list
    .map(p => ({ ...p, outlets: all.filter(p.of) }))
    .filter(p => p.outlets.length)
    .map(p => {
      const on = carried(by, p.outlets);
      return { icon: placeGlyph(p.v), color: placeColor(p), name: p.label, value: W(`${p.outlets.length} 家`, String(p.outlets.length)), line: on ? W(`在報 ${on} 則`, `On ${on} stories`) : W('今天沒報', 'None today'), onTap: () => openPlace(p.label, p.outlets, by) };
    });
  // (An older kit, its first week: the places as rows.)
  return kitUI.tileGrid?.(items, { cls: 'nw-place-tiles' }) || list_(items);
}
const list_ = items => list(items.map(it => cell({ title: it.name, value: it.value, chevron: true, onClick: it.onTap })));
const sportsTile = by => {
  const all = Object.values(OUTLETS).filter(o => SPORTS.has(o.id));
  if (!all.length) return null;
  const on = carried(by, all);
  const item = { icon: 'ball', color: '#ea580c', name: W('運動媒體', 'Sports outlets'), value: W(`${all.length} 家`, String(all.length)), line: on ? W(`在報 ${on} 則`, `On ${on} stories`) : W('今天沒報', 'None today'), onTap: () => openPlace(W('運動媒體', 'Sports outlets'), all, by) };
  return kitUI.tileGrid?.([item], { cls: 'nw-place-tiles' }) || list_([item]);
};
// A place's outlets: yours first, then those carrying most; each opens its sheet.
function openPlace(label, outlets, by) {
  const n = o => by.get(o.id)?.size || 0;
  const mine = o => (isFollowing(`o:${o.id}`) ? 1 : 0);
  const rows = [...outlets]
    .sort((a, b) => mine(b) - mine(a) || n(b) - n(a))
    .map(o => cell({ icon: outletMark(o.id, 30), title: outletName(o.id), sub: `${mine(o) ? W('★ 追蹤 · ', '★ Following · ') : ''}${en ? o.owner.en : o.owner.zh}`, value: n(o) ? W(`${n(o)} 則`, String(n(o))) : '', chevron: true, onClick: () => openOutlet(o.id) }));
  sheet({ title: label, subtitle: W(`${outlets.length} 家`, `${outlets.length} outlets`), cls: 'nw-place-sheet', body: [list(rows, { foot: W('數字是它在報的新聞則數。', 'The number: stories it carries now.') })] });
}

// 我的閱讀 for one region: its bar, what it says, the outlets most opened.
function mine(region) {
  const b = balanceOf(state.log, region, today());
  const { lean } = leanOf(b);
  if (!b.total && !b.none) return null;
  const say =
    !b.total ? W(`${b.none} 則，都是中國官媒`, `${b.none}, all from China’s state media`)
    : lean === null ? W(`${b.total} 則，再多一些才看得出偏向`, `${b.total} so far; a few more and the lean shows`)
    : lean ? W(`多半是${sideFull(lean)}的媒體`, `Mostly ${sideFull(lean).toLowerCase()} outlets`)
    : W('各邊都有', 'From every side');
  return h('div', { class: 'nw-mine' }, [
    h('div', { class: 'nw-mine-head' }, [h('b', { text: regionName(region) }), h('small', { text: say })]),
    b.total ? bar({ region, sides: b.sides, n: b.total }, { big: true }) : null,
    b.total ? counts({ region, sides: b.sides, n: b.total, state: b.none }, { full: true }) : null,
    h('p', { class: 'nw-mine-top', text: W(`最常點開：${b.outlets.slice(0, 3).map(([o, n]) => `${outletName(o)} ${n}`).join('、')}`, `Opened most: ${b.outlets.slice(0, 3).map(([o, n]) => `${outletName(o)} ${n}`).join(', ')}`) })
  ]);
}

// 媒體's line under its title: how many outlets stand on each line.
export function outletsLine() {
  const all = rated();
  const n = r => all.filter(o => o.region === r).length;
  return W(`台灣 ${n('tw')} 家 · 國際 ${n('intl')} 家`, `${n('tw')} Taiwan · ${n('intl')} world outlets`);
}

export function renderOutlets(box) {
  const tw = mine('tw');
  const intl = mine('intl');
  const by = countsOf(state.page);
  // 我的追蹤: what's followed in a line, the sheet a tap away.
  const follows = followsOf(state.log);
  const names = follows.map(followName);
  const followRow = list([cell({ icon: kitUI.icons?.star || null, title: W('我的追蹤', 'Following'), sub: names.length ? names.slice(0, 6).join(W('、', ', ')) : W('人物、主題、媒體', 'People, topics, outlets'), chevron: true, onClick: openFollows })]);
  const reading = section(W('我的閱讀', 'Your reading'), [
    tw || intl
      ? h('div', { class: 'nw-mine-card' }, [h('p', { class: 'nw-mine-lede', text: W('近 30 天你點開的新聞，依媒體的位置', 'What you opened in 30 days, by where each outlet stands') }), tw, intl])
      : empty({ art: 'news-reading', icon: 'chart', title: W('還沒點開過新聞', 'Nothing opened yet'), body: W('點開任何一則標題，這裡就算出你讀的多半是哪一邊的媒體。只存在你的 Orbit Pass。', 'Open any headline and this shows which side’s outlets you mostly read. Kept only on your Orbit Pass.') }),
    followRow
  ]);
  const sports = sportsTile(by);
  const parts = [
    reading,
    section(W('台灣媒體', 'Taiwan’s outlets'), [h('p', { class: 'nw-lede', text: W('藍綠的位置依學術研究；各家在統獨上的位置也一樣排。', 'Placed blue–green by published research; each stands the same way on unification–independence.') }), placeTiles(TW_PLACES, by)]),
    section(W('國際媒體', 'World outlets'), [h('p', { class: 'nw-lede', text: W('左右的位置依 AllSides Media Bias Ratings™；AllSides 沒評過的，依 Media Bias/Fact Check。', 'Left and right as rated by AllSides Media Bias Ratings™; where AllSides has none, by Media Bias/Fact Check.') }), placeTiles(INTL_PLACES, by)]),
    sports ? section(W('運動', 'Sports'), [sports]) : null,
    h('p', { class: 'nw-foot', text: W('點一個位置看那裡的媒體，再點一家看它的擁有者、位置和依據。位置說的是一家媒體整體的傾向，不是每一篇報導。兩邊的媒體家數不一樣多，每則新聞的長條已按家數拉平。', 'Tap a place for its outlets, then one for its owner, place and why. A place is an outlet’s lean as a whole, not each report’s. The two ends have different numbers of outlets; each story’s bar weighs them evenly.') })
  ];
  const page = h('div', { class: 'q-flow nw-flow' }, onBoard() ? [] : parts);
  box.replaceChildren(page);
  if (!onBoard()) return kitUI.flowColumns(box);
  page.className = 'q-board nw-board';
  const [read, tws, intls, sport, foot] = parts;
  kitUI.board({ phone: parts.filter(Boolean), cols3: [[read, foot], [tws, sport], [intls]], cols2: [[read, tws], [intls, sport, foot]] }, page);
}

// One outlet's sheet.
export function openOutlet(id) {
  const o = outletOf(id);
  if (!o) return;
  kitUI.usageCount?.('outlet', id);
  const places = SPORTS.has(id)
    ? [cell({ title: W('運動媒體', 'Sports outlet'), value: W('不排藍綠左右', 'On no side') })]
    : o.region === 'tw'
      ? [
          cell({ title: W('藍綠', 'Blue–green'), value: placeWord('tw', o.tw, lang) }),
          cell({ title: W('統獨', 'Unification–independence'), value: placeWord('cs', o.cs, lang) })
        ]
      : [
          cell({ title: W('左右', 'Left–right'), value: o.kind === 'state' || SPORTS.has(o.id) ? W('不適用', 'Not placed') : placeWord('lr', o.lr, lang) }),
          o.cs != null ? cell({ title: W('統獨', 'Unification–independence'), value: placeWord('cs', o.cs, lang) }) : null
        ].filter(Boolean);
  const why = o.basis.map(k => BASIS[k]).filter(Boolean).map(b => cell({ title: en ? b.en : b.zh, href: b.url || '', chevron: Boolean(b.url) }));
  for (const c of why) if (c.tagName === 'A') Object.assign(c, { target: '_blank', rel: 'noopener' });
  const stories = state.page ? storiesWith(state.page, id) : [];
  const body = h('div', { class: 'nw-outlet' }, [
    h('div', { class: 'nw-outlet-head' }, [outletMark(id, 56), h('span', {}, [h('b', { text: outletName(id) }), h('small', { text: en ? o.owner.en : o.owner.zh })]), followPill(followKey('o', id))]),
    list(places, { head: W('位置', 'Place') }),
    SPORTS.has(id) ? null : list(why, { head: W('依據', 'Why'), foot: o.weak ? W('沒有研究評過這家，依擁有者和公開立場判斷，依據較弱。', 'No study has rated it: placed by owner and stated stance, weaker evidence.') : '' }),
    // (The count the rows shown: 自由時報's said 「最近的 183 則」 over twelve, 11-12.)
    stories.length ? section(W(`最近的 ${Math.min(12, stories.length)} 則`, `${Math.min(12, stories.length)} recent stories`), [storyList(stories.slice(0, 12), s => openStory(s.id, { list: stories }))], { shd: true }) : null
  ]);
  sheet({ title: outletName(id), cls: 'nw-outlet-sheet', body: [body] });
}
