// 2.7: the block world has nineteen places (not one land for every story), people in the background doing
// things in Blocky and 3D, and a busier 3D world.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUTDOOR, ROOMS, worldFor, homeWorld, extrasPlan, extraAt } from '../../../explainer/js/z3d/blockyplaces.js';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
export const tests = [
  { name: 'nine new outdoor worlds and ten rooms', fn: () => {
    for (const w of ['square', 'city', 'forest', 'beach', 'desert', 'farm', 'castle', 'harbor', 'mine']) assert.ok(OUTDOOR.includes(w), w);
    assert.equal(ROOMS.length, 10);
  } },
  { name: 'each shot plays where its line says, else in the story\'s own home world', fn: () => {
    assert.equal(worldFor({ line: 'Deep in the mine, Leo found a door.' }, 'town'), 'mine');
    assert.equal(worldFor({ line: 'At the dock, the ship was waiting.' }, 'town'), 'harbor');
    assert.equal(worldFor({ line: 'The knights guarded the castle gate.' }, 'town'), 'castle');
    assert.equal(worldFor({ line: 'Mom was cooking in the kitchen.' }, 'town'), 'diner');
    assert.equal(worldFor({ map: 'cell', line: '' }, 'town'), 'prison');
    assert.equal(worldFor({ map: 'farm', line: '' }, 'town'), 'farm');
    assert.equal(worldFor({ line: 'Nothing happened for a while.' }, 'forest'), 'forest');
    const homes = new Set(Array.from({ length: 14 }, (_, i) => homeWorld('In this town, nobody whistles.', i)));
    assert.ok(homes.size >= 5, `stories without a named place spread over ${homes.size} worlds`);
  } },
  { name: 'background people do things and walkers move along their lane', fn: () => {
    const world = { name: 'farm', userData: { indoor: false, lanes: [[-9, -7], [9, -9]], work: [[-4, -5], [4, -6], [-6, -9]] } };
    const plan = extrasPlan(world, 5, 3);
    assert.equal(plan.length, 5);
    assert.ok(plan.every((e) => e.job && e.job !== 'stand'));
    const w = extrasPlan({ userData: { lanes: [[-9, -7], [9, -9]], work: [] } }, 1, 1)[0];
    const job = { job: 'walk', from: [-9, -7], to: [9, -9], speed: 1, phase: 0 };
    const a = extraAt(job, 0), b = extraAt(job, 3);
    assert.ok(a.moving && Math.abs(b.x - a.x) > 1, 'walkers walk');
    assert.ok(w.job);
    for (const e of plan.filter((x) => x.at)) assert.ok(Math.abs(e.at[0]) > 1.5 || e.at[1] < -3, 'nobody stands in the lead\'s spot');
  } },
  { name: 'both renderers use them', fn: () => {
    const ab = read('explainer/js/z3d/autoblocky.js'), a3 = read('explainer/js/z3d/auto3d.js'), dr = read('explainer/js/drawn.js');
    assert.match(ab, /buildWorld\(kind/); assert.match(ab, /extrasPlan\(world/);
    assert.match(a3, /people\._extras/); assert.match(a3, /function flock/);
    assert.match(dr, /loadExtras\(3/);
  } },
];
