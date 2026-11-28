// 2.6: era music for history videos (medieval, jazz age, Greek, Roman, church choir); everything else keeps the
// usual score.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { eraOf, ERAS } from '../../../shared/eramusic.js';
import { MOODS as M3 } from '../../../explainer/js/presets.js';
import { MOODS as MC } from '../../../cartoon/js/presets.js';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
export const tests = [
  { name: 'the script picks the era', fn: () => {
    assert.equal(eraOf('The knights rode to the castle as the Black Death spread.'), 'medieval');
    assert.equal(eraOf('In 1925 Al Capone ran speakeasies during Prohibition.'), 'jazz');
    assert.equal(eraOf('The Spartans held the pass at Thermopylae against the Persians.'), 'greek');
    assert.equal(eraOf('Gladiators fought in the Colosseum while Caesar watched.'), 'roman');
    assert.equal(eraOf('Monks built the cathedral and the pope blessed it.'), 'choir');
  } },
  { name: 'anything that is not one of the eras keeps the usual score', fn: () => {
    for (const t of ['Why some lakes explode.', 'How a microwave heats your food.', 'In this town, nobody sleeps.', 'The miner sold a salted gold mine.']) assert.equal(eraOf(t), null, t);
  } },
  { name: 'both tabs offer Auto (the default) and the five era scores; Auto falls back to Curious', fn: () => {
    for (const M of [M3, MC]) {
      assert.equal(Object.keys(M)[0], 'auto');
      for (const e of Object.keys(ERAS)) assert.equal(M[e]?.era, e);
    }
    for (const t of ['explainer', 'cartoon']) {
      const pl = read(`${t}/js/pipeline.js`), app = read(`${t}/js/app.js`);
      assert.match(pl, /era \? await synthEra\(era, p\.timeline\.total, p\.musicSeed\)/);
      assert.match(pl, /: 'curious'\);/);
      assert.match(app, /m\.label\]\), 'auto'\);/);
    }
  } },
];
