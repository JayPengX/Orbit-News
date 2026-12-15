// The headline a reader sees, in the story's own language: the news desk's
// editor's (Orbit-Core builders/news-edit.js: who did what, plain, no loaded
// words; Jay 12-15 "better headlines and short clear content"), else the
// outlets' own. The outlets' headlines stay each theirs in the sheet.
export function titleOf(story) {
  return { text: story.ai?.t || story.title, lang: story.region === 'intl' ? 'en' : 'zh-Hant' };
}

// The story's points, the editor's two or three facts ([] before it has written them).
export const pointsOf = story => (Array.isArray(story?.ai?.p) ? story.ai.p.filter(p => typeof p === 'string' && p) : []);

// The one line under a title (the lead card, 影音): the editor's first point,
// else the outlet's own summary.
export const lineOf = story => pointsOf(story)[0] || story.sum || '';
