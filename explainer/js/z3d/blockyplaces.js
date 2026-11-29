// 2.7: which block world a scene plays in, and what the background people do there. Plain data and rules
// (no three.js), so the shot planner, the sound and the unit tests can use it.
const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
export const OUTDOOR = ['town', 'park', 'snow', 'school', 'square', 'city', 'forest', 'beach', 'desert', 'farm', 'castle', 'harbor', 'mine'];
export const ROOMS = ['house', 'classroom', 'diner', 'lab', 'hospital', 'shop', 'office', 'prison', 'bank', 'museum'];
export const WORLDS = [...OUTDOOR, ...ROOMS];

// ---------- which world a scene plays in ----------
const FROM_MAP = { cell: 'prison', cellblock: 'prison', banklobby: 'bank', vault: 'bank', spacecabin: 'lab', spacetoilet: 'lab', control: 'lab', cockpit: 'lab', classroom: 'classroom', office: 'office', kitchen: 'house', diner: 'diner', livingroom: 'house', bedroom: 'house', hospital: 'hospital', lab: 'lab', courtroom: 'office', museum: 'museum', castle: 'castle', shop: 'shop', tunnel: 'mine', trench: 'park', battlefield: 'park', camp: 'forest', beach: 'beach', desert: 'desert', farm: 'farm', railroad: 'desert', minecamp: 'mine', road: 'city', car: 'city' };
const WORDS = [
  ['mine', /\b(mine|mines|miners?|cave|caves|tunnel|underground|basement|cellar|gold rush)\b/i], ['prison', /\b(prison|jail|cell|inmates?|guards?|escape[ds]?)\b/i],
  ['bank', /\b(bank|vault|robbery|robbers?|teller|safe)\b/i], ['hospital', /\b(hospital|doctor|nurse|patient|sick|surgery)\b/i],
  ['classroom', /\b(class|classroom|teacher|lesson|students?|homework|exam)\b/i], ['school', /\b(school|playground|recess)\b/i],
  ['lab', /\b(lab|laborator\w*|scientists?|experiment|invent\w*|machine|computer|robot)\b/i], ['diner', /\b(diner|restaurant|cafe|café|burger|pizza|waiter|cook|kitchen)\b/i],
  ['shop', /\b(shop|store|market|sell\w*|bought|buy|cashier)\b/i], ['office', /\b(office|boss|meeting|desk|company|court|judge)\b/i],
  ['museum', /\b(museum|statue|painting|artifact|exhibit)\b/i], ['house', /\b(house|home|my room|his room|her room|bedroom|living room|sofa|couch|family|parents|grandma|grandpa)\b/i],
  ['castle', /\b(castle|king|queen|knights?|kingdom|throne|princess|prince|dragon)\b/i], ['farm', /\b(farm|farmer|barn|cows?|crops?|chickens?|harvest|fields?)\b/i],
  ['harbor', /\b(harbou?r|dock|boats?|ship|sailors?|lighthouse|fisherm[ae]n|pier)\b/i], ['beach', /\b(beach|ocean|sea|waves|island|sand castle)\b/i],
  ['desert', /\b(desert|cactus|dunes?|oasis|camel)\b/i], ['forest', /\b(forest|woods|trees|camp\w*|bears?|wolf|wolves|hike|cabin)\b/i],
  ['snow', /\b(snow\w*|winter|ice|frozen|blizzard|igloo)\b/i], ['city', /\b(city|downtown|skyscraper|traffic|cars?|taxi|apartment)\b/i],
  ['square', /\b(square|fountain|clock tower|mayor|town hall|festival|crowd)\b/i], ['park', /\b(park|picnic|garden|playground)\b/i],
];
const HOME = ['town', 'square', 'city', 'park', 'forest', 'harbor', 'farm'];
/** the story's own outdoor place: what its first lines or title talk about, else one picked by the story (stable per story) */
export function homeWorld(text, seed = 1) {
  const hit = WORDS.find(([w, re]) => OUTDOOR.includes(w) && re.test(text || ''));
  return hit ? hit[0] : HOME[Math.abs(seed) % HOME.length];
}
/** the world for one shot: the 3D map it names, else a place its line names, else the story's home world */
export function worldFor(spec, home = 'town') {
  if (spec.map && FROM_MAP[spec.map]) return FROM_MAP[spec.map];
  const hit = WORDS.find(([, re]) => re.test(spec.line || ''));
  if (hit) return hit[0];
  if (spec.set === 'room') return 'house';
  if (spec.set === 'lab') return 'lab';
  if (spec.set === 'snow') return 'snow';
  if (spec.set === 'beach' || spec.set === 'desert') return spec.set;
  return home;
}

// ---------- background people: never just standing around ----------
const OUT_JOBS = ['walk', 'walk', 'talkpair', 'sweep', 'dig', 'wave', 'carry', 'look', 'cheer', 'phone'];
const IN_JOBS = ['walk', 'talkpair', 'press', 'read', 'phone', 'clap', 'sweep', 'look'];
const KIND_JOBS = { farm: ['dig', 'carry', 'walk', 'sweep'], mine: ['dig', 'carry', 'walk', 'look'], diner: ['eat', 'drink', 'talkpair', 'walk'], shop: ['carry', 'press', 'walk', 'talkpair'], lab: ['press', 'read', 'look', 'walk'], classroom: ['read', 'write', 'talkpair', 'walk'], harbor: ['carry', 'walk', 'look', 'wave'], castle: ['salute', 'walk', 'talkpair', 'look'], beach: ['wave', 'cheer', 'walk', 'look'] };
/** a plan for n background people in a world: what each does and where */
export function extrasPlan(world, n, seed) {
  const r = rng(seed * 13 + 5), ud = world.userData || {}, jobs = KIND_JOBS[world.name] || (ud.indoor ? IN_JOBS : OUT_JOBS), out = [];
  const lanes = ud.lanes || [[-9, -7.5], [9, -11]], work = (ud.work || []).slice();
  for (let i = 0; i < n; i++) {
    const job = jobs[Math.floor(r() * jobs.length)];
    if (job === 'walk') { const [a, b] = r() < 0.5 ? lanes : [lanes[1], lanes[0]]; out.push({ job, from: a, to: b, speed: 0.9 + r() * 0.5, phase: r() }); continue; }
    const spot = work.length ? work.splice(Math.floor(r() * work.length), 1)[0] : [(r() < 0.5 ? -1 : 1) * (3 + r() * 4), -4 - r() * 5];
    if (job === 'talkpair') { out.push({ job: 'talk', at: [spot[0] - 0.55, spot[1]], ry: 1.2 }, { job: 'talk', at: [spot[0] + 0.55, spot[1]], ry: -1.2 }); i++; continue; }
    out.push({ job, at: spot, ry: (r() - 0.5) * 1.4 + (spot[0] > 0 ? -0.5 : 0.5) });
  }
  return out.slice(0, n);
}
/** where a planned person is and faces at time t (walkers loop along their lane) */
export function extraAt(e, t) {
  if (e.job !== 'walk') return { x: e.at[0], z: e.at[1], ry: e.ry, moving: false };
  const [x0, z0] = e.from, [x1, z1] = e.to, len = Math.hypot(x1 - x0, z1 - z0) || 1, u = ((t * e.speed * 1.2) / len + e.phase) % 1;
  return { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, ry: Math.atan2(x1 - x0, z1 - z0), moving: true };
}
