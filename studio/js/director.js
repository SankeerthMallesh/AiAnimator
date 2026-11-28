// The Director: turns a project's approved scenes into a full production plan for its mode (lens, angle, camera
// move with its easing, colour palette with HEX and measured targets, lighting rig, expression timeline,
// interactions, voice, sound, editing, render spec), plus a concept lab (5 concepts, scored) and 5 titles.
// Rule-based and deterministic so it always works without the AI writer; every choice carries its reason.
// 3D mode and Blocky mode have separate presets: they share the cinematic grammar, never the look.
import { words, content } from './util.js';
import { decompose } from './actions.js';
import { scoreHook } from './story.js';
import { askJSON } from './ai.js';
import { eraOf, ERAS } from '../../shared/eramusic.js';

// ---------- presets ----------
const LENS = {
  24: 'wide establishing: the place, its scale and who is in it',
  35: 'natural storytelling: the character in their space',
  50: 'balanced: conversations and handling objects',
  85: 'close-up: the face and the emotion',
  100: 'insert: the detail that matters, background compressed',
};
export const PRESETS = {
  cinema: {
    name: 'Cinematic 3D', look: 'an animated feature film: believable proportions, physical materials, depth of field',
    lensBias: { establish: 24, action: 35, talk: 50, emotion: 85, detail: 100, scale: 24, reveal: 85, ending: 35 },
    grade: { sat: 1.08, con: 1.07, bri: 1.0, vig: 0.24 },
    targets: { satMin: 35, satMax: 70, lumMin: 18, lumMax: 82, subjectContrast: 3 },
    rig: { key: 'warm key 45° off camera, 3:1 key-to-fill', fill: 'soft bounce fill from the camera side', rim: 'cool rim behind the subject to separate it from the background', ambient: 'low sky ambient plus ambient occlusion in corners and under props', practical: 'lamps, screens and windows in frame motivate the key', shadows: 'soft area-light shadows with contact shadows under feet and objects', extra: 'shallow depth of field on 85/100 mm shots; reflections on glass and metal' },
    face: 'full facial rig: eyelids, brows, cheeks, lips; micro-movements between beats',
    motion: 'realistic weight; squash and stretch only in comic beats and kept subtle',
    voice: { type: 'warm documentary narrator', pitch: 'mid-low', texture: 'clean, close-mic, slight breath', wpm: 160 },
    music: 'documentary strings and a light curious pulse; a riser into each reveal',
  },
  blocky: {
    name: 'Cinematic Blocky', look: 'a block-built animated film: cube heads, block bodies, block-built world; geometry never smoothed',
    lensBias: { establish: 24, action: 35, talk: 50, emotion: 50, detail: 85, scale: 24, reveal: 50, ending: 35 },
    grade: { sat: 1.16, con: 1.05, bri: 1.03, vig: 0.18 },
    targets: { satMin: 45, satMax: 80, lumMin: 20, lumMax: 85, subjectContrast: 3 },
    rig: { key: 'hard directional key at 40° so every block face reads as a different tone', fill: 'cool fill at 1/4 of the key so the shadow faces keep their colour', rim: 'warm or cool rim on cube edges to cut the silhouette from the town', ambient: 'ambient occlusion where blocks meet (that is what makes block worlds look solid)', practical: 'window, lamp-post and screen lights as glowing blocks', shadows: 'crisp stepped shadows that follow the block geometry; contact shadow under each character', extra: 'no heavy depth of field: block shapes must stay readable; light fog for depth layers' },
    face: 'decal faces: eye blocks move and squash, brows tilt as flat bars, mouth swaps between shapes',
    motion: 'game-style rhythm with real anticipation and follow-through; snappy but never robotic; limbs swing as rigid blocks',
    voice: { type: 'storyteller with a hushed suspense edge', pitch: 'mid', texture: 'intimate, slightly dry', wpm: 150 },
    music: 'suspense drone, music box and ticking clock; a hit on every rule break',
  },
  stick: {
    name: '2.5D Stickman', look: 'flat stickmen with thick outlines inside dimensional 3D places',
    lensBias: { establish: 24, action: 35, talk: 50, emotion: 85, detail: 100, scale: 24, reveal: 85, ending: 35 },
    grade: { sat: 1.1, con: 1.06, bri: 1.02, vig: 0.2 },
    targets: { satMin: 40, satMax: 78, lumMin: 18, lumMax: 85, subjectContrast: 3 },
    rig: { key: 'warm key on the set', fill: 'soft fill', rim: 'rim on the set props', ambient: 'ambient occlusion on the set', practical: 'set lamps', shadows: 'soft drop shadow under each stickman', extra: 'parallax between the flat figures and the 3D set' },
    face: 'drawn eyes, brows and mouth', motion: 'clear key poses, cartoon timing',
    voice: { type: 'curious explainer', pitch: 'mid', texture: 'clean', wpm: 165 }, music: 'playful curious pulse',
  },
};
const preset = (id) => PRESETS[id] || PRESETS.cinema;

// ---------- palettes (HEX), one per mood and mode ----------
const PAL = {
  cinema: {
    mystery: { dominant: '#1E2A44', secondary: '#3C5A80', accent: '#F2A541', background: '#121826', character: '#E8C9A5', highlight: '#FFE3B3', shadow: '#0A0E18' },
    warm: { dominant: '#C9874A', secondary: '#7A9A6E', accent: '#2F7FD1', background: '#F1DDB8', character: '#B5483C', highlight: '#FFF3DC', shadow: '#3A2618' },
    danger: { dominant: '#5A1F1F', secondary: '#2E3440', accent: '#FF4A3D', background: '#1A1414', character: '#D9C2A7', highlight: '#FFB27A', shadow: '#0B0707' },
    wonder: { dominant: '#1C4E80', secondary: '#21A0A0', accent: '#F7C548', background: '#0E2238', character: '#F2E6D8', highlight: '#C9F2FF', shadow: '#06111D' },
    history: { dominant: '#8C6A43', secondary: '#4E5D4A', accent: '#B23A2E', background: '#D8C3A0', character: '#2C3E66', highlight: '#F6E7C8', shadow: '#2B1F14' },
  },
  blocky: {
    mystery: { dominant: '#2B3A67', secondary: '#4F6D7A', accent: '#FFC845', background: '#1B2140', character: '#4DA3FF', highlight: '#FFE9A8', shadow: '#0D1024' },
    warm: { dominant: '#F2A65A', secondary: '#7BC67B', accent: '#3D7BFF', background: '#FFE0B0', character: '#C93A47', highlight: '#FFF6E0', shadow: '#5A3A22' },
    danger: { dominant: '#7A1E2C', secondary: '#3A3A50', accent: '#FF3B3B', background: '#1E1420', character: '#5BC0EB', highlight: '#FF9F80', shadow: '#0E0810' },
    wonder: { dominant: '#4A7FD4', secondary: '#7A55C9', accent: '#F2B83A', background: '#14213D', character: '#E8692E', highlight: '#CDEBFF', shadow: '#0A1020' },
    history: { dominant: '#A0724B', secondary: '#5F7A4E', accent: '#D7263D', background: '#E6D2AE', character: '#2E5EAA', highlight: '#FFF1D6', shadow: '#3A2A1A' },
  },
};
PAL.stick = PAL.cinema;
const MOODS = [
  ['danger', /\b(war|battle|fire|explod\w*|kill\w*|dead|death|danger\w*|attack\w*|blood|scream\w*|bomb|gun|musket|trapped|disaster|panic\w*)\b/i],
  ['mystery', /\b(night|midnight|secret|forbidden|nobody|no one|hidden|vanish\w*|disappear\w*|dark|shadow|basement|curse\w*|strange|mystery|rule|law)\b/i],
  ['wonder', /\b(space|planet|star|science|cell|body|brain|atom|lake|ocean|invent\w*|discover\w*|machine|computer|electric\w*|light)\b/i],
  ['history', /\b(1[0-9]{3}|century|king|queen|empire|ancient|war of|general|soldier|colonial|medieval|pharaoh|roman)\b/i],
];
/** the dominant mood of the script: the family with the most matches ("warm" when nothing stands out) */
export function moodOf(text) {
  let best = 'warm', n = 0;
  for (const [m, re] of MOODS) { const c = (String(text).match(new RegExp(re.source, 'gi')) || []).length; if (c > n) { n = c; best = m; } }
  return best;
}

// ---------- colour measurement (so the targets are numbers, not adjectives) ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export function hsl(h) {
  const [r, g, b] = rgb(h), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { s: Math.round(s * 100), l: Math.round(l * 100) };
}
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** WCAG contrast ratio between two colours (1-21) */
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 10) / 10; };

/** the palette and grade for a mode and mood, with measured numbers and whether they meet the targets */
export function colorPlan(mode, mood) {
  const pr = preset(mode), pal = (PAL[mode] || PAL.cinema)[mood] || PAL.cinema.warm, t = pr.targets;
  const sats = ['dominant', 'secondary', 'accent', 'character'].map((k) => hsl(pal[k]).s);
  const avgSat = Math.round(sats.reduce((a, b) => a + b, 0) / sats.length);
  const subj = contrast(pal.character, pal.background);
  const grade = { ...pr.grade };
  if (mood === 'mystery') { grade.sat = +(grade.sat - 0.08).toFixed(2); grade.bri = +(grade.bri - 0.03).toFixed(2); grade.vig += 0.06; }
  if (mood === 'danger') { grade.con = +(grade.con + 0.04).toFixed(2); grade.vig += 0.04; }
  if (mood === 'wonder') grade.sat = +(grade.sat + 0.04).toFixed(2);
  return {
    mood, palette: pal, grade, avgSat, subjectContrast: subj,
    checks: [
      [avgSat >= t.satMin && avgSat <= t.satMax, `Average saturation ${avgSat}% (target ${t.satMin}-${t.satMax}%)`],
      [subj >= t.subjectContrast, `Character vs background contrast ${subj}:1 (target at least ${t.subjectContrast}:1, so the subject separates)`],
      [hsl(pal.shadow).l >= 3, `Shadow colour lightness ${hsl(pal.shadow).l}% (above 3% keeps shadow detail; not crushed)`],
      [hsl(pal.highlight).l <= 96, `Highlight lightness ${hsl(pal.highlight).l}% (below 96% keeps highlight detail)`],
    ],
    rules: ['Same palette and grade for every shot of one place and time of day.', `Grade: saturation ×${grade.sat}, contrast ×${grade.con}, brightness ×${grade.bri}, vignette ${Math.round(grade.vig * 100)}%.`, `Picture luminance stays between ${t.lumMin}% and ${t.lumMax}% except practical lights and the accent.`, 'The accent colour is reserved for what the viewer must look at (the key, the button, the rule).'],
  };
}

// ---------- beats: what each scene is for ----------
const RE = {
  reveal: /\b(but|turns out|actually|secret|realiz\w*|discover\w*|found|truth|twist|until|except|here's the|you see)\b/i,
  emotion: /\b(scared|afraid|terrif\w*|shock\w*|froze|scream\w*|cried|tears|laugh\w*|happy|angry|panic\w*|gasp\w*|smil\w*|confus\w*|couldn't believe|stunned|nervous)\b/i,
  detail: /\b(key|button|note|letter|newspaper|map|coin|ticket|lever|screen|phone|handle|lock|book|photo|clock|switch|bean|cell|gear)\b/i,
  scale: /\b(\d[\d,.]*|million|billion|thousand|huge|giant|entire|whole|room-sized|miles|tons)\b/i,
  talk: /\b(said|says|told|asked|whisper\w*|shout\w*|yell\w*|explain\w*|"|')/i,
  action: /\b(walk\w*|ran|run\w*|went|climb\w*|open\w*|grab\w*|pick\w*|push\w*|pull\w*|carr\w*|dug|dig\w*|built|drove|threw|jump\w*|snuck|crept|enter\w*)\b/i,
};
export function beatOf(text, i, n) {
  if (i === 0) return /^in this town\b/i.test(text) ? 'establish' : RE.scale.test(text) ? 'scale' : RE.action.test(text) ? 'action' : 'establish';
  if (i === n - 1) return 'ending';
  for (const k of ['reveal', 'emotion', 'detail', 'scale', 'talk', 'action']) if (RE[k].test(text)) return k;
  return i === 1 ? 'establish' : 'action';
}
const ANGLE = {
  establish: ['high three-quarter wide', 'shows the whole place and where everyone stands'],
  scale: ['low angle', 'makes the size or the number feel big'],
  action: ['eye-level three-quarter', 'reads the action clearly, hands and object in frame'],
  talk: ['over-the-shoulder', 'puts us in the conversation, one face at a time'],
  emotion: ['eye-level close-up', 'the face carries the moment'],
  detail: ['insert, slightly high', 'the object the story turns on fills the frame'],
  reveal: ['low-angle close-up, then a reverse on what is seen', 'the realisation, then what caused it'],
  ending: ['high angle pulling out', 'the character small in the consequence'],
};
const MOVE = {
  establish: ['slow push-in', 'easeInOutSine', 'opens wide, drifts 8% closer, settles on the main character'],
  scale: ['crane up', 'easeOutCubic', 'starts at ground level, rises to reveal the size, holds'],
  action: ['side tracking with 0.25 s lag', 'easeInOutCubic', 'leads the character slightly, matches their speed, eases out when they stop'],
  talk: ['locked off, tiny drift', 'linear (0.5%/s)', 'holds on the speaker; cut on the reply'],
  emotion: ['slow push-in', 'easeInOutQuad', 'starts at a medium close-up, ends tight on the eyes as the expression peaks'],
  detail: ['macro slide', 'easeOutQuart', 'slides along the object and lands on the important part'],
  reveal: ['snap zoom then hold', 'easeOutExpo (4 frames)', 'a quick punch-in on the realisation, a still hold, then the reverse'],
  ending: ['pull-out reveal', 'easeInOutSine', 'starts close, pulls back to show the consequence, holds one beat'],
};
const ORBIT = ['gentle orbit', 'easeInOutSine', 'arcs 15° around the subject to show depth, ends square to the lens'];

// ---------- expressions ----------
const EMO = [
  ['fear', /\b(scared|afraid|terrif\w*|danger\w*|trapped|panic\w*|scream\w*)\b/i], ['surprise', /\b(shock\w*|froze|gasp\w*|suddenly|stunned)\b/i],
  ['realization', /\b(realiz\w*|discover\w*|found|turns out|understood|truth)\b/i], ['disbelief', /\b(couldn't believe|impossible|no way|unbelievable)\b/i],
  ['suspicion', /\b(suspic\w*|secret|forbidden|watch\w*|follow\w*|snuck|crept|nobody)\b/i], ['excitement', /\b(million|rich|won|celebrat\w*|cheer\w*|excit\w*)\b/i],
  ['happiness', /\b(happy|smil\w*|laugh\w*|joy|love)\b/i], ['frustration', /\b(angry|frustrat\w*|fail\w*|again|refus\w*)\b/i],
  ['confusion', /\b(confus\w*|why|strange|weird|didn't know)\b/i], ['curiosity', /./],
];
const FACE = {
  curiosity: ['toward the object, small saccades', 'one brow slightly up', 'closed, corners neutral', 'tilts 10°', 'leans in', 'one hand rises toward the object'],
  confusion: ['flick between two points', 'brows pinch, one higher', 'small open "huh"', 'tilts 15° the other way', 'weight back', 'palm up, fingers loose'],
  surprise: ['wide, pupils small', 'brows shoot up', 'drops open', 'jerks back', 'whole body recoils a step', 'hands spring up'],
  excitement: ['wide and bright', 'brows high', 'big open smile', 'nods fast', 'bounces on the toes', 'fists pump'],
  fear: ['wide, darting to the threat', 'brows up and together', 'tight, corners pulled down', 'pulls in', 'hunches, steps back', 'hands up to the chest'],
  disbelief: ['stare, slow blink', 'brows up, held', 'half open', 'slow shake', 'freezes', 'hands drop to the sides'],
  frustration: ['narrow, glare', 'brows down hard', 'clenched, lips pressed', 'drops forward', 'shoulders up', 'fists or hand on the forehead'],
  happiness: ['soft, slightly closed by the smile', 'brows relaxed up', 'warm smile', 'small tilt', 'open and loose', 'relaxed, open palms'],
  suspicion: ['narrow, side glance', 'one brow down', 'flat line, pursed', 'turns slightly away, eyes stay', 'still, weight back', 'arms fold or hand hides something'],
  realization: ['fix on one point, then widen', 'brows lift slowly', 'opens slightly, "oh"', 'lifts slowly', 'straightens', 'hand rises to the mouth or points'],
};
const BLOCKY_FACE = { eyes: (x) => `eye blocks ${x.replace(/pupils small/, 'pupils shrink to single pixels')}`, brows: (x) => `brow bars ${x}`, mouth: (x) => `mouth decal swaps to ${x}` };
export function emotionOf(text) { return EMO.find(([, re]) => re.test(text))[0]; }

// ---------- sound ----------
const AMBIENCE = [[/town|street|square|road/i, 'town room tone: distant wind, a far dog, lamp hum'], [/basement|cellar|vault|cell|prison/i, 'low room tone, drips, distant creaks'], [/forest|woods|field|farm|plantation/i, 'wind in leaves, birds, insects'], [/factory|machine|workshop|computer|lab/i, 'machine hum, fans, relays clicking'], [/battle|war|army/i, 'distant cannon, shouts, horses'], [/space|planet|orbit/i, 'deep sub drone (space is silent: designed sound)'], [/ocean|lake|river|sea/i, 'water lapping, wind over water'], [/diner|kitchen|restaurant/i, 'clatter, fryer sizzle, murmur'], [/school|hall|office/i, 'room tone, fluorescent buzz, footsteps far off'], [/./, 'soft room tone matched to the place']];
const ambienceOf = (t) => AMBIENCE.find(([re]) => re.test(t))[1];

// ---------- the plan ----------
/** the full production plan for a project. Uses only what the project holds; nothing is invented about results. */
export function directorPlan(p, cast = []) {
  const mode = p.engine || 'cinema', pr = preset(mode), sc = p.scenes || [];
  const text = (p.lines || []).join(' ') || sc.map((s) => s.narration).join(' ');
  const mood = p.director?.mood || moodOf(`${p.title} ${text}`);
  const color = colorPlan(mode, mood);
  let t = 0, prevActor = '', last = null, orbitUsed = false;
  const shots = sc.map((s, i) => {
    const beat = beatOf(s.narration, i, sc.length), dur = Number(s.duration) || 3;
    let lens = pr.lensBias[beat], angle = ANGLE[beat], move = MOVE[beat];
    if (last && last.lens === lens && last.beat === beat) { // never the same lens and angle twice in a row
      lens = lens >= 50 ? 35 : 50;
      if (!orbitUsed && beat === 'action') { move = ORBIT; orbitUsed = true; } else angle = [`${angle[0]} from the opposite side`, `${angle[1]}; the reverse side keeps the cut fresh`];
    }
    const plan = decompose(s, mode === 'stick' ? 'stick' : mode, cast, prevActor); prevActor = plan.actor;
    const emo = emotionOf(s.narration), f = FACE[emo];
    const face = mode === 'blocky' ? { eyes: BLOCKY_FACE.eyes(f[0]), brows: BLOCKY_FACE.brows(f[1]), mouth: BLOCKY_FACE.mouth(f[2]) } : { eyes: f[0], brows: f[1], mouth: f[2] };
    const snap = /surprise|disbelief/.test(emo) && mode === 'blocky';
    const hold = Math.round(Math.min(1.4, dur * 0.4) * 10) / 10;
    const foley = [...new Set(plan.steps.map((x) => x.sfx).filter(Boolean))];
    if (plan.steps.some((x) => /walk|run|approach/.test(x.action))) foley.unshift(mode === 'blocky' ? 'blocky footsteps (soft plastic taps on block ground)' : 'footsteps matched to the surface');
    const next = sc[i + 1];
    const shared = next ? content(s.narration).filter((w) => content(next.narration).includes(w) && RE.detail.test(w)) : [];
    const cut = !next ? 'hold 0.5 s on the final image, then cut to black' : shared.length ? `match cut on the ${shared[0]}` : RE.action.test(next.narration) ? 'cut on the action (as the hand or foot moves)' : beatOf(next.narration, i + 1, sc.length) === 'emotion' ? 'reaction cut to the face' : (next.background && next.background !== s.background) ? `sound bridge: the next place's ambience starts 0.3 s early` : 'straight cut';
    const energy = i === 0 ? 8 : beat === 'reveal' ? 9 : beat === 'ending' ? 5 : beat === 'emotion' ? 7 : beat === 'detail' ? 6 : 5;
    const shot = {
      n: i + 1, start: +t.toFixed(1), end: +(t + dur).toFixed(1), narration: s.narration, beat, lens, lensUse: LENS[lens],
      angle: angle[0], why: angle[1], move: move[0], ease: move[1], arc: move[2], place: s.background || '', light: s.lighting || '',
      expression: { emotion: emo, ...face, head: f[3], posture: f[4], hands: f[5], anticipation: snap ? 'none: a deliberate snap reaction (comic beat, 2 frames)' : '0.2 s small counter-move before the expression', hold: `${hold} s`, into: i + 1 < sc.length ? `eases into "${emotionOf(sc[i + 1].narration)}" over 0.3 s` : 'holds to the end' },
      steps: plan.steps, actor: plan.actor,
      sound: { ambience: ambienceOf(`${s.background} ${s.narration}`), foley, accent: beat === 'reveal' ? 'impact hit + 0.4 s of silence just before it' : beat === 'detail' ? 'close contact sound on the object' : i === 0 ? 'hook whoosh into a hit on the first word' : '' },
      voice: { energy, note: i === 0 ? 'start mid-sentence energy, no warm-up' : beat === 'reveal' ? 'pause 0.4 s before, then lower and slower on the key words' : beat === 'ending' ? 'slower, let the last word land' : beat === 'emotion' ? 'colour the line with the character\'s feeling' : 'conversational, keep moving' },
      cut,
    };
    last = { lens, beat }; t += dur;
    return shot;
  });
  return {
    mode, preset: pr, mood, color, shots, total: +t.toFixed(1),
    lighting: pr.rig,
    voice: { ...pr.voice, pronunciation: 'proper nouns and numbers said slowly and clearly; dates as people say them ("seventeen seventy-five")', rhythm: 'short lines, a breath at each full stop, never the same intensity twice in a row', curve: shots.map((s) => s.voice.energy) },
    music: { bed: eraOf(`${p.title} ${text}`) ? `${ERAS[eraOf(`${p.title} ${text}`)].label.replace('History: ', '')}: era music the renderer plays automatically for this history topic` : pr.music, levels: 'narration peaks around -6 dBFS; music 18-20 dB under the voice; foley 8-12 dB under the voice; one full silence before the reveal', cues: shots.filter((s) => s.beat === 'reveal' || s.n === 1 || s.beat === 'ending').map((s) => `${s.start}s ${s.beat === 'reveal' ? 'riser cuts out, hit' : s.n === 1 ? 'cold open: hit on frame 1, bed fades in under the hook' : 'resolve chord, tail rings out'}`) },
    editing: [`${shots.length} shots, average ${(t / Math.max(1, shots.length)).toFixed(1)} s (aim 1.5-3.5 s; holds only on reveals and the ending).`, 'First frame shows the most interesting picture; no title card, no intro.', 'Every object interaction gets an insert (100 mm in 3D, 85 mm in Blocky).', 'Reaction cuts after every surprise; match cuts when two shots share an object.', 'Sound leads picture by 2-4 frames on place changes.'],
    render: { final: '1080×1920 (9:16), 30 fps, H.264 MP4, AAC 48 kHz', preview: 'First render the 720p preview (Quality: 720p · fastest) and watch it all the way through. Fix the shots the QC list flags, then render 1080p.', grade: color.grade },
  };
}

/** checks the plan can make before rendering, and the ones only the preview can answer (said, not hidden) */
export function directorQC(plan) {
  const out = [], sh = plan.shots;
  sh.forEach((s, i) => {
    const d = s.end - s.start;
    if (d < 1.2) out.push(['warn', `Shot ${s.n} is ${d.toFixed(1)} s: too short to read the action.`]);
    if (d > 5 && !['reveal', 'ending'].includes(s.beat)) out.push(['warn', `Shot ${s.n} is ${d.toFixed(1)} s: split it or add a cutaway.`]);
    if (i && sh[i - 1].lens === s.lens && sh[i - 1].angle === s.angle) out.push(['warn', `Shots ${s.n - 1} and ${s.n} use the same lens and angle.`]);
    if (s.steps.some((x) => x.object && /grip|press|transfer|bite|lift/.test(x.action)) && s.lens < 85 && !sh[i + 1]?.beat?.match(/detail/)) out.push(['info', `Shot ${s.n}: a hand touches an object; an insert close-up would help.`]);
  });
  if (!sh.slice(0, 3).some((s) => s.lens === 24)) out.push(['warn', 'No wide establishing shot in the first three shots.']);
  if (sh.length && sh[0].end - sh[0].start > 3) out.push(['warn', 'The first shot is over 3 s: the hook should change picture within 2 s.']);
  plan.color.checks.forEach(([ok, msg]) => out.push([ok ? 'ok' : 'warn', msg]));
  if (!out.some((x) => x[0] === 'warn')) out.unshift(['ok', 'The shot plan passes its checks.']);
  return { items: out, preview: ['Character looks the same in every shot', 'Proportions stay correct (no stretched limbs; block shapes stay square in Blocky)', 'Feet touch the ground; no floating objects', 'No clipping through walls, props or other characters', 'No flicker between frames', 'Hands meet objects at the moment of contact', 'Voice and captions in sync', 'Nothing important cut off at the top or bottom of the 9:16 frame'] };
}

// ---------- concepts and titles ----------
const TWIST = /\b(but|until|except|turns out|secret|only|never|nobody|last|real reason)\b/i;
const VISUAL = /\b(town|tower|vault|basement|lake|factory|machine|battle|street|forest|space|lab|door|room|city|mine|train|bridge|clock|light|fire|water)\b/i;
const INTERACT = /\b(open|key|button|door|letter|note|map|lever|box|phone|book|coin|grab|press|dig|build|carry)\w*\b/i;
const MOVEY = /\b(run|chase|climb|fall|walk|follow|race|escape|fly|drive|sneak)\w*\b/i;
/** scores a concept on the 8 criteria (0-5 each, 40 total). It measures how the idea is built, not views. */
export function scoreConcept(c) {
  const all = `${c.title} ${c.logline} ${c.hook} ${c.firstShot || ''}`;
  const h = scoreHook(c.hook || c.title, c.logline);
  const em = EMO.slice(0, -1).filter(([, re]) => re.test(all)).length;
  const rows = [
    ['Originality', h.rows[2][1], h.rows[2][2]],
    ['First-second hook', Math.round(h.total / 5), `hook rubric ${h.total}/25`],
    ['Visual appeal', Math.min(5, 1 + (all.match(new RegExp(VISUAL.source, 'gi')) || []).length), 'places and things you can picture'],
    ['Story clarity', words(c.logline).length <= 35 ? 5 : words(c.logline).length <= 50 ? 3 : 1, `${words(c.logline).length}-word logline`],
    ['Expression opportunities', Math.min(5, 1 + em * 2), em ? `${em} distinct emotions` : 'no clear emotional beat'],
    ['Camera movement opportunities', Math.min(5, 1 + (all.match(new RegExp(MOVEY.source, 'gi')) || []).length * 2), 'movement the camera can follow'],
    ['Interaction opportunities', Math.min(5, 1 + (all.match(new RegExp(INTERACT.source, 'gi')) || []).length * 2), 'objects characters handle'],
    ['Replay potential', TWIST.test(all) ? 4 + (/\?/.test(all) ? 1 : 0) : 1, TWIST.test(all) ? 'has a twist or a hidden rule' : 'no twist yet'],
  ];
  return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
}
/** five concepts from the AI writer, scored; Loomy's own templates when the writer is unavailable */
export async function concepts(mode, idea) {
  const sys = `You are the creative director of a ${preset(mode).name} animation channel making vertical Shorts. Pitch five ORIGINAL concepts (no existing films, games, characters or brands). Each needs a strong first-second visual event, a clear problem, rising stakes, a visual surprise and a payoff. ${mode === 'blocky' ? 'Fictional block-world town stories; suitable for all ages.' : 'True, checkable facts only when the concept is educational.'} Answer JSON: {"concepts":[{"title":"","logline":"","hook":"first spoken line","firstShot":"what we see in the first second"}]}`;
  let list, source = 'ai';
  try { list = (await askJSON(sys, `Idea or topic: ${idea || 'your choice'}`, { temperature: 0.95, max_tokens: 1600 })).concepts; } catch (e) { list = null; source = e.message; }
  if (!Array.isArray(list) || list.length < 3) { list = localConcepts(mode, idea); source = source === 'ai' ? 'local' : source; }
  const scored = list.slice(0, 5).map((c) => ({ title: String(c.title || ''), logline: String(c.logline || ''), hook: String(c.hook || ''), firstShot: String(c.firstShot || ''), score: scoreConcept(c) }));
  return { list: scored.sort((a, b) => b.score.total - a.score.total), source };
}
export function localConcepts(mode, idea) {
  const x = String(idea || (mode === 'blocky' ? 'the clock tower' : 'an everyday machine')).replace(/\.$/, '');
  return mode === 'blocky' ? [
    { title: `The rule about ${x}`, logline: `In this town nobody may go near ${x} after dark, until the youngest kid finds a key that only fits its door.`, hook: `In this town, nobody goes near ${x} after dark.`, firstShot: `A lamp flickers out on ${x} and every window in town slams shut.` },
    { title: 'The last house on the street', logline: 'Every family leaves one light on for a neighbour nobody has seen, until a boy follows the light and opens the door.', hook: 'In this town, every house leaves one light on for someone nobody has ever seen.', firstShot: 'A row of block houses, one window glowing in each.' },
    { title: 'The town that forgot Tuesday', logline: 'Nobody remembers Tuesdays, so a girl hides a note to herself and finds out who erases the day.', hook: 'In this town, nobody remembers what happened on Tuesday.', firstShot: 'A calendar page tears itself out and blows down the street.' },
    { title: 'The mayor\'s second shadow', logline: 'The mayor casts two shadows, and the new kid is the only one who sees the second one move on its own.', hook: 'In this town, the mayor has two shadows. Only one of them is his.', firstShot: 'The mayor waves; one shadow waves back late.' },
    { title: 'Quiet hour', logline: 'At noon the whole town must be silent for one hour; a dropped tray breaks the rule and the ground starts to shake.', hook: 'In this town, if anyone makes a sound at noon, the ground answers.', firstShot: 'A tray of cups wobbles on the edge of a table at 11:59.' },
  ] : [
    { title: `What's inside ${x}?`, logline: `We fly inside ${x} and follow one part as it does the job nobody notices.`, hook: `There's a part inside ${x} that moves faster than you can see.`, firstShot: `A camera dives through the casing of ${x} into moving parts.` },
    { title: `The accident that made ${x}`, logline: `A mistake in a workshop became ${x}, but only because one person noticed it.`, hook: `${x} exists because somebody made a mistake.`, firstShot: 'A beaker tips over on a cluttered workbench.' },
    { title: `${x} at a giant scale`, logline: `We shrink a person to the size of a cell and walk them through ${x}.`, hook: 'If you were this small, this is what you would see.', firstShot: 'A person shrinks in a flash and lands on a huge surface.' },
    { title: 'The number nobody believes', logline: `One true number about ${x} sounds impossible until we show it at real scale.`, hook: `The real number behind ${x} sounds made up.`, firstShot: 'A giant number slams onto the screen over a city skyline.' },
    { title: `How ${x} almost failed`, logline: `The first version of ${x} nearly ended in disaster, and the fix is still inside the one you use.`, hook: `The first ${x} almost blew up.`, firstShot: 'Sparks fly from an early prototype as an engineer dives for cover.' },
  ];
}
/** five title ideas from the project's own words, scored with the hook rubric; the best is recommended */
export function titleIdeas(p) {
  const hook = (p.lines || [])[0] || p.title || '', topic = (p.title || p.idea || 'this').replace(/[.?!]+$/, '');
  const key = content(hook).slice(0, 3).join(' ');
  const list = [topic, hook.length <= 70 ? hook : `${hook.slice(0, 66).replace(/\s+\S*$/, '')}…`, `Why ${topic.charAt(0).toLowerCase()}${topic.slice(1)}?`, `Nobody expected this about ${key || topic}`, `The real reason behind ${topic.charAt(0).toLowerCase()}${topic.slice(1)}`]
    .map((t) => String(t).replace(/\?\?$/, '?').slice(0, 80)).filter((t, i, a) => t && a.indexOf(t) === i);
  const scored = list.map((t) => ({ title: t, score: scoreHook(t, (p.lines || []).join(' ')).total, chars: t.length }));
  const best = [...scored].sort((a, b) => (b.score - (b.chars > 60 ? 3 : 0)) - (a.score - (a.chars > 60 ? 3 : 0)))[0];
  return { list: scored, recommended: best?.title || '' };
}
export const MOODS_LIST = ['warm', 'mystery', 'danger', 'wonder', 'history'];

/** the whole plan as Markdown (sections A-N), for the package and for copying */
export function planMarkdown(p, plan, titles, qc) {
  const c = plan.color, L = [];
  L.push(`# ${p.title}: director's plan`, `Mode: ${plan.preset.name} · ${plan.preset.look} · mood: ${plan.mood} · ${plan.shots.length} shots · ${plan.total} s`, '');
  const pick = p.director?.concept;
  L.push('## A. Concept', pick ? `**${pick.title}**: ${pick.logline} (score ${pick.score?.total ?? '-'}/40)` : (p.idea || p.title), '');
  L.push('## B. Hook', `"${(p.lines || [])[0] || ''}"`, `First shot: ${plan.shots[0] ? `${plan.shots[0].lens} mm ${plan.shots[0].angle}, ${plan.shots[0].move}` : '-'}`, '');
  L.push('## C. Narration', ...(p.lines || []).map((l, i) => `${i + 1}. ${l}`), '');
  L.push('## D. Timestamped scenes');
  plan.shots.forEach((s) => L.push(`- **${s.start}-${s.end}s · shot ${s.n} (${s.beat})** "${s.narration}" · ${s.place}`));
  L.push('', '## E. Expressions and movement');
  plan.shots.forEach((s) => { const e = s.expression; L.push(`- Shot ${s.n} · ${s.actor}: **${e.emotion}** · eyes ${e.eyes}; brows ${e.brows}; mouth ${e.mouth}; head ${e.head}; posture ${e.posture}; hands ${e.hands}; anticipation ${e.anticipation}; hold ${e.hold}; then ${e.into}`); s.steps.forEach((x) => L.push(`  - ${x.start}-${x.end}s ${x.action}: body ${x.body}; hands ${x.hands}; legs ${x.legs}${x.object ? `; object ${x.object}` : ''}`)); });
  L.push('', '## F. Environment and objects');
  plan.shots.forEach((s) => L.push(`- Shot ${s.n}: ${s.place || '-'} · light: ${s.light || '-'} · objects: ${[...new Set(s.steps.map((x) => x.object).filter(Boolean))].join('; ') || '-'}`));
  L.push('', '## G. Camera: lens, angle, movement');
  plan.shots.forEach((s) => L.push(`- Shot ${s.n}: ${s.lens} mm (${s.lensUse}) · ${s.angle}: ${s.why} · ${s.move}, ${s.ease}: ${s.arc}`));
  L.push('', '## H. Colour grading', ...Object.entries(c.palette).map(([k, v]) => `- ${k}: ${v}`), ...c.checks.map(([ok, m]) => `- [${ok ? 'x' : ' '}] ${m}`), ...c.rules.map((r) => `- ${r}`), '');
  L.push('## I. Lighting and shadows', ...Object.entries(plan.lighting).map(([k, v]) => `- ${k}: ${v}`), '');
  L.push('## J. Voice direction', `- ${plan.voice.type}; pitch ${plan.voice.pitch}; ${plan.voice.texture}; about ${plan.voice.wpm} words a minute`, `- ${plan.voice.pronunciation}`, `- ${plan.voice.rhythm}`, ...plan.shots.map((s) => `- Shot ${s.n}: energy ${s.voice.energy}/10, ${s.voice.note}`), '');
  L.push('## K. Sound and music', `- Music: ${plan.music.bed}`, `- Levels: ${plan.music.levels}`, ...plan.music.cues.map((x) => `- Cue ${x}`), ...plan.shots.map((s) => `- Shot ${s.n}: ambience ${s.sound.ambience}; foley ${s.sound.foley.join(', ') || '-'}${s.sound.accent ? `; ${s.sound.accent}` : ''}`), '');
  L.push('## L. Editing', ...plan.editing.map((x) => `- ${x}`), ...plan.shots.map((s) => `- After shot ${s.n}: ${s.cut}`), '');
  L.push('## M. Rendering', `- Final: ${plan.render.final}`, `- Preview: ${plan.render.preview}`, `- Grade applied by the Loomy renderer: saturation ×${c.grade.sat}, contrast ×${c.grade.con}, brightness ×${c.grade.bri}, vignette ${Math.round(c.grade.vig * 100)}%`, ...qc.items.map(([lv, m]) => `- ${lv === 'ok' ? '[x]' : '[ ]'} ${m}`), '- Check in the preview:', ...qc.preview.map((x) => `  - [ ] ${x}`), '');
  L.push('## N. Titles', ...titles.list.map((t) => `- ${t.title} (hook rubric ${t.score}/25)`), `- **Recommended: ${titles.recommended}**`);
  return L.join('\n');
}
