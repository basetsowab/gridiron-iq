import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { NEW_PREFERENCES, parsePreferences, searchPlayers, teamThemeCss } from '../src/lib/onboarding.ts';

const player = (id, name, team, position, jersey) => ({ id, name, team, position, jersey, status: 'active', headshotUrl: null });
const players = [
  player('1', 'A.J. Brown', 'PHI', 'WR', 11),
  player('2', 'Patrick Mahomes', 'KC', 'QB', 15),
  player('3', 'Marquise Brown', 'KC', 'WR', 5),
];
const names = new Map([['KC', 'Kansas City Chiefs'], ['PHI', 'Philadelphia Eagles']]);
const ids = (query, team = null) => searchPlayers(players, query, team, names).map((p) => p.id);

test('search by name, position, number and team', () => {
  assert.deepEqual(ids('mahom'), ['2']);
  assert.deepEqual(ids('aj brown'), ['1']);
  assert.deepEqual(ids('#15'), ['2']);
  assert.deepEqual(ids('wr chiefs'), ['3']);
  assert.deepEqual(ids('phi'), ['1']);
  assert.deepEqual(ids('zzz'), []);
});

test('favorite team players come first, others stay selectable', () => {
  assert.deepEqual(ids('', 'KC'), ['3', '2', '1']);
  assert.deepEqual(ids('brown', 'PHI'), ['1', '3']);
});

test('saved preferences survive bad or missing storage', () => {
  for (const raw of [null, '', 'not json', '5']) assert.deepEqual(parsePreferences(raw), NEW_PREFERENCES);
  assert.deepEqual(parsePreferences('{"done":true,"name":"  Sam ","team":"KC","player":7,"extra":1}'), {
    done: true, name: 'Sam', team: 'KC', player: null,
  });
});

test('all 32 team palettes produce a readable accent', () => {
  const teams = JSON.parse(readFileSync(new URL('../public/feeds/teams.json', import.meta.url))).items;
  assert.equal(teams.length, 32);
  for (const team of teams) {
    const css = teamThemeCss(team.color, team.secondaryColor);
    const lightness = Number(/--primary:\d+ \d+% (\d+)%/.exec(css)?.[1]);
    assert.ok(lightness >= 40, `${team.id} ${css}`);
  }
});
