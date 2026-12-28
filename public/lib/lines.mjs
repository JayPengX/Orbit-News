// The headline a reader sees, in the story's own language: the news desk's
// editor's (Orbit-Core builders/news-edit.js: who did what, plain, no loaded
// words; Jay 12-15 "better headlines and short clear content"), else the
// outlets' own. The outlets' headlines stay each theirs in the sheet.
// A world story read in Chinese (12-28, Jay: "改成中文"): the editor's Chinese title and points
// (`tz`, `pz`, written with its English); the outlets' own words stay as they wrote them.
// (The page's language, as app.mjs sets it; none, a test's: English, as before.)
export const zhReader = () => !String(globalThis.document?.documentElement?.lang || 'en').startsWith('en');
const inZh = story => story?.region === 'intl' && zhReader() && Boolean(story.ai?.tz);
export function titleOf(story) {
  if (inZh(story)) return { text: story.ai.tz, lang: 'zh-Hant' };
  return { text: story.ai?.t || story.title, lang: story.region === 'intl' ? 'en' : 'zh-Hant' };
}

// The story's points, the editor's two or three facts ([] before it has written them).
const clean = list => (Array.isArray(list) ? list.filter(p => typeof p === 'string' && p) : []);
export const pointsOf = story => (inZh(story) && clean(story.ai.pz).length ? clean(story.ai.pz) : clean(story?.ai?.p));
// The language the points are in.
export const pointsLang = story => (inZh(story) || story?.region !== 'intl' ? 'zh-Hant' : 'en');

// The one line under a title (the lead card, 影音): the editor's first point,
// else the outlet's own summary.
export const lineOf = story => pointsOf(story)[0] || story.sum || '';
