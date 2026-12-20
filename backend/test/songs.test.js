const test = require('node:test');
const assert = require('node:assert/strict');
const SONGS = require('../../web/songs.js');

const parse = (song) => song.notes.split('|').map((bar) => bar.trim().split(/\s+/).map((tok) => {
  const [note, beats] = tok.split(':');
  assert.match(note, /^([A-G][#b]?\d|R)$/, `bad note "${tok}" in ${song.id}`);
  assert.ok(Number(beats) > 0, `bad beats "${tok}" in ${song.id}`);
  return Number(beats);
}));

test('there are five songs with unique ids', () => {
  assert.equal(SONGS.length, 5);
  assert.equal(new Set(SONGS.map((s) => s.id)).size, 5);
});

for (const song of SONGS) {
  test(`${song.title}: every bar adds up to ${song.meter} beats`, () => {
    const bars = parse(song);
    bars.forEach((bar, i) => {
      if (i === 0 && song.pickup) return;
      assert.equal(bar.reduce((a, b) => a + b, 0), song.meter, `bar ${i + 1} of ${song.id}`);
    });
  });
}
