// 2.9: painted backgrounds behind the drawn cast (one per place and night, from the site's picture service) and real
// CC0 vehicle models; new road and car-interior places.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { guessMap, MAPS } from '../../../cartoon/js/maps.js';
import { mapScenePrompt } from '../../../cartoon/js/images.js';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
export const tests = [
  { name: 'every place has a painted-background description; prompts ask for an empty place, no people, no text', fn: () => {
    for (const m of MAPS) { const p = mapScenePrompt(m); assert.ok(!p.includes(`${m} scene`), `no description for ${m}`); assert.match(p, /no people, no characters/); }
    assert.match(mapScenePrompt('camp', { night: true }), /moonlit night/);
  } },
  { name: 'the video maker paints one background per place and hands them to the engine; the car stays code-built', fn: () => {
    const pl = read('cartoon/js/pipeline.js'), town = read('cartoon/js/town.js'), drv = read('tools/c3d-src/src/driver.ts');
    assert.match(pl, /async townPlates\(\)/); assert.match(pl, /plates: this\.p\.townPlates/);
    assert.match(town, /plate: map && !NO_PLATE\.has\(map\) \? plateKey\(map, sc\) : ''/); assert.match(town, /new Set\(\['car'\]\)/);
    assert.match(drv, /PLATE_D = 38/); assert.match(drv, /c\.visible = !!set && c === set\.root && !plate/);
    assert.match(read('functions/api/[[path]].js'), /Math\.min\(8, Math\.round\(Number\(body\.steps\) \|\| 4\)\)/);
  } },
  { name: 'driving lines go to the road or inside the car; the vehicle models ship with their credits', fn: () => {
    assert.equal(guessMap('He slammed on the brakes.'), 'car');
    assert.equal(guessMap('Why do drivers crash on empty highways?'), 'road');
    for (const n of ['sedan', 'taxi', 'police_car', 'truck', 'van', 'suv', 'tractor']) assert.ok(existsSync(new URL(`../../../cartoon/c3d-assets/models/${n}.glb`, import.meta.url)), n);
    assert.ok(existsSync(new URL('../../../cartoon/c3d-assets/models/CREDITS.md', import.meta.url)));
    assert.ok(read('cartoon/js/c3d/cartoon3d.js').includes('EXIT 12'), 'engine rebuilt');
  } },
];
