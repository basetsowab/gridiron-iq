import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));

test('all 32 franchises are fully configured', () => {
  const teams = read('../public/feeds/teams.json').items;
  const logos = read('../../../pipelines/team_logos.json');
  assert.deepEqual(Object.keys(logos).sort(), teams.map((t) => t.id).sort());
  assert.equal(teams.length, 32);
  for (const team of teams) {
    for (const key of ['name', 'conference', 'division', 'color', 'secondaryColor', 'accentColor']) assert.ok(team[key], `${team.id} ${key}`);
    assert.equal(team.logoUrl, logos[team.id]);
    if (team.logoUrl) assert.ok(!team.logoUrl.startsWith('http://') && !team.logoUrl.startsWith('/'));
  }
});
