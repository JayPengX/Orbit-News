// 11-17 round 4: the app's own wiring, read from its source (the boot and its
// events need a browser; these lines are what the fixes rest on).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The older stories were read once a session: a story that left the front
// while News stayed open in Orbit was in neither copy, and a link to it from
// Securities or Law said 「這則新聞已經不在了」 though past.json had it.
test('the older stories are read again once the front has moved on', () => {
  const shell = readFileSync(new URL('../public/shell.mjs', import.meta.url), 'utf8');
  const line = shell.match(/export const pastOld = (\(\) => .*);/)[1];
  const state = { past: null, pastFor: null, page: { built: 1 } };
  const pastOld = new Function('state', `return ${line}`)(state);
  assert.equal(pastOld(), false, 'nothing read yet: not old, just unread');
  Object.assign(state, { past: { tw: [] }, pastFor: 1 });
  assert.equal(pastOld(), false, 'read beside this front');
  state.page = { built: 2 };
  assert.equal(pastOld(), true, 'the front moved on');
});

// The English sheet named every law in Chinese (勞動基準法): the builder
// carries the ministry's English name (`ne`, Orbit-Core news-laws.js).
