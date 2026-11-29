// 2.8: closer to the reference shorts: white round heads, layered places (canyon railroad with a steam train, a
// gold-rush mine camp, a throne room), shallow focus in close shots and moonlit nights.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS, guessMap, mapFor } from '../../../cartoon/js/maps.js';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
export const tests = [
  { name: 'new places: a canyon railroad and a gold-rush mine camp, picked from the line', fn: () => {
    assert.ok(MAPS.includes('railroad') && MAPS.includes('minecamp'));
    assert.equal(guessMap('The train came around the bend on the old railroad.'), 'railroad');
    assert.equal(guessMap('The prospector salted his claim with gold dust.'), 'minecamp');
    assert.equal(guessMap('Deep underground, the miners kept digging.'), 'tunnel');
    assert.equal(mapFor({ narration: 'He waited at the train station.' }), 'railroad');
  } },
  { name: 'the sets are built with real layers (cliffs, track, locomotive, mine mouth, canopy, throne)', fn: () => {
    const s = read('tools/c3d-src/src/sets.ts');
    for (const k of ['cliff(', 'railroad(', 'locomotive(', 'mineEntrance(', 'canopy(', 'candelabra(', 'horizon(']) assert.ok(s.includes(k), k);
    const built = read('cartoon/js/c3d/cartoon3d.js');
    assert.ok(built.includes('GOLD MINE') && built.includes('minecamp'), 'the engine bundle was rebuilt');
  } },
  { name: 'white heads, shallow focus, and night under a moon', fn: () => {
    assert.match(read('tools/c3d-src/src/toon.ts'), /export const SKIN = "#fbfaf6"/);
    const t = read('tools/c3d-src/src/tmpl.ts');
    assert.match(t, /fov = 34; cInf = 22; break;/); assert.match(t, /fov = 32; cInf = 28; break;/);
    assert.match(read('tools/c3d-src/src/lights.ts'), /night: \{\s+az: 18, el: 8,/);
    assert.match(read('cartoon/js/town.js'), /NIGHT_RE\.test/);
  } },
];
