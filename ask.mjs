// What an AI app is told about the news (Orbit-Core's door asks these by name:
// mcp/news.js; run beside it as `orbit-ask-news`, deploy/ask-worker.mjs). The
// app's own search, sides, timeline and picks, said in words. Whose question it
// is never comes here, nothing asked is kept, and no AI is run: the editor's
// titles and points are the ones already written.
import { packJson } from '#kit/orbit.mjs';
import { say, tidy } from '#kit/ask.mjs';
import { OUTLETS, BASIS, SPORTS_OUTLETS, TOPICS, PARTY_WORDS, outletOf, placeWord, sideName, sideOf, topicWord } from '#kit/news-outlets.mjs';
import { REGIONS, bySide, barOf, clipsOf, daysOf, hasStories, cleanPage, isLive, onTopic, relatedOf, sidesTaken, storiesWith, storyById, timelineOf, topicsIn } from './public/lib/stories.mjs';
import { findStories, findOutlets } from './public/lib/search.mjs';
import { followFinds, missedOf, yourStories } from './public/lib/follows.mjs';
import { briefOf } from './public/lib/brief.mjs';
import { balanceOf, leanOf } from './public/lib/reading.mjs';

const TW = 8 * 3_600_000;
const APP = 'https://orbit.jaypengx.com/news/';
const day = at => new Date(at + TW).toISOString().slice(0, 10);
const when = at => (at > 0 ? new Date(at + TW).toISOString().slice(0, 16).replace('T', ' ') : null);
const nameOf = id => (outletOf(id)?.region === 'intl' ? outletOf(id).en || outletOf(id).zh : outletOf(id)?.zh) || id;
const names = { outletName: id => [outletOf(id)?.zh, outletOf(id)?.en].filter(Boolean).join(' '), topicName: (t, r) => `${topicWord(t, 'zh', r)} ${topicWord(t, 'en', r)}` };
const side = s => (s ? `${sideName(s)} ${sideName(s, 'en')}` : '');
const some = (list, n, most = 40) => list.slice(0, Math.max(1, Math.min(most, Number(n) || 10)));

// ---- Reading --------------------------------------------------------------------------
// The page and the older stories kept, each checked once a build.
const read = async (path, ttl) => {
  const raw = await packJson(path, { ttl, timeout: 15_000, valid: hasStories }).catch(() => null);
  if (!raw) throw say('The news can’t be read just now; try again in a minute.');
  if (kept[path]?.raw !== raw) kept[path] = { raw, page: cleanPage(raw) };
  return kept[path].page;
};
const kept = {};
const now = () => read('news/index.json', 120_000);
const past = () => read('news/past.json', 30 * 60_000).catch(() => null);

// ---- In words -------------------------------------------------------------------------
// How many outlets of each side carry it (never for a kind of story sides don't take).
const sidesOf = s => (sidesTaken(s) ? Object.fromEntries(barOf(s).parts.map(p => [side(p.side), p.n])) : null);
const brief = (s, page) =>
  tidy({
    id: s.id,
    title: s.ai?.t || s.title,
    titleZh: s.region === 'intl' ? s.ai?.tz : null,
    points: s.ai?.p,
    summary: s.ai?.p?.length ? null : s.sum,
    region: s.region === 'intl' ? 'world' : 'Taiwan',
    outlets: s.n,
    sides: sidesOf(s),
    leftOutBy: s.blind ? side(s.blind) : null,
    breaking: isLive(s, page?.built) || null,
    updated: when(s.at),
    topics: s.topics.map(t => topicWord(t, 'zh', s.region)),
    url: `${APP}#s=${s.id}`
  });
const link = ([o, title, url, at]) => tidy({ outlet: nameOf(o), title, url, at: when(at) });
const clip = ([o, yt, url, title]) => tidy({ outlet: nameOf(o), title, url: yt ? `https://www.youtube.com/watch?v=${yt}` : url });
const topicId = t => {
  const w = String(t || '').trim().toLowerCase();
  if (!w) return '';
  const hit = TOPICS.find(x => [x.id, topicWord(x.id, 'zh'), topicWord(x.id, 'en').toLowerCase(), topicWord(x.id, 'zh', 'intl'), topicWord(x.id, 'en', 'intl').toLowerCase()].includes(w)) || TOPICS.find(x => topicWord(x.id, 'zh').includes(w) || topicWord(x.id, 'en').toLowerCase().includes(w));
  if (!hit) throw say(`No topic “${t}”. One of: ${TOPICS.map(x => `${x.id} ${topicWord(x.id, 'zh')}`).join(', ')}.`);
  return hit.id;
};

// ---- The questions --------------------------------------------------------------------
// One search over the last 3 days and the older ones kept: headlines, summaries, every outlet's own words.
async function search({ q = '', topic = '', region = '', limit } = {}) {
  const t = topicId(topic);
  if (!String(q).trim() && !t) throw say('Give words or a topic to search for.');
  const [page, old] = await Promise.all([now(), past()]);
  const fits = s => (!t || s.topics.includes(t)) && (!region || s.region === (region === 'world' ? 'intl' : 'tw'));
  const found = String(q).trim()
    ? findStories([page, old], q, names, { most: 1000 }).filter(x => fits(x.story))
    : [page, old].flatMap(p => REGIONS.flatMap(r => onTopic(p?.[r] || [], t))).filter(fits).map(story => ({ story }));
  const outlets = String(q).trim() ? findOutlets(OUTLETS, q) : [];
  return tidy({
    found: found.length,
    stories: some(found, limit).map(x => tidy({ ...brief(x.story, page), foundIn: x.hit ? `${nameOf(x.hit[0])}: ${x.hit[1]}` : null })),
    outlets: outlets.map(id => ({ id, name: nameOf(id) })),
    note: found.length ? null : 'Nothing on it in the stories Orbit keeps (the last 3 days, and the biggest older ones). Try fewer or other words.'
  });
}

// A story in full: its points, every outlet's headline by side, how it went, clips and related ones.
async function story({ id = '', q = '', limit } = {}) {
  const [page, old] = await Promise.all([now(), past()]);
  const s = storyById(page, String(id), old) || (q || id ? findStories([page, old], q || id, names)[0]?.story : null);
  if (!s) throw say('That story isn’t on Orbit News any more, or nothing matches. Search for it by a word in its headline.');
  const sides = bySide(s);
  const taken = sidesTaken(s);
  const each = taken ? Object.entries(sides).filter(([, l]) => l.length).map(([k, l]) => ({ side: k === 'none' ? '中國官媒 China’s state media' : k === 'free' ? '不排立場 On no side' : side(k), count: new Set(l.map(i => i[0])).size, headlines: some(l, limit || 8).map(link) })) : null;
  return tidy({
    ...brief(s, page),
    outletsTitle: s.ai?.t ? s.title : null,
    points: s.ai?.p,
    pointsZh: s.region === 'intl' ? s.ai?.pz : null,
    summary: s.sum ? `${s.sum}（${nameOf(s.sumBy || s.by)}）` : null,
    headlineCount: s.items.length,
    firstReported: when(s.first),
    runningDays: daysOf(s) > 1 ? daysOf(s) : null,
    partiesNamed: (s.parties || []).map(p => PARTY_WORDS[p]?.[0]).filter(Boolean),
    bySide: each,
    headlines: each ? null : some([...s.items].sort((a, b) => b[3] - a[3]), limit || 15).map(link),
    taiwansOutlets: s.tw ? some(s.tw.items, 8).map(link) : null,
    worldsOutlets: s.intl ? some(s.intl.items, 8).map(link) : null,
    timeline: timelineOf(s).map(t => ({ at: when(t.at), outlet: nameOf(t.outlet), title: t.title })),
    clips: s.clips.slice(0, 6).map(clip),
    related: relatedOf(s, [page, old]).map(x => ({ id: x.story.id, title: x.story.ai?.t || x.story.title }))
  });
}

// What the front page picks: five (今天五則), missed (你可能錯過, from which outlets were opened),
// follows (about what's followed), breaking, video, topics (what there is, counted).
//   follow: their follow keys (w: words, t: a topic, o: an outlet); taps: { date: { outlet: times } }; read: ids already opened.
async function pick({ what = 'five', topic = '', region = '', follow = [], taps = {}, read = [], limit } = {}) {
  const page = await now();
  const log = { v: 1, days: taps, read: Object.fromEntries(read.map(id => [id, [Date.now()]])), follow: Object.fromEntries(follow.map(k => [k, 1])) };
  const today = day(Date.now());
  const t = topicId(topic);
  const lists = REGIONS.filter(r => !region || r === (region === 'world' ? 'intl' : 'tw')).flatMap(r => onTopic(page[r], t || 'all'));
  const finds = () => followFinds(log, page, { ...names, topicName: (x, r) => topicWord(x, 'zh', r) });
  const out = list => ({ stories: list.map(x => tidy({ ...brief(x.story, page), because: x.why?.label ? `你追蹤的 ${x.why.label}` : null })) });
  if (what === 'five') return out(briefOf(page, { mine: yourStories(page, { finds: finds(), most: 10 }) }));
  if (what === 'follows') {
    if (!follow.length) return { stories: [], note: 'Nothing is followed in Orbit News yet.' };
    const list = yourStories(page, { finds: finds(), log, most: Math.min(30, Number(limit) || 10), each: 5 });
    return { ...out(list), ...(list.length ? {} : { note: 'Nothing new on what is followed.' }) };
  }
  if (what === 'missed') {
    const reading = REGIONS.map(r => {
      const b = balanceOf(log, r, today);
      const { lean, share } = leanOf(b);
      return tidy({ region: r === 'intl' ? 'world' : 'Taiwan', opened: b.total, sides: b.total ? Object.fromEntries(Object.entries(b.sides).map(([k, n]) => [side(k), n])) : null, mostly: lean ? `${side(lean)} ${Math.round(share * 100)}%` : null });
    });
    const m = missedOf(page, log, today, { most: Math.min(10, Number(limit) || 5) });
    return { reading, ...(m ? { mostlyRead: side(m.lean), theirSideLeftOut: m.stories.map(s => brief(s, page)) } : { note: 'Nothing to point out: too little opened in 30 days, or read evenly from every side.' }) };
  }
  if (what === 'breaking') {
    const list = lists.filter(s => isLive(s, page.built));
    return { ...out(some(list, limit).map(story => ({ story }))), ...(list.length ? {} : { note: 'No breaking news now.' }) };
  }
  if (what === 'video') return { clips: clipsOf(lists, Math.min(30, Number(limit) || 10)).map(x => ({ story: x.story.ai?.t || x.story.title, id: x.story.id, ...clip(x.clip) })) };
  if (what === 'topics') return { topics: Object.fromEntries(REGIONS.map(r => [r === 'intl' ? 'world' : 'Taiwan', topicsIn(page[r]).map(([x, n]) => ({ id: x, name: topicWord(x, 'zh', r), stories: n }))])) };
  throw say('what is one of: five, missed, follows, breaking, video, topics.');
}

// An outlet: who owns it, where it stands and why, what it carries now; or every outlet by where it stands.
async function outlet({ name = '', region = '', limit } = {}) {
  const place = o => (SPORTS_OUTLETS.has(o.id) ? '運動媒體，不排立場 Sports, on no side' : [o.region === 'tw' ? placeWord('tw', o.tw) : placeWord('lr', o.lr), o.region === 'tw' ? placeWord('tw', o.tw, 'en') : placeWord('lr', o.lr, 'en')].join(' '));
  if (!String(name).trim()) {
    const by = {};
    for (const o of Object.values(OUTLETS)) if (!region || o.region === (region === 'world' ? 'intl' : 'tw')) (by[`${o.region === 'intl' ? 'World' : 'Taiwan'}: ${place(o)}`] ||= []).push(`${nameOf(o.id)} (${o.id})`);
    return { outlets: by, basis: 'Taiwan’s by published research; the world’s by AllSides, else Media Bias/Fact Check. A place is the outlet’s as a whole, not each story’s.' };
  }
  const o = outletOf(String(name).trim()) || outletOf(findOutlets(OUTLETS, name, 1)[0]);
  if (!o) throw say(`No outlet “${name}” in Orbit News. Leave the name out for every outlet.`);
  const page = await now().catch(() => null);
  const mine = page ? storiesWith(page, o.id) : [];
  return tidy({
    id: o.id,
    name: nameOf(o.id),
    nameEn: o.en,
    owner: o.owner?.zh,
    ownerEn: o.owner?.en,
    place: place(o),
    side: side(sideOf(o.id, o.region)),
    unificationIndependence: o.cs != null ? `${placeWord('cs', o.cs)} ${placeWord('cs', o.cs, 'en')}` : null,
    why: (o.basis || []).map(k => BASIS[k]).filter(Boolean).map(b => tidy({ says: b.en, source: b.url })),
    weakerEvidence: o.weak || null,
    carriesNow: mine.length,
    stories: some(mine, limit || 6).map(s => ({ id: s.id, title: s.items.find(i => i[0] === o.id)?.[1] || s.title, url: s.items.find(i => i[0] === o.id)?.[2] })),
    url: `${APP}#outlets`
  });
}

export default { search, story, pick, outlet };
