// 2.7: the block world's places. Nine outdoor worlds (square, city, forest, beach, desert, farm, castle, harbor,
// mine) and ten rooms (house, classroom, diner, lab, hospital, shop, office, prison, bank, museum), all built from
// blocks, plus which one a scene plays in and where the background people go (lanes to walk, spots to work).
// The action zone stays clear: nothing tall within 2 m of the lead at the origin; the camera looks from +z.
import * as THREE from 'three';
import { makeWorld, roundBox as box, paintedMat as texMat, plainMat as mat, blockRng as rng, grassMarks, pathMarks } from './blocky.js';
export { OUTDOOR, ROOMS, WORLDS, homeWorld, worldFor, extrasPlan, extraAt } from './blockyplaces.js';

// ---------- building ----------
export function buildWorld(kind, seed = 7) {
  if (['town', 'park', 'snow', 'school', 'studio'].includes(kind)) {
    const g = makeWorld(kind, seed); g.name = kind;
    g.userData = { indoor: false, lanes: [[-9, -7.5], [9, -11]], work: [[-4.5, -5.5], [4.8, -6.5], [-6, -9]], ...g.userData };
    return g;
  }
  const r = rng(seed * 7 + 3), g = new THREE.Group(), ticks = [];
  const add = (geo, m, x, y, z, ry = 0, shadow = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o; };
  const B = (w, h, d, m, x, y, z, ry = 0, rad = 0.05) => add(box(w, h, d, rad), m, x, y + h / 2, z, ry);
  const tiles = (a, b, marks = null, span = [-10, 10, -14, 6]) => {
    const ma = texMat(a, { marks, spots: 1100, spread: 0.06, seed: 21 }), mb = texMat(b, { marks, spots: 1100, spread: 0.06, seed: 22 });
    for (let i = span[0]; i < span[1]; i++) for (let j = span[2]; j < span[3]; j++) add(box(3.96, 0.4, 3.96, 0.03), (i + j) % 2 ? ma : mb, i * 4 + 2, -0.2, j * 4 + 2, 0, false);
  };
  const hills = (cols) => { const hm = cols.map((c, i) => texMat(c, { spots: 600, seed: 31 + i })); for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, R = 62 + r() * 10, w = 18 + r() * 14, h = 6 + r() * 9; add(box(w, h, w * 0.7, 2.5), hm[k % 2], Math.cos(a) * R, h / 2 - 1.5, Math.sin(a) * R - 10, -a, false); } };
  const clouds = () => { const cm = mat('#ffffff', { roughness: 1, emissive: '#5b6f86' }); for (let k = 0; k < 8; k++) { const x = (r() - 0.5) * 80, z = -34 - r() * 45, y = 17 + r() * 10; for (let q = 0; q < 4; q++) { const w = 3 + r() * 4; add(box(w, 1.6 + r() * 1.4, w * 0.7, 0.7), cm, x + (q - 1.5) * 2.4, y + (q % 2) * 0.8, z, 0, false); } } };
  const tree = (x, z, h = 2.4, leaf = '#2f9e41') => { B(0.5, h, 0.5, mat('#7a4f2c'), x, 0, z); B(2.2, 1.4, 2.2, texMat(leaf, { spots: 1200, spread: 0.09, seed: 42 }), x, h - 0.2, z, 0, 0.15); B(1.5, 1.0, 1.5, texMat(shadeHex(leaf, 0.06), { spots: 1200, seed: 43 }), x, h + 1.1, z, 0, 0.15); };
  const pine = (x, z, h = 4) => { B(0.45, h * 0.4, 0.45, mat('#6b4426'), x, 0, z); const lm = texMat('#1f7a3a', { spots: 900, seed: 44 }); for (let k = 0; k < 3; k++) B(2.4 - k * 0.7, 0.9, 2.4 - k * 0.7, lm, x, h * 0.35 + k * 0.85, z, 0, 0.1); };
  const lamp = (x, z, glow = false) => { B(0.14, 3.2, 0.14, mat('#2d3238', { metalness: 0.3, roughness: 0.4 }), x, 0, z, 0, 0.03); B(0.42, 0.42, 0.42, mat('#fff4c2', { emissive: '#ffe08a', emissiveIntensity: glow ? 1.4 : 0.6 }), x, 3.2, z, 0, 0.08); };
  const building = (x, z, w, h, d, col, ry = 0, rows = 0) => {
    const o = B(w, h, d, texMat(col, { spots: 700, spread: 0.05, seed: 61 }), x, 0, z, ry, 0.08);
    const glass = mat('#9fd3f5', { roughness: 0.15, metalness: 0.1, emissive: '#0b2a40' });
    const nr = rows || Math.max(1, Math.floor(h / 1.6)), nc = Math.max(1, Math.floor(w / 1.4));
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const wx = x + (j - (nc - 1) / 2) * (w / nc) * Math.cos(ry), wz = z + d / 2 + 0.04; add(box(0.7, 0.8, 0.08, 0.02), glass, wx, 1.2 + i * 1.6, wz, ry, false); }
    return o;
  };
  const crate = (x, z, s = 0.7, col = '#a0703f') => B(s, s, s, texMat(col, { spots: 500, spread: 0.1, seed: 71 }), x, 0, z, r() * 0.5, 0.04);
  const barrel = (x, z) => { const o = add(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 12), mat('#7a4f2c'), x, 0.45, z); add(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), mat('#3a3a3a', { metalness: 0.5 }), x, 0.7, z); return o; };
  const water = (x, z, w, d, col = '#2f7fc0') => { const m = mat(col, { roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.92 }); const o = add(new THREE.BoxGeometry(w, 0.3, d), m, x, -0.1, z, 0, false); ticks.push((t) => { o.position.y = (o.userData.y ?? -0.1) + Math.sin(t * 1.3) * 0.03; }); return o; };
  let indoor = false, lanes = [[-9, -7.5], [9, -11]], work = [[-4.5, -5.5], [4.8, -6.5], [-6, -9.5]];

  if (kind === 'square') {
    tiles('#c9c2b4', '#bdb5a6', pathMarks); hills(['#4fa64a', '#459a42']); clouds();
    const stone = texMat('#b8b0a2', { spots: 800, seed: 81 });
    B(4.2, 0.6, 4.2, stone, 0, 0, -8.5); water(0, -8.5, 3.6, 3.6, '#4aa3df').userData.y = 0.45; B(0.6, 2.2, 0.6, stone, 0, 0.6, -8.5);
    const spout = add(box(0.9, 0.3, 0.9, 0.1), mat('#bfe6ff', { emissive: '#2a6f9a', transparent: true, opacity: 0.8 }), 0, 2.9, -8.5); ticks.push((t) => { spout.scale.y = 1 + Math.sin(t * 6) * 0.2; });
    B(3, 11, 3, texMat('#d9b48a', { spots: 700, seed: 82 }), 7.5, 0, -16); B(3.4, 1.4, 3.4, mat('#7b4a2a'), 7.5, 11, -16);
    add(new THREE.CylinderGeometry(1.1, 1.1, 0.15, 24), mat('#fffbe8', { emissive: '#665e3d' }), 7.5, 8.8, -14.4).rotation.x = Math.PI / 2;
    const hand = add(box(0.1, 0.8, 0.06, 0.02), mat('#222'), 7.5, 8.8, -14.3, 0, false); ticks.push((t) => { hand.rotation.z = -t * 0.5; });
    const cols = ['#f0e2c8', '#cfe0f0', '#f3c9b9', '#e0d4f0', '#fff1b8'], aw = ['#e5483b', '#2f6fd6', '#3aa357', '#f2c33c'];
    [[-9, -14, 0.2], [-3.5, -17, 0], [-12, -7, 0.9], [12, -7, -0.9]].forEach(([x, z, ry], k) => { building(x, z, 5, 4.5, 4, cols[k % cols.length], ry, 2); B(5.2, 0.15, 1.2, mat(aw[k]), x + Math.sin(ry) * 2.6, 2.4, z + Math.cos(ry) * 2.6, ry); });
    for (const [x, z] of [[-4, -4], [4.2, -4.2]]) { B(2, 0.2, 0.6, mat('#8a5a33'), x, 0.45, z); B(0.15, 0.45, 0.5, mat('#333'), x - 0.8, 0, z); B(0.15, 0.45, 0.5, mat('#333'), x + 0.8, 0, z); }
    for (const [x, z] of [[-6, -3], [6, -3], [-6, -12], [6, -12]]) { B(1.2, 0.6, 1.2, stone, x, 0, z); tree(x, z, 1.4); }
    lamp(-3, -6.5); lamp(3, -6.5);
    lanes = [[-10, -5.5], [10, -11.5]]; work = [[-4.2, -3.6], [4.5, -10.5], [-3, -11]];
  } else if (kind === 'city') {
    tiles('#9aa1a9', '#8d949c', pathMarks); clouds();
    B(80, 0.05, 7, texMat('#3d4148', { spots: 800, seed: 91 }), 0, 0.01, -8, 0, 0.01);
    for (let x = -38; x < 40; x += 4) B(1.8, 0.03, 0.18, mat('#f2f2f2'), x, 0.06, -8, 0, 0.01);
    const cols = ['#c98f6b', '#d9c7a3', '#9fb3c8', '#c7a2a2', '#b8c4a0', '#8fa3b8', '#e0d3bf'];
    for (let x = -30; x < 30;) { const w = 5 + r() * 4, h = 8 + r() * 16; building(x + w / 2, -17 - r() * 2, w, h, 5, cols[Math.floor(r() * cols.length)]); x += w + 0.5; }
    for (let x = -14; x < 16; x += 7) lamp(x + 3.3, -4.2);
    B(0.3, 3, 0.3, mat('#333'), -5, 0, -4.5); ['#e5483b', '#f2c33c', '#3aa357'].forEach((c, k) => B(0.36, 0.36, 0.3, mat(c, { emissive: c, emissiveIntensity: 0.4 }), -5, 2.2 - k * 0.4, -4.3));
    const carCols = ['#e5483b', '#2f6fd6', '#f2c33c', '#ffffff', '#3aa357'];
    for (let k = 0; k < 4; k++) {
      const car = new THREE.Group(), body = mat(carCols[k % carCols.length], { roughness: 0.3, metalness: 0.2 });
      const m1 = new THREE.Mesh(box(2.6, 0.7, 1.3, 0.12), body); m1.position.y = 0.55; const m2 = new THREE.Mesh(box(1.4, 0.6, 1.2, 0.12), mat('#9fd3f5', { roughness: 0.1 })); m2.position.set(-0.1, 1.15, 0);
      car.add(m1, m2); for (const [wx, wz] of [[-0.8, 0.62], [0.8, 0.62], [-0.8, -0.62], [0.8, -0.62]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), mat('#222')); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.28, wz); car.add(w); }
      car.traverse((o) => { o.castShadow = true; }); g.add(car);
      const lane = k % 2 ? -6.8 : -9.2, dir = k % 2 ? 1 : -1, off = k * 17, speed = 5 + k;
      car.rotation.y = dir > 0 ? 0 : Math.PI;
      ticks.push((t) => { car.position.set((((t * speed + off) % 70) - 35) * dir, 0, lane); });
    }
    lanes = [[-10, -4], [10, -3.4]]; work = [[-6.5, -4], [5.5, -4.2], [8, -5]];
  } else if (kind === 'forest') {
    tiles('#4f9a3c', '#478f36', grassMarks); hills(['#2f6e2f', '#2a632a']);
    for (let k = 0; k < 34; k++) { const x = (r() < 0.5 ? -1 : 1) * (3 + r() * 20), z = -2 - r() * 30; (r() < 0.55 ? pine : tree)(x, z, 3 + r() * 3, '#2d8a3c'); }
    B(3.2, 0.5, 0.5, mat('#6b4426'), -4, 0, -5, 0.4); B(0.5, 0.5, 0.5, mat('#6b4426'), -1.2, 0, -9);
    for (let k = 0; k < 8; k++) { const x = (r() - 0.5) * 14, z = -3 - r() * 10; if (Math.abs(x) < 2) continue; B(0.12, 0.25, 0.12, mat('#f3ead8'), x, 0, z, 0, 0.02); B(0.4, 0.18, 0.4, mat('#d8432f'), x, 0.25, z, 0, 0.06); }
    water(6, -10, 3, 30, '#3a8fc9');
    const fire = add(box(0.5, 0.6, 0.5, 0.15), mat('#ffb347', { emissive: '#ff7a1a', emissiveIntensity: 1.6 }), 3.5, 0.3, -5, 0, false); ticks.push((t) => { fire.scale.y = 0.8 + Math.abs(Math.sin(t * 9)) * 0.5; });
    const fl = new THREE.PointLight(0xffa04a, 4, 8, 2); fl.position.set(3.5, 1, -5); g.add(fl);
    lanes = [[-10, -7], [10, -12]]; work = [[3.5, -4.2], [-4.4, -4.6], [-3, -10]];
  } else if (kind === 'beach') {
    tiles('#ead7a4', '#e0cc96', null, [-10, 10, -6, 6]); clouds();
    const sea = water(0, -40, 120, 60, '#2f8fd0'); sea.scale.y = 0.4;
    const foam = add(new THREE.BoxGeometry(120, 0.08, 0.8), mat('#f5fbff'), 0, 0.02, -10, 0, false); ticks.push((t) => { foam.position.z = -10 + Math.sin(t * 0.9) * 0.6; });
    const palm = (x, z) => { for (let k = 0; k < 6; k++) B(0.42, 0.7, 0.42, mat('#8a6a45'), x + k * 0.08, k * 0.7, z, 0, 0.06); const lm = mat('#2f9e41'); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; add(box(2.2, 0.15, 0.6, 0.05), lm, x + 0.48 + Math.cos(a) * 0.9, 4.3, z + Math.sin(a) * 0.9, -a); } };
    palm(-6, -5); palm(7, -7); palm(-11, -9);
    for (const [x, z, c] of [[-3.6, -4, '#e5483b'], [4.2, -3.6, '#2f6fd6']]) { B(0.1, 2.2, 0.1, mat('#eee'), x, 0, z, 0, 0.02); add(new THREE.ConeGeometry(1.4, 0.6, 8), mat(c), x, 2.3, z); B(1, 0.04, 1.8, mat(c === '#e5483b' ? '#f2c33c' : '#ffffff'), x + 0.9, 0, z + 0.4); }
    B(1.6, 0.1, 1.6, mat('#f2f2f2'), 9, 2.4, -6); for (const [x, z] of [[8.3, -6.7], [9.7, -6.7], [8.3, -5.3], [9.7, -5.3]]) B(0.15, 2.4, 0.15, mat('#e5483b'), x, 0, z, 0, 0.02);
    lanes = [[-10, -6.5], [10, -8]]; work = [[-2.8, -4.6], [5.4, -4], [-7, -7.5]];
  } else if (kind === 'desert') {
    tiles('#e2bd85', '#d8b277', pathMarks); hills(['#d4a86c', '#c99c60']); clouds();
    for (let k = 0; k < 10; k++) { const x = (r() - 0.5) * 50, z = -12 - r() * 30; B(8 + r() * 8, 1.4 + r() * 2, 6, texMat('#dcb37a', { spots: 600, seed: 101 }), x, -0.4, z, r(), 1); }
    const cactus = (x, z, h = 2.4) => { const cm = texMat('#3f8f46', { spots: 500, seed: 102 }); B(0.5, h, 0.5, cm, x, 0, z, 0, 0.12); B(0.9, 0.4, 0.4, cm, x - 0.45, h * 0.45, z, 0, 0.1); B(0.4, 0.9, 0.4, cm, x - 0.75, h * 0.45, z, 0, 0.1); B(0.4, 0.7, 0.4, cm, x + 0.45, h * 0.6, z, 0, 0.1); };
    cactus(-4.5, -5); cactus(5, -7, 3); cactus(-9, -11, 2.8); cactus(10, -13);
    for (let k = 0; k < 9; k++) { const x = (r() < 0.5 ? -1 : 1) * (3 + r() * 10), z = -3 - r() * 15; B(0.6 + r(), 0.4 + r() * 0.5, 0.6 + r(), texMat('#a07850', { spots: 500, seed: 103 }), x, 0, z, r() * 3, 0.15); }
    B(12, 9, 6, texMat('#b5653e', { spots: 700, seed: 104 }), -18, 0, -30, 0.2, 0.4);
    lanes = [[-10, -6], [10, -9]]; work = [[-3.4, -4.4], [3.8, -6], [7, -9]];
  } else if (kind === 'farm') {
    tiles('#5cbd47', '#55b142', grassMarks); hills(['#4fa64a', '#459a42']); clouds();
    const red = texMat('#b8342a', { spots: 700, seed: 111 });
    B(7, 4.5, 5, red, -7, 0, -14, 0.15); add(new THREE.CylinderGeometry(0.01, 3.9, 7.4, 3, 1), mat('#5a3420'), -7, 5.3, -14).rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.15);
    B(2, 2.6, 0.1, mat('#f5f0e6'), -6.5, 0, -11.4, 0.15); add(new THREE.CylinderGeometry(1.4, 1.4, 7, 16), mat('#c9ced4', { metalness: 0.4, roughness: 0.4 }), -2.2, 3.5, -16);
    for (let row = 0; row < 7; row++) { B(14, 0.25, 0.9, texMat('#7a5232', { spots: 400, seed: 112 }), 7, 0, -6 - row * 1.6); for (let k = 0; k < 10; k++) B(0.35, 0.5 + r() * 0.3, 0.35, mat(row % 2 ? '#f2c33c' : '#3aa357'), 1 + k * 1.3, 0.25, -6 - row * 1.6, 0, 0.08); }
    for (const [x, z] of [[-3, -5], [-4.2, -5.6], [3.2, -18]]) B(1.2, 0.9, 1.2, texMat('#e8c55a', { spots: 600, seed: 113 }), x, 0, z, r(), 0.15);
    const fm = mat('#f5f0e6'); for (let x = -12; x < 0; x += 1.4) { B(0.16, 1, 0.16, fm, x, 0, -3.2, 0, 0.03); } B(12, 0.14, 0.1, fm, -6, 0.7, -3.2);
    B(0.2, 2.2, 0.2, mat('#7a4f2c'), 4.5, 0, -9); B(1.6, 0.2, 0.2, mat('#7a4f2c'), 4.5, 1.6, -9); B(0.55, 0.55, 0.55, mat('#f1c9a0'), 4.5, 2.2, -9);
    lanes = [[-10, -4.4], [10, -2.8]]; work = [[4, -6], [7, -9.2], [-3.6, -4.2]];
  } else if (kind === 'castle') {
    tiles('#5cbd47', '#55b142', grassMarks); hills(['#4fa64a', '#459a42']); clouds();
    const st = texMat('#9aa0a8', { spots: 900, spread: 0.08, seed: 121 });
    B(30, 6, 1.4, st, 0, 0, -15); for (let x = -14; x <= 14; x += 2) B(1, 0.9, 1.4, st, x, 6, -15);
    for (const x of [-8, 8]) { B(4, 10, 4, st, x, 0, -15); for (const dx of [-1.5, 0, 1.5]) B(0.8, 0.9, 4, st, x + dx, 10, -15); }
    B(3.6, 4, 0.3, mat('#5a3a22'), 0, 0, -14.2);
    water(0, -11.5, 30, 2.4, '#3a7fb4');
    const ban = ['#c8102e', '#2f4fa8']; [-8, 8].forEach((x, k) => { const b = B(1.2, 3, 0.08, mat(ban[k]), x, 5, -12.9); ticks.push((t) => { b.rotation.y = Math.sin(t * 2 + k) * 0.08; }); });
    for (const x of [-3, 3]) { B(0.2, 1.6, 0.2, mat('#5a3a22'), x, 0, -6); const f = add(box(0.3, 0.4, 0.3, 0.1), mat('#ffb347', { emissive: '#ff7a1a', emissiveIntensity: 1.5 }), x, 1.8, -6, 0, false); ticks.push((t) => { f.scale.y = 0.8 + Math.abs(Math.sin(t * 8 + x)) * 0.4; }); }
    lanes = [[-10, -8.5], [10, -9.5]]; work = [[-4.5, -6], [4.6, -6.2], [-6, -9]];
  } else if (kind === 'harbor') {
    clouds();
    const sea = water(0, -30, 140, 80, '#2a7fb8'); sea.userData.y = -0.32;
    const plank = texMat('#a0703f', { spots: 600, spread: 0.08, seed: 131 });
    for (let x = -12; x < 12; x += 1.2) add(box(1.1, 0.3, 14, 0.03), plank, x, -0.15, -1, 0, false);
    for (let z = -6; z > -18; z -= 1.2) add(box(3, 0.3, 1.1, 0.03), plank, -3, -0.15, z, 0, false);
    const boat = (x, z, col) => { const bg = new THREE.Group(); const h = new THREE.Mesh(box(4, 1, 1.6, 0.2), mat(col)); h.position.y = 0.2; const c = new THREE.Mesh(box(1.4, 1, 1.2, 0.1), mat('#f5f0e6')); c.position.set(-0.4, 1.1, 0); bg.add(h, c); bg.traverse((o) => { o.castShadow = true; }); bg.position.set(x, 0, z); g.add(bg); ticks.push((t) => { bg.position.y = Math.sin(t * 1.2 + x) * 0.08; bg.rotation.z = Math.sin(t * 0.9 + x) * 0.04; }); };
    boat(3, -12, '#e5483b'); boat(-8, -15, '#2f6fd6'); boat(9, -20, '#f2c33c');
    for (let k = 0; k < 6; k++) add(box(1.2, 1.4, 1.2, 0.1), mat(k % 2 ? '#e5483b' : '#ffffff'), 14, 0.7 + k * 1.4, -22);
    const top = add(box(1.4, 1.2, 1.4, 0.1), mat('#fff4c2', { emissive: '#ffe08a', emissiveIntensity: 1.2 }), 14, 9.1, -22); ticks.push((t) => { top.rotation.y = t; });
    crate(-5, -4); crate(-5.6, -4.8, 0.6, '#8a5a33'); barrel(5, -4.5); barrel(5.7, -5);
    lanes = [[-10, -5.5], [10, -5.5]]; work = [[-4.4, -3.6], [4.4, -3.6], [-3, -9]];
  } else if (kind === 'mine') {
    indoor = true;
    tiles('#6d5a48', '#635140', pathMarks, [-6, 6, -8, 4]);
    const rock = texMat('#6f6458', { spots: 1000, spread: 0.12, seed: 141 });
    B(26, 8, 2, rock, 0, 0, -10); B(2, 8, 20, rock, -9, 0, -2); B(2, 8, 20, rock, 9, 0, -2);
    for (let k = 0; k < 14; k++) B(1 + r() * 1.6, 1 + r() * 2, 1, rock, (r() - 0.5) * 16, 0, -8.6 - r(), r());
    for (const z of [-3, -7]) { B(0.4, 4.5, 0.4, mat('#6b4426'), -4, 0, z); B(0.4, 4.5, 0.4, mat('#6b4426'), 4, 0, z); B(8.4, 0.4, 0.4, mat('#6b4426'), 0, 4.5, z); }
    for (const x of [-0.7, 0.7]) B(0.12, 0.08, 20, mat('#8a8f96', { metalness: 0.6 }), 5.8 + x, 0, -4);
    const cart = new THREE.Group(); const cb = new THREE.Mesh(box(1.4, 0.8, 1.8, 0.06), mat('#5b5f66', { metalness: 0.5 })); cb.position.y = 0.6; const gold = new THREE.Mesh(box(1.2, 0.3, 1.6, 0.1), mat('#f2c33c', { emissive: '#7a5a00', metalness: 0.6 })); gold.position.y = 1.05; cart.add(cb, gold); cart.traverse((o) => { o.castShadow = true; }); g.add(cart);
    ticks.push((t) => { cart.position.set(5.8, 0, -8 + ((t * 0.8) % 6)); });
    for (const [x, z] of [[-3.6, -2.8], [3.6, -6.6], [-3.6, -6.6]]) { B(0.3, 0.4, 0.3, mat('#fff4c2', { emissive: '#ffcc66', emissiveIntensity: 1.5 }), x, 3, z); const l = new THREE.PointLight(0xffc070, 6, 9, 2); l.position.set(x, 3, z + 0.5); g.add(l); }
    for (let k = 0; k < 5; k++) B(0.4, 0.4, 0.4, mat('#6fd3ff', { emissive: '#2aa7e0', emissiveIntensity: 1 }), -7.6, 1 + k * 0.8, -8 + k * 1.5);
    lanes = [[-6, -5], [6, -5.5]]; work = [[-4.4, -8], [3, -8.2], [-6.5, -4]];
  } else {
    // ---------- rooms: floor, back wall and two short side walls (the camera stays outside, in front) ----------
    indoor = true;
    const pal = { house: ['#b08a63', '#f0e2c8'], classroom: ['#c7b299', '#e8f0e0'], diner: ['#e8e8e8', '#f6d6d0'], lab: ['#d7dde3', '#eef2f5'], hospital: ['#dfe7ea', '#e6f2f2'], shop: ['#d9c7a3', '#fff1d6'], office: ['#8d9aa6', '#e9e6df'], prison: ['#8f9399', '#b9bcc0'], bank: ['#c8b897', '#f1e6cc'], museum: ['#b9a27f', '#ece4d4'] }[kind];
    const fm = texMat(pal[0], { marks: kind === 'house' || kind === 'bank' ? pathMarks : null, spots: 600, seed: 151 }), wm = texMat(pal[1], { spots: 400, spread: 0.03, seed: 152 });
    if (kind === 'diner') for (let i = -5; i < 5; i++) for (let j = -4; j < 2; j++) add(box(1.98, 0.2, 1.98, 0.02), (i + j) % 2 ? mat('#222') : mat('#f2f2f2'), i * 2 + 1, -0.1, j * 2 + 1, 0, false);
    else add(box(22, 0.4, 12, 0.03), fm, 0, -0.2, -3, 0, false);
    B(22, 6, 0.4, wm, 0, 0, -6.2); B(0.4, 6, 8, wm, -9, 0, -2.4); B(0.4, 6, 8, wm, 9, 0, -2.4);
    B(22, 0.3, 0.5, mat('#ffffff'), 0, 0, -5.9);
    const win = (x, y = 2.6) => { B(2.2, 1.6, 0.1, mat('#dff0ff', { emissive: '#7fa8c8', emissiveIntensity: 0.5 }), x, y - 0.8, -5.95, 0, 0.02); B(2.4, 0.12, 0.2, mat('#ffffff'), x, y - 0.9, -5.9, 0, 0.02); };
    const ceiling = (x, z) => { B(1.4, 0.12, 0.6, mat('#ffffff', { emissive: '#fff6dc', emissiveIntensity: 1.2 }), x, 5.6, z); const l = new THREE.PointLight(0xfff0d8, 7, 12, 2); l.position.set(x, 5, z); g.add(l); };
    ceiling(-3, -2); ceiling(3, -3);
    const table = (x, z, w = 1.6, d = 0.9, col = '#8a5a33', h = 0.78) => { B(w, 0.08, d, mat(col), x, h, z); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(0.08, h, 0.08, mat('#3a3a3a'), x + dx * (w / 2 - 0.1), 0, z + dz * (d / 2 - 0.1), 0, 0.02); };
    const shelf = (x, z, w = 2.4, cols = ['#e5483b', '#2f6fd6', '#f2c33c', '#3aa357', '#9b59d0']) => { B(w, 2.6, 0.5, mat('#7a4f2c'), x, 0, z); for (let s = 0; s < 4; s++) for (let k = 0; k < 6; k++) B(w / 7, 0.4, 0.3, mat(cols[(s + k) % cols.length]), x - w / 2 + (k + 0.8) * (w / 6.6), 0.15 + s * 0.62, z + 0.12, 0, 0.03); };
    const screen = (x, y, z, w = 1.2, h = 0.8, col = '#3ad1ff') => { const s = B(w, h, 0.06, mat('#111', { emissive: col, emissiveIntensity: 0.7 }), x, y, z, 0, 0.02); ticks.push((t) => { s.material.emissiveIntensity = 0.55 + Math.sin(t * 2 + x) * 0.15; }); };
    if (kind === 'house') { win(3); B(2.6, 0.5, 1, mat('#5b7aa6'), -4.5, 0, -4.6); B(2.6, 0.7, 0.3, mat('#5b7aa6'), -4.5, 0.5, -5.1); B(3, 0.03, 2, mat('#c0392b'), 0, 0, -3.5); B(1.8, 1, 0.12, mat('#111', { emissive: '#244a6b' }), 5.2, 1.2, -5.9); B(2, 0.6, 0.5, mat('#7a4f2c'), 5.2, 0, -5.6); shelf(-7.4, -5.6, 2); add(new THREE.CylinderGeometry(0.3, 0.25, 0.5, 12), mat('#b5653e'), 7.6, 0.25, -4.5); B(0.8, 0.9, 0.8, mat('#2f9e41'), 7.6, 0.5, -4.5, 0, 0.2); }
    else if (kind === 'classroom') { B(6, 2, 0.1, mat('#1f4d3a'), 0, 1.4, -5.95, 0, 0.02); B(6.3, 0.12, 0.25, mat('#8a5a33'), 0, 1.35, -5.85); win(-6.5); win(6.5); for (const x of [-4.5, 4.5]) for (const z of [-3.8]) { table(x, z, 1.2, 0.7, '#c9a06b'); B(0.5, 0.5, 0.5, mat('#2f6fd6'), x, 0, z + 0.7); } add(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 20), mat('#ffffff'), 5, 4.2, -5.95).rotation.x = Math.PI / 2; }
    else if (kind === 'diner') { B(10, 1.1, 0.9, mat('#d9534f'), 0, 0, -4.6); B(10.2, 0.1, 1.1, mat('#f2f2f2', { metalness: 0.3 }), 0, 1.1, -4.6); for (let x = -4; x <= 4; x += 2) { B(0.2, 0.7, 0.2, mat('#aaa', { metalness: 0.6 }), x, 0, -3.6); add(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14), mat('#d9534f'), x, 0.76, -3.6); } B(6, 1.2, 0.1, mat('#222', { emissive: '#f2c33c', emissiveIntensity: 0.3 }), 0, 3.4, -5.95, 0, 0.02); B(1.2, 2.2, 0.8, mat('#e8eef2', { metalness: 0.3 }), -7.4, 0, -5.4); }
    else if (kind === 'lab') { for (const x of [-4.8, 4.8]) { B(3, 0.9, 1, mat('#f4f6f8', { roughness: 0.3 }), x, 0, -4.8); ['#3ad1ff', '#7cff6a', '#ff5ad1'].forEach((c, k) => { const f = B(0.22, 0.4, 0.22, mat(c, { emissive: c, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 }), x - 0.8 + k * 0.8, 0.9, -4.8, 0, 0.08); ticks.push((t) => { f.material.emissiveIntensity = 0.6 + Math.sin(t * 3 + k) * 0.3; }); }); } screen(-2, 2.4, -5.95, 2, 1.2); screen(2, 2.4, -5.95, 2, 1.2, '#7cff6a'); B(1.4, 2.4, 0.7, mat('#c9ced4', { metalness: 0.4 }), 7.6, 0, -5.4); }
    else if (kind === 'hospital') { B(2.2, 0.6, 1.1, mat('#ffffff'), -4.6, 0.2, -4.6); B(0.6, 0.2, 1, mat('#cfe0f0'), -5.4, 0.8, -4.6); B(0.08, 2.6, 2.6, mat('#9fd3c8'), -2.8, 0, -4.4); screen(-6.8, 2, -5.95, 0.9, 0.7, '#7cff6a'); win(4); B(1.2, 1.4, 0.6, mat('#e8eef2'), 6.8, 0, -5.6); B(0.5, 0.5, 0.06, mat('#e5483b'), 6.8, 1.6, -5.25, 0, 0.02); }
    else if (kind === 'shop') { shelf(-5.6, -5.6, 3); shelf(5.6, -5.6, 3, ['#ff8c42', '#ffd23f', '#5bc0eb', '#9bc53d', '#e55934']); B(3, 1, 0.9, mat('#7a4f2c'), 0, 0, -4.4); B(0.6, 0.4, 0.5, mat('#333'), 0.8, 1, -4.4); B(4, 0.8, 0.1, mat('#e5483b'), 0, 3.8, -5.95, 0, 0.02); }
    else if (kind === 'office') { for (const x of [-4.5, 4.5]) { table(x, -4.4, 2, 0.9, '#d9d4c8'); B(0.9, 0.6, 0.06, mat('#111', { emissive: '#3a6fd6', emissiveIntensity: 0.5 }), x, 0.86, -4.6, 0, 0.02); B(0.6, 0.9, 0.6, mat('#333'), x, 0, -3.5); } win(0); add(new THREE.CylinderGeometry(0.25, 0.3, 1.2, 12), mat('#cfe8ff', { transparent: true, opacity: 0.8 }), 7.6, 0.6, -5.4); B(1, 1, 1, mat('#2f9e41'), -7.6, 0, -5.4, 0, 0.3); }
    else if (kind === 'prison') { for (let x = -8; x <= -3; x += 0.5) B(0.1, 4, 0.1, mat('#5b5f66', { metalness: 0.7 }), x, 0, -3, 0, 0.02); B(2.2, 0.4, 0.9, mat('#8a8f96'), -6, 0.5, -5.4); B(2.2, 0.15, 0.9, mat('#e8e2d0'), -6, 0.9, -5.4); B(1, 0.8, 0.12, mat('#dff0ff', { emissive: '#7fa8c8' }), 0, 3.4, -5.95); for (let x = 2; x < 9; x += 0.6) B(0.12, 1.2, 0.1, mat('#8a8f96'), x, 2.6, -5.95, 0, 0.02); }
    else if (kind === 'bank') { B(12, 1.2, 0.9, mat('#7a4f2c'), 0, 0, -4.4); for (let x = -5; x <= 5; x += 2.5) B(0.08, 1.4, 0.8, mat('#d4af37', { metalness: 0.7, roughness: 0.3 }), x, 1.2, -4.4); const vd = add(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 28), mat('#9aa0a8', { metalness: 0.8, roughness: 0.3 }), 6.2, 2.4, -5.8); vd.rotation.x = Math.PI / 2; for (let k = 0; k < 6; k++) B(0.6, 0.25, 0.3, mat('#f2c33c', { metalness: 0.8, emissive: '#5a4000' }), -6 + (k % 3) * 0.65, 1.2 + Math.floor(k / 3) * 0.26, -4.4); }
    else if (kind === 'museum') { const art = ['#e5483b', '#2f6fd6', '#f2c33c']; [-5, 0, 5].forEach((x, k) => { B(2.2, 1.6, 0.1, mat('#d4af37', { metalness: 0.6 }), x, 2, -5.95, 0, 0.02); B(1.9, 1.3, 0.12, mat(art[k]), x, 2.15, -5.9, 0, 0.02); }); for (const x of [-5.5, 5.5]) { B(1, 1, 1, mat('#f5f0e6'), x, 0, -3.8); B(0.5, 0.5, 0.5, mat('#6fd3ff', { emissive: '#2aa7e0', emissiveIntensity: 0.8 }), x, 1.1, -3.8, 0.6, 0.1); } B(8, 0.08, 0.08, mat('#c0392b'), 0, 0.9, -4.8); }
    lanes = [[-7, -2.8], [7, -3.2]]; work = [[-5, -3.3], [4.6, -3.2], [-2.6, -4.6]];
  }
  g.name = kind;
  g.userData = { indoor, lanes, work, tick: (t) => ticks.forEach((f) => f(t)) };
  return g;
}
const shadeHex = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return `#${c.getHexString()}`; };
