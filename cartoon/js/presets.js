// Visual styles, music moods, voices and example prompts shared by the UI and the pipeline.

export const STYLES = {
  'toon-host': {
    label: 'Cartoon host',
    hint: 'An animated hand-drawn character explains the topic in front of a colourful 3D world',
    mascot: true,
    lead: 'Bright colorful 2D cartoon background from a kids animated TV show, daytime, empty scene with nobody in it',
    prompt: 'flat bright colors, simple shapes with clean dark outlines, cheerful, open ground in the lower middle, scenery and objects only',
    direction: 'An animated cartoon host character is added on top of every shot automatically, so each "visual" must describe ONLY the place and the objects the narration talks about (for example: a railroad track with a gap between two rails, a steel bridge, a factory floor, a desert, the inside of an engine) as a bright, simple cartoon scene. Name the concrete objects (a red car on a country road, a lottery counter in a shop, a steel rail with a gap). NEVER put people, characters, faces or animals in a visual. Keep the lower middle of the frame open ground where the host can stand. Give every scene a "prop": an animated cartoon object shown beside the host that illustrates the line (earth, moon, eclipse = Earth\'s shadow crossing the Moon, ship = a ship sinking below the horizon, stick = a stick and its moving shadow, train, car, rocket, bulb = an idea, question, exclaim, money, clock, book, magnet, thermometer, heart, gear, atom, star, fire, drop = water, bolt = electricity); use a real prop on most scenes and vary them. Use "shot": "close" for reactions and punchlines, "wide" otherwise. Give every scene a "pose", "emotion" and "side" for the host that match the line being spoken, and change them from scene to scene.',
  },
  'cgi-short': {
    label: '3D render short',
    hint: 'Clean, realistic 3D animation renders, like popular 3D explainer Shorts',
    lead: '3D animated CGI render, Blender animation still, not a photograph',
    prompt: '3D computer animation, smooth matte materials, clean simple set, soft studio lighting, muted colors, frame from a 3D animated explainer video, everyone fully clothed',
    direction: 'Direct it like a 3D animated explainer Short. Prefer shots WITHOUT people: standalone 3D models of organs (lungs, brain, heart, blood cells), objects, machines, cutaways of mechanisms, landscapes, maps, side-by-side comparisons, on a plain dark or neutral studio background. Never write close-ups of faces and never describe bodies, skin, mannequins or anatomy on a person. When a person is essential, describe them as small in the frame, fully clothed (say what they wear, e.g. blue hoodie and jeans), seen from behind or from far away, doing the action.',
  },
  'cinematic-3d': {
    label: 'Cinematic 3D',
    hint: 'Realistic-stylized 3D renders, the classic "explainer short" look',
    prompt: 'hyper-detailed stylized 3D render, cinematic CGI animation still, dramatic volumetric lighting, shallow depth of field, rich textures, vivid but natural colors, octane render, 8k detail',
  },
  'animated-film': {
    label: '3D animated film',
    hint: 'Soft, friendly animated-movie characters',
    prompt: '3D animated feature film still, stylized expressive characters, soft global illumination, warm cinematic color grading, highly detailed, family animation movie look',
  },
  'clay': {
    label: 'Claymation',
    hint: 'Handmade stop-motion clay figures',
    prompt: 'claymation stop-motion scene, handcrafted plasticine figures and sets, visible fingerprints in clay, miniature diorama, soft studio lighting, tilt-shift',
  },
  'anime': {
    label: 'Anime',
    hint: 'Painterly anime backgrounds and characters',
    prompt: 'high quality anime film still, painterly detailed background, dramatic sky, clean line art, cinematic composition, studio anime movie look',
  },
  'realistic': {
    label: 'Photoreal',
    hint: 'Documentary-style realistic imagery',
    prompt: 'photorealistic cinematic documentary still, natural lighting, 35mm film look, highly detailed, realistic textures, historically accurate details',
  },
  'painting': {
    label: 'Oil painting',
    hint: 'Museum-style classical paintings',
    prompt: 'classical oil painting, museum masterpiece, rich brush strokes, chiaroscuro lighting, renaissance composition, highly detailed',
  },
  'comic': {
    label: 'Comic book',
    hint: 'Bold inks and halftones',
    prompt: 'bold comic book illustration, clean inks, halftone shading, dynamic composition, vibrant flat colors, graphic novel panel',
  },
  'flat': {
    label: 'Flat vector',
    hint: 'Clean infographic-style illustrations',
    prompt: 'clean flat vector illustration, minimal geometric shapes, smooth gradients, modern infographic style, crisp edges, limited harmonious palette',
  },
};

export const MOODS = {
  // 2.6: Auto plays era music when the script is about the medieval age, the jazz age, ancient Greece, Rome or the
  // church, and the usual Curious score for everything else.
  auto: { label: 'Auto: era music for history, otherwise Curious', auto: true },
  mysterious: { label: 'Mysterious', root: 50, scale: 'minor', bpm: 84, pulse: false, prog: [0, 5, 3, 4] },
  epic:       { label: 'Epic',       root: 45, scale: 'minor', bpm: 96, pulse: true,  prog: [0, 5, 2, 6] },
  curious:    { label: 'Curious',    root: 52, scale: 'major', bpm: 104, pulse: true, prog: [0, 4, 5, 3] },
  chill:      { label: 'Chill',      root: 48, scale: 'major', bpm: 80, pulse: false, prog: [0, 5, 3, 4] },
  dark:       { label: 'Dark',       root: 43, scale: 'minor', bpm: 72, pulse: true,  prog: [0, 1, 5, 4] },
  // Curiosity scores (big upgrade): each adds its own layer under the music.
  mysterybox: { label: 'Mystery box (music box + swells)', root: 50, scale: 'minor', bpm: 86, pulse: false, prog: [0, 5, 3, 4], flavor: ['musicbox', 'riser'] },
  tickingclock: { label: 'Ticking clock', root: 45, scale: 'minor', bpm: 96, pulse: true, prog: [0, 5, 2, 6], flavor: ['tick', 'riser'] },
  detective: { label: 'Detective (pizzicato)', root: 48, scale: 'minor', bpm: 108, pulse: true, prog: [0, 3, 4, 0], flavor: ['pizz', 'tick'] },
  heartbeat: { label: 'Heartbeat suspense', root: 43, scale: 'minor', bpm: 76, pulse: false, prog: [0, 1, 5, 4], flavor: ['heartbeat', 'riser'] },
  wonder: { label: 'Wonder (twinkly reveal)', root: 55, scale: 'major', bpm: 88, pulse: false, prog: [0, 4, 5, 3], flavor: ['musicbox', 'riser'] },
  countdown: { label: 'Countdown (clock + heartbeat)', root: 45, scale: 'minor', bpm: 118, pulse: true, prog: [0, 5, 3, 4], flavor: ['tick', 'heartbeat', 'riser'] },
  lofi: { label: 'Lo-fi curious', root: 50, scale: 'major', bpm: 78, pulse: true, prog: [0, 5, 3, 4], flavor: ['lofi', 'pizz'] },
  medieval: { label: 'History: Medieval (lute, recorder, drums)', era: 'medieval' },
  jazz: { label: 'History: Jazz age (1920s-40s swing)', era: 'jazz' },
  greek: { label: 'History: Ancient Greek (lyre, aulos)', era: 'greek' },
  roman: { label: 'History: Roman (brass, war drums)', era: 'roman' },
  choir: { label: 'History: Church choir (voices, organ)', era: 'choir' },
  none:       { label: 'No music' },
};

// Kokoro voices that sound good for narration. (a = American, b = British; f/m = female/male)
export const VOICES = [
  // Ordered by how natural each voice sounds (Kokoro's own quality grades).
  ['af_heart', 'Heart — warm, most natural ★★★'],
  ['af_bella', 'Bella — bright, very natural ★★★'],
  ['af_nicole', 'Nicole — soft, natural ★★'],
  ['bf_emma', 'Emma — British, natural ★★'],
  ['am_michael', 'Michael — deep US narrator ★★'],
  ['am_fenrir', 'Fenrir — bold US male ★★'],
  ['am_puck', 'Puck — energetic US male ★★'],
  ['bm_george', 'George — British storyteller ★'],
  ['bm_fable', 'Fable — British male ★'],
  ['af_jessica', 'Jessica — upbeat US female ★'],
  ['af_river', 'River — relaxed US female ★'],
  ['af_sarah', 'Sarah — US female ★'],
  ['af_nova', 'Nova — US female ★'],
  ['bf_isabella', 'Isabella — British female ★'],
  ['bf_lily', 'Lily — young British female ★'],
  ['am_adam', 'Adam — US male'],
  ['am_eric', 'Eric — US male'],
  ['am_onyx', 'Onyx — low US male'],
  ['am_echo', 'Echo — clear US male'],
  ['am_liam', 'Liam — young US male'],
  ['bm_lewis', 'Lewis — British male'],
  ['bm_daniel', 'Daniel — calm British male'],
];

// Voices for the cloud fallback (Pollinations / OpenAI-style names).
export const CLOUD_VOICES = ['onyx', 'echo', 'fable', 'alloy', 'nova', 'shimmer'];

export const LENGTHS = [
  [15, '15 sec'], [20, '20 sec'], [30, '30 sec'], [45, '45 sec'], [60, '60 sec'], [90, '90 sec'], [120, '2 min'], [180, '3 min'],
  // Long form, told in chapters.
  [300, '5 min · long form'], [480, '8 min · long form'], [600, '10 min · long form'], [900, '15 min · long form'],
];

export const EXAMPLES = [
  'Why jointed railroad tracks leave a gap',
  'Why lottery clerks seem to win more often',
  'How your heart pumps blood',
  'How a rocket actually stays in orbit',
  'How Eratosthenes measured the Earth with a stick',
];

export const CAMERAS = ['push-in', 'pull-out', 'pan-left', 'pan-right', 'tilt-up', 'tilt-down', 'orbit', 'vertigo', 'impact'];

// Output frames. ratio = width / height.
export const FORMATS = {
  '9:16': { label: '9:16', hint: 'Shorts · TikTok · Reels', ratio: 9 / 16, image: { width: 864, height: 1536 }, imageCompact: { width: 576, height: 1024 } },
  '16:9': { label: '16:9', hint: 'YouTube video', ratio: 16 / 9, image: { width: 1536, height: 864 }, imageCompact: { width: 1024, height: 576 } },
  '1:1':  { label: '1:1', hint: 'Square post', ratio: 1, image: { width: 1152, height: 1152 }, imageCompact: { width: 768, height: 768 } },
  '4:5':  { label: '4:5', hint: 'Instagram feed', ratio: 4 / 5, image: { width: 1024, height: 1280 }, imageCompact: { width: 704, height: 880 } },
};
export function formatOf(options) {
  const f = options?.format;
  if (f === 'short') return '9:16';
  if (f === 'long') return '16:9';
  return FORMATS[f] ? f : '9:16';
}

// Pacing: how long each shot lasts and how fast the narrator talks.
export const PACES = {
  chill:  { label: 'Chill',  secPerScene: 4.0, voice: 0.94, wps: 2.3 },
  normal: { label: 'Normal', secPerScene: 3.3, voice: 1.02, wps: 2.55 },
  fast:   { label: 'Fast',   secPerScene: 2.7, voice: 1.12, wps: 2.9 },
};

export const QUALITIES = { '720': 720, '1080': 1080, '1440': 1440 };
export const TRANSITIONS = ['whip', 'zoom', 'fade', 'flash', 'slide', 'glitch'];
// Moving effects drawn over a shot, so stills have real motion in them.
export const EFFECTS = ['none', 'dust', 'bubbles', 'sparks', 'embers', 'rain', 'snow', 'smoke', 'pulse', 'shockwave', 'speed'];

// The town can build a park, a bank street, a bridge and its square (and dresses itself for Viking stories,
// with longships on the river). A topic set somewhere else (a castle, space, the jungle) looks wrong there, so it gets the painted sets instead,
// unless the person picked the town themselves.
const ELSEWHERE = /\b(knights?|castles?|medieval|kings?|queens?|empires?|ancient|romans?|rome|greeks?|egypt\w*|pharaohs?|pyramids?|aztecs?|samurai|pirates?|ships?|sail\w*|sea|seas|ocean\w*|underwater|islands?|space|planets?|moon|mars|stars?|galax\w*|astronauts?|rockets?|dinosaurs?|jungle|rainforest|deserts?|volcano\w*|arctic|antarctic\w*|polar|mountains?|everest|caves?|wars?|battles?|armies|army|invad\w*|invasion|conquer\w*|history)\b/i;
export function townFits(topic) {
  const t = String(topic || '');
  // Viking stories (raids and invasions included) fit: the town has its Viking theme for them.
  if (/\b(vikings?|norse|norsemen|longships?|danelaw)\b/i.test(t)) return true;
  return !ELSEWHERE.test(t);
}

// 1.2 Auto look: the 3D town when the story happens in a modern town and this computer can draw it,
// painted sets otherwise. -> { look, why } (why is said to the person in a toast).
// 2.0: the 2.5D maps (a prison, a vault, mission control... or the town) fit any story, so Auto picks them whenever
// the computer's graphics can draw them; painted sets stay for weaker computers.
export function autoLook(topic, gpu = { ok: false }) {
  if (!gpu?.ok) return { look: 'painted', why: 'painted sets run smoothly on this computer' };
  return { look: 'town3d', why: townFits(topic) ? 'the 3D town fits this story' : 'its places are built in 2.5D' };
}
