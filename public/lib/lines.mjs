// The headline a reader sees: the outlets' own, in its own language.
export function titleOf(story) {
  return { text: story.title, lang: story.region === 'intl' ? 'en' : 'zh-Hant' };
}
