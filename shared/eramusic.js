// 2.6: era music for history videos, made in the browser (no paid service, no samples, nothing copied): medieval
// (lute, recorder, hurdy-gurdy drone, tabor), 1920s-40s jazz (walking bass, swing ride, brushes, piano, muted
// trumpet), ancient Greek (lyre, aulos, frame drum), Roman (brass fanfare, war drums, low horns) and a church choir
// (four-part "ah" voices and organ in a long cathedral reverb). eraOf() picks one from the script; anything that
// is not one of these eras keeps the usual score.
const SR = 48000;
export const ERAS = {
  medieval: { label: 'History: Medieval (lute, recorder, drums)' },
  jazz: { label: 'History: Jazz age (1920s-40s swing)' },
  greek: { label: 'History: Ancient Greek (lyre, aulos)' },
  roman: { label: 'History: Roman (brass, war drums)' },
  choir: { label: 'History: Church choir (voices, organ)' },
};
const RULES = [
  ['jazz', /\b(19[2-4]\d|192\ds|193\ds|194\ds|twenties|roaring|prohibition|speakeasy|bootleg\w*|al capone|capone|gangsters?|mobsters?|great depression|harlem|new orleans|swing era|big band|jazz|flappers?|dust bowl|world war (ii|2|two)|ww2|pearl harbor|d-day)\b/gi],
  ['medieval', /\b(medieval|middle ages|knights?|castles?|feudal|serfs?|peasants?|vikings?|crusade[rs]?|black death|plague|king arthur|jousts?|1[0-4]\d\d|magna carta|norman|saxons?|sword in the stone)\b/gi],
  ['greek', /\b(ancient greece|greeks?|greek|athens|athenian|sparta|spartans?|olympi(a|cs) in ancient|troy|trojan|socrates|plato|aristotle|alexander the great|zeus|athena|parthenon|odysseus|homer|marathon|archimedes|pythagoras|thermopylae)\b/gi],
  ['roman', /\b(rome|romans?|roman empire|caesar|julius|augustus|nero|caligula|gladiators?|colosseum|legions?|legionar\w*|centurions?|pompeii|vesuvius|senate of rome|carthage|hannibal|spartacus|aqueducts?|praetorian)\b/gi],
  ['choir', /\b(church(es)?|cathedrals?|monks?|monaster\w*|abbey|pope|vatican|christian\w*|christianity|jesus|apostles?|bible|biblical|saints?|reformation|martin luther|notre[- ]dame|pilgrims?|holy|relics?|gregorian|nuns?|convent|sistine|renaissance)\b/gi],
];
/** the era of a script, or null when it is not one of the eras (then the usual score plays) */
export function eraOf(text) {
  const s = String(text || '');
  let best = null, n = 0;
  for (const [era, re] of RULES) { const c = (s.match(re) || []).length; if (c > n) { n = c; best = era; } }
  return best;
}

// ---------- tools ----------
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const MODES = { dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
function rng(seed) { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function impulse(ctx, seconds, decay, rnd) {
  const len = Math.floor(SR * seconds), b = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * (1 - i / len) ** decay; }
  return b;
}
function noiseBuf(ctx, seconds, rnd) { const b = ctx.createBuffer(1, Math.floor(SR * seconds), SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; return b; }
/** a plucked string (Karplus-Strong), one buffer per pitch: lute, lyre, harp */
function pluckBuffer(ctx, midi, seconds, damp, rnd) {
  const f = mtof(midi), N = Math.max(2, Math.round(SR / f)), len = Math.floor(SR * seconds);
  const b = ctx.createBuffer(1, len, SR), d = b.getChannelData(0), ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = rnd() * 2 - 1;
  let p = 0;
  for (let i = 0; i < len; i++) { const nx = (p + 1) % N; const v = ring[p]; ring[p] = damp * 0.5 * (v + ring[nx]); d[i] = v; p = nx; }
  return b;
}

/** one track of `seconds` in the era's style; seeded, so the same video always gets the same music */
export async function synthEra(era, seconds, seed = 1) {
  const rnd = rng(seed), pick = (a) => a[Math.floor(rnd() * a.length)];
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * (seconds + 2)), SR);
  const master = ctx.createGain(); master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(master);
  const room = { medieval: [2.2, 3], jazz: [1.2, 4], greek: [2.6, 2.6], roman: [3, 2.4], choir: [5.5, 1.8] }[era] || [2, 3];
  const rev = ctx.createConvolver(); rev.buffer = impulse(ctx, room[0], room[1], rnd);
  const wet = ctx.createGain(); wet.gain.value = era === 'choir' ? 0.75 : era === 'jazz' ? 0.18 : 0.35; rev.connect(wet).connect(comp);
  const pan = (v) => { const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(comp); p.connect(rev); return p; };
  master.gain.setValueAtTime(0.0001, 0); master.gain.exponentialRampToValueAtTime(0.95, 1.8);
  master.gain.setValueAtTime(0.95, Math.max(2, seconds - 1.6)); master.gain.linearRampToValueAtTime(0.0001, seconds + 1);
  const noise = noiseBuf(ctx, 1, rnd);
  const env = (g, t, a, peak, hold, rel) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.linearRampToValueAtTime(0.0001, t + a + hold + rel); };
  const plucks = new Map();
  const pluck = (dest, t, midi, level, { damp = 0.996, dark = 3200, len = 1.8 } = {}) => {
    const key = `${midi}|${damp}|${len}`;
    if (!plucks.has(key)) plucks.set(key, pluckBuffer(ctx, midi, len, damp, rnd));
    const s = ctx.createBufferSource(); s.buffer = plucks.get(key);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = dark;
    const g = ctx.createGain(); g.gain.value = level;
    s.connect(lp).connect(g).connect(dest); s.start(t); s.stop(t + len);
  };
  const vib = (o, t, end, rate = 5.2, cents = 12) => { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = rate; lg.gain.value = cents; l.connect(lg).connect(o.detune); l.start(t); l.stop(end); };
  /** a breathy wind: recorder (soft) or aulos/shawm (reedy) */
  const wind = (dest, t, midi, dur, level, reedy = false) => {
    const g = ctx.createGain(); env(g, t, reedy ? 0.06 : 0.05, level, Math.max(0.02, dur - 0.15), 0.12); g.connect(dest);
    const o = ctx.createOscillator(); o.type = reedy ? 'sawtooth' : 'triangle'; o.frequency.value = mtof(midi); vib(o, t, t + dur + 0.2, reedy ? 5.6 : 4.8, reedy ? 14 : 8);
    const f = ctx.createBiquadFilter(); f.type = reedy ? 'bandpass' : 'lowpass'; f.frequency.value = reedy ? Math.min(2400, mtof(midi) * 3) : mtof(midi) * 2.5; f.Q.value = reedy ? 1.2 : 0.5;
    o.connect(f).connect(g); o.start(t); o.stop(t + dur + 0.2);
    const b = ctx.createBufferSource(); b.buffer = noise; b.loop = true; const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = mtof(midi) * 2; bf.Q.value = 6;
    const bg = ctx.createGain(); bg.gain.value = reedy ? 0.08 : 0.25; b.connect(bf).connect(bg).connect(g); b.start(t); b.stop(t + dur + 0.2);
  };
  const brass = (dest, t, midi, dur, level) => {
    const g = ctx.createGain(); env(g, t, 0.08, level, Math.max(0.05, dur - 0.2), 0.18); g.connect(dest);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(Math.min(4200, mtof(midi) * 6), t + 0.12); f.frequency.linearRampToValueAtTime(mtof(midi) * 3.5, t + dur);
    for (const d of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(midi); o.detune.value = d; vib(o, t + 0.25, t + dur + 0.3, 5, 6); o.connect(f); o.start(t); o.stop(t + dur + 0.3); }
    f.connect(g);
  };
  /** a choir voice on "ah": a buzz through three vowel formants, several singers slightly apart */
  const FORM = { high: [[800, 1], [1150, 0.5], [2900, 0.25]], low: [[650, 1], [1080, 0.45], [2650, 0.2]], ooh: [[350, 1], [800, 0.35], [2700, 0.08]] };
  const voice = (dest, t, midi, dur, level, kind = 'high', singers = 3) => {
    const g = ctx.createGain(); env(g, t, 0.45, level, Math.max(0.1, dur - 0.6), 0.7); g.connect(dest);
    const sum = ctx.createGain(); sum.gain.value = 1 / singers;
    for (const [fq, a] of FORM[kind]) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = 9; const ag = ctx.createGain(); ag.gain.value = a * 3; sum.connect(bp).connect(ag).connect(g); }
    for (let k = 0; k < singers; k++) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(midi); o.detune.value = (rnd() - 0.5) * 16; vib(o, t + 0.3, t + dur + 0.8, 4.6 + rnd() * 0.8, 10 + rnd() * 8); o.connect(sum); o.start(t); o.stop(t + dur + 0.8); }
  };
  const organ = (dest, t, midis, dur, level) => {
    const g = ctx.createGain(); env(g, t, 0.25, level, Math.max(0.1, dur - 0.3), 0.5); g.connect(dest);
    for (const m of midis) for (const [h, a] of [[1, 1], [2, 0.5], [4, 0.25], [3, 0.15]]) { const o = ctx.createOscillator(); o.frequency.value = mtof(m) * h; const og = ctx.createGain(); og.gain.value = a / midis.length; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.6); }
  };
  const drum = (dest, t, level, { hi = 110, lo = 55, decay = 0.35, slap = 0.4, bp = 180 } = {}) => {
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(hi, t); o.frequency.exponentialRampToValueAtTime(lo, t + decay * 0.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); o.connect(g).connect(dest); o.start(t); o.stop(t + decay + 0.05);
    const n = ctx.createBufferSource(); n.buffer = noise; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = bp; f.Q.value = 1.2;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(level * slap, t + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); n.connect(f).connect(ng).connect(dest); n.start(t); n.stop(t + 0.15);
  };
  const hiss = (dest, t, level, dur, freq, type = 'highpass') => {
    const n = ctx.createBufferSource(); n.buffer = noise; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.9;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f).connect(g).connect(dest); n.start(t); n.stop(t + dur + 0.02);
  };
  /** a melody that moves mostly by step inside the mode and comes home at phrase ends */
  const melody = (n, start = 0) => { const out = []; let d = start; for (let i = 0; i < n; i++) { d += pick([-1, -1, 1, 1, 1, -2, 2, 0, 3, -3]); d = Math.max(-2, Math.min(9, d)); if (i % 8 === 7) d = pick([0, 4, 7]); out.push(d); } return out; };
  const deg = (root, mode, d) => root + MODES[mode][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const L = pan(-0.3), R = pan(0.3), C = pan(0);
  const intro = Math.min(6, seconds * 0.15);

  if (era === 'medieval') {
    const root = pick([50, 52, 55]), mode = 'dorian', bpm = 92 + Math.floor(rnd() * 16), b = 60 / bpm, bar = b * 3; // 6/8, felt in two
    const prog = pick([[0, 6, 0, 4], [0, 3, 6, 0], [0, 4, 3, 6]]), tune = melody(64);
    const dg = ctx.createGain(); dg.gain.value = 0.045; dg.connect(C); // hurdy-gurdy drone: root and fifth
    for (const m of [root - 12, root - 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; vib(o, 0, seconds + 1, 5.8, 5); o.connect(f).connect(dg); o.start(0); o.stop(seconds + 1); }
    for (let i = 0, t = 0; t < seconds; i++, t += bar) {
      const c = prog[Math.floor(i / 2) % prog.length];
      [0, 2, 4, 2, 4, 7].forEach((s, k) => pluck(k % 2 ? R : L, t + k * b / 2, deg(root, mode, c + s), 0.18, { damp: 0.994, dark: 2400 })); // lute
      [[0, 0.28], [1.5, 0.16], [2, 0.2]].forEach(([k, lv]) => t > intro * 0.5 && drum(C, t + k * b, lv, { hi: 220, lo: 140, decay: 0.18, slap: 0.9, bp: 700 })); // tabor
      if (t >= intro) for (let k = 0; k < 3; k++) { const d = tune[(i * 3 + k) % tune.length]; if (rnd() < 0.85) wind(R, t + k * b, deg(root + 12, mode, d), b * 0.95, 0.07); } // recorder
    }
  } else if (era === 'greek') {
    const root = pick([52, 54]), mode = 'phrygian', bpm = 72 + Math.floor(rnd() * 14), b = 60 / bpm, bar = b * 4, tune = melody(48, 2);
    const prog = pick([[0, 6, 5, 6], [0, 3, 1, 0], [0, 6, 3, 1]]);
    const dg = ctx.createGain(); dg.gain.value = 0.03; dg.connect(C); const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(root - 12); o.connect(dg); o.start(0); o.stop(seconds + 1);
    for (let i = 0, t = 0; t < seconds; i++, t += bar) {
      const c = prog[i % prog.length];
      [0, 4, 2, 7, 4, 2, 0, 4].forEach((s, k) => pluck(k % 2 ? R : L, t + k * b / 2, deg(root, mode, c + s), 0.2, { damp: 0.998, dark: 5200, len: 2.4 })); // lyre, bright
      if (t > intro * 0.5) { drum(C, t, 0.3, { hi: 140, lo: 70, decay: 0.4, slap: 0.5, bp: 300 }); drum(C, t + b * 2.5, 0.16, { hi: 260, lo: 180, decay: 0.15, slap: 0.9, bp: 900 }); }
      if (t >= intro) for (let k = 0; k < 2; k++) wind(L, t + k * b * 2, deg(root, mode, tune[(i * 2 + k) % tune.length]), b * 1.9, 0.055, true); // aulos, reedy
    }
  } else if (era === 'roman') {
    const root = pick([45, 47, 48]), mode = pick(['mixolydian', 'minor']), bpm = 96 + Math.floor(rnd() * 14), b = 60 / bpm, bar = b * 4;
    const prog = mode === 'minor' ? pick([[0, 5, 6, 4], [0, 6, 5, 4]]) : pick([[0, 6, 3, 0], [0, 3, 6, 4]]);
    const fan = [[0, 1.5], [4, 0.5], [7, 1], [4, 1], [9, 2], [7, 1.5], [4, 0.5], [7, 2]];
    for (let i = 0, t = 0; t < seconds; i++, t += bar) {
      const c = prog[i % prog.length];
      brass(C, t, deg(root - 12, mode, c), bar * 0.95, 0.05); brass(C, t, deg(root - 12, mode, c + 4), bar * 0.95, 0.035); // low horns
      for (let k = 0; k < 4; k++) drum(C, t + k * b, k % 2 ? 0.22 : 0.4, { hi: 90, lo: 42, decay: 0.55, slap: 0.35, bp: 160 }); // war drums
      if (i % 2) { drum(L, t + b * 3.5, 0.18, { hi: 120, lo: 70, decay: 0.25 }); drum(R, t + b * 3.75, 0.18, { hi: 120, lo: 70, decay: 0.25 }); }
      if (t >= intro && i % 4 < 2) { let tt = t; for (const [d, len] of fan.slice((i % 2) * 4, (i % 2) * 4 + 4)) { brass(R, tt, deg(root + 12, mode, c + d), len * b * 0.92, 0.06); tt += len * b; } } // cornu fanfare
      if (i % 2 === 0) [0, 4, 7].forEach((s, k) => pluck(L, t + b * 2 + k * b / 3, deg(root + 12, mode, c + s), 0.08, { damp: 0.997, dark: 4800 }));
    }
  } else if (era === 'jazz') {
    const key = pick([53, 58, 55]), bpm = 120 + Math.floor(rnd() * 30), b = 60 / bpm, bar = b * 4, sw = b * 2 / 3; // swing eighths
    const CH = [[2, 'm7'], [7, '7'], [0, 'maj7'], [9, '7']]; // ii V I VI
    const Q = { m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11] };
    const prog = pick([CH, [CH[2], CH[3], CH[0], CH[1]]]);
    for (let i = 0, t = 0; t < seconds; i++, t += bar) {
      const [r, q] = prog[i % prog.length], root = key + r - 24, [nr] = prog[(i + 1) % prog.length];
      const walk = [root, root + Q[q][1 + (i % 2)], root + 7, key + nr - 24 + pick([-1, 1, -2])]; // walking bass into the next chord
      walk.forEach((m, k) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m); const g = ctx.createGain(); const tt = t + k * b; g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.2, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.03, tt + b * 0.9); g.gain.linearRampToValueAtTime(0.0001, tt + b); o.connect(g).connect(C); o.start(tt); o.stop(tt + b + 0.02); });
      for (let k = 0; k < 4; k++) { const tt = t + k * b; hiss(R, tt, 0.05, 0.35, 6500); if (k % 2) hiss(R, tt + sw, 0.03, 0.2, 7000); } // ride, swung
      if (t > intro * 0.4) for (const k of [1, 3]) hiss(L, t + k * b, 0.05, 0.22, 2500, 'bandpass'); // brushes on 2 and 4
      for (const at of pick([[0, 1 + 2 / 3], [0.67, 2.67], [1 + 2 / 3, 3]])) Q[q].forEach((iv) => { const m = key + r - 12 + iv + (iv < 5 ? 12 : 0), tt = t + at * b; const o = ctx.createOscillator(); o.frequency.value = mtof(m); const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = mtof(m) * 2; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.028, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.9); o.connect(g); o2.connect(g); g.connect(L); o.start(tt); o2.start(tt); o.stop(tt + 0.95); o2.stop(tt + 0.95); }); // piano comp
      if (t >= intro && i % 4 >= 2) { const sc = Q[q].concat(Q[q].map((x) => x + 12)); for (let k = 0; k < 4; k++) if (rnd() < 0.7) { const g = ctx.createGain(), tt = t + k * b + (k % 2 ? sw : 0); env(g, tt, 0.03, 0.045, b * 0.5, 0.1); const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = mtof(key + r + pick(sc)); vib(o, tt + 0.1, tt + b, 5.5, 18); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 2.5; o.connect(f).connect(g).connect(R); o.start(tt); o.stop(tt + b); } } // muted trumpet
    }
  } else { // choir
    const root = pick([50, 52, 53]), mode = pick(['major', 'minor']), b = 60 / (54 + Math.floor(rnd() * 10)), bar = b * 4;
    const prog = mode === 'major' ? pick([[0, 3, 5, 4], [0, 5, 3, 4], [0, 3, 0, 4]]) : pick([[0, 5, 6, 4], [0, 3, 6, 4]]);
    for (let i = 0, t = 0; t < seconds; i++, t += bar) {
      const c = prog[i % prog.length], chord = [0, 2, 4].map((s) => deg(root, mode, c + s));
      organ(C, t, [chord[0] - 12, ...chord], bar, 0.03);
      voice(L, t, chord[0] - 12, bar, 0.05, 'low', 3); voice(R, t, chord[2] - 12, bar, 0.04, 'low', 3); // basses, tenors
      if (t >= intro * 0.6) voice(L, t, chord[1], bar, 0.045, 'high', 3); // altos
      if (t >= intro) { const top = [chord[2], chord[1] + 12, chord[0] + 12]; voice(R, t, pick(top), bar * 0.5, 0.05, i % 4 === 3 ? 'ooh' : 'high', 4); voice(R, t + bar * 0.5, pick(top), bar * 0.5, 0.05, 'high', 4); } // sopranos
    }
  }
  return ctx.startRendering();
}
