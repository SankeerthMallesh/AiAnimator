// 2.5: the Director - separate 3D and Blocky presets, a lens/angle/move with a reason for every shot, measured
// colour targets, expression timelines, sound and editing plans, scored concepts and titles, and the grade the
// renderer applies.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRESETS, directorPlan, directorQC, colorPlan, contrast, moodOf, scoreConcept, localConcepts, titleIdeas, planMarkdown, beatOf } from '../../../studio/js/director.js';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
const proj = (engine) => ({ engine, title: 'The forbidden basement', idea: 'a forbidden basement door',
  lines: ['In this town, nobody opens the basement door after midnight.', 'Mia walked down the dark street to the old house.', 'She grabbed the key and opened the basement door.', 'She froze. Her own name was written on the wall.', 'But the handwriting was her grandmother\'s.', 'And the door closed behind her.'],
  scenes: [] });
const withScenes = (p) => { p.scenes = p.lines.map((l, i) => ({ narration: l, duration: [2.4, 3, 3.2, 2.6, 2.8, 3][i], background: i < 2 ? 'blocky main street at night' : 'the basement', lighting: 'cold blue night', characters: i ? ['Mia'] : [] })); return p; };

export const tests = [
  { name: '3D and Blocky are separate presets that share the grammar but not the look', fn: () => {
    const a = PRESETS.cinema, b = PRESETS.blocky;
    assert.notEqual(a.look, b.look); assert.notDeepEqual(a.grade, b.grade); assert.notEqual(a.rig.key, b.rig.key);
    assert.match(b.look, /never smoothed/); assert.match(b.face, /decal/);
    assert.ok(!/roblox|zack/i.test(JSON.stringify(PRESETS)), 'no brand names in the product');
  } },
  { name: 'every shot gets a lens, angle and move with a reason, an easing curve and no back-to-back repeats', fn: () => {
    for (const mode of ['cinema', 'blocky']) {
      const pl = directorPlan(withScenes(proj(mode)));
      assert.equal(pl.shots.length, 6);
      for (const s of pl.shots) { assert.ok([24, 35, 50, 85, 100].includes(s.lens)); assert.ok(s.why && s.ease && s.arc, `shot ${s.n}`); }
      for (let i = 1; i < pl.shots.length; i++) assert.ok(!(pl.shots[i].lens === pl.shots[i - 1].lens && pl.shots[i].angle === pl.shots[i - 1].angle), `shots ${i} and ${i + 1}`);
      assert.equal(pl.shots[4].beat, 'reveal'); assert.match(pl.shots[4].sound.accent, /silence/);
      assert.equal(pl.shots[5].beat, 'ending'); assert.match(pl.shots[5].cut, /black/);
    }
  } },
  { name: 'expressions carry eyes, brows, mouth, head, posture, hands, timing and the transition; Blocky faces stay block faces', fn: () => {
    const c = directorPlan(withScenes(proj('cinema'))), b = directorPlan(withScenes(proj('blocky')));
    const e = c.shots[3].expression;
    assert.equal(e.emotion, 'surprise');
    for (const k of ['eyes', 'brows', 'mouth', 'head', 'posture', 'hands', 'anticipation', 'hold', 'into']) assert.ok(e[k], k);
    assert.match(b.shots[3].expression.eyes, /eye blocks/); assert.match(b.shots[3].expression.mouth, /decal/);
    assert.match(b.shots[3].expression.anticipation, /snap/, 'a deliberate comic snap in Blocky');
    assert.ok(c.shots[2].steps.some((x) => x.action === 'grip and turn' || x.action === 'grip'), 'the interaction is animated step by step');
  } },
  { name: 'colour: HEX palettes per mode and mood with measured saturation and subject contrast', fn: () => {
    assert.equal(moodOf('In this town nobody goes out after midnight; a secret door'), 'mystery');
    assert.equal(moodOf('The battle began with cannon fire'), 'danger');
    assert.equal(contrast('#000000', '#ffffff'), 21);
    for (const mode of ['cinema', 'blocky']) for (const mood of ['warm', 'mystery', 'danger', 'wonder', 'history']) {
      const c = colorPlan(mode, mood);
      assert.ok(Object.values(c.palette).every((h) => /^#[0-9A-F]{6}$/i.test(h)));
      assert.ok(c.checks.every(([ok]) => ok), `${mode}/${mood}: ${c.checks.filter(([ok]) => !ok).map((x) => x[1]).join('; ')}`);
    }
  } },
  { name: 'QC flags what the plan can check and lists what only the preview can', fn: () => {
    const p = withScenes(proj('cinema')); p.scenes[0].duration = 4.5; p.scenes[1].duration = 0.9;
    const q = directorQC(directorPlan(p));
    assert.ok(q.items.some(([lv, m]) => lv === 'warn' && /first shot/i.test(m)));
    assert.ok(q.items.some(([lv, m]) => lv === 'warn' && /too short/.test(m)));
    assert.ok(q.preview.some((x) => /clipping/.test(x)) && q.preview.some((x) => /flicker/.test(x)) && q.preview.some((x) => /floating/.test(x)));
  } },
  { name: 'concepts: five, scored on eight criteria (40 total); titles: five with a recommendation', fn: () => {
    for (const mode of ['cinema', 'blocky']) {
      const list = localConcepts(mode, 'the clock tower');
      assert.equal(list.length, 5);
      const s = scoreConcept(list[0]); assert.equal(s.rows.length, 8); assert.ok(s.total > 0 && s.total <= 40);
    }
    const t = titleIdeas(withScenes(proj('blocky')));
    assert.ok(t.list.length >= 4 && t.list.length <= 5); assert.ok(t.list.some((x) => x.title === t.recommended));
  } },
  { name: 'the plan exports A-N and the renderer applies the grade', fn: () => {
    const p = withScenes(proj('blocky')), pl = directorPlan(p);
    const md = planMarkdown(p, pl, titleIdeas(p), directorQC(pl));
    for (const h of 'ABCDEFGHIJKLMN') assert.match(md, new RegExp(`## ${h}\\. `), h);
    assert.equal(beatOf('Nothing much happened.', 0, 3), 'establish');
    assert.match(read('explainer/js/z3d/film.js'), /gradeFilter\(grade\)/);
    assert.match(read('explainer/js/drawn.js'), /grade: this\.grade/);
    assert.match(read('studio/js/app.js'), /grade: p\.scenes\?\.length \? directorPlan/);
    assert.match(read('explainer/js/app.js'), /loomy\.studio\.grade/);
  } },
];
