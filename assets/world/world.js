// The Financeverse — 3D portfolio of Fatima Zahrae Chakib. Vanilla three.js, no build step.
import * as THREE from '../vendor/three/three.module.min.js';
import { UI, ROOMS, ROBOT, MISSIONS, PROJECTS, EXPERIENCE, SKILLS, DOMAINS, METHOD, CERTS, ABOUT, FUTURE, CONTACT, SECRET, SHORT, ROLES, SKILLMAP, COLLAB, PRINCIPLES, STAMPS, PASS, CHOICES, EXPRESS } from './data.js';

// ---------------------------------------------------------------- basics
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const isTouch = matchMedia('(pointer:coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
let lang = store.get('fzc-lang') === 'fr' ? 'fr' : 'en';
const T = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.en);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rng = seed => { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };

// progress (persisted per browser)
const SAVE_KEY = 'fzc-world';
const P = (() => { try { const s = JSON.parse(store.get(SAVE_KEY) || '{}'); return { visited: new Set(s.visited || []), opened: new Set(s.opened || []), coins: new Set(s.coins || []), stamps: new Set(s.stamps || []), mission: s.mission || 0, ended: !!s.ended } } catch (e) { return { visited: new Set(), opened: new Set(), coins: new Set(), stamps: new Set(), mission: 0, ended: false } } })();
const save = () => store.set(SAVE_KEY, JSON.stringify({ visited: [...P.visited], opened: [...P.opened], coins: [...P.coins], stamps: [...P.stamps], mission: P.mission, ended: P.ended }));

// ---------------------------------------------------------------- sound (WebAudio, synthesised, off by default)
const SND = { on: store.get('fzc-world-sound') === '1', ac: null, amb: null };
const AC = () => SND.ac || (SND.ac = new (window.AudioContext || window.webkitAudioContext)());
function tone(f, d = .2, v = .05, type = 'sine', when = 0) { if (!SND.on) return; const a = AC(), t0 = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + .05) }
function noise(d = .5, v = .03, f0 = 1800, f1 = 300) { if (!SND.on) return; const a = AC(), n = a.sampleRate * d, b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++)ch[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, a.currentTime); fl.frequency.exponentialRampToValueAtTime(f1, a.currentTime + d); const g = a.createGain(); g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); s.connect(fl).connect(g).connect(a.destination); s.start() }
const sfx = {
  ding() { tone(1046, 1.1, .05); tone(1318, 1.1, .04, 'sine', .2) },
  open() { tone(660, .25, .035); tone(990, .4, .03, 'sine', .08) },
  close() { tone(740, .18, .025) },
  coin() { tone(988, .12, .05, 'triangle'); tone(1480, .35, .045, 'triangle', .09) },
  door() { noise(.45, .025, 2200, 400) },
  unlock() { tone(523, .3, .045); tone(659, .3, .045, 'sine', .12); tone(784, .6, .045, 'sine', .24) },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .7, .04, 'sine', i * .14)) },
  blip() { tone(1200, .07, .02, 'square') },
};
function ambient(on) {
  if (on && SND.on && !SND.amb) { const a = AC(), n = a.sampleRate * 4, b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; ch[i] = last * 3.5 } const s = a.createBufferSource(); s.buffer = b; s.loop = true; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = a.createGain(); g.gain.value = .05; s.connect(f).connect(g).connect(a.destination); s.start(); SND.amb = { s, g } }
  if (!on && SND.amb) { SND.amb.s.stop(); SND.amb = null }
}
function soundUI() { const on = SND.on; $('#soundBtn').textContent = on ? '🔊' : '🔈'; const i = $('#iSound'); if (i) { i.setAttribute('aria-pressed', on); i.textContent = `${T(UI.sound)} : ${on ? T(UI.on) : T(UI.off)}` } }
function setSound(on) { SND.on = on; store.set('fzc-world-sound', on ? '1' : '0'); if (on) { AC().resume?.(); ambient(true); sfx.blip() } else ambient(false); soundUI() }

// ---------------------------------------------------------------- renderer
const canvas = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' }) } catch (e) { renderer = null }
if (!renderer) { $('#nogl').hidden = false; $('#noglTxt').textContent = T(UI.noGL); $('#intro').remove(); throw new Error('WebGL unavailable') }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.25 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !isTouch; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, .1, 400);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 700 ? 62 : 50; camera.updateProjectionMatrix() }
addEventListener('resize', resize); resize();

// sky
{ const c = document.createElement('canvas'); c.width = 16; c.height = 512; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#b9b0e4'); gr.addColorStop(.42, '#efd9e3'); gr.addColorStop(.7, '#fbe9df'); gr.addColorStop(1, '#fff6ef'); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t }
scene.fog = new THREE.Fog('#f4e4e6', 60, 190);

// lights
const hemi = new THREE.HemisphereLight('#fff6ea', '#d8c8d6', 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe2b8', 2.1); sun.position.set(14, 22, 10); scene.add(sun);
if (!isTouch) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 70; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02 }
sun.target.position.set(-2, 0, -2); scene.add(sun.target);

// ---------------------------------------------------------------- helpers
const MAT = {};
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? .75, metalness: o.m ?? 0, emissive: o.e ?? '#000', emissiveIntensity: o.ei ?? 1, transparent: o.t ?? false, opacity: o.o ?? 1, side: o.side ?? THREE.FrontSide });
Object.assign(MAT, {
  wall: mat('#f5efe8', { r: .9 }), wood: mat('#d9c2a3', { r: .6 }), woodDark: mat('#a98463', { r: .6 }), white: mat('#fbf8f4', { r: .5 }), stone: mat('#efe8e0', { r: .95 }),
  brass: mat('#c9a66b', { r: .32, m: .75 }), metal: mat('#cfc6c1', { r: .4, m: .5 }), dark: mat('#2b2427', { r: .5 }), plum: mat('#5A1A30', { r: .6 }),
  glass: mat('#d7e6f0', { r: .05, m: .1, t: true, o: .17 }), glassDoor: mat('#e4ecf7', { r: .05, m: .1, t: true, o: .3 }),
  fabricLav: mat('#b7a9e6', { r: .9 }), fabricRose: mat('#d9a3b4', { r: .9 }), leaf: mat('#8fb08a', { r: .8 }), leaf2: mat('#a9c7a0', { r: .8 }), pot: mat('#ece3d8', { r: .8 }),
  window: mat('#e8f1f7', { r: .2, e: '#dceaf4', ei: .65 }),
});
function mesh(geo, m, parent, x = 0, y = 0, z = 0, cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast && !isTouch; o.receiveShadow = !isTouch; parent && parent.add(o); return o }
const box = (w, h, d, m, parent, x, y, z, cast) => mesh(new THREE.BoxGeometry(w, h, d), m, parent, x, y, z, cast);
const cyl = (rt, rb, h, m, parent, x, y, z, seg = 28) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, parent, x, y, z);

// colliders: axis-aligned rects in xz
const COL = [];
const solid = (x0, z0, x1, z1, tag) => { const r = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), tag }; COL.push(r); return r };
const solidC = (x, z, w, d, tag) => solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, tag);

// text sprites (re-rendered on language change)
const LABELS = [];
function drawLabel(L) {
  const { opts } = L, txt = T(L.text), g = L.cv.getContext('2d'), fs = 64, font = opts.font || `600 ${fs}px Inter, Helvetica, sans-serif`;
  g.font = font; const w = Math.ceil(g.measureText(txt).width) + (opts.bg === false ? 20 : 70), h = Math.round(fs * 1.6);
  L.cv.width = w; L.cv.height = h; g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center';
  if (opts.bg !== false) { g.fillStyle = opts.bg || 'rgba(255,253,250,.94)'; const r = h / 2; g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, h - 4, r) : g.rect(2, 2, w - 4, h - 4); g.fill(); if (opts.border !== false) { g.strokeStyle = opts.border || 'rgba(201,122,147,.55)'; g.lineWidth = 3; g.stroke() } }
  g.fillStyle = opts.color || '#5A1A30'; g.fillText(txt, w / 2, h / 2 + 3);
  if (L.uploaded) { L.tex.dispose(); L.tex = new THREE.CanvasTexture(L.cv); L.tex.colorSpace = THREE.SRGBColorSpace; L.tex.anisotropy = 4; L.sprite.material.map = L.tex; L.sprite.material.needsUpdate = true } L.uploaded = true;
  L.tex.needsUpdate = true; const s = opts.size || .34; L.sprite.scale.set(s * w / h, s, 1);
}
function label(text, x, y, z, opts = {}, parent = scene) {
  const cv = document.createElement('canvas'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: opts.depthTest ?? true }));
  sp.position.set(x, y, z); sp.renderOrder = 5; parent.add(sp); const L = { text, opts, cv, tex, sprite: sp }; LABELS.push(L); drawLabel(L); return sp;
}
// planar text sign (for walls)
function sign(lines, w, h, opts = {}) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  const S = { lines, opts, cv, tex, mesh: m, draw() { const W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, W, H) } g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = typeof lines === 'function' ? lines() : lines; ls.forEach((l, i) => { g.font = l.font; g.fillStyle = l.color || '#5A1A30'; if (l.ls) g.letterSpacing = l.ls; g.fillText(T(l.text), W / 2, H * l.y); g.letterSpacing = '0px' }); tex.needsUpdate = true } };
  SIGNS.push(S); S.draw(); return m;
}
const SIGNS = [];
let BIGSIGN = null;

// ---------------------------------------------------------------- textures
function plankTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(4);
  g.fillStyle = '#e7d5bd'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) { const y = row * 64, off = (row % 2) * 128; for (let x = -off; x < 512; x += 256) { const l = 78 + r() * 7; g.fillStyle = `hsl(33,42%,${l}%)`; g.fillRect(x + 1, y + 1, 254, 62); g.strokeStyle = 'rgba(150,115,80,.08)'; for (let k = 0; k < 6; k++) { g.beginPath(); const yy = y + 8 + r() * 48; g.moveTo(x, yy); g.bezierCurveTo(x + 80, yy + r() * 6 - 3, x + 170, yy + r() * 6 - 3, x + 256, yy); g.stroke() } } }
  g.fillStyle = 'rgba(120,90,60,.22)'; for (let row = 0; row <= 8; row++)g.fillRect(0, row * 64, 512, 1.5);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const plank = plankTexture();
function floorMat(rep, tint = '#ffffff') { const t = plank.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); return new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: .62 }) }

// ---------------------------------------------------------------- world layout
const H = 2.9; // wall height
const ROOMDEF = [
  { id: 'lift', x0: -1.4, x1: 1.4, z0: 7, z1: 9.6, door: [0, 7], anchor: [0, 8.3] },
  { id: 'vault', x0: -3, x1: 3, z0: -26, z1: -20, door: [0, -20], via: 'archives', anchor: [0, -22.5] },
  { id: 'hall', x0: -8, x1: 8, z0: -7, z1: 7, door: null, anchor: [0, 1.2] },
  { id: 'trading', x0: -22, x1: -8, z0: -7, z1: 7, door: [-8, 0], anchor: [-12.5, .5] },
  { id: 'archives', x0: -8, x1: 8, z0: -20, z1: -7, door: [0, -7], anchor: [0, -10] },
  { id: 'office', x0: 8, x1: 20, z0: -7, z1: 7, door: [8, 0], anchor: [12, 0] },
  { id: 'strategy', x0: -14, x1: -2, z0: 7, z1: 17, door: [-5, 7], anchor: [-6.5, 9] },
  { id: 'contact', x0: 2, x1: 14, z0: 7, z1: 17, door: [5, 7], anchor: [6, 10.5] },
  { id: 'open', x0: -22, x1: -8, z0: -20, z1: -7, anchor: [-13, -13.6] },
  { id: 'lounge', x0: 8, x1: 20, z0: -20, z1: -7, anchor: [14.5, -13.2] },
];
const RD = Object.fromEntries(ROOMDEF.map(r => [r.id, r]));
const ZC = {};
const roomOf = (x, z) => (ROOMDEF.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || { id: 'out' }).id;
const ZONE_COLOR = { open: '#1f1b1d', lounge: '#2a1f22', hall: '#1f1b1d', lift: '#1f1b1d', trading: '#1c2234', archives: '#251d31', vault: '#2e2418', office: '#1f1b1d', strategy: '#1b2a2c', contact: '#33202a', out: '#1f1b1d' };

// island + clouds + giant letters ------------------------------------------
const world = new THREE.Group(); scene.add(world);
{
  const top = cyl(50, 34, 5, MAT.stone, world, 0, -2.56, -2, 64); top.receiveShadow = true;
  const under = mesh(new THREE.ConeGeometry(34, 26, 40), mat('#d9cfe2', { r: 1 }), world, 0, -18, -2, false); under.rotation.x = Math.PI;
  const lawn = mat('#dfe8d6', { r: 1 });
  const ring = mesh(new THREE.RingGeometry(30, 49.6, 64), lawn, world, 0, .005, -2, false); ring.rotation.x = -Math.PI / 2;
  // path tiles from the edge to the building
  for (let i = 0; i < 10; i++) { const t = box(2.2, .04, 1.2, MAT.white, world, 0, .02, 20 + i * 1.6, false) }
}
const CLOUDS = new THREE.Group(); scene.add(CLOUDS);
{
  const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: .35, transparent: true, opacity: .95 });
  const r = rng(9), n = isTouch ? 16 : 30, geo = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), a = r() * Math.PI * 2, d = 58 + r() * 70; g.position.set(Math.cos(a) * d, -10 + r() * 14 - (r() < .4 ? 10 : 0), Math.sin(a) * d - 2);
    for (let k = 0; k < 5; k++) { const s = 3 + r() * 5, m = new THREE.Mesh(geo, cm); m.scale.set(s * 1.6, s, s * 1.2); m.position.set((k - 2) * s * 1.3, r() * 2, r() * 3); g.add(m) }
    CLOUDS.add(g);
  }
}
const LETTERS = [];
{
  const F = { F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'] };
  const word = 'FATIMA', cell = 2.9, lw = 5 * cell, gap = 4.2, total = word.length * lw + (word.length - 1) * gap, geo = new THREE.BoxGeometry(cell * .94, cell * .94, cell * 1.4);
  const base = box(total + 14, 1.4, 12, MAT.stone, scene, 0, -.8, -66); mesh(new THREE.ConeGeometry(14, 16, 24), mat('#d9cfe2', { r: 1 }), scene, 0, -9.5, -66, false).rotation.x = Math.PI;
  [...word].forEach((ch, li) => {
    const bm = F[ch], cells = []; bm.forEach((row, ry) => [...row].forEach((v, cx) => { if (v === '1') cells.push([cx, 6 - ry]) }));
    const m = new THREE.MeshStandardMaterial({ color: '#f4eef4', roughness: .35, metalness: .15, emissive: '#ffcf96', emissiveIntensity: .02 });
    const im = new THREE.InstancedMesh(geo, m, cells.length), d = new THREE.Object3D(), x0 = -total / 2 + li * (lw + gap) + cell / 2;
    cells.forEach(([cx, cy], k) => { d.position.set(x0 + cx * cell, cy * cell + cell / 2, -66); d.updateMatrix(); im.setMatrixAt(k, d.matrix) });
    im.castShadow = false; scene.add(im); LETTERS.push({ m, lit: 0 });
  });
}
// giant plants on the island
function plant(x, z, s = 1, parent = scene) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(.28 * s, .22 * s, .5 * s, MAT.pot, g, 0, .25 * s, 0);
  const r = rng(Math.round(x * 13 + z * 7)); for (let i = 0; i < 6; i++) { const m = mesh(new THREE.IcosahedronGeometry(.24 * s * (.8 + r() * .5), 1), r() < .5 ? MAT.leaf : MAT.leaf2, g, (r() - .5) * .45 * s, (.65 + r() * .55) * s, (r() - .5) * .45 * s); m.rotation.set(r(), r(), r()) }
  return g;
}
function tree(x, z, s) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); cyl(.35 * s, .5 * s, 4 * s, MAT.woodDark, g, 0, 2 * s, 0); const r = rng(Math.round(x * 31 + z)); for (let i = 0; i < 5; i++)mesh(new THREE.IcosahedronGeometry((1.3 + r() * .8) * s, 1), r() < .5 ? MAT.leaf : MAT.leaf2, g, (r() - .5) * 2.2 * s, (4 + r() * 1.6) * s, (r() - .5) * 2.2 * s) }
[[-28, -14, 1.3], [-30, 8, 1.1], [26, -16, 1.2], [28, 10, 1.3], [-18, 24, 1], [18, 26, 1.1], [-34, -2, .9], [34, -4, 1], [-10, -30, 1.2], [12, -31, 1.1]].forEach(([x, z, s]) => tree(x, z, s));

// floors ---------------------------------------------------------------------
const FLOORS = [];
ROOMDEF.forEach(r => {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, tint = { open: '#f7f1ea', lounge: '#fbf1ea', trading: '#f2eef2', archives: '#f5efe9', vault: '#f3e6cf', strategy: '#eef2ef', contact: '#f6eef0', lift: '#efe6dc' }[r.id] || '#ffffff';
  const f = mesh(new THREE.PlaneGeometry(w, d), floorMat([w / 4, d / 4], tint), world, (r.x0 + r.x1) / 2, .01, (r.z0 + r.z1) / 2, false); f.rotation.x = -Math.PI / 2; f.receiveShadow = !isTouch; f.userData.floor = r.id; FLOORS.push(f);
});

// walls ----------------------------------------------------------------------
const WALLS = []; // solid wall meshes for camera fading
function wall(x0, z0, x1, z1, kind = 's', win = false) {
  const along = z0 === z1 ? 'x' : 'z', L = along === 'x' ? Math.abs(x1 - x0) : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, th = .24;
  if (kind === 's') {
    const m = MAT.wall.clone(); m.transparent = true;
    const w = box(along === 'x' ? L : th, H, along === 'x' ? th : L, m, world, cx, H / 2, cz); WALLS.push(w); w.userData.fade = 1;
    const cap = box(along === 'x' ? L + .02 : th + .04, .08, along === 'x' ? th + .04 : L + .02, MAT.wood, w, 0, H / 2 + .04, 0, false);
    if (win) { for (let k = 1; k < L / 3; k++) { const o = -L / 2 + k * 3; const pane = box(along === 'x' ? 1.9 : .26, 1.5, along === 'x' ? .26 : 1.9, MAT.window, w, along === 'x' ? o : 0, .25, along === 'x' ? 0 : o, false) } }
  } else {
    const g = new THREE.Group(); world.add(g);
    box(along === 'x' ? L : .06, H - .2, along === 'x' ? .06 : L, MAT.glass, g, cx, H / 2, cz, false);
    box(along === 'x' ? L : .12, .1, along === 'x' ? .12 : L, MAT.brass, g, cx, H - .05, cz, false);
    box(along === 'x' ? L : .12, .1, along === 'x' ? .12 : L, MAT.brass, g, cx, .05, cz, false);
    const n = Math.max(1, Math.round(L / 2.2)); for (let k = 0; k <= n; k++) { const o = -L / 2 + k * L / n; box(.06, H, .06, MAT.brass, g, along === 'x' ? cx + o : cx, H / 2, along === 'x' ? cz : cz + o, false) }
  }
  solid(along === 'x' ? Math.min(x0, x1) : cx - th / 2, along === 'x' ? cz - th / 2 : Math.min(z0, z1), along === 'x' ? Math.max(x0, x1) : cx + th / 2, along === 'x' ? cz + th / 2 : Math.max(z0, z1), 'wall');
}
// hall (glass to neighbours)
wall(-8, -7, -8, -1.5, 'g'); wall(-8, 1.5, -8, 7, 'g');
wall(8, -7, 8, -1.5, 'g'); wall(8, 1.5, 8, 7, 'g');
wall(-8, -7, -1.5, -7, 'g'); wall(1.5, -7, 8, -7, 'g');
wall(-8, 7, -6.5, 7, 'g'); wall(-3.5, 7, -1.1, 7, 's'); wall(1.1, 7, 3.5, 7, 's'); wall(6.5, 7, 8, 7, 'g');
// trading
wall(-22, -7, -16.5, -7, 'g'); wall(-13.5, -7, -8, -7, 'g'); wall(-22, 7, -8, 7); wall(-22, -7, -22, 7, 's', true);
// archives
wall(-8, -20, -8, -18.5); wall(-8, -15.5, -8, -7); wall(8, -20, 8, -18.5); wall(8, -15.5, 8, -7); wall(-8, -20, -1.2, -20); wall(1.2, -20, 8, -20);
// vault
wall(-3, -26, -3, -20); wall(3, -26, 3, -20); wall(-3, -26, 3, -26);
// office
wall(8, -7, 16, -7); wall(19, -7, 20, -7); wall(8, 7, 20, 7); wall(20, -7, 20, 7, 's', true);
// strategy
wall(-14, 7, -14, 17); wall(-2, 7, -2, 17); wall(-14, 17, -2, 17, 's', true); wall(-14, 7, -8, 7);
// contact
wall(2, 7, 2, 17); wall(14, 7, 14, 17); wall(2, 17, 14, 17, 'g');
// lift cabin
// open office + glass meeting room
wall(-22, -20, -22, -7, 's', true); wall(-22, -20, -8, -20, 's', true);
wall(-17, -20, -17, -17.8, 'g'); wall(-17, -16.4, -17, -15, 'g'); wall(-22, -15, -17, -15, 'g');
// lounge (glass to the clouds)
wall(20, -20, 20, -7, 's', true); wall(8, -20, 20, -20, 'g');
wall(-1.4, 7, -1.4, 9.6); wall(1.4, 7, 1.4, 9.6); wall(-1.4, 9.6, 1.4, 9.6);

// sliding doors ----------------------------------------------------------------
const DOORS = [];
function slidingDoor(cx, cz, along, gap, m = MAT.glassDoor, opts = {}) {
  const half = gap / 2, g = new THREE.Group(); world.add(g);
  const mk = s => { const p = box(along === 'x' ? half : .07, H - .25, along === 'x' ? .07 : half, m, g, 0, (H - .25) / 2, 0, false); if (opts.frame !== false) box(along === 'x' ? half : .09, .06, along === 'x' ? .09 : half, MAT.brass, p, 0, (H - .25) / 2 - .03, 0, false); return p };
  const D = { cx, cz, along, half, L: mk(-1), R: mk(1), open: 0, target: 0, locked: !!opts.locked, auto: opts.auto !== false, range: opts.range || 3.4, sound: opts.sound !== false, col: null };
  DOORS.push(D); placeDoor(D); return D;
}
function placeDoor(D) { const o = D.half / 2 + D.open * D.half * .92; if (D.along === 'x') { D.L.position.set(D.cx - o, D.L.position.y, D.cz); D.R.position.set(D.cx + o, D.R.position.y, D.cz) } else { D.L.position.set(D.cx, D.L.position.y, D.cz - o); D.R.position.set(D.cx, D.R.position.y, D.cz + o) } }
slidingDoor(-15, -7, 'x', 3); slidingDoor(-8, -17, 'z', 3); slidingDoor(8, -17, 'z', 3); slidingDoor(17.5, -7, 'x', 3);
slidingDoor(-8, 0, 'z', 3); slidingDoor(8, 0, 'z', 3); slidingDoor(0, -7, 'x', 3); slidingDoor(-5, 7, 'x', 3); slidingDoor(5, 7, 'x', 3);
const LIFT = slidingDoor(0, 7, 'x', 2.2, MAT.brass, { auto: false, frame: false });
LIFT.col = solid(-1.1, 6.88, 1.1, 7.12, 'liftdoor');
const VAULT = slidingDoor(0, -20, 'x', 2.4, mat('#b8935a', { r: .3, m: .8 }), { auto: false, frame: false });
VAULT.col = solid(-1.2, -20.12, 1.2, -19.88, 'vaultdoor');
// lift frame + indicator + cabin light
{ box(2.9, .35, .3, MAT.brass, world, 0, H - .1, 6.85, false); box(.18, H, .3, MAT.brass, world, -1.27, H / 2, 6.85, false); box(.18, H, .3, MAT.brass, world, 1.27, H / 2, 6.85, false);
  const cl = mesh(new THREE.PlaneGeometry(2.6, 2.4), mat('#fff3df', { e: '#ffe2b0', ei: 1.2 }), world, 0, H - .05, 8.3, false); cl.rotation.x = Math.PI / 2; }

// pendant lamps + room lights ---------------------------------------------------
const ROOMLIGHT = {};
function lamps(room, pts, color = '#ffd9a0') {
  const em = mat('#fff6e6', { e: color, ei: .15 }), lights = [], meshes = [];
  pts.forEach(([x, z]) => { meshes.push(box(.02, 1, .02, MAT.dark, world, x, H + .3, z, false), cyl(.05, .38, .3, MAT.brass, world, x, H - .25, z), cyl(.32, .32, .02, em, world, x, H - .41, z)) });
  let light = null; if (!isTouch) { const r = RD[room]; light = new THREE.PointLight(color, 0, 18, 1.4); light.position.set((r.x0 + r.x1) / 2, H - .6, (r.z0 + r.z1) / 2); scene.add(light) }
  ROOMLIGHT[room] = { em, light, meshes, level: P.visited.has(room) ? 1 : .2 };
}
lamps('hall', [[-3, -3], [3, -3], [0, 3]]); lamps('trading', [[-11, -3], [-15, -3], [-19, -3], [-15, 3]], '#cfdcff'); lamps('archives', [[-4, -12], [4, -12], [0, -16]], '#e6d9ff');
lamps('open', [[-19.5, -10.8], [-15.5, -10.8], [-11.5, -10.8], [-19.5, -17.5], [-12, -17]], '#ffe6c2'); lamps('lounge', [[12, -13], [16, -15]], '#ffd59a');
lamps('office', [[12, -3], [16, 3]]); lamps('strategy', [[-8, 12]], '#d9fff2'); lamps('contact', [[8, 12]], '#ffd0e0'); lamps('vault', [[0, -23]], '#ffd59a');

// ---------------------------------------------------------------- screens (animated canvas textures)
const SCREENS = [];
const PAL = { bg: '#22161d', grid: 'rgba(247,232,236,.07)', txt: '#f7e8ec', mute: '#b99aa6', rose: '#E3A3B6', gold: '#D4B47E', blue: '#A9C2D2', lav: '#B7A9E6', green: '#9fd0b4' };
class Screen {
  constructor(kind, w, h, opts = {}) {
    this.kind = kind; this.opts = opts; this.cv = document.createElement('canvas'); this.cv.width = opts.res || 512; this.cv.height = Math.round(this.cv.width * h / w); this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false, transparent: !!opts.holo, opacity: opts.holo ? .9 : 1, side: opts.double ? THREE.DoubleSide : THREE.FrontSide });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat); this.st = {}; this.react = 0; this.t = 0; SCREENS.push(this); this.draw(0);
  }
  draw(t) { const f = DRAW[this.kind]; if (f) { f(this.g, this.cv.width, this.cv.height, t, this.st, this); this.tex.needsUpdate = true } }
}
const TXT = (g, s, x, y, col, sz, wt = 500, al = 'left', fam = 'Inter, sans-serif') => { g.font = `${wt} ${sz}px ${fam}`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y) };
const bg = (g, W, H, s) => { g.fillStyle = s.opts.holo ? 'rgba(28,18,34,.62)' : PAL.bg; g.fillRect(0, 0, W, H); g.strokeStyle = PAL.grid; g.lineWidth = 1; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke() } for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() } };
let avatarSpeed = 0;
const DRAW = {
  market(g, W, H, t, st, s) {
    bg(g, W, H, s); const vol = .006 + avatarSpeed * .01 + s.react * .006;
    if (!st.c) { st.c = []; let p = 100; for (let i = 0; i < 46; i++) { const o = p, c = o * (1 + (Math.random() - .47) * .012); st.c.push({ o, c, h: Math.max(o, c) * 1.003, l: Math.min(o, c) * .997 }); p = c } st.last = t }
    if (t - st.last > (.9 - s.react * .55)) { const o = st.c[st.c.length - 1].c, c = o * (1 + (Math.random() - .47) * vol * 2); st.c.push({ o, c, h: Math.max(o, c) * (1 + Math.random() * vol * .5), l: Math.min(o, c) * (1 - Math.random() * vol * .5) }); st.c.shift(); st.last = t }
    const cur = st.c[st.c.length - 1]; cur.c += (Math.random() - .5) * cur.o * vol * .3; cur.h = Math.max(cur.h, cur.c); cur.l = Math.min(cur.l, cur.c);
    const mn = Math.min(...st.c.map(q => q.l)), mx = Math.max(...st.c.map(q => q.h)), top = 54, bot = H - 16, y = v => bot - (v - mn) / (mx - mn || 1) * (bot - top), cw = (W - 70) / st.c.length;
    st.c.forEach((q, i) => { const x = 10 + i * cw + cw / 2, up = q.c >= q.o; g.strokeStyle = g.fillStyle = up ? PAL.rose : PAL.lav; g.beginPath(); g.moveTo(x, y(q.h)); g.lineTo(x, y(q.l)); g.stroke(); g.fillRect(x - cw * .3, y(Math.max(q.o, q.c)), cw * .6, Math.max(1.5, Math.abs(y(q.o) - y(q.c)))) });
    const ch = (cur.c / st.c[0].o - 1) * 100; TXT(g, s.opts.title || 'FZC · MARKET', 14, 30, PAL.mute, 15, 600); TXT(g, cur.c.toFixed(2), W - 14, 30, PAL.txt, 22, 600, 'right'); TXT(g, (ch >= 0 ? '▲ +' : '▼ ') + ch.toFixed(2) + '%', W - 110, 30, ch >= 0 ? PAL.rose : PAL.lav, 15, 600, 'right');
    TXT(g, 'SIMULATED', 14, H - 4, 'rgba(185,154,166,.6)', 10, 600);
  },
  forecast(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, 'EXPLEO · FP&A 2026', 14, 28, PAL.mute, 15, 600); TXT(g, 'baseline vs XGBoost · rolling', W - 14, 28, PAL.txt, 13, 500, 'right');
    if (!st.d) { const r = rng(3); st.d = []; for (let i = 0; i < 40; i++)st.d.push(50 + i * .6 + Math.sin(i / 6) * 6 + (r() - .5) * 4) }
    const n = st.d.length, cut = 28, x = i => 16 + i * (W - 32) / (n - 1), y = v => H - 18 - (v - 40) / 40 * (H - 64), k = Math.min(n - 1, Math.floor(((t * (1 + s.react)) % 8) / 8 * n + cut * .6));
    g.lineWidth = 2.5; g.strokeStyle = PAL.rose; g.beginPath(); st.d.slice(0, Math.min(cut, k) + 1).forEach((v, i) => i ? g.lineTo(x(i), y(v)) : g.moveTo(x(i), y(v))); g.stroke();
    if (k > cut) { g.setLineDash([6, 5]); g.strokeStyle = PAL.gold; g.beginPath(); for (let i = cut; i <= k; i++) { const v = (st.d[i - 1] + st.d[i - 2] + st.d[i - 3]) / 3 + .5; i === cut ? g.moveTo(x(i), y(v)) : g.lineTo(x(i), y(v)) } g.stroke(); g.strokeStyle = PAL.blue; g.beginPath(); for (let i = cut; i <= k; i++) { const v = st.d[i] + (i % 2 ? 4 : -4); i === cut ? g.moveTo(x(i), y(v)) : g.lineTo(x(i), y(v)) } g.stroke(); g.setLineDash([]) }
    TXT(g, '— actual', 14, H - 4, PAL.rose, 11); TXT(g, '-- baseline', 90, H - 4, PAL.gold, 11); TXT(g, '-- XGBoost', 178, H - 4, PAL.blue, 11);
  },
  tax(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, 'DGI · TAX ANALYSIS 2025', 14, 28, PAL.mute, 15, 600);
    const L = ['TVA', 'IS', 'IR', 'Local'], base = [.82, .64, .48, .3]; L.forEach((l, i) => { const y = 62 + i * ((H - 80) / 4), w = (W - 120) * (base[i] + Math.sin(t * (1 + s.react) + i) * .05); TXT(g, l, 14, y + 16, PAL.txt, 14, 600); g.fillStyle = [PAL.rose, PAL.gold, PAL.blue, PAL.lav][i]; g.fillRect(80, y + 4, w, 16) });
  },
  ledger(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, 'BRIMOU · LEDGER 2024', 14, 28, PAL.mute, 15, 600);
    if (!st.rows) { st.rows = []; st.n = 0 } const sp = 1.2 - s.react * .7; if (!st.last || t - st.last > sp) { st.last = t; st.n++; const r = rng(st.n * 7); st.rows.unshift([`0${1 + st.n % 9}/09`, ['411000', '512000', '606100', '445660', '401000'][st.n % 5], (r() * 9000 + 500).toFixed(2)]); st.rows = st.rows.slice(0, 7) }
    TXT(g, 'DATE', 14, 54, PAL.mute, 11, 600); TXT(g, 'ACCOUNT', 110, 54, PAL.mute, 11, 600); TXT(g, 'AMOUNT', W - 14, 54, PAL.mute, 11, 600, 'right');
    st.rows.forEach((rw, i) => { const y = 78 + i * 24; g.globalAlpha = 1 - i * .11; TXT(g, rw[0], 14, y, PAL.txt, 13); TXT(g, rw[1], 110, y, PAL.txt, 13); TXT(g, rw[2], W - 14, y, i === 0 ? PAL.rose : PAL.txt, 13, 600, 'right'); g.globalAlpha = 1 });
  },
  skill(g, W, H, t, st, s) {
    const sk = s.opts.skill; bg(g, W, H, s); g.fillStyle = sk.color; g.fillRect(0, 0, W, 6);
    TXT(g, T(sk.title), W / 2, 56, PAL.txt, 34, 400, 'center', '"Bodoni Moda", Georgia, serif');
    sk.items.forEach((it, i) => { const y = 100 + i * 34, a = clamp((t * 2 - i * .3) % 6, 0, 1); g.globalAlpha = .55 + .45 * a; TXT(g, '• ' + it, 40, y, PAL.txt, 19); g.globalAlpha = 1 });
  },
  about(g, W, H, t, st, s) {
    g.fillStyle = '#fbf7f2'; g.fillRect(0, 0, W, H); TXT(g, 'Fatima Zahrae', W / 2, H * .38, '#5A1A30', 40, 400, 'center', '"Bodoni Moda", Georgia, serif'); g.font = 'italic 400 40px "Bodoni Moda", Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#C97A93'; g.fillText('Chakib', W / 2, H * .58);
    TXT(g, 'FINANCIAL ENGINEERING · AI', W / 2, H * .78, '#9E7B83', 14, 600, 'center'); const b = (Math.sin(t * 3) + 1) / 2; g.fillStyle = `rgba(201,122,147,${.4 + .6 * b})`; g.fillRect(W / 2 - 30, H * .86, 60, 3);
  },
  journey(g, W, H, t, st, s) {
    g.fillStyle = '#fdfcf9'; g.fillRect(0, 0, W, H); TXT(g, lang === 'fr' ? 'Mon parcours' : 'My journey', 24, 52, '#5A1A30', 40, 400, 'left', 'Parisienne, cursive');
    const pts = [['2024', 'BRIMOU'], ['2025', 'DGI'], ['2026', 'Expleo'], ['EMSI', lang === 'fr' ? '5e année' : '5th year']], y = H * .6, x0 = 50, x1 = W - 50; g.strokeStyle = '#C97A93'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    pts.forEach((p, i) => { const x = x0 + i * (x1 - x0) / 3; g.fillStyle = ['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6'][i]; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); TXT(g, p[0], x, y - 22, '#5A1A30', 18, 600, 'center'); TXT(g, p[1], x, y + 34, '#7A4352', 15, 500, 'center') });
  },
  decision(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, lang === 'fr' ? 'LABO DES DÉCISIONS' : 'DECISION LAB', W / 2, 32, PAL.mute, 15, 600, 'center');
    const opts = [['EQUITY', .42, PAL.blue], ['MAX DEBT', .9, PAL.rose], ['MIX', .74, PAL.gold]], k = Math.floor(t / 1.6) % 3;
    opts.forEach((o, i) => { const x = 40 + i * (W - 80) / 3, w = (W - 120) / 3, h = (H - 110) * o[1]; g.globalAlpha = i === k ? 1 : .4; g.fillStyle = o[2]; g.fillRect(x, H - 40 - h, w, h); TXT(g, o[0], x + w / 2, H - 18, PAL.txt, 13, 600, 'center'); g.globalAlpha = 1 });
    TXT(g, 'DSCR ≥ 1.20x ?', W / 2, 58, PAL.txt, 17, 600, 'center');
  },
  future(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, T(FUTURE.title).toUpperCase(), W / 2, 40, PAL.mute, 16, 600, 'center');
    TXT(g, 'FP&A · Risk · Data', W / 2, H * .5, PAL.txt, 32, 400, 'center', '"Bodoni Moda", Georgia, serif'); TXT(g, lang === 'fr' ? 'PFE · premier poste' : 'PFE · first role', W / 2, H * .72, PAL.rose, 18, 600, 'center');
    const p = (t % 4) / 4; g.strokeStyle = PAL.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .2, H * .86); g.lineTo(W * (.2 + .6 * p), H * .86); g.stroke();
  },
  archive(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, T(ROOMS.archives).toUpperCase(), W / 2, 44, PAL.txt, 20, 600, 'center');
    PROJECTS.forEach((p, i) => { const x = 30 + i * (W - 60) / 4, w = (W - 60) / 4 - 16; g.fillStyle = p.color; g.globalAlpha = P.opened.has(p.id) ? 1 : .35; g.fillRect(x, 80, w, H - 130); g.globalAlpha = 1; TXT(g, P.opened.has(p.id) ? '✓' : '?', x + w / 2, H / 2 + 30, '#22161d', 30, 600, 'center') });
    TXT(g, `${P.opened.size}/4`, W / 2, H - 16, PAL.mute, 14, 600, 'center');
  },
  method(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, lang === 'fr' ? 'MA MÉTHODE' : 'MY METHOD', 20, 40, PAL.mute, 20, 600); const k = Math.floor(t / 1.4) % METHOD.length;
    METHOD.forEach((m, i) => { const y = 84 + i * ((H - 100) / METHOD.length); g.fillStyle = i === k ? PAL.rose : 'rgba(247,232,236,.15)'; g.beginPath(); g.arc(34, y - 6, 9, 0, 7); g.fill(); TXT(g, `${i + 1}  ${T(m)}`, 56, y, i === k ? PAL.txt : PAL.mute, 20, i === k ? 600 : 400) });
  },
  roles(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, lang === 'fr' ? 'MES RÔLES' : 'MY ROLES', 20, 40, PAL.mute, 20, 600);
    ROLES.forEach((r, i) => { const y = 88 + i * ((H - 100) / ROLES.length); g.fillStyle = [PAL.rose, PAL.gold, PAL.blue, PAL.lav][i]; g.fillRect(20, y - 18, 6, 26); TXT(g, r.k, 38, y - 4, PAL.mute, 14, 600); TXT(g, T(r.v).slice(0, 48), 38, y + 18, PAL.txt, 18, 500) });
  },
  skillsmap(g, W, H, t, st, s) {
    bg(g, W, H, s); TXT(g, lang === 'fr' ? 'COMPÉTENCES EN PRATIQUE' : 'SKILLS IN PRACTICE', 20, 38, PAL.mute, 18, 600); const k = Math.floor(t / 1.2) % SKILLMAP.length;
    SKILLMAP.forEach(([a, b], i) => { const y = 72 + i * ((H - 84) / SKILLMAP.length); TXT(g, a, 20, y, i === k ? PAL.rose : PAL.txt, 15, 600); TXT(g, '→ ' + T(b), W / 2 - 20, y, i === k ? PAL.txt : PAL.mute, 14) });
  },
  collab(g, W, H, t) {
    g.fillStyle = '#fdfcf9'; g.fillRect(0, 0, W, H); TXT(g, lang === 'fr' ? 'Travailler avec les autres' : 'Working with others', 20, 46, '#5A1A30', 34, 400, 'left', 'Parisienne, cursive');
    [['Finance teams', '#f7d9e2'], ['RACI', '#f3e5c6'], [lang === 'fr' ? '3 environnements' : '3 settings', '#d9e6ef']].forEach(([w, c], i) => { const x = 24 + i * (W - 48) / 3, y = 78 + Math.sin(t + i) * 2; g.fillStyle = c; g.save(); g.translate(x + 70, y + 60); g.rotate((i - 1) * .04); g.fillRect(-70, -55, 140, 110); g.restore(); TXT(g, w, x + 70, y + 66, '#5A1A30', 18, 600, 'center') });
  },
  inspire(g, W, H, t) {
    g.fillStyle = '#fdf8f2'; g.fillRect(0, 0, W, H); TXT(g, T(PRINCIPLES.title), W / 2, 56, '#5A1A30', 44, 400, 'center', 'Parisienne, cursive'); TXT(g, T(PRINCIPLES.sub).toUpperCase(), W / 2, 84, '#9E7B83', 13, 600, 'center');
    PRINCIPLES.items.forEach((it, i) => { const y = 124 + i * ((H - 136) / PRINCIPLES.items.length); g.fillStyle = ['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#9fd0b4'][i]; g.beginPath(); g.arc(40, y - 6, 7, 0, 7); g.fill(); TXT(g, T(it), 58, y, '#5A1A30', 19, 500); TXT(g, it.from, W - 24, y, '#9E7B83', 13, 500, 'right') });
  },
  lift(g, W, H, t) { g.fillStyle = '#1a1014'; g.fillRect(0, 0, W, H); TXT(g, '▲ F', W / 2, H * .7, PAL.gold, H * .55, 600, 'center') },
  question(g, W, H, t, st, s) {
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(28,18,34,.55)'; g.fillRect(0, 0, W, H); g.strokeStyle = PAL.rose; g.lineWidth = 3; g.strokeRect(6, 6, W - 12, H - 12);
    const q = T(UI.finalQ), words = q.split(' '), lines = []; let cur = ''; g.font = '400 30px "Bodoni Moda", Georgia, serif'; words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > W - 60) { lines.push(cur); cur = w } else cur = tst }); lines.push(cur);
    lines.forEach((l, i) => TXT(g, l, W / 2, H / 2 - (lines.length - 1) * 19 + i * 38 + 10, PAL.txt, 30, 400, 'center', '"Bodoni Moda", Georgia, serif'));
  },
};
function screenAt(kind, w, h, x, y, z, ry, opts = {}, parent = world) {
  const s = new Screen(kind, w, h, opts); if (!opts.holo) { const b = box(w + .1, h + .1, .06, MAT.dark, parent, x, y, z, false); b.rotation.y = ry; s.mesh.position.set(0, 0, .035); b.add(s.mesh) } else { s.mesh.position.set(x, y, z); s.mesh.rotation.y = ry; parent.add(s.mesh) } s.pos = new THREE.Vector3(x, y, z); return s;
}

// ---------------------------------------------------------------- interactables
const IA = [];
const ringGeo = new THREE.RingGeometry(.62, .74, 48);
function addIA(o) {
  o.pos = o.pos instanceof THREE.Vector3 ? o.pos : new THREE.Vector3(o.pos[0], 0, o.pos[1]); o.r = o.r ?? 2.4;
  const rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: o.ringColor || '#b7a9e6', transparent: true, opacity: 0, depthWrite: false })); rm.rotation.x = -Math.PI / 2; rm.position.set(o.ringAt ? o.ringAt[0] : o.pos.x, .03, o.ringAt ? o.ringAt[1] : o.pos.z); rm.scale.setScalar(o.ringScale || 1); world.add(rm); o.ring = rm; o.hl = 0;
  (o.meshes || []).forEach(m => m.traverse(n => { if (n.isMesh || n.isSprite) n.userData.ia = o })); IA.push(o); return o;
}
let RAY_TARGETS = [];
const refreshTargets = () => { RAY_TARGETS = []; scene.traverse(n => { if ((n.isMesh) && n.userData.ia) RAY_TARGETS.push(n) }) };

// ---------------------------------------------------------------- furniture builders
function desk(x, z, ry, screenKind, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  box(1.7, .06, .82, MAT.wood, g, 0, .76, 0); [[-.78, -.36], [.78, -.36], [-.78, .36], [.78, .36]].forEach(([a, b]) => box(.05, .74, .05, MAT.metal, g, a, .37, b, false));
  box(.06, .32, .06, MAT.metal, g, 0, .95, -.22, false); const scr = new Screen(screenKind, .92, .54, opts.screen || {}); const bez = box(.98, .6, .04, MAT.dark, g, 0, 1.3, -.24); scr.mesh.position.z = .025; bez.add(scr.mesh); scr.pos = new THREE.Vector3();
  box(.5, .02, .18, MAT.white, g, 0, .8, .12, false); // keyboard
  const ch = new THREE.Group(); ch.position.set(0, 0, .78); g.add(ch); box(.52, .08, .5, opts.chair || MAT.fabricLav, ch, 0, .48, 0); box(.52, .5, .07, opts.chair || MAT.fabricLav, ch, 0, .78, .24); cyl(.03, .03, .42, MAT.metal, ch, 0, .24, 0, 8); cyl(.26, .26, .03, MAT.metal, ch, 0, .03, 0, 16);
  g.updateMatrixWorld(true); scr.mesh.getWorldPosition(scr.pos);
  const c = Math.abs(Math.cos(ry)) > .5; solidC(x, z, c ? 1.75 : .9, c ? .9 : 1.75, 'desk');
  const chairPos = new THREE.Vector3(0, 0, .78).applyMatrix4(g.matrixWorld);
  return { g, scr, chairPos, ry };
}

// ---------------------------------------------------------------- people
function person(c) {
  // realistic proportions (~1.70 m), stylised but human: shaped torso, tapered limbs, hands, face details, blinking eyes
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = (col, r = .6) => new THREE.MeshStandardMaterial({ color: col, roughness: r });
  const mBlz = m(c.blazer, .55), mP = m(c.pants, .7), mS = m(c.skin, .58), mH = m(c.hair, .42), mT = m(c.top, .7), mSh = m(c.shoe, .3);
  const lathe = (pts, mt, parent, y, sz = .64) => { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 28); const o = mesh(g, mt, parent, 0, y, 0); o.scale.z = sz; return o };
  // pelvis + legs
  lathe([[0, -.1], [.12, -.09], [.165, -.02], [.16, .06], [.135, .12], [0, .13]], mP, body, .88, .7);
  const leg = sd => {
    const hip = new THREE.Group(); hip.position.set(sd * .088, .9, 0); body.add(hip);
    mesh(new THREE.CylinderGeometry(.074, .054, .44, 14), mP, hip, 0, -.21, 0);
    const knee = new THREE.Group(); knee.position.y = -.43; hip.add(knee); mesh(new THREE.SphereGeometry(.054, 12, 10), mP, knee);
    mesh(new THREE.CylinderGeometry(.052, .036, .4, 14), mP, knee, 0, -.2, 0);
    const ank = new THREE.Group(); ank.position.y = -.4; knee.add(ank);
    const shoe = mesh(new THREE.CapsuleGeometry(.042, .17, 4, 12), mSh, ank, 0, -.035, .055); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.05, 1, .75);
    return { hip, knee, ank };
  };
  const L = leg(-1), R = leg(1);
  // chest group (counter-rotates with the walk)
  const chest = new THREE.Group(); chest.position.y = .98; body.add(chest);
  const torso = lathe([[.13, 0], [.122, .08], [.135, .2], [.162, .32], [.17, .42], [.15, .47], [.06, .5], [0, .5]], mBlz, chest, 0, .66);
  box(.085, .22, .01, mT, chest, 0, .37, .108, false); // top visible in the V of the blazer
  [-1, 1].forEach(sd => { const l = box(.05, .25, .012, mBlz, chest, sd * .055, .34, .112, false); l.rotation.z = sd * -.38 });
  [-1, 1].forEach(sd => box(.012, .012, .006, MAT.dark, chest, .03 * sd * 0, .1 + (sd > 0 ? .06 : 0), .118, false));
  const arm = sd => {
    const sh = new THREE.Group(); sh.position.set(sd * .185, .42, 0); chest.add(sh); mesh(new THREE.SphereGeometry(.055, 12, 10), mBlz, sh);
    mesh(new THREE.CylinderGeometry(.047, .04, .28, 12), mBlz, sh, 0, -.14, 0);
    const el = new THREE.Group(); el.position.y = -.28; sh.add(el); mesh(new THREE.SphereGeometry(.041, 10, 8), mBlz, el);
    mesh(new THREE.CylinderGeometry(.039, .033, .24, 12), mBlz, el, 0, -.12, 0);
    const wr = new THREE.Group(); wr.position.y = -.25; el.add(wr);
    mesh(new THREE.BoxGeometry(.055, .08, .024), mS, wr, 0, -.045, 0).scale.set(1, 1, 1.2);
    const th = mesh(new THREE.CapsuleGeometry(.011, .03, 3, 6), mS, wr, sd * -.03, -.035, .012, false); th.rotation.z = sd * .5;
    return { sh, el, wr };
  };
  const aL = arm(-1), aR = arm(1);
  // neck + head
  cyl(.038, .044, .09, mS, chest, 0, .53, 0, 12);
  const head = new THREE.Group(); head.position.y = .64; chest.add(head);
  mesh(new THREE.SphereGeometry(.1, 28, 22), mS, head).scale.set(.94, 1.15, 1.04);
  mesh(new THREE.SphereGeometry(.068, 18, 14), mS, head, 0, -.062, .028).scale.set(1, .85, 1);
  const nose = mesh(new THREE.ConeGeometry(.014, .036, 10), mS, head, 0, -.006, .104, false); nose.rotation.x = Math.PI / 2 + .25;
  [-1, 1].forEach(sd => mesh(new THREE.SphereGeometry(.021, 10, 8), mS, head, sd * .096, -.005, -.005, false).scale.set(.45, 1, .8));
  const eyes = [];
  [-1, 1].forEach(sd => {
    const e = new THREE.Group(); e.position.set(sd * .036, .02, .085); head.add(e);
    mesh(new THREE.SphereGeometry(.0155, 12, 10), m('#fbf7f4', .3), e, 0, 0, 0, false).scale.set(1.2, .85, .6);
    mesh(new THREE.SphereGeometry(.0095, 10, 8), m(c.eye || '#4a2c1c', .25), e, 0, 0, .007, false);
    mesh(new THREE.SphereGeometry(.0045, 8, 6), MAT.dark, e, 0, 0, .0125, false);
    const lid = mesh(new THREE.SphereGeometry(.017, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mS, e, 0, .002, .001, false); lid.scale.set(1.25, .25, .75); e.userData.lid = lid;
    eyes.push(e);
    const br = box(.036, .006, .006, mH, head, sd * .037, .05, .093, false); br.rotation.z = sd * -.12;
  });
  const lip = m(c.lips || '#c97a86', .45);
  [[.0, -.05, .093, .016], [0, -.058, .09, .014]].forEach(([x, y, z, len]) => { const l = mesh(new THREE.CapsuleGeometry(.0065, len, 3, 8), lip, head, x, y, z, false); l.rotation.z = Math.PI / 2 });
  // hair
  const cap = mesh(new THREE.SphereGeometry(.108, 26, 18, 0, Math.PI * 2, 0, Math.PI * .55), mH, head, 0, .02, -.012); cap.scale.set(.98, 1.12, 1.06); cap.rotation.x = -.32;
  if (c.long) {
    const mH2 = m(c.hair2 || c.hair, .42);
    mesh(new THREE.CapsuleGeometry(.075, .3, 6, 14), mH, head, 0, -.17, -.06).scale.set(1.45, 1, .55);
    [-1, 1].forEach(sd => {
      const s1 = mesh(new THREE.CapsuleGeometry(.032, .26, 4, 10), mH, head, sd * .088, -.12, .035); s1.rotation.z = sd * .07;
      const s2 = mesh(new THREE.CapsuleGeometry(.03, .16, 4, 10), mH, head, sd * .098, -.33, .03); s2.rotation.z = sd * -.18;
      const hl = mesh(new THREE.CapsuleGeometry(.012, .3, 3, 6), mH2, head, sd * .1, -.2, .052, false); hl.rotation.z = sd * .12;
      const w = mesh(new THREE.CapsuleGeometry(.026, .12, 4, 8), mH2, head, sd * .11, -.44, .015); w.rotation.z = sd * .28;
    });
  } else mesh(new THREE.SphereGeometry(.07, 14, 10), mH, head, 0, -.05, -.07).scale.set(1.25, .9, .8);
  if (c.glasses) { [-1, 1].forEach(sd => { mesh(new THREE.TorusGeometry(.025, .0032, 6, 22), MAT.brass, head, sd * .036, .02, .1, false); const tm = box(.004, .004, .09, MAT.brass, head, sd * .064, .022, .055, false) }); box(.02, .003, .003, MAT.brass, head, 0, .026, .102, false) }
  if (c.hoops) [-1, 1].forEach(sd => { const h = mesh(new THREE.TorusGeometry(.013, .0028, 6, 16), MAT.brass, head, sd * .1, -.04, .004, false); h.rotation.y = Math.PI / 2 });
  root.traverse(n => { if (n.isMesh) n.castShadow = !isTouch });
  return { root, body, chest, L, R, aL, aR, head, eyes, mBlz, ph: Math.random() * 6, state: 'idle', st: 0, blink: 1 + Math.random() * 3, look: Math.random() * 10 };
}
function poseAt(p, t, dt, amt) {
  const s = p.state, k = 1 - Math.exp(-dt * 9);
  const set = (o, x = 0, y = 0, z = 0, kk = k) => { o.rotation.x = lerp(o.rotation.x, x, kk); o.rotation.y = lerp(o.rotation.y, y, kk); o.rotation.z = lerp(o.rotation.z, z, kk) };
  let bodyY = 0, bodyX = 0;
  // blinking
  p.blink -= dt; const bl = p.blink < 0 ? 1 : 0; if (p.blink < -.13) p.blink = 2.2 + Math.random() * 3.5; p.eyes.forEach(e => { e.userData.lid.scale.y = lerp(e.userData.lid.scale.y, bl ? 1.15 : .25, .6); e.userData.lid.position.y = bl ? -.002 : .002 });
  // breathing
  const br = Math.sin(t * 1.7 + p.ph) * .5 + .5; p.chest.scale.set(1 + br * .012, 1 + br * .006, 1 + br * .02);
  const lookY = Math.sin(t * .31 + p.look) * .22 + Math.sin(t * .13 + p.look * 2) * .15, lookX = Math.sin(t * .23 + p.look) * .05;
  if (s === 'sit' || s === 'type' || s === 'notes') {
    set(p.L.hip, -1.5, .06, -.04); set(p.R.hip, -1.5, -.06, .04); set(p.L.knee, 1.48); set(p.R.knee, 1.48); set(p.L.ank, .05); set(p.R.ank, .05); bodyY = -.42;
    const ty = s === 'type' ? Math.sin(t * 13 + p.ph) * .05 : 0, wr = s === 'notes';
    set(p.aL.sh, -.85 + ty, 0, -.12); set(p.aR.sh, -.85 - ty, 0, .12); set(p.aL.el, -.75, 0, .15); set(p.aR.el, -.75, 0, -.15); set(p.aL.wr, .2); set(p.aR.wr, .2);
    if (wr) { set(p.aR.sh, -.95 + Math.sin(t * 6) * .03, .1, .25); set(p.aR.el, -.95 + Math.sin(t * 9) * .06, 0, -.3); set(p.aR.wr, .3 + Math.sin(t * 11) * .1); set(p.aL.sh, -.8, 0, -.05); set(p.aL.el, -.85, 0, .35) }
    set(p.chest, s === 'type' || wr ? .1 : -.02, 0, 0); set(p.head, wr ? .38 + Math.sin(t * .5) * .04 : s === 'type' ? .12 + lookX * .5 : lookX, s === 'type' || wr ? lookY * .2 : lookY * .6, 0, k * .6);
    if (p.wave) { set(p.aR.sh, 0, 0, 2.5 + Math.sin(t * 8) * .25); set(p.aR.el, 0, 0, .35); set(p.head, -.04, 0, .08) }
  } else {
    p.ph += dt * (2.2 + amt * 5.4) * (amt > .03 ? 1 : 0); const sw = Math.sin(p.ph) * amt, cw = Math.cos(p.ph);
    set(p.L.hip, sw * .5, 0, -.02); set(p.R.hip, -sw * .5, 0, .02);
    set(p.L.knee, (.08 + Math.max(0, Math.sin(p.ph - 1.2)) * .85) * amt); set(p.R.knee, (.08 + Math.max(0, Math.sin(p.ph - 1.2 + Math.PI)) * .85) * amt);
    set(p.L.ank, -sw * .25); set(p.R.ank, sw * .25);
    bodyY = Math.abs(cw) * .022 * amt - .01 * amt; bodyX = Math.sin(p.ph) * .012 * amt + (amt < .05 ? Math.sin(t * .45 + p.ph) * .008 : 0);
    p.body.rotation.y = lerp(p.body.rotation.y, sw * .09, k); p.body.rotation.z = lerp(p.body.rotation.z, (amt < .05 ? Math.sin(t * .45 + p.ph) * .012 : 0), k);
    set(p.chest, .03 * amt, -sw * .14, 0);
    set(p.aL.sh, -sw * .55, 0, -.07 - (1 - amt) * .02); set(p.aL.el, -.18 - Math.max(0, -sw) * .4, 0, 0); set(p.aL.wr, 0);
    if (s === 'wave') { set(p.aR.sh, 0, 0, 2.55 + Math.sin(t * 9) * .25); set(p.aR.el, 0, 0, .4); set(p.head, -.05, 0, .1) }
    else if (s === 'point') { set(p.aR.sh, -1.35, 0, .08); set(p.aR.el, -.05); set(p.head, 0, 0, 0) }
    else if (s === 'present') { set(p.aR.sh, -.8, 0, .55 + Math.sin(t * 1.4) * .1); set(p.aR.el, -.5); set(p.head, lookX, lookY * .5 - .3, 0, k * .5) }
    else if (s === 'talk' || s === 'talk2') { const on = Math.sin(t * .7 + (s === 'talk' ? 0 : Math.PI)) > 0; set(p.aR.sh, on ? -.65 + Math.sin(t * 2.6) * .18 : .05, 0, on ? .3 : .07); set(p.aR.el, on ? -.9 + Math.sin(t * 3.1) * .15 : -.2); set(p.aL.sh, on ? -.3 + Math.sin(t * 2.1) * .1 : 0, 0, -.08); set(p.head, on ? Math.sin(t * 2.2) * .05 : Math.sin(t * 1.8) * .07 + .03, on ? Math.sin(t * 1.1) * .12 : .06, 0, k * .6) }
    else if (s === 'look') { set(p.aR.sh, -.4, 0, .15); set(p.aR.el, -1.25); set(p.aL.sh, .05, 0, -.1); set(p.head, .22 + Math.sin(t * .6) * .04, Math.sin(t * .4) * .1, 0, k * .5) }
    else { set(p.aR.sh, sw * .55, 0, .07 + (1 - amt) * .02); set(p.aR.el, -.18 - Math.max(0, sw) * .4); set(p.aR.wr, 0); set(p.head, amt > .1 ? -.04 * amt : lookX, amt > .1 ? 0 : lookY, 0, k * .4) }
  }
  p.body.position.y = lerp(p.body.position.y, bodyY, k); p.body.position.x = lerp(p.body.position.x, bodyX, k);
}

// ---------------------------------------------------------------- avatar + robot
const AV = person({ blazer: '#1f1b1d', pants: '#1f1b1d', skin: '#efc3a4', hair: '#4a2a1b', hair2: '#7a4a2e', top: '#141214', shoe: '#1a1517', long: true, glasses: true, hoops: true });
scene.add(AV.root); AV.root.position.set(0, 0, 8.4); AV.root.rotation.y = Math.PI;
const blob = mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ color: '#5A1A30', transparent: true, opacity: .14, depthWrite: false }), scene, 0, .02, 0, false); blob.rotation.x = -Math.PI / 2;
const ROBOT_G = new THREE.Group(); scene.add(ROBOT_G);
{
  mesh(new THREE.SphereGeometry(.22, 28, 20), mat('#fbf8f4', { r: .25, m: .1 }), ROBOT_G);
  const vis = mesh(new THREE.SphereGeometry(.17, 24, 16, -1.1, 2.2, .9, 1.25), mat('#2a1f33', { r: .2 }), ROBOT_G, 0, .02, .07, false);
  [-1, 1].forEach(sd => mesh(new THREE.CapsuleGeometry(.018, .04, 4, 8), mat('#b7a9e6', { e: '#b7a9e6', ei: 2 }), ROBOT_G, sd * .055, .04, .225, false));
  cyl(.008, .008, .14, MAT.metal, ROBOT_G, 0, .27, 0, 6); mesh(new THREE.SphereGeometry(.035, 12, 10), mat('#E3A3B6', { e: '#E3A3B6', ei: 2 }), ROBOT_G, 0, .35, 0, false);
  [-1, 1].forEach(sd => { const r = mesh(new THREE.TorusGeometry(.07, .015, 8, 20), MAT.brass, ROBOT_G, sd * .22, 0, 0, false); r.rotation.y = Math.PI / 2 });
  ROBOT_G.position.set(1, 1.9, 9);
}

// NPCs (people at work)
const NPCS = [];
function npc(colors, x, z, ry, state) { const p = person(colors); p.root.traverse(n => { if (n.isMesh) n.castShadow = false }); p.root.position.set(x, 0, z); p.root.rotation.y = ry; p.state = state; scene.add(p.root); NPCS.push(p); return p }

// ---------------------------------------------------------------- HALL
const globe = new THREE.Group(); globe.position.set(0, 1.55, -2.4); world.add(globe);
{
  cyl(.95, 1.1, .55, MAT.white, world, 0, .27, -2.4); cyl(1.0, 1.0, .05, MAT.brass, world, 0, .57, -2.4);
  solidC(0, -2.4, 2.2, 2.2, 'globe');
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#efe7fb'); gr.addColorStop(1, '#fbeef2'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = 'rgba(122,67,82,.25)'; g.lineWidth = 1.5; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * 1024 / 12, 0); g.lineTo(i * 1024 / 12, 512); g.stroke() } for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(0, j * 512 / 6); g.lineTo(1024, j * 512 / 6); g.stroke() }
  const r = rng(12); g.fillStyle = 'rgba(183,169,230,.45)'; for (let k = 0; k < 900; k++) { const x = r() * 1024, y = 60 + r() * 392; if (Math.sin(x / 90) + Math.cos(y / 60) > .6) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sph = mesh(new THREE.SphereGeometry(.95, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: .35, metalness: .05, emissive: '#ffffff', emissiveIntensity: .08 }), globe);
  const halo = mesh(new THREE.TorusGeometry(1.25, .015, 8, 80), mat('#b7a9e6', { e: '#b7a9e6', ei: 1.5 }), globe, 0, 0, 0, false); halo.rotation.x = Math.PI / 2.4;
  const gIA = addIA({ pos: [0, -2.4], r: 3, label: { en: 'The globe of possibilities', fr: 'Le globe des possibilités' }, sub: { en: 'Four fields — click a glowing point', fr: 'Quatre domaines — clique sur un point lumineux' }, meshes: [sph], open: () => openDomains(), ringScale: 2.2 });
  DOMAINS.forEach(d => {
    const la = d.lat * Math.PI / 180, lo = d.lon * Math.PI / 180, v = new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo));
    const mk = mesh(new THREE.SphereGeometry(.075, 16, 12), mat(d.color, { e: d.color, ei: 1.6 }), globe, v.x * 1.0, v.y * 1.0, v.z * 1.0, false);
    const pin = mesh(new THREE.CylinderGeometry(.008, .008, .16, 6), mat(d.color, { e: d.color, ei: 1 }), globe, v.x * .97, v.y * .97, v.z * .97, false); pin.lookAt(globe.localToWorld(v.clone().multiplyScalar(3))); pin.rotateX(Math.PI / 2);
    const big = mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), globe, v.x, v.y, v.z, false);
    addIA({ pos: [0, -2.4], r: 0, label: d.title, sub: T(d.text).slice(0, 80) + '…', meshes: [mk, big], open: () => openDomain(d), marker: mk, noRing: true });
  });
}
{ const bigSign = sign([{ text: 'THE FINANCEVERSE', font: '500 120px "Bodoni Moda", Georgia, serif', y: .42, color: '#5A1A30' }, { text: { en: 'FATIMA’S COMPANY · FINANCE × AI', fr: 'L’ENTREPRISE DE FATIMA · FINANCE × IA' }, font: '600 44px Inter, sans-serif', y: .8, color: '#C97A93' }], 7.4, 1.25); bigSign.position.set(0, 3.65, -7.05); world.add(bigSign); BIGSIGN = bigSign }
{ // reception
  const g = new THREE.Group(); g.position.set(-5.4, 0, 3.2); g.rotation.y = Math.PI / 2; world.add(g);
  box(3, 1.05, .9, MAT.white, g, 0, .52, 0); box(3.1, .06, 1, MAT.wood, g, 0, 1.08, 0); box(3, .12, .05, MAT.brass, g, 0, .9, .46, false);
  solidC(-5.4, 3.2, 1, 3.1, 'reception');
  const welcome = sign([{ text: { en: 'Welcome', fr: 'Bienvenue' }, font: 'italic 400 120px "Bodoni Moda", Georgia, serif', y: .55, color: '#5A1A30' }], 1.6, .5, {}); welcome.position.set(0, .55, .47); g.add(welcome);
  const r = npc({ blazer: '#9DB7C9', pants: '#3d3a46', skin: '#c99a7e', hair: '#1f1712', top: '#ffffff', shoe: '#222', long: false }, -6.3, 3.2, Math.PI / 2, 'idle');
  addIA({ pos: [-4.6, 3.2], r: 2.6, label: { en: 'Reception', fr: 'Accueil' }, sub: { en: 'How to explore', fr: 'Comment explorer' }, meshes: [g, r.root], open: () => openHowTo() });
}
[[-7.3, -6.3], [7.3, -6.3], [-7.3, 6.3], [7.3, 6.3]].forEach(([x, z]) => plant(x, z, 1.6));
{ const rug = mesh(new THREE.CircleGeometry(3.4, 64), mat('#f1dfe5', { r: 1 }), world, 0, .02, 1.2, false); rug.rotation.x = -Math.PI / 2; rug.receiveShadow = !isTouch }
[['trading', -8, 0, '←'], ['archives', 0, -7, '↑'], ['office', 8, 0, '→'], ['strategy', -5, 7, '↓'], ['contact', 5, 7, '↓']].forEach(([id, x, z, ar]) => label({ en: (ar === '←' ? '← ' : '') + ROOMS[id].en + (ar !== '←' ? ' ' + ar : ''), fr: (ar === '←' ? '← ' : '') + ROOMS[id].fr + (ar !== '←' ? ' ' + ar : '') }, x, 3.35, z, { size: .28, hallOnly: true }));

// ---------------------------------------------------------------- TRADING ROOM
const tradingWall = screenAt('market', 8.4, 2.4, -21.85, 1.75, 0, Math.PI / 2, { title: 'FZC · MARKET', res: 768 });
addIA({ pos: [-20.3, 0], r: 3.2, label: { en: 'Market wall', fr: 'Mur des marchés' }, sub: { en: 'The three pillars of Fatima’s profile', fr: 'Les trois piliers du profil de Fatima' }, meshes: [tradingWall.mesh], open: () => openPillars(), ringScale: 1.6 });
const EXPDESK = [];
EXPERIENCE.forEach((e, i) => {
  const x = [-11, -14.6, -18.2][i], d = desk(x, -2.5, 0, ['forecast', 'tax', 'ledger'][i], { chair: [MAT.fabricRose, MAT.fabricLav, mat('#c7d8e3', { r: .9 })][i] }); EXPDESK.push(d);
  label(`${e.year} · ${e.org}`, x, 2.25, -2.75, { size: .26 });
  addIA({ pos: [x, -1.6], r: 2.2, label: `${e.org} · ${e.year}`, sub: e.role, meshes: [d.g], open: () => openExperience(e) });
});
{ const d1 = desk(-14.6, 2.6, Math.PI, 'market', { screen: { title: 'RISK · VaR' } }), d2 = desk(-18.2, 2.6, Math.PI, 'market', { screen: { title: 'FX · DESK' } });
  npc({ blazer: '#2f3c5e', pants: '#2b2427', skin: '#b98a6c', hair: '#2a1a12', top: '#e9eef5', shoe: '#222', long: false }, d1.chairPos.x, d1.chairPos.z, 0, 'type');
}
SKILLS.forEach((s, i) => {
  const x = -19.5 + i * 3, z = 5.6; cyl(.55, .6, .12, MAT.white, world, x, .06, z); const beam = cyl(.5, .5, 2.4, mat(s.color, { t: true, o: .12, e: s.color, ei: .6 }), world, x, 1.3, z); beam.castShadow = false;
  const sc = screenAt('skill', 1.5, 1.15, x, 1.75, z - .55, Math.PI, { holo: true, skill: s });
  solidC(x, z, 1.2, 1.2, 'pillar');
  addIA({ pos: [x, z - 1.4], r: 1.9, label: s.title, sub: s.items.slice(0, 3).join(' · '), meshes: [sc.mesh, beam], open: () => openSkill(s) });
});
label({ en: 'SKILLS', fr: 'COMPÉTENCES' }, -15, 3.25, 5.6, { size: .3 });
plant(-21.2, -6.2, 1.4); plant(-8.9, 6.1, 1.2);

// ---------------------------------------------------------------- ARCHIVES
const FOLDERS = [];
function folderFace(p, i) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const g = c.getContext('2d');
  g.fillStyle = '#fffdfa'; g.fillRect(0, 0, 512, 640); g.fillStyle = p.color; g.fillRect(0, 0, 512, 14); g.fillRect(0, 626, 512, 14);
  g.font = '600 30px Inter, sans-serif'; g.fillStyle = '#9E7B83'; g.textAlign = 'center'; g.fillText('PROJECT 0' + (i + 1), 256, 70);
  g.save(); g.translate(256, 300); g.strokeStyle = p.color; g.fillStyle = p.color; g.lineWidth = 14; g.lineCap = g.lineJoin = 'round';
  if (p.id === 'fpa') { g.beginPath(); g.moveTo(-130, 110); g.lineTo(-130, -120); g.moveTo(-130, 110); g.lineTo(140, 110); g.stroke(); g.beginPath(); g.moveTo(-110, 70); g.lineTo(-50, 20); g.lineTo(0, 45); g.lineTo(50, -20); g.stroke(); g.setLineDash([18, 16]); g.beginPath(); g.moveTo(50, -20); g.lineTo(130, -80); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(130, -80, 16, 0, 7); g.fill() }
  if (p.id === 'quant') { const sl = [[0, 2.2, .95], [2.2, 3.9, .7], [3.9, 5.2, .5], [5.2, 6.283, .3]]; sl.forEach(([a, b, o]) => { g.globalAlpha = o; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 130, a, b); g.closePath(); g.fill() }); g.globalAlpha = 1; g.strokeStyle = '#fffdfa'; g.lineWidth = 8; sl.forEach(([a]) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 130, Math.sin(a) * 130); g.stroke() }) }
  if (p.id === 'tanger') { g.beginPath(); g.moveTo(-140, 120); g.lineTo(-140, -10); g.lineTo(-80, -60); g.lineTo(-80, -10); g.lineTo(-20, -60); g.lineTo(-20, -10); g.lineTo(40, -60); g.lineTo(40, 120); g.closePath(); g.globalAlpha = .9; g.fill(); g.globalAlpha = 1; g.fillRect(70, -130, 40, 250); g.fillStyle = '#fffdfa'; [-110, -50, 10].forEach(x => g.fillRect(x, 30, 30, 34)); g.fillStyle = p.color; g.globalAlpha = .4; g.beginPath(); g.arc(90, -160, 22, 0, 7); g.arc(120, -190, 16, 0, 7); g.fill(); g.globalAlpha = 1 }
  if (p.id === 'credit') { g.beginPath(); g.moveTo(0, -140); g.lineTo(120, -95); g.lineTo(110, 30); g.quadraticCurveTo(90, 110, 0, 145); g.quadraticCurveTo(-90, 110, -110, 30); g.lineTo(-120, -95); g.closePath(); g.globalAlpha = .9; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#fffdfa'; g.lineWidth = 16; g.beginPath(); g.moveTo(-50, 5); g.lineTo(-10, 50); g.lineTo(60, -40); g.stroke() }
  g.restore(); g.fillStyle = '#5A1A30'; g.font = '400 58px "Bodoni Moda", Georgia, serif'; g.fillText(SHORT[p.id], 256, 545);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; FACES.push({ c, tex, p, i, draw: () => { } });
  return new THREE.Mesh(new THREE.PlaneGeometry(.7, .875), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}
const FACES = [];
PROJECTS.forEach((p, i) => {
  const [x, z] = [[-5, -12.6], [-1.8, -14.7], [1.8, -14.7], [5, -12.6]][i];
  cyl(.5, .58, 1, MAT.white, world, x, .5, z); const ring = mesh(new THREE.TorusGeometry(.42, .022, 8, 48), mat(p.color, { e: p.color, ei: 1.2 }), world, x, 1.02, z, false); ring.rotation.x = Math.PI / 2;
  solidC(x, z, 1.2, 1.2, 'pedestal');
  const g = new THREE.Group(); g.position.set(x, 1.65, z); world.add(g);
  const cm = mat(p.color, { r: .45, e: p.color, ei: .12 }); box(.8, 1, .06, cm, g, 0, 0, 0); box(.3, .1, .06, cm, g, -.22, .54, 0); 
  const face = folderFace(p, i); face.position.set(.02, .02, .048); g.add(face);
  label(`0${i + 1} · ${SHORT[p.id]}`, x, 2.75, z, { size: .25, border: p.color });
  const F = { p, g, cm, ring, base: 1.65, x, z }; FOLDERS.push(F);
  addIA({ pos: [x, z + 1.2], r: 2.2, label: p.title, sub: T(p.q), meshes: [g], open: () => openProject(p), folder: F, ringColor: p.color });
});
const archWall1 = screenAt('archive', 4.6, 1.8, -4.6, 1.8, -19.85, 0); const archWall2 = screenAt('archive', 4.6, 1.8, 4.6, 1.8, -19.85, 0);
label({ en: '◆ THE VAULT', fr: '◆ LE COFFRE' }, 0, 3.25, -20, { size: .28 });
[[-7.3, -19.3], [7.3, -7.7], [-7.3, -7.7]].forEach(([x, z]) => plant(x, z, 1.2));
for (let s = 0; s < 2; s++) { const x = s ? 7.4 : -7.4, g = new THREE.Group(); g.position.set(x, 0, -10); world.add(g); box(.5, 2.4, 3.2, MAT.wood, g, 0, 1.2, 0); const r = rng(s + 5); for (let k = 0; k < 4; k++)for (let j = 0; j < 9; j++)box(.34, .42, .16, mat(['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#f1e7dd'][Math.floor(r() * 5)], { r: .8 }), g, s ? -.1 : .1, .35 + k * .55, -1.4 + j * .35, false); solidC(x, -10, .6, 3.3, 'shelf') }
// vault content
const CRYSTAL = mesh(new THREE.OctahedronGeometry(.42, 0), mat('#E3A3B6', { r: .15, m: .3, e: '#d98da4', ei: .7 }), world, 0, 1.7, -23.2, false);
cyl(.5, .6, 1, MAT.brass, world, 0, .5, -23.2); solidC(0, -23.2, 1.2, 1.2, 'crystal');
addIA({ pos: [0, -22], r: 2.2, label: T(SECRET.title), sub: { en: 'A personal note', fr: 'Une note personnelle' }, meshes: [CRYSTAL], open: () => openSecret() });

// ---------------------------------------------------------------- OFFICE
const myDesk = desk(16.6, 0, -Math.PI / 2, 'about', { chair: MAT.fabricRose });
addIA({ pos: [15.2, 0], r: 2, label: { en: 'Fatima’s desk', fr: 'Le bureau de Fatima' }, sub: { en: 'Sit down and ask her a question', fr: 'Assieds-toi et pose-lui une question' }, meshes: [myDesk.g], open: () => sitAtDesk() });
{ // portrait
  const tl = new THREE.TextureLoader(); const ph0 = new THREE.MeshBasicMaterial({ toneMapped: false }); const useTex = t => { t.colorSpace = THREE.SRGBColorSpace; ph0.map = t; ph0.needsUpdate = true }; tl.load('assets/avatar-illustration.png', useTex, undefined, () => tl.load('assets/avatar.jpg', useTex));
  const fr = box(1.5, 1.5, .08, MAT.brass, world, 19.82, 1.75, -3.4); fr.rotation.y = -Math.PI / 2; const ph = mesh(new THREE.PlaneGeometry(1.32, 1.32), ph0, fr, 0, 0, .045, false);
  addIA({ pos: [18.6, -3.4], r: 2.2, label: 'Fatima Zahrae Chakib', sub: { en: 'Financial Engineering & AI', fr: 'Ingénierie financière & IA' }, meshes: [fr], open: () => openAbout() });
}
{ // bookshelf = certifications
  const g = new THREE.Group(); g.position.set(12.5, 0, -6.6); world.add(g); box(3.2, 2.3, .45, MAT.wood, g, 0, 1.15, 0); const r = rng(77);
  for (let k = 0; k < 4; k++)for (let j = 0; j < 11; j++) { const h = .32 + r() * .12; box(.2, h, .3, mat(['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#efe5da', '#7A4352'][Math.floor(r() * 6)], { r: .8 }), g, -1.35 + j * .27, .18 + k * .55 + h / 2, .03, false) }
  solidC(12.5, -6.6, 3.3, .6, 'shelf');
  addIA({ pos: [12.5, -5.3], r: 2.2, label: { en: 'Learning shelf', fr: 'L’étagère des savoirs' }, sub: { en: '10 certifications', fr: '10 certifications' }, meshes: [g], open: () => openCerts() });
}
const journeyBoard = screenAt('journey', 3.6, 1.6, 12.4, 1.65, 6.85, Math.PI);
addIA({ pos: [12.4, 5.4], r: 2.4, label: { en: 'My journey', fr: 'Mon parcours' }, sub: '2024 → 2026', meshes: [journeyBoard.mesh], open: () => openJourney() });
{ const ac = new THREE.Group(); ac.position.set(10, 0, 4.6); world.add(ac); box(1, .45, .9, MAT.fabricLav, ac, 0, .3, 0); box(1, .6, .2, MAT.fabricLav, ac, 0, .7, .38); solidC(10, 4.6, 1, .9) }
plant(19.2, 6.2, 1.5); plant(8.9, -6.2, 1.2);
{ const rug = mesh(new THREE.PlaneGeometry(4, 3), mat('#e3e9f0', { r: 1 }), world, 15.8, .02, 0, false); rug.rotation.x = -Math.PI / 2 }

// ---------------------------------------------------------------- STRATEGY ROOM
const TABLE = { x: -8, z: 12.2 };
let RIM = null;
const HOLO = [];
{
  cyl(2.1, 2.1, .08, MAT.white, world, TABLE.x, .78, TABLE.z, 48); cyl(.5, .7, .76, MAT.white, world, TABLE.x, .38, TABLE.z); RIM = mesh(new THREE.TorusGeometry(2.08, .03, 8, 80), mat('#9fd0b4', { e: '#9fd0b4', ei: 1.4 }), world, TABLE.x, .83, TABLE.z, false); RIM.rotation.x = Math.PI / 2; const rim = RIM;
  solidC(TABLE.x, TABLE.z, 4.2, 4.2, 'table');
  METHOD.forEach((m, i) => {
    const r = .45 + i * .26, y = 1.05 + i * .28, ring = mesh(new THREE.TorusGeometry(r, .012, 8, 64), mat(['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#9fd0b4'][i], { e: ['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#9fd0b4'][i], ei: 1.5, t: true, o: 0 }), world, TABLE.x, y, TABLE.z, false); ring.rotation.x = Math.PI / 2;
    const lb = label({ en: `${i + 1} · ${m.en}`, fr: `${i + 1} · ${m.fr}` }, TABLE.x + 1.75, 1.15 + i * .3, TABLE.z, { size: .17 }); lb.material.opacity = 0;
    HOLO.push({ ring, lb, y });
  });
  // chairs: hers (north) and the visitor's (south)
  const chair = (x, z, ry, m) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g); box(.55, .08, .52, m, g, 0, .48, 0); box(.55, .62, .07, m, g, 0, .82, -.25); cyl(.03, .03, .44, MAT.metal, g, 0, .24, 0, 8); return g };
  chair(TABLE.x, TABLE.z - 2.75, 0, MAT.fabricRose); const vc = chair(TABLE.x, TABLE.z + 2.75, Math.PI, MAT.fabricLav);
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { const c = chair(TABLE.x + a * 2.5, TABLE.z + b * 1.4, a > 0 ? -Math.PI / 2 : Math.PI / 2, mat('#e4dccf', { r: .9 })) });
  addIA({ pos: [TABLE.x, TABLE.z - 2.4], r: 2.8, label: { en: 'Strategy table', fr: 'Table de stratégie' }, sub: { en: 'Her way of working, step by step', fr: 'Sa méthode, étape par étape' }, meshes: [rim], open: () => openMethod(), ringAt: [TABLE.x, TABLE.z - 2.6] });
  addIA({ pos: [TABLE.x, TABLE.z + 3.3], r: 2, label: UI.sit, sub: { en: 'The final scene', fr: 'La scène finale' }, meshes: [vc], open: () => startEnding(), ringColor: '#E3A3B6' });
}
const QSCREEN = screenAt('question', 3.4, 1, TABLE.x, 2.35, 7.45, 0, { holo: true, res: 1024 }); QSCREEN.mesh.visible = false;
{ const g = new THREE.Group(); g.position.set(-12.7, 0, 9); world.add(g); box(.9, 1, .6, MAT.white, g, 0, .5, 0); const s = new Screen('decision', 1.1, .7); const b = box(1.18, .78, .05, MAT.dark, g, 0, 1.35, -.1); b.rotation.x = -.35; s.mesh.position.z = .03; b.add(s.mesh); solidC(-12.7, 9, 1, .7);
  addIA({ pos: [-12.7, 10.2], r: 2, label: { en: 'Decision lab', fr: 'Laboratoire des décisions' }, sub: { en: 'Choose a financing scenario', fr: 'Choisis un scénario de financement' }, meshes: [g], open: () => openDecision() }); }

plant(-13.3, 16.3, 1.4); plant(-2.7, 16.3, 1.4);

// ---------------------------------------------------------------- CONTACT / FUTURE
const PORTAL = new THREE.Group(); PORTAL.position.set(9.5, 0, 15.7); world.add(PORTAL);
let portalTex;
{
  const c = document.createElement('canvas'); c.width = c.height = 256; portalTex = { c, g: c.getContext('2d'), tex: new THREE.CanvasTexture(c) }; portalTex.tex.colorSpace = THREE.SRGBColorSpace;
  const disc = mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshBasicMaterial({ map: portalTex.tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }), PORTAL, 0, 1.6, 0, false);
  const t1 = mesh(new THREE.TorusGeometry(1.45, .08, 16, 96), mat('#E3A3B6', { e: '#E3A3B6', ei: 1.8, r: .3 }), PORTAL, 0, 1.6, 0, false);
  const t2 = mesh(new THREE.TorusGeometry(1.6, .02, 8, 96), mat('#B7A9E6', { e: '#B7A9E6', ei: 2 }), PORTAL, 0, 1.6, 0, false);
  box(3.6, .12, 1, MAT.white, PORTAL, 0, .06, 0); solidC(9.5, 15.7, 3.4, .8, 'portal');
  PORTAL.userData = { disc, t1, t2 };
  label({ en: 'CONTACT PORTAL', fr: 'PORTAIL DE CONTACT' }, 9.5, 3.55, 15.7, { size: .3 });
  addIA({ pos: [9.5, 14.2], r: 2.6, label: { en: 'Contact portal', fr: 'Portail de contact' }, sub: { en: 'Open her business card', fr: 'Ouvrir sa carte de visite' }, meshes: [PORTAL], open: () => openCard(), ringColor: '#E3A3B6', ringScale: 1.4 });
}
const futureScreen = screenAt('future', 2.6, 1.5, 4.4, 1.7, 15.2, Math.PI, { holo: true });
cyl(.5, .55, .1, MAT.white, world, 4.4, .05, 15.2); solidC(4.4, 15.2, 1, .6);
addIA({ pos: [4.4, 13.8], r: 2.2, label: FUTURE.title, sub: { en: 'Goals and opportunities', fr: 'Objectifs et opportunités' }, meshes: [futureScreen.mesh], open: () => openFuture() });
plant(2.7, 16.3, 1.3); plant(13.3, 7.8, 1.3);
{ const b = box(2, .45, .6, MAT.wood, world, 11.8, .25, 9.2); solidC(11.8, 9.2, 2, .6) }
const liftScreen = screenAt('lift', .9, .3, 0, 3.32, 6.66, Math.PI);

// ---------------------------------------------------------------- OPEN OFFICE (ambient team, no names or roles)
function deskProps(d, k) { const r = rng(k * 9 + 3), mugC = ['#fbf8f4', '#f3d6df', '#d9e6ef', '#efe2c8'][k % 4]; const mug = cyl(.045, .04, .1, mat(mugC, { r: .4 }), d.g, .58, .84, .12, 12); const h = mesh(new THREE.TorusGeometry(.03, .008, 6, 12), mat(mugC), mug, .05, 0, 0, false); h.rotation.y = Math.PI / 2; box(.24, .018, .32, mat(['#B7A9E6', '#D98DA4', '#9DB7C9', '#C9A66B'][Math.floor(r() * 4)], { r: .8 }), d.g, -.55, .8, .12, false); if (r() < .5) plant(-.62, -.22, .45, d.g).position.y = .79 }
const OPEN_DESKS = [];
[-19.5, -15.5, -11.5].forEach((x, i) => {
  const a = desk(x, -9.9, 0, ['forecast', 'market', 'tax'][i], { screen: { title: 'OPS · KPI' }, chair: [MAT.fabricLav, MAT.fabricRose, mat('#c7d8e3', { r: .9 })][i] });
  const b = desk(x, -11.75, Math.PI, ['ledger', 'market', 'forecast'][i], { screen: { title: 'TREASURY' }, chair: [MAT.fabricRose, mat('#c7d8e3', { r: .9 }), MAT.fabricLav][i] });
  deskProps(a, i); deskProps(b, i + 3); OPEN_DESKS.push(a, b);
});
const TEAM = [
  { blazer: '#3d4a63', pants: '#2b2427', skin: '#c99a7e', hair: '#1f1712', top: '#eef2f6', shoe: '#222' }, { blazer: '#9b5b6e', pants: '#2b2427', skin: '#e9bf9f', hair: '#5a3a26', top: '#fff', shoe: '#222', long: true },
  { blazer: '#6f7f6a', pants: '#3a3036', skin: '#b98a6c', hair: '#2a1a12', top: '#f5f1ea', shoe: '#222' }, { blazer: '#c9a66b', pants: '#2b2427', skin: '#dcae8e', hair: '#3a2419', top: '#fff', shoe: '#222', long: true },
  { blazer: '#4b3a6e', pants: '#2b2427', skin: '#e0b89c', hair: '#1a1210', top: '#fff', shoe: '#222' }, { blazer: '#2f4d52', pants: '#2b2427', skin: '#c48f70', hair: '#2a1a12', top: '#eef', shoe: '#222', long: true },
];

// a small ambient team (fictional figures, no names or roles)
npc(TEAM[1], OPEN_DESKS[3].chairPos.x, OPEN_DESKS[3].chairPos.z, 0, 'type');
npc(TEAM[0], OPEN_DESKS[0].chairPos.x, OPEN_DESKS[0].chairPos.z, Math.PI, 'notes');
npc(TEAM[4], -12.2, -8.55, Math.PI * .9, 'present'); npc(TEAM[5], -10.9, -8.7, -Math.PI * .75, 'talk2');




// glass meeting room with the method
{ const tb = new THREE.Group(); tb.position.set(-19.6, 0, -17.5); world.add(tb); box(1.3, .06, 2.4, MAT.white, tb, 0, .76, 0); box(.12, .74, 1.6, MAT.metal, tb, 0, .37, 0, false); solidC(-19.6, -17.5, 1.4, 2.5, 'mtable');
  [[-.95, -.6], [-.95, .6], [.95, -.6], [.95, .6]].forEach(([a, b]) => { const c = new THREE.Group(); c.position.set(-19.6 + a, 0, -17.5 + b); c.rotation.y = a > 0 ? -Math.PI / 2 : Math.PI / 2; world.add(c); box(.48, .07, .46, mat('#e4dccf', { r: .9 }), c, 0, .48, 0); box(.48, .5, .06, mat('#e4dccf', { r: .9 }), c, 0, .76, -.22) });
  const ms = screenAt('method', 2.6, 1.5, -21.85, 1.7, -17.5, Math.PI / 2);
  addIA({ pos: [-18.2, -17.1], r: 2.2, label: { en: 'Meeting room · method', fr: 'Salle de réunion · méthode' }, sub: { en: 'Her way of working', fr: 'Sa méthode de travail' }, meshes: [ms.mesh, tb], open: () => openMethod() }); }
const rolesBoard = screenAt('roles', 3, 1.7, -14.6, 1.75, -19.85, 0);
addIA({ pos: [-14.6, -18.3], r: 2.1, label: { en: 'Roles wall', fr: 'Le mur des rôles' }, sub: { en: 'Her roles so far', fr: 'Ses rôles jusqu’ici' }, meshes: [rolesBoard.mesh], open: () => openRoles() });
const skillsBoard = screenAt('skillsmap', 3.2, 1.7, -10.4, 1.75, -19.85, 0);
addIA({ pos: [-10.4, -18.3], r: 2.1, label: { en: 'Skills in practice', fr: 'Compétences en pratique' }, sub: { en: 'Where each skill was used', fr: 'Où chaque compétence a servi' }, meshes: [skillsBoard.mesh], open: () => openSkillsMap() });
{ const g = new THREE.Group(); g.position.set(-13, 0, -15.9); world.add(g); [-1, 1].forEach(sd => box(.05, 1.9, .05, MAT.metal, g, sd * .85, .95, 0, false)); const wb = screenAt('collab', 1.7, 1.05, -13, 1.35, -15.9, 0, {}, world); solidC(-13, -15.9, 1.8, .3);
  addIA({ pos: [-13, -14.7], r: 1.9, label: { en: 'Working with others', fr: 'Travailler avec les autres' }, sub: { en: 'Collaboration in her projects', fr: 'La collaboration dans ses projets' }, meshes: [wb.mesh], open: () => openCollab() }); }
plant(-21.2, -7.8, 1.3); plant(-8.9, -19.2, 1.3); plant(-16.6, -14.6, .9);

// ---------------------------------------------------------------- LOUNGE (a calm break)
function sofa(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g); const m = mat('#efe2e6', { r: 1 }); box(2.3, .4, .95, m, g, 0, .22, 0); box(2.1, .14, .8, mat('#f6ecef', { r: 1 }), g, 0, .48, .04); box(2.3, .62, .24, m, g, 0, .74, -.36); [-1, 1].forEach(sd => box(.22, .58, .95, m, g, sd * 1.04, .4, 0)); [-.55, .55].forEach(o => { const c = box(.5, .4, .14, [MAT.fabricLav, MAT.fabricRose][o > 0 ? 1 : 0], g, o, .72, -.2); c.rotation.x = -.2 }); return g }
function armchair(x, z, ry, m) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g); box(.9, .42, .85, m, g, 0, .24, 0); box(.9, .62, .2, m, g, 0, .68, -.33); [-1, 1].forEach(sd => box(.16, .5, .85, m, g, sd * .42, .42, 0)); solidC(x, z, .9, .9); return g }
const SOFA = sofa(18.5, -14.4, -Math.PI / 2); solidC(18.5, -14.4, 1, 2.3);
armchair(13.4, -16.6, Math.PI / 2, mat('#d9e6ef', { r: 1 })); armchair(13.4, -12.2, Math.PI / 2, mat('#f1e3c8', { r: 1 }));
cyl(.62, .62, .06, MAT.wood, world, 16, .42, -14.4); cyl(.08, .12, .4, MAT.brass, world, 16, .2, -14.4, 12); solidC(16, -14.4, 1.2, 1.2);
cyl(.05, .045, .1, mat('#fbf8f4'), world, 15.8, .5, -14.2, 12); box(.3, .04, .22, MAT.fabricLav, world, 16.2, .47, -14.6, false);
{ const rug = mesh(new THREE.CircleGeometry(2.6, 48), mat('#f3e4ea', { r: 1 }), world, 16, .02, -14.4, false); rug.rotation.x = -Math.PI / 2 }
npc(TEAM[3], 13.4, -12.2, Math.PI / 2, 'sit');
{ // coffee corner
  const g = new THREE.Group(); g.position.set(8.65, 0, -10.6); world.add(g); box(.7, .95, 2.8, MAT.white, g, 0, .47, 0); box(.76, .05, 2.86, MAT.wood, g, 0, .97, 0); solidC(8.65, -10.6, .75, 2.9);
  const mach = box(.36, .46, .34, MAT.dark, g, 0, 1.23, -.6); box(.2, .06, .02, mat('#E3A3B6', { e: '#E3A3B6', ei: 2 }), mach, .0, .12, .175, false); box(.04, .12, .04, MAT.metal, mach, 0, -.12, .12, false);
  [-.1, .2, .5].forEach((o, k) => cyl(.045, .04, .1, mat(['#fbf8f4', '#f3d6df', '#d9e6ef'][k], { r: .4 }), g, 0, 1.05, o, 12)); plant(0, 1.05, .5, g).position.set(0, 1, .95);
  addIA({ pos: [9.9, -10.6], r: 2, label: { en: 'Coffee corner', fr: 'Coin café' }, sub: { en: 'Take a break — and get a hint', fr: 'Faire une pause — et obtenir un indice' }, meshes: [g], open: () => coffeeBreak() });
}
{ // library = certifications
  const g = new THREE.Group(); g.position.set(11.6, 0, -7.4); g.rotation.y = Math.PI; world.add(g); box(3, 2.2, .42, MAT.wood, g, 0, 1.1, 0); const r = rng(55);
  for (let k = 0; k < 4; k++)for (let j = 0; j < 10; j++) { const h = .3 + r() * .12; box(.2, h, .28, mat(['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#efe5da'][Math.floor(r() * 5)], { r: .8 }), g, -1.25 + j * .27, .18 + k * .52 + h / 2, .04, false) }
  solidC(11.6, -7.4, 3.1, .5); addIA({ pos: [11.6, -8.7], r: 2, label: { en: 'Library', fr: 'Bibliothèque' }, sub: { en: '10 certifications', fr: '10 certifications' }, meshes: [g], open: () => openCerts() }); }
const inspire = screenAt('inspire', 3, 2, 19.85, 1.7, -10.2, -Math.PI / 2);
addIA({ pos: [18.3, -10.2], r: 2.2, label: PRINCIPLES.title, sub: PRINCIPLES.sub, meshes: [inspire.mesh], open: () => openPrinciples() });
addIA({ pos: [17.3, -14.4], r: 1.6, label: { en: 'Sofa', fr: 'Canapé' }, sub: { en: 'Sit and enjoy the view', fr: 'S’asseoir et profiter de la vue' }, meshes: [SOFA], open: () => { sitAt(new THREE.Vector3(18.3, 0, -14.4), -Math.PI / 2, [17.1, -14.4]); say({ en: 'Nice view on the clouds, isn’t it?', fr: 'Jolie vue sur les nuages, non ?' }, 5) } });
plant(9.2, -19.2, 1.5); plant(19.2, -19.2, 1.5); plant(19.2, -7.8, 1.2);

// ---------------------------------------------------------------- collectibles
const COINS = [];
{
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c9a66b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff6e0'; g.font = '700 90px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('%', 64, 70);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshStandardMaterial({ map: tex, metalness: .6, roughness: .3, emissive: '#c9a66b', emissiveIntensity: .25 }), edge = new THREE.MeshStandardMaterial({ color: '#c9a66b', metalness: .8, roughness: .25 });
  [['c1', -7.2, -6.2], ['c2', -21.2, 6.2], ['c3', 7.2, -19.3], ['c4', 19.3, -6.3], ['c5', -13.3, 16.2]].forEach(([id, x, z]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .05, 32), [edge, face, face]); m.rotation.x = Math.PI / 2; const g2 = new THREE.Group(); g2.add(m); g2.position.set(x, .9, z); world.add(g2);
    const C = { id, g: g2, got: P.coins.has(id), t: 0 }; if (C.got) g2.visible = false; COINS.push(C);
  });
}

// ---------------------------------------------------------------- confetti
function confetti() {
  if (reduce) return; const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv); const g = cv.getContext('2d');
  const cols = ['#D98DA4', '#C9A66B', '#9DB7C9', '#B7A9E6', '#5A1A30'], ps = Array.from({ length: 70 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .45, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, s: 4 + Math.random() * 6, c: cols[Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
  let f = 0; const loop = () => { g.clearRect(0, 0, cv.width, cv.height); ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += .1; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore() }); g.globalAlpha = Math.max(0, 1 - f / 80); if (++f < 80) requestAnimationFrame(loop); else cv.remove() }; loop();
}

// ---------------------------------------------------------------- UI: toasts, bubble, room toast
const toast = (txt, ms = 2200) => { const t = $('#toast'); t.textContent = txt; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms) };
let bubbleT = 0;
function say(txt, sec) { const b = $('#bubble'); $('#bTxt').textContent = T(txt); b.hidden = false; b.style.opacity = 1; bubbleT = sec || clamp(T(txt).length / 14, 4, 11) }
function roomToast(id) { $('#rtK').textContent = 'The Financeverse'; $('#rtB').textContent = T(ROOMS[id]); const e = $('#roomToast'); e.classList.add('show'); clearTimeout(roomToast.h); roomToast.h = setTimeout(() => e.classList.remove('show'), 2400) }

// ---------------------------------------------------------------- panels
let panelFn = null, panelClose = null;
function openPanel(fn, onClose) {
  panelFn = fn; panelClose = onClose || null; $('#pBody').innerHTML = fn(); $('#panel').hidden = false; canvas.classList.add('blur'); $('#tip').hidden = true; keys.clear();
  wirePanel(); setTimeout(() => $('#panel .pX').focus({ preventScroll: true }), 30); sfx.open();
}
function rerenderPanel() { if (!$('#panel').hidden && panelFn) { $('#pBody').innerHTML = panelFn(); wirePanel() } }
let pendingWin = false;
function closePanel() { if ($('#panel').hidden) return; $('#panel').hidden = true; canvas.classList.remove('blur'); const c = panelClose; panelFn = null; panelClose = null; sfx.close(); if (c) c(); canvas.focus({ preventScroll: true }); if (pendingWin) { pendingWin = false; setTimeout(() => { toast('✓ ' + T(UI.missionDone)); sfx.win(); confetti() }, 350) } }
$('#panel .pX').onclick = closePanel;
$('#panel').addEventListener('click', e => { if (e.target.id === 'panel') closePanel() });
let wireHooks = [];
function wirePanel() { $$('#pBody [data-proj]').forEach(b => b.onclick = () => { closePanel(); openProject(PROJECTS.find(p => p.id === b.dataset.proj)) }); $$('#pBody [data-go]').forEach(b => b.onclick = () => { const f = PANELS[b.dataset.go]; if (f) { closePanel(); f() } }); wireHooks.forEach(h => h()); wireHooks = [] }
const pills = arr => `<div class="pills">${arr.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;

function openHowTo() {
  AV.state = 'wave'; AV.st = 2;
  openPanel(() => `<span class="pk">${T(ROOMS.hall)}</span><h2 class="ph">The <em>Financeverse</em></h2><p class="pq">${T(UI.tagline)}</p>
  <p class="pp">${T(isTouch ? UI.controlsTouch : UI.controlsDesk)}</p>
  <div class="grid2">${['trading', 'archives', 'office', 'strategy', 'contact'].map(r => `<button class="card2" data-travel="${r}"><b>${T(ROOMS[r])}</b><small>${T(ROBOT[r]).split(/[.:]/)[0]}</small></button>`).join('')}<button class="card2" data-go="menu"><b>☰ ${T(UI.menu)}</b><small>${T(UI.modeMenuSub)}</small></button></div>`);
  wireTravelButtons();
}
function wireTravelButtons() { $$('#pBody [data-travel]').forEach(b => b.onclick = () => { closePanel(); travel(b.dataset.travel) }) }
function openDomains() { stamp('hall'); openPanel(() => `<span class="pk">${T(ROOMS.hall)}</span><h2 class="ph">${lang === 'fr' ? 'Quatre <em>domaines</em>' : 'Four <em>fields</em>'}</h2><div class="grid2">${DOMAINS.map(d => `<button class="card2" data-dom="${d.id}"><b style="color:${d.color}">●</b><b>${T(d.title)}</b><small>${T(d.text)}</small></button>`).join('')}</div>`); $$('#pBody [data-dom]').forEach(b => b.onclick = () => openDomain(DOMAINS.find(d => d.id === b.dataset.dom))) }
function openDomain(d) { stamp('hall'); openPanel(() => `<span class="pk">${lang === 'fr' ? 'Domaine' : 'Field'}</span><h2 class="ph">${T(d.title)}</h2><p class="pp">${T(d.text)}</p><div class="grid2">${d.links.map(id => { const p = PROJECTS.find(q => q.id === id); return `<button class="card2" data-proj="${id}"><b>${esc(p.title)}</b><small>${T(p.q)}</small></button>` }).join('')}</div>`) }
function openPillars() { openPanel(() => `<span class="pk">${T(ROOMS.trading)}</span><h2 class="ph">${lang === 'fr' ? 'Trois <em>piliers</em>' : 'Three <em>pillars</em>'}</h2><div class="rows">${[['Data-Driven Strategy', { en: 'Forecasting and predictive analytics that support budgeting and steering.', fr: 'Prévision et analyse prédictive au service du budget et du pilotage.' }], ['Risk Intelligence', { en: 'Actuarial thinking, Monte-Carlo and VaR, credit-risk governance.', fr: 'Logique actuarielle, Monte-Carlo et VaR, gouvernance du risque de crédit.' }], ['Financial Modeling', { en: 'From corporate finance models to strategy backtests.', fr: 'Des modèles de corporate finance aux backtests de stratégies.' }]].map(([a, b]) => `<div><span>${a}</span><b>${T(b)}</b></div>`).join('')}</div>`) }
function openExperience(e) { stamp('trading'); openPanel(() => `<span class="pk">${e.year} · ${T(ROOMS.trading)}</span><h2 class="ph">${esc(e.org)}</h2><p class="pq">${esc(e.role)} · ${T(e.when)}</p><ul class="pl">${T(e.pts).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${pills(e.tags)}${e.id === 'expleo' ? `<div class="acts"><button class="btn fill" data-proj="fpa">${lang === 'fr' ? 'Voir le projet' : 'See the project'} →</button></div>` : ''}`) }
function openSkill(s) { openPanel(() => `<span class="pk">${lang === 'fr' ? 'Compétences' : 'Skills'}</span><h2 class="ph" style="color:${s.color}">${T(s.title)}</h2>${pills(s.items)}<div class="grid2">${SKILLS.filter(x => x !== s).map(x => `<button class="card2" data-sk="${x.id}"><b>${T(x.title)}</b><small>${x.items.slice(0, 3).join(' · ')}</small></button>`).join('')}</div>`); wireHooks.push(() => $$('#pBody [data-sk]').forEach(b => b.onclick = () => openSkill(SKILLS.find(x => x.id === b.dataset.sk)))); wirePanel() }
function openCerts() { openPanel(() => `<span class="pk">${T(ROOMS.office)}</span><h2 class="ph">10 <em>certifications</em></h2><div class="rows">${CERTS.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>`) }
function openJourney() { openPanel(() => `<span class="pk">${T(ROOMS.office)}</span><h2 class="ph">${lang === 'fr' ? 'Mon <em>parcours</em>' : 'My <em>journey</em>'}</h2><div class="rows">${EXPERIENCE.slice().reverse().map(e => `<div><span>${e.year}</span><b>${esc(e.org)} · ${esc(e.role)}</b></div>`).join('')}<div><span>EMSI</span><b>${lang === 'fr' ? 'Génie Financier — Actuarial Science & Finance · 5e année' : 'Financial Engineering — Actuarial Science & Finance · 5th year'}</b></div><div><span>Bank Al-Maghrib</span><b>${lang === 'fr' ? 'Visite : politique monétaire, régulation, stabilité financière' : 'Visit: monetary policy, regulation, financial stability'}</b></div></div>`) }
function openMethod() { revealHolo(); openPanel(() => `<span class="pk">${T(ROOMS.strategy)}</span><h2 class="ph">${lang === 'fr' ? 'Ma <em>méthode</em>' : 'My <em>method</em>'}</h2><p class="pp">${lang === 'fr' ? 'Les étapes communes à mes projets :' : 'The steps my projects share:'}</p><div class="rows">${METHOD.map((m, i) => `<div><span>0${i + 1}</span><b>${T(m)}</b></div>`).join('')}</div><div class="acts"><button class="btn" data-go="decision">${lang === 'fr' ? 'Essayer le labo des décisions' : 'Try the decision lab'} →</button></div>`) }
function openFuture() { openPanel(() => `<span class="pk">${T(ROOMS.contact)}</span><h2 class="ph">${T(FUTURE.title)}</h2><div class="rows">${FUTURE.items.map(i => `<div><span>${T(i.k)}</span><b>${T(i.v)}</b></div>`).join('')}</div><div class="acts"><button class="btn fill" data-go="card">${T(UI.contactMe)} →</button></div>`) }
function openSecret() { say(ROBOT.vault); openPanel(() => `<span class="pk">${T(ROOMS.vault)}</span><h2 class="ph">${T(SECRET.title)}</h2><p class="pq" style="font-size:1.4rem">${T(SECRET.quote)}</p><p class="pp">${T(SECRET.text)}</p><p class="pp" style="font-size:.85rem">— Fatima Zahrae Chakib</p>`) }
function openCard() {
  stamp('contact');
  openPanel(() => `<span class="pk">${T(ROOMS.contact)}</span><div class="bcard" id="bcard" style="margin-top:12px"><img src="assets/avatar-illustration.png" alt="" onerror="this.remove()" style="width:64px;height:64px;border-radius:50%;float:right;border:2px solid rgba(255,255,255,.5);object-fit:cover"><div class="nm">Fatima Zahrae Chakib<em>finance & data</em></div><div class="ttl">Financial Engineering & AI · Actuarial Science & Finance</div>
  <div class="ln"><button id="cpy"><span>${CONTACT.email}</span><span id="cpyT">${T(UI.copy)}</span></button><a href="mailto:${CONTACT.email}"><span>Email</span><span>→</span></a><a href="${CONTACT.linkedin}" target="_blank" rel="noopener"><span>LinkedIn</span><span>↗</span></a><a href="${CONTACT.github}" target="_blank" rel="noopener"><span>GitHub</span><span>↗</span></a><a href="tel:${CONTACT.tel}"><span>${CONTACT.phone}</span><span>→</span></a></div></div>`);
  const c = $('#bcard'); c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.transform = `perspective(800px) rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 8}deg)`; c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%') }); c.addEventListener('pointerleave', () => c.style.transform = '');
  $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(CONTACT.email) } catch (e) { } $('#cpyT').textContent = T(UI.copied); sfx.blip() };
}
function openAbout() { sitAtDesk() }
function openDecision() {
  const calc = (d, l, r = 5.5) => ({ irr: 8 + 9 * d + 4 * l - 1.2 * (r - 5), dscr: 2.1 - 1.4 * d - .6 * l - .08 * (r - 5), mu: 42 + 18 * d + 8 * l - 4 * (r - 5), sd: 18 + 22 * d + 8 * l });
  const O = [{ id: 'eq', d: 0, l: 0, t: { en: '100% equity', fr: '100 % fonds propres' }, s: { en: 'No debt at all', fr: 'Aucune dette' } }, { id: 'debt', d: .8, l: 0, t: { en: 'Maximum debt', fr: 'Dette maximale' }, s: { en: '80% bank debt', fr: '80 % de dette bancaire' } }, { id: 'mix', d: .4, l: .5, t: { en: 'Optimised mix', fr: 'Mix optimisé' }, s: { en: '40% debt · 50% leasing · 10% equity', fr: '40 % dette · 50 % leasing · 10 % fonds propres' } }];
  const V = { eq: { en: 'Safe for lenders (DSCR well above 1.20x) but shareholders earn the lowest return: value is left on the table.', fr: 'Sûr pour les prêteurs (DSCR bien au-dessus de 1,20x), mais le rendement actionnaire est le plus faible : de la valeur est laissée de côté.' }, debt: { en: 'The highest IRR — but DSCR falls below 1.20x: the covenant is broken. Rejected.', fr: 'Le meilleur TRI — mais le DSCR passe sous 1,20x : le covenant est rompu. Rejeté.' }, mix: { en: 'The best IRR that still keeps DSCR at 1.20x — then check the downside with VaR 5% of NPV. This is Fatima’s rule in the Tanger II case.', fr: 'Le meilleur TRI qui garde le DSCR à 1,20x — puis vérifier le risque baissier avec la VaR 5 % de la VAN. C’est la règle de Fatima dans le cas Tanger II.' } };
  let sel = null;
  const body = () => { const c = sel ? calc(sel.d, sel.l) : null; return `<span class="pk">${T(ROOMS.strategy)}</span><h2 class="ph">${lang === 'fr' ? 'Laboratoire des <em>décisions</em>' : 'The decision <em>lab</em>'}</h2><p class="pq">${lang === 'fr' ? 'Tu finances une usine (cas Tanger II, entreprise fictive). Quel financement choisis-tu ?' : 'You finance a plant (Tanger II case, fictitious company). Which financing do you choose?'}</p>
   <div class="opts">${O.map(o => `<button class="opt ${sel === o ? 'sel' : ''}" data-o="${o.id}"><b>${T(o.t)}</b><small>${T(o.s)}</small></button>`).join('')}</div>
   ${c ? `<div class="meter"><span>${lang === 'fr' ? 'TRI actionnaire' : 'Equity IRR'}</span><span class="bar"><i style="width:${c.irr / 16 * 100}%;background:#C97A93"></i></span><b>${c.irr.toFixed(1)}%</b></div>
   <div class="meter"><span>DSCR min</span><span class="bar"><i style="width:${Math.min(100, c.dscr / 2.2 * 100)}%;background:${c.dscr >= 1.2 ? '#7fb79a' : '#B5586F'}"></i></span><b>${c.dscr.toFixed(2)}x</b></div>
   <div class="meter"><span>VaR 5% · ${lang === 'fr' ? 'VAN' : 'NPV'}</span><span class="bar"><i style="width:${clamp((c.mu - 1.645 * c.sd + 20) / 40 * 100, 3, 100)}%;background:#9DB7C9"></i></span><b>${(c.mu - 1.645 * c.sd).toFixed(1)}M</b></div>
   <div class="verdict">${T(V[sel.id])}</div><p class="pp" style="font-size:.78rem;margin-top:8px">${lang === 'fr' ? 'Modèle simplifié et chiffres illustratifs.' : 'Simplified model, illustrative figures.'}</p>` : ''}
   <div class="acts"><button class="btn" data-proj="tanger">${lang === 'fr' ? 'Voir le projet Tanger II' : 'See the Tanger II project'} →</button></div>` };
  openPanel(body); const wire = () => $$('#pBody [data-o]').forEach(b => b.onclick = () => { sel = O.find(o => o.id === b.dataset.o); sfx.blip(); stamp('strategy'); $('#pBody').innerHTML = body(); wirePanel(); wire() }); wire();
}
// project as a mini-film: cover → challenge → idea → result → tools
function openProject(p) {
  markOpened(p.id); stamp('archives'); faceTowards(FOLDERS.find(f => f.p === p)?.g.position); AV.state = 'point'; AV.st = 1.4;
  // story: cover → challenge → your turn (choice) → approach → result → tools & links
  const C = CHOICES[p.id]; let step = 0, pick = null; const LAST = 5;
  const body = () => {
    const kick = T(p.kicker); let inner;
    if (step === 0) inner = `<div class="cover" id="cov" style="background:linear-gradient(135deg,${p.color}33,#fbf7f2)"><div class="inner"><span class="pk">${esc(kick)}</span><b>${esc(p.title)}</b><p class="pq" style="margin:10px 0 0">${T(p.q)}</p></div><div class="lid" style="background:linear-gradient(135deg,${p.color},${p.color}cc)"><div><span class="pk" style="color:#fff">${T(ROOMS.archives)}</span><b style="display:block;font-family:var(--serif);font-weight:400;font-size:2rem;color:#fff;margin-top:8px">${esc(p.title)}</b></div></div></div>`;
    else if (step === 1) inner = `<div class="act"><span class="pk">1 / 4 · ${lang === 'fr' ? 'Le défi' : 'The challenge'}</span><h3>${lang === 'fr' ? 'Le défi' : 'The challenge'}</h3><p>${T(p.challenge)}</p></div>`;
    else if (step === 2) inner = `<div class="act"><span class="pk">2 / 4 · ${T(UI.yourTurn)}</span><h3>${T(C.q)}</h3><div class="opts" style="grid-template-columns:1fr 1fr">${C.opts.map((o, i) => `<button class="opt ${pick === i ? 'sel' : ''}" data-pick="${i}" ${pick != null ? 'disabled' : ''}><b>${T(o.t)}</b>${pick != null && o.ok ? `<small>✓ ${T(UI.herChoice)}</small>` : ''}</button>`).join('')}</div>${pick != null ? `<div class="verdict">${C.opts[pick].ok ? T(UI.wellSeen) : T(UI.notQuite)} ${T(C.why)}</div>` : ''}</div>`;
    else if (step === 3) inner = `<div class="act"><span class="pk">3 / 4 · ${T(UI.approach)}</span><h3>${T(UI.approach)}</h3><p>${T(p.idea)}</p><img class="shot" src="assets/projects/${p.id}-1.jpg" alt="${esc(p.title)} — screenshot" onerror="this.remove()"></div>`;
    else if (step === 4) inner = `<div class="act"><span class="pk">4 / 4 · ${lang === 'fr' ? 'Le résultat' : 'The result'}</span><h3>${lang === 'fr' ? 'Le résultat' : 'The result'}</h3><p>${T(p.result)}</p><div class="badges">${T(p.badges).map(b => `<span>◆ ${esc(b)}</span>`).join('')}</div><p class="src">${T(UI.source)}</p></div>`;
    else inner = `<div class="act"><span class="pk">${lang === 'fr' ? 'Outils' : 'Tools'}</span><h3>${esc(p.title)}</h3>${pills(p.tools)}<p class="pp">${T(p.anecdote)}</p><div class="acts"><a class="btn fill" href="index.html#case-${p.id}">${T(UI.seeFull)} →</a><a class="btn" href="${CONTACT.github}" target="_blank" rel="noopener">GitHub →</a></div></div>`;
    const blocked = step === 2 && pick == null;
    return `<div class="film"><span class="pk">${esc(kick)}</span><h2 class="ph" style="font-size:clamp(1.5rem,3.6vw,2.1rem)">${esc(p.title)}</h2>${inner}<div class="acts3">${[1, 2, 3, 4, 5].map(i => `<i class="${step >= i ? 'on' : ''}"></i>`).join('')}</div><a class="seeFull" href="index.html#case-${p.id}">${T(UI.seeFull)} ↗</a><div class="filmNav"><button class="btn" id="fPrev" ${step === 0 ? 'disabled style="opacity:.3"' : ''}>← ${T(UI.prev)}</button><button class="btn fill" id="fNext" ${blocked ? 'disabled style="opacity:.35"' : ''}>${step >= LAST ? T(UI.close) : T(UI.next) + ' →'}</button></div></div>`;
  };
  const go = s => { step = clamp(s, 0, LAST); $('#pBody').innerHTML = body(); wire(); sfx.blip() };
  const wire = () => {
    $('#fNext').onclick = () => step >= LAST ? closePanel() : go(step + 1); $('#fPrev').onclick = () => go(step - 1);
    $$('#pBody [data-pick]').forEach(b => b.onclick = () => { pick = +b.dataset.pick; C.opts[pick].ok ? sfx.coin() : sfx.close(); $('#pBody').innerHTML = body(); wire() });
    if (step === 0) setTimeout(() => $('#cov')?.classList.add('open'), 450); wirePanel();
  };
  openPanel(body); wire(); filmKeys = k => { if (k === 'ArrowRight' && !(step === 2 && pick == null)) step >= LAST ? closePanel() : go(step + 1); if (k === 'ArrowLeft') go(step - 1) };
  panelClose = () => { filmKeys = null; say(p.anecdote) };
}
let filmKeys = null;
// conversation at the desk
function sitAtDesk() {
  const cp = myDesk.chairPos; sitAt(cp, myDesk.ry + Math.PI, [cp.x - .7, cp.z]);
  const msgs = []; const body = () => `<span class="pk">${T(ROOMS.office)}</span><h2 class="ph">${lang === 'fr' ? 'Une <em>conversation</em>' : 'A <em>conversation</em>'}</h2><div class="chat" id="chat">${msgs.map(m => `<div class="msg ${m.me ? 'me' : 'her'}">${esc(T(m.t))}</div>`).join('')}</div><div class="qs">${ABOUT.q.map((q, i) => `<button data-q="${i}">${esc(T(q.q))}</button>`).join('')}</div><div class="acts"><button class="btn" data-go="journey">${lang === 'fr' ? 'Mon parcours' : 'My journey'}</button><button class="btn fill" data-go="card">${T(UI.contactMe)}</button></div>`;
  msgs.push({ me: false, t: { en: 'Hi! Thanks for visiting my company. Ask me anything below.', fr: 'Bonjour ! Merci de visiter mon entreprise. Pose-moi une question ci-dessous.' } });
  const wire = () => $$('#pBody [data-q]').forEach(b => b.onclick = () => { const q = ABOUT.q[+b.dataset.q]; stamp('office'); msgs.push({ me: true, t: q.q }); $('#pBody').innerHTML = body(); wire(); wirePanel(); const ch = $('#chat'); ch.insertAdjacentHTML('beforeend', '<div class="msg her" id="typ"><span class="typing"><i></i><i></i><i></i></span></div>'); ch.scrollTop = ch.scrollHeight; setTimeout(() => { msgs.push({ me: false, t: q.a }); if (!$('#pBody')) return; $('#pBody').innerHTML = body(); wire(); wirePanel(); const c2 = $('#chat'); if (c2) c2.scrollTop = c2.scrollHeight; sfx.blip() }, reduce ? 50 : 900) });
  openPanel(body, () => { }); wire();
}
let sitting = false;
function openRoles() { stamp('open'); openPanel(() => `<span class="pk">${T(ROOMS.open)}</span><h2 class="ph">${lang === 'fr' ? 'Le mur des <em>rôles</em>' : 'The roles <em>wall</em>'}</h2><div class="rows">${ROLES.map(r => `<div><span>${esc(r.k)}</span><b>${esc(T(r.v))}</b></div>`).join('')}</div><div class="acts"><button class="btn" data-go="journey">${lang === 'fr' ? 'Mon parcours' : 'My journey'} →</button></div>`) }
function openSkillsMap() { stamp('open'); openPanel(() => `<span class="pk">${T(ROOMS.open)}</span><h2 class="ph">${lang === 'fr' ? 'Compétences <em>en pratique</em>' : 'Skills <em>in practice</em>'}</h2><div class="rows">${SKILLMAP.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(T(b))}</b></div>`).join('')}</div>`) }
function openCollab() { stamp('open'); openPanel(() => `<span class="pk">${T(ROOMS.open)}</span><h2 class="ph">${lang === 'fr' ? 'Travailler <em>avec les autres</em>' : 'Working <em>with others</em>'}</h2><ul class="pl">${COLLAB.map(c => `<li>${esc(T(c))}</li>`).join('')}</ul><div class="acts"><button class="btn" data-proj="credit">Crédit Horizon →</button><button class="btn" data-proj="fpa">FP&amp;A Forecast →</button></div>`) }
function openPrinciples() { stamp('lounge'); openPanel(() => `<span class="pk">${T(ROOMS.lounge)}</span><h2 class="ph">${T(PRINCIPLES.title)}</h2><p class="pq">${T(PRINCIPLES.sub)}</p><div class="rows">${PRINCIPLES.items.map(i => `<div><span>${esc(T(i))}</span><b>${esc(i.from)}</b></div>`).join('')}</div>`) }
function stamp(id) {
  if (P.stamps.has(id)) return; P.stamps.add(id); save(); updateStats(); litLetters(); const S = STAMPS.find(x => x.id === id), n = P.stamps.size;
  setTimeout(() => { toast(`✦ ${T(PASS.title)} · ${T(S.k)} (${n}/8)`); sfx.coin() }, 250);
  if (n === 8) setTimeout(() => { say(PASS.done, 7); setTimeout(() => say(ROBOT.end, 9), 7500) }, 1800);
}
function openPassport() {
  openPanel(() => `<span class="pk">The Financeverse</span><h2 class="ph">${T(PASS.title)}</h2><p class="pq">${T(PASS.sub)}</p><div class="meterBar"><i style="width:${P.stamps.size / 8 * 100}%"></i></div>
  <div class="stamps">${STAMPS.map(S => `<button class="stamp ${P.stamps.has(S.id) ? 'on' : ''}" data-st="${S.id}"><i>${P.stamps.has(S.id) ? '✓' : S.icon}</i><b>${T(S.k)}</b><small>${T(ROOMS[S.id])}</small><small>${P.stamps.has(S.id) ? '✓' : T(S.how)}</small></button>`).join('')}</div>
  <div class="acts">${P.stamps.size === 8 ? `<button class="btn fill" id="psSeat">${T(UI.sit)} →</button>` : `<button class="btn fill" id="psTour">${T(UI.modeTour)} →</button>`}</div>`);
  $$('#pBody [data-st]').forEach(b => b.onclick = () => { closePanel(); travel(b.dataset.st) });
  const st = $('#psSeat'); if (st) st.onclick = () => startEnding(); const tr = $('#psTour'); if (tr) tr.onclick = () => { closePanel(); startTour() };
}
function nextHint() { const ms = STAMPS.find(x => !P.stamps.has(x.id)); if (ms) return T(ms.how) + ' — ' + T(ROOMS[ms.id]); const m = MISSIONS[P.mission]; if (m) return T(m.text); const order = ['hall', 'trading', 'open', 'archives', 'lounge', 'office', 'strategy', 'contact']; const r = order.find(x => !P.visited.has(x)); if (r) return (lang === 'fr' ? 'Va voir : ' : 'Go and see: ') + T(ROOMS[r]); return T(UI.sit) }
function coffeeBreak() { sfx.blip(); setTimeout(() => sfx.ding(), 300); say({ en: T(ROBOT.coffee) + ' ' + T(ROBOT.hintPrefix) + nextHint(), fr: T(ROBOT.coffee) + ' ' + T(ROBOT.hintPrefix) + nextHint() }, 9) }
const PANELS = { menu: () => openMenu(), journey: () => openJourney(), card: () => openCard(), decision: () => openDecision(), certs: () => openCerts(), about: () => sitAtDesk(), method: () => openMethod(), domains: () => openDomains(), pillars: () => openPillars() };
function openMenu() {
  openPanel(() => `<span class="pk">${T(UI.modeMenu)}</span><h2 class="ph">The <em>Financeverse</em></h2>
  <button class="card2" id="mPass" style="width:100%;margin-top:12px"><b>✦ ${T(PASS.title)} · ${P.stamps.size}/8</b><small>${T(PASS.sub)}</small></button><p class="pk" style="margin-top:14px">${lang === 'fr' ? 'Projets' : 'Projects'}</p><div class="grid2">${PROJECTS.map(p => `<button class="card2" data-proj="${p.id}"><b>${P.opened.has(p.id) ? '✓ ' : ''}${esc(p.title)}</b><small>${T(p.q)}</small></button>`).join('')}</div>
  <p class="pk" style="margin-top:18px">${lang === 'fr' ? 'Parcours & profil' : 'Journey & profile'}</p><div class="grid2"><button class="card2" data-go="journey"><b>${lang === 'fr' ? 'Parcours' : 'Journey'}</b><small>BRIMOU · DGI · Expleo · EMSI</small></button><button class="card2" data-go="about"><b>${lang === 'fr' ? 'Conversation' : 'Conversation'}</b><small>${lang === 'fr' ? 'Qui est Fatima ?' : 'Who is Fatima?'}</small></button><button class="card2" data-go="pillars"><b>${lang === 'fr' ? 'Compétences' : 'Skills'}</b><small>Finance · Risk · Data · AI</small></button><button class="card2" data-go="certs"><b>Certifications</b><small>10 · Coursera</small></button><button class="card2" data-go="method"><b>${lang === 'fr' ? 'Méthode' : 'Method'}</b><small>5 ${lang === 'fr' ? 'étapes' : 'steps'}</small></button><button class="card2" data-go="decision"><b>${lang === 'fr' ? 'Labo des décisions' : 'Decision lab'}</b><small>Tanger II</small></button></div>
  <div class="acts"><button class="btn fill" data-go="card">${T(UI.contactMe)} →</button><a class="btn" href="index.html">${T(UI.classic)} ↗</a><button class="btn" id="rst">${T(UI.reset)}</button></div>`);
  $('#rst').onclick = () => { store.set(SAVE_KEY, '{}'); location.reload() }; $('#mPass').onclick = () => openPassport();
}
PANELS.pillars = () => { openPanel(() => `<span class="pk">${lang === 'fr' ? 'Compétences' : 'Skills'}</span><h2 class="ph">${lang === 'fr' ? 'Le mur des <em>compétences</em>' : 'The skills <em>wall</em>'}</h2><div class="grid2">${SKILLS.map(s => `<div class="card2"><b style="color:${s.color}">${T(s.title)}</b><small>${s.items.join(' · ')}</small></div>`).join('')}</div>`) };

// ---------------------------------------------------------------- progress logic
function markOpened(id) {
  const first = !P.opened.has(id); P.opened.add(id); save(); updateStats(); litLetters();
  const m = MISSIONS[P.mission]; if (m && m.id === id) { P.mission++; save(); pendingWin = true; updateMission() }
  if (first && P.opened.size >= 3 && VAULT.locked !== false) unlockVault(true);
}
function unlockVault(announce) { VAULT.locked = false; VAULT.target = 1; const i = COL.indexOf(VAULT.col); if (i >= 0) COL.splice(i, 1); if (announce) { setTimeout(() => { say(ROBOT.vaultUnlocked, 7); sfx.unlock(); toast('◆ ' + T(UI.vaultOpen)) }, 1200) } buildTravel() }
VAULT.locked = true; if (P.opened.size >= 3) unlockVault(false);
function updateStats() { $('#passChip').textContent = `✦ ${T(PASS.title)} ${P.stamps.size}/8`; $('#coinChip').textContent = `◆ ${P.coins.size}/5 ${T(UI.coins)}`; $('#projChip').textContent = `▣ ${P.opened.size}/4 ${lang === 'fr' ? 'projets' : 'projects'}` }
$('#mission').onclick = () => $('#mission').classList.toggle('mini');
function updateMission() { const m = MISSIONS[P.mission], el = $('#mission'); if (!m) { el.innerHTML = `<span class="pk">✓ ${T(UI.mission)}</span><b>${lang === 'fr' ? 'Toutes les missions sont accomplies.' : 'All missions complete.'}</b>`; return } el.innerHTML = `<span class="pk">${T(UI.mission)} ${P.mission + 1}/3</span><b>${T(m.text)}</b>` }
function progress() { return clamp((P.visited.size / 9) * .3 + (P.stamps.size / 8) * .5 + (P.opened.size / 4) * .2, 0, 1) }
function litLetters() { const p = P.ended ? 1 : progress(); LETTERS.forEach((L, i) => L.target = p * 6 > i + .3 ? 1 : p * 6 > i ? .5 : 0) }
function visit(room) {
  if (room === 'out' || room === 'lift') return; const first = !P.visited.has(room); P.visited.add(room); save(); if (ROOMLIGHT[room]) ROOMLIGHT[room].target = 1; litLetters();
  roomToast(room); if (first && mode !== 'tour' && ROBOT[room]) say(ROBOT[room]);
  const main = ['hall', 'trading', 'open', 'archives', 'lounge', 'office', 'strategy', 'contact']; if (first && main.every(r => P.visited.has(r)) && P.opened.size >= 1 && !P.ended && mode !== 'tour') setTimeout(() => say(ROBOT.end, 9), 2500);
}

// ---------------------------------------------------------------- input
const keys = new Set();
let mode = 'intro', path = null, onArrive = null, stuckT = 0, lastPos = new THREE.Vector2();
const JOY = { x: 0, y: 0, on: false };
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => {
  if (mode === 'intro') return;
  if (!$('#panel').hidden) { if (e.key === 'Escape') closePanel(); else if (filmKeys && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) filmKeys(e.key); return }
  if (mode === 'ending') { if (e.key === 'Escape') leaveEnding(); return }
  if (mode === 'express') { if (e.key === 'Escape') endExpress(); if (e.key === 'ArrowRight') xpNext(); return }
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if (MOVE.includes(e.code) || e.code.startsWith('Shift')) { keys.add(e.code); if (MOVE.includes(e.code)) { e.preventDefault(); path = null; if (mode === 'tour') endTour(); if (sitting) standUp() } }
  if (e.code === 'KeyE' && NEAR) { e.preventDefault(); activate(NEAR) }
  if (e.code === 'KeyM') openMenu();
  if (e.key === '?' || e.code === 'KeyH') openHowTo();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const cam = { yaw: 0, pitch: .74, dist: 9, tYaw: 0, tPitch: .74, tDist: 9, look: new THREE.Vector3(0, 1.3, 8.4), override: null };
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let down = null, hoverIA = null, lastHover = 0;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId }; canvas.setPointerCapture(e.pointerId) });
canvas.addEventListener('pointermove', e => {
  if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.moved && Math.hypot(dx, dy) > 6) down.moved = true; if (down.moved && mode !== 'ending') { cam.tYaw -= (e.movementX || 0) * .0055; cam.tPitch = clamp(cam.tPitch + (e.movementY || 0) * .004, .22, 1.25); if (mode === 'tour') tourManual = true } return }
  if (isTouch || performance.now() - lastHover < 50) return; lastHover = performance.now(); hover(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', e => { const d = down; down = null; if (!d || d.moved || mode === 'intro' || mode === 'ending') return; click(e.clientX, e.clientY) });
canvas.addEventListener('wheel', e => { cam.tDist = clamp(cam.tDist + e.deltaY * .008, 4.5, 14); e.preventDefault() }, { passive: false });
function pick(x, y, list) { mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); return ray.intersectObjects(list, false)[0] }
function hover(x, y) {
  const h = pick(x, y, RAY_TARGETS), ia = h ? h.object.userData.ia : null; hoverIA = ia; canvas.style.cursor = ia ? 'pointer' : 'grab';
  const tip = $('#tip'); if (ia && $('#panel').hidden && mode !== 'ending') { tip.hidden = false; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.innerHTML = `<b>${esc(T(ia.label))}</b>${esc(T(ia.sub))}<i>${isTouch ? T(UI.tap) : 'Click'} · ${lang === 'fr' ? 'ouvrir' : 'open'}</i>` } else tip.hidden = true;
}
function click(x, y) {
  const h = pick(x, y, RAY_TARGETS); if (h && h.object.userData.ia) { activate(h.object.userData.ia); return }
  const f = pick(x, y, FLOORS); if (f) { if (sitting) standUp(); if (mode === 'tour') endTour(); goTo(f.point.x, f.point.z) }
}
function activate(ia) { if (sitting && ia.open !== sitAtDesk) standUp(); faceTowards(ia.marker ? globe.position : ia.folder ? ia.folder.g.position : ia.pos); if (!ia.folder) { AV.state = 'point'; AV.st = .9 } ia.open() }
function faceTowards(v) { if (!v) return; const p = AV.root.position; AV.faceTarget = Math.atan2(v.x - p.x, v.z - p.z) }
function sitAt(pos, ry, ret) { VEL.set(0, 0); AV.root.position.set(pos.x, 0, pos.z); AV.root.rotation.y = ry; AV.state = 'sit'; sitting = true; path = null; AV.sitReturn = ret; AV.faceTarget = null }
function standUp() { if (!sitting) return; sitting = false; AV.state = 'idle'; const r = AV.sitReturn; if (r) AV.root.position.set(r[0], 0, r[1]) }

// ---------------------------------------------------------------- movement, pathing, collision
const R = .34;
function collide(p) {
  for (const r of COL) {
    const cx = clamp(p.x, r.x0, r.x1), cz = clamp(p.z, r.z0, r.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < R * R) { if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * R; p.z = cz + dz / d * R } else { const l = p.x - r.x0, rr = r.x1 - p.x, t = p.z - r.z0, b = r.z1 - p.z, m = Math.min(l, rr, t, b); if (m === l) p.x = r.x0 - R; else if (m === rr) p.x = r.x1 + R; else if (m === t) p.z = r.z0 - R; else p.z = r.z1 + R } }
  }
}
const LINKS = [['hall', 'trading', -8, 0, 'x'], ['hall', 'archives', 0, -7, 'z'], ['hall', 'office', 8, 0, 'x'], ['hall', 'strategy', -5, 7, 'z'], ['hall', 'contact', 5, 7, 'z'], ['hall', 'lift', 0, 7, 'z'], ['archives', 'vault', 0, -20, 'z'], ['trading', 'open', -15, -7, 'z'], ['archives', 'open', -8, -17, 'x'], ['archives', 'lounge', 8, -17, 'x'], ['office', 'lounge', 17.5, -7, 'z']];
const centre = id => { const r = RD[id]; return [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2] };
function roomRoute(a, b) { const prev = { [a]: null }, q = [a]; while (q.length) { const u = q.shift(); if (u === b) break; LINKS.forEach(L => { const v = L[0] === u ? L[1] : L[1] === u ? L[0] : null; if (v && !(v in prev)) { prev[v] = [u, L]; q.push(v) } }) } const steps = []; let c = b; while (prev[c]) { steps.unshift([prev[c][0], prev[c][1]]); c = prev[c][0] } return steps }
function waypoints(fx, fz, tx, tz) {
  const a = roomOf(fx, fz), b = roomOf(tx, tz), pts = [];
  if (a !== b && a !== 'out' && b !== 'out') roomRoute(a, b).forEach(([u, L]) => { const [, , x, z, ax] = L, c = centre(u); if (ax === 'x') { const sd = Math.sign(c[0] - x) || 1; pts.push([x + sd * .9, z], [x - sd * .9, z]) } else { const sd = Math.sign(c[1] - z) || 1; pts.push([x, z + sd * .9], [x, z - sd * .9]) } });
  pts.push([tx, tz]);
  // detour around the globe in the hall
  const G = { x0: -1.55, x1: 1.55, z0: -3.95, z1: -.85 }, hit = (u, v) => { for (let i = 0; i <= 24; i++) { const x = u[0] + (v[0] - u[0]) * i / 24, z = u[1] + (v[1] - u[1]) * i / 24; if (x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1) return true } return false };
  let prev = [fx, fz]; const out = []; for (const q of pts) { if (hit(prev, q)) { const sd = (prev[0] + q[0]) / 2 >= 0 ? 1 : -1, north = prev[1] > q[1]; out.push([sd * 2.15, north ? -.35 : -4.45], [sd * 2.15, north ? -4.45 : -.35]) } out.push(q); prev = q } return out;
}
function goTo(x, z, cb) { const p = AV.root.position; path = waypoints(p.x, p.z, x, z); onArrive = cb || null; stuckT = 0; marker(x, z) }
const MARK = mesh(new THREE.RingGeometry(.18, .26, 32), new THREE.MeshBasicMaterial({ color: '#C97A93', transparent: true, opacity: 0, depthWrite: false }), scene, 0, .04, 0, false); MARK.rotation.x = -Math.PI / 2;
function marker(x, z) { MARK.position.set(x, .04, z); MARK.material.opacity = .9; MARK.scale.setScalar(1) }
function travel(id) { const r = RD[id]; if (!r) return; if (sitting) standUp(); if (mode === 'tour') endTour(); goTo(r.anchor[0], r.anchor[1]) }

// ---------------------------------------------------------------- HUD: travel bar + minimap
function buildTravel() {
  const ids = ['hall', 'trading', 'open', 'archives', 'lounge', 'office', 'strategy', 'contact'].concat(VAULT.locked ? [] : ['vault']);
  const short = { hall: { en: 'Hall', fr: 'Hall' }, trading: { en: 'Trading', fr: 'Marchés' }, archives: { en: 'Archives', fr: 'Archives' }, office: { en: 'Office', fr: 'Bureau' }, strategy: { en: 'Strategy', fr: 'Stratégie' }, contact: { en: 'Contact', fr: 'Contact' }, open: { en: 'Open office', fr: 'Bureau ouvert' }, lounge: { en: 'Lounge', fr: 'Repos' }, vault: { en: '◆ Vault', fr: '◆ Coffre' } };
  $('#travel').innerHTML = ids.map(id => `<button data-r="${id}">${T(short[id])}</button>`).join(''); $$('#travel [data-r]').forEach(b => b.onclick = () => { b.blur(); travel(b.dataset.r) });
}
const MAP = $('#map'), mg = MAP.getContext('2d'), MX = [-24, 22], MZ = [-28, 19];
function drawMap(cur) {
  const W = MAP.width, Hh = MAP.height, sx = x => (x - MX[0]) / (MX[1] - MX[0]) * (W - 20) + 10, sz = z => (z - MZ[0]) / (MZ[1] - MZ[0]) * (Hh - 20) + 10;
  mg.clearRect(0, 0, W, Hh); ROOMDEF.forEach(r => { mg.fillStyle = r.id === cur ? 'rgba(201,122,147,.35)' : P.visited.has(r.id) ? 'rgba(183,169,230,.22)' : 'rgba(158,123,131,.1)'; if (r.id === 'vault' && VAULT.locked) mg.fillStyle = 'rgba(90,26,48,.08)'; mg.fillRect(sx(r.x0), sz(r.z0), sx(r.x1) - sx(r.x0), sz(r.z1) - sz(r.z0)); mg.strokeStyle = 'rgba(90,26,48,.3)'; mg.lineWidth = 1.5; mg.strokeRect(sx(r.x0), sz(r.z0), sx(r.x1) - sx(r.x0), sz(r.z1) - sz(r.z0)) });
  PROJECTS.forEach((p, i) => { const F = FOLDERS[i]; mg.fillStyle = p.color; mg.beginPath(); mg.arc(sx(F.x), sz(F.z), 4, 0, 7); mg.fill() });
  const p = AV.root.position, a = AV.root.rotation.y; mg.fillStyle = '#5A1A30'; mg.beginPath(); mg.arc(sx(p.x), sz(p.z), 6, 0, 7); mg.fill(); mg.strokeStyle = '#5A1A30'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(sx(p.x), sz(p.z)); mg.lineTo(sx(p.x) + Math.sin(a) * 14, sz(p.z) + Math.cos(a) * 14); mg.stroke();
}
MAP.addEventListener('click', e => { const r = MAP.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * MAP.width, y = (e.clientY - r.top) / r.height * MAP.height; const wx = MX[0] + (x - 10) / (MAP.width - 20) * (MX[1] - MX[0]), wz = MZ[0] + (y - 10) / (MAP.height - 20) * (MZ[1] - MZ[0]); const id = roomOf(wx, wz); if (id !== 'out' && id !== 'lift' && !(id === 'vault' && VAULT.locked)) travel(id) });

// ---------------------------------------------------------------- guided tour
const TOUR = [
  { room: 'hall', to: [0, .4], yaw: 0, say: ROBOT.hall, act: () => openDomains() },
  { room: 'trading', to: [-12.6, .6], yaw: Math.PI / 2, say: ROBOT.trading, act: () => openExperience(EXPERIENCE[0]) },
  { room: 'open', to: [-13, -13.4], yaw: 0, say: ROBOT.open, act: () => openRoles() },
  { room: 'archives', to: [0, -10.3], yaw: 0, say: ROBOT.archives, act: () => openProject(PROJECTS.find(p => !P.opened.has(p.id)) || PROJECTS[0]) },
  { room: 'lounge', to: [14.6, -13], yaw: -Math.PI / 2, say: ROBOT.lounge, act: () => openPrinciples() },
  { room: 'office', to: [12.2, 1.2], yaw: -Math.PI / 2, say: ROBOT.office, act: () => sitAtDesk() },
  { room: 'strategy', to: [-8, 8.7], yaw: Math.PI, say: ROBOT.strategy, act: () => openDecision() },
  { room: 'contact', to: [8.6, 12.4], yaw: Math.PI, say: ROBOT.contact, act: () => openCard() },
  { room: 'strategy', to: [-8, 14.4], yaw: Math.PI, say: ROBOT.end, last: true },
];
let tourI = -1, tourWait = 0, tourManual = false;
function startTour() { mode = 'tour'; $('#tourBar').hidden = false; tourI = -1; nextStop() }
function nextStop() {
  tourI++; tourManual = false; const s = TOUR[tourI]; if (!s) { endTour(); return }
  $('#tDots').innerHTML = TOUR.map((_, i) => `<i class="${i <= tourI ? 'on' : ''}"></i>`).join(''); $('#tNext').textContent = s.last ? T(UI.sit) + ' →' : T(UI.next) + ' →'; const ta = $('#tAct'); ta.hidden = !s.act; ta.textContent = (lang === 'fr' ? 'Ouvrir' : 'Open') + ' ✦';
  tourWait = -1; goTo(s.to[0], s.to[1], () => { cam.tYaw = s.yaw; say(s.say, 9); tourWait = s.last ? 1e9 : 8.5 });
}
function endTour() { if (mode !== 'tour') return; mode = 'free'; $('#tourBar').hidden = true; tourI = -1 }
$('#tNext').onclick = () => { const s = TOUR[tourI]; if (s && s.last) { endTour(); startEnding() } else nextStop() };
$('#tExit').onclick = endTour;
$('#tAct').onclick = () => { const s = TOUR[tourI]; if (s && s.act) { tourWait = 1e9; s.act(); const prev = panelClose; panelClose = () => { prev && prev(); if (mode === 'tour') tourWait = 2.5 } } };

// ---------------------------------------------------------------- express visit (60 s, for recruiters)
const XP = [{ to: [3.2, 1.4], yaw: Math.PI, pitch: .42, dur: 14, face: [3.2, -4] }, { to: [-4.4, -10.7], yaw: .45, pitch: .55, dur: 20, face: [-5, -12.6] }, { to: [-15, 3.4], yaw: Math.PI, pitch: .5, dur: 12, face: [-15, 5.6] }, { to: [9.5, 13], yaw: Math.PI, pitch: .45, dur: 14, face: [9.5, 15.7] }];
let xpI = -1, xpT = 0, xpPaused = false;
function startExpress() { endTour(); if (sitting) standUp(); closePanel(); mode = 'express'; xpI = -1; $('#express').hidden = false; ['#mission', '#stats', '#map', '#travel'].forEach(s => $(s).hidden = true); xpNext() }
function xpCut(fn) { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => f.classList.remove('on'), 60) }, 380) }
function xpNext() {
  xpI++; if (xpI >= XP.length) { xpI = XP.length - 1; xpPaused = true; renderXp(); return } const st = XP[xpI]; xpT = 0; xpPaused = false;
  xpCut(() => { path = null; VEL.set(0, 0); AV.root.position.set(st.to[0], 0, st.to[1]); if (st.face) { AV.root.rotation.y = Math.atan2(st.face[0] - st.to[0], st.face[1] - st.to[1]) } else AV.root.rotation.y = Math.PI; AV.state = xpI === 0 ? 'wave' : 'point'; AV.st = 2;
    cam.yaw = cam.tYaw = st.yaw; cam.pitch = cam.tPitch = st.pitch; cam.dist = cam.tDist = 7.5; cam.look.set(st.to[0], 1.15, st.to[1]); renderXp(); if (xpI === 1) markOpened('fpa') });
}
function renderXp() {
  const S = EXPRESS.steps[xpI]; let h = `<span class="pk">${xpI + 1} / 4 · ${T(S.k)}</span><h3>${esc(T(S.t))}</h3>`;
  if (S.lines) h += `<ul class="xl">${S.lines.map(l => `<li>${esc(T(l))}</li>`).join('')}</ul>`;
  if (S.proj) h += `<button class="btn" id="xpProj">${T(UI.seeFull)} →</button>`;
  if (S.skills) h += `<div class="xs">${SKILLS.map(s => `<div><b style="color:${s.color}">${T(s.title)}</b><small>${s.items.join(' · ')}</small></div>`).join('')}</div>`;
  if (S.contact) h += `<div class="acts" style="margin-top:10px"><a class="btn fill" href="mailto:${CONTACT.email}">Email →</a><a class="btn" href="${CONTACT.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a><a class="btn" href="mailto:${CONTACT.email}?subject=${encodeURIComponent('CV request — Fatima Zahrae Chakib')}">${T(UI.cvReq)}</a></div><div class="acts" style="margin-top:6px"><button class="btn" id="xpFree">${T(UI.exploreFree)}</button><button class="btn" id="xpTour">${T(UI.fullTour)}</button></div>`;
  $('#xpBody').innerHTML = h; $('#xpDots').innerHTML = XP.map((_, i) => `<i class="${i < xpI ? 'done' : i === xpI ? 'on' : ''}"><b style="width:${i < xpI ? 100 : 0}%"></b></i>`).join('');
  $('#xpPause').textContent = xpPaused ? T(UI.resume) : T(UI.pause); $('#xpNext').hidden = xpI >= XP.length - 1;
  const pj = $('#xpProj'); if (pj) pj.onclick = () => { xpPaused = true; renderXp(); openProject(PROJECTS[0]) };
  const fr = $('#xpFree'); if (fr) fr.onclick = () => endExpress(); const tr = $('#xpTour'); if (tr) tr.onclick = () => { endExpress(); startTour() };
}
function endExpress() { if (mode !== 'express') return; mode = 'free'; $('#express').hidden = true; ['#mission', '#stats', '#map', '#travel'].forEach(s => $(s).hidden = false) }
$('#xpNext').onclick = () => xpNext(); $('#xpPause').onclick = () => { xpPaused = !xpPaused; renderXp() }; $('#xpClose').onclick = () => endExpress();

// ---------------------------------------------------------------- the ending: take a seat
function startEnding() {
  closePanel(); endTour(); if (sitting) standUp(); mode = 'ending'; P.ended = true; save(); litLetters();
  const her = new THREE.Vector3(TABLE.x, 0, TABLE.z - 2.75); VEL.set(0, 0); AV.root.position.copy(her); AV.root.rotation.y = 0; AV.state = 'sit'; AV.wave = true; setTimeout(() => AV.wave = false, 2600);
  cam.override = { pos: new THREE.Vector3(TABLE.x, 2.25, TABLE.z + .35), look: new THREE.Vector3(TABLE.x, 1.25, TABLE.z - 3.4) }; RIM.material.emissiveIntensity = .25; camera.position.copy(cam.override.pos); cam.look.copy(cam.override.look); camera.lookAt(cam.look);
  QSCREEN.mesh.visible = true; QSCREEN.draw(0); holoT = -1; ROOMLIGHT.strategy.meshes.forEach(m => m.visible = false);
  $('#final').hidden = false; $('#fQ').textContent = T(UI.finalQ); $('#fMail').textContent = T(UI.contactMe) + ' →'; $('#fReplay').textContent = T(UI.replay); $('#fMenu').textContent = T(UI.backMenu); $('#fSum').textContent = `✦ ${T(PASS.title)} ${P.stamps.size}/8 · ${P.opened.size}/4 ${lang === 'fr' ? 'projets' : 'projects'} · ◆ ${P.coins.size}/5`;
  ['#travel', '#prompt', '#bubble', '#tip', '#mission', '#stats', '#map'].forEach(s => $(s).hidden = true); sfx.win(); setTimeout(confetti, 800); $('#bubble').hidden = true;
}
function leaveEnding() { mode = 'free'; cam.override = null; AV.state = 'idle'; AV.root.position.set(TABLE.x, 0, TABLE.z - 3.6); $('#final').hidden = true; ['#travel', '#mission', '#stats', '#map'].forEach(s => $(s).hidden = false); QSCREEN.mesh.visible = false; RIM.material.emissiveIntensity = 1.4; ROOMLIGHT.strategy.meshes.forEach(m => m.visible = true) }
$('#fReplay').onclick = () => { leaveEnding(); startTour() }; $('#fMenu').onclick = () => { leaveEnding(); openMenu() };
let holoT = -1; function revealHolo() { holoT = 0 }

// ---------------------------------------------------------------- language
function applyLang() {
  document.documentElement.lang = lang; store.set('fzc-lang', lang);
  const st = (sel, v) => { const e = $(sel); if (e) e.textContent = v };
  st('#tagline', T(UI.tagline)); st('#mFree', T(UI.modeFree)); st('#mFreeS', T(UI.modeFreeSub)); st('#mTour', T(UI.modeTour)); st('#mTourS', T(UI.modeTourSub)); st('#mMenu', T(UI.modeMenu)); st('#mMenuS', T(UI.modeMenuSub)); st('#mExp', T(EXPRESS.label)); st('#mExpS', T(EXPRESS.sub)); st('#mobProjTxt', T(UI.projects));
  st('#iClassic', T(UI.classic) + ' ↗'); st('#hint', T(isTouch ? UI.controlsTouch : UI.controlsDesk)); st('#classicTxt', T(UI.classic)); st('#menuTxt', T(UI.menu));
  st('#tExit', T(UI.exitTour)); st('#pKey', isTouch ? '●' : 'E');
  $$('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang)); soundUI();
  LABELS.forEach(drawLabel); SIGNS.forEach(s => s.draw()); buildTravel(); updateStats(); updateMission(); rerenderPanel(); if (mode === 'ending') { $('#fQ').textContent = T(UI.finalQ); $('#fReplay').textContent = T(UI.replay); $('#fMenu').textContent = T(UI.backMenu) } QSCREEN.draw(0);
  const lt = $('#loadTxt'); if (lt && lt.textContent) lt.textContent = T(UI.loading);
}
$$('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; applyLang() });
$('#iSound').onclick = () => setSound(!SND.on); $('#soundBtn').onclick = () => setSound(!SND.on);
$('#menuBtn').onclick = () => openMenu();
{ const j = $('#joy'), kn = $('#joyK'); let id = null; const R = 46;
  const mv = e => { const r = j.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), k = d > R ? R / d : 1; JOY.x = dx * k / R; JOY.y = dy * k / R; kn.style.transform = `translate(${dx * k}px,${dy * k}px)` };
  j.addEventListener('pointerdown', e => { id = e.pointerId; try { j.setPointerCapture(id) } catch (er) { } JOY.on = true; path = null; if (sitting) standUp(); if (mode === 'tour') endTour(); mv(e) });
  j.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e) });
  const up = () => { id = null; JOY.on = false; JOY.x = JOY.y = 0; kn.style.transform = '' }; j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
  $('#mobProj').onclick = () => openProjectsQuick(); }
function openProjectsQuick() { openPanel(() => `<span class="pk">${T(ROOMS.archives)}</span><h2 class="ph">${T(UI.projects)}</h2><div class="grid2">${PROJECTS.map(p => `<button class="card2" data-proj="${p.id}" style="border-left:4px solid ${p.color}"><b>${P.opened.has(p.id) ? '✓ ' : ''}${esc(p.title)}</b><small>${T(p.q)}</small></button>`).join('')}</div>`) } $('#passChip').onclick = () => openPassport(); $('#helpBtn').onclick = () => openHowTo();

// ---------------------------------------------------------------- start sequence
function begin(m) {
  if (SND.on) { AC().resume?.(); ambient(true) }
  $('#intro').classList.add('gone'); setTimeout(() => $('#intro').remove(), 1300);
  ['#top', '#map', '#stats', '#mission', '#travel'].forEach(s => $(s).hidden = false); if (isTouch) { $('#joy').hidden = false; $('#mobProj').hidden = false; $('#mission').classList.add('mini') }
  mode = 'lift'; cam.yaw = cam.tYaw = 0; cam.pitch = .35; cam.tPitch = isTouch ? .98 : .74; cam.dist = 3.6; cam.tDist = isTouch ? 10 : 9;
  setTimeout(() => { sfx.ding(); LIFT.target = 1; sfx.door() }, 900);
  setTimeout(() => { const i = COL.indexOf(LIFT.col); if (i >= 0) COL.splice(i, 1); mode = 'free'; goTo(0, 4.2, () => { AV.state = 'wave'; AV.st = 2.2; say(ROBOT.hello, 6); visit('hall');
    if (m === 'tour') setTimeout(startTour, 2600); else if (m === 'express') setTimeout(startExpress, 1200); else if (m === 'menu') setTimeout(openMenu, 900); else setTimeout(() => toast(T(isTouch ? UI.controlsTouch : UI.controlsDesk), isTouch ? 3200 : 5200), 400) }) }, 2100);
  canvas.focus({ preventScroll: true });
}
$$('.mode').forEach(b => b.onclick = () => begin(b.dataset.mode));

// ---------------------------------------------------------------- main loop
const clock = new THREE.Clock(); let NEAR = null, curRoom = 'lift', mapT = 0, scrT = 0, fadeT = 0, firstFrame = true;
for (const k in ZONE_COLOR) ZC[k] = new THREE.Color(ZONE_COLOR[k]);
const VEL = new THREE.Vector2(), tmp2 = new THREE.Vector2(), FRUST = new THREE.Frustum(), PM = new THREE.Matrix4(), tmpS = new THREE.Sphere(new THREE.Vector3(), 2);
const tmpV = new THREE.Vector3(), dirV = new THREE.Vector2(), fadeRay = new THREE.Raycaster();
function step() {
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  if (document.hidden) return;
  const p = AV.root.position;
  // --- movement
  let mv = 0;
  if (mode === 'free' || mode === 'tour' || mode === 'lift') {
    let mx = 0, my = 0; if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1; if (JOY.on) { mx = JOY.x; my = -JOY.y }
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight'), sp = run ? 5.6 : 3.4;
    if ((mx || my) && $('#panel').hidden && !sitting) { const l = Math.hypot(mx, my), jm = JOY.on ? clamp(l, 0, 1) : 1; mx /= l; my /= l; if (JOY.on) { mx *= jm; my *= jm } const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw); dirV.set(rx * mx + fx * my, rz * mx + fz * my); mv = sp }
    else if (path && $('#panel').hidden) { const tg = path[0], dx = tg[0] - p.x, dz = tg[1] - p.z, d = Math.hypot(dx, dz); if (d < .22) { path.shift(); if (!path.length) { path = null; MARK.material.opacity = 0; const cb = onArrive; onArrive = null; if (cb) cb() } } else { dirV.set(dx / d, dz / d); mv = mode === 'tour' ? 3.8 : 3.6 } }
    if (path && mv && path.length === 1) { const tg = path[0]; mv *= clamp(Math.hypot(tg[0] - p.x, tg[1] - p.z) / .9, .35, 1) }
    VEL.lerp(tmp2.set(dirV.x * mv, dirV.y * mv), 1 - Math.exp(-dt * (mv ? 7 : 10))); const spd = VEL.length();
    if (spd > .05) {
      p.x += VEL.x * dt; p.z += VEL.y * dt; collide(p); if (!mv) dirV.copy(VEL).normalize();
      const want = Math.atan2(dirV.x, dirV.y); let da = want - AV.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); AV.root.rotation.y += da * (1 - Math.exp(-dt * 9)); AV.faceTarget = null;
      if (AV.state !== 'walk') AV.state = 'walk';
      if (path) { stuckT += dt; if (stuckT > .6) { if (lastPos.distanceTo(new THREE.Vector2(p.x, p.z)) < .08) { path.shift(); if (!path.length) { path = null; MARK.material.opacity = 0; const cb = onArrive; onArrive = null; cb && cb() } } stuckT = 0; lastPos.set(p.x, p.z) } }
    } else if (AV.state === 'walk') AV.state = 'idle';
    mv = spd;
  }
  avatarSpeed = lerp(avatarSpeed, mv / 5.6, .1);
  if (AV.faceTarget != null && !mv && !sitting && mode !== 'ending') { let da = AV.faceTarget - AV.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); AV.root.rotation.y += da * (1 - Math.exp(-dt * 8)) }
  if (AV.st > 0) { AV.st -= dt; if (AV.st <= 0 && (AV.state === 'wave' || AV.state === 'point')) AV.state = 'idle' }
  poseAt(AV, t, dt, AV.state === 'walk' ? clamp(mv / 3.4, 0, 1.3) : 0);
  NPCS.forEach(n => { if (n.patrol) { const tg = n.patrol[n.pi], dx = tg[0] - n.root.position.x, dz = tg[1] - n.root.position.z, d = Math.hypot(dx, dz); if (d < .15) { n.pi = (n.pi + 1) % n.patrol.length; n.wait = 2.5 } if (n.wait > 0) { n.wait -= dt; n.amt = lerp(n.amt, 0, .1) } else { n.root.position.x += dx / d * 1.05 * dt; n.root.position.z += dz / d * 1.05 * dt; let da = Math.atan2(dx, dz) - n.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); n.root.rotation.y += da * (1 - Math.exp(-dt * 6)); n.amt = lerp(n.amt, .7, .1) } } poseAt(n, t + n.root.position.x, dt, n.amt || 0) });
  blob.position.set(p.x, .02, p.z);
  MARK.scale.setScalar(1 + Math.sin(t * 6) * .12);
  // outfit by zone + room events
  const room = roomOf(p.x, p.z); if (room !== curRoom) { curRoom = room; if (mode !== 'intro' && mode !== 'lift') visit(room) } AV.mBlz.color.lerp(ZC[room] || ZC.hall, 1 - Math.exp(-dt * 1.5));
  // --- doors
  DOORS.forEach(D => { if (D.auto) { const d = Math.hypot(p.x - D.cx, p.z - D.cz); const tg = d < D.range ? 1 : 0; if (tg && D.target === 0 && D.sound) sfx.door(); D.target = tg } else if (D === LIFT && mode !== 'intro' && mode !== 'lift' && LIFT.col == null) { D.target = Math.hypot(p.x, p.z - 7.8) < 2.6 ? 1 : 0 } D.open = lerp(D.open, D.target, 1 - Math.exp(-dt * 5)); placeDoor(D) });
  if (LIFT.col && mode === 'free') LIFT.col = null; // after intro the lift is an open room
  // --- lights per room
  for (const k in ROOMLIGHT) { const L = ROOMLIGHT[k]; L.level = lerp(L.level, L.target ?? L.level, 1 - Math.exp(-dt * 1.2)); L.em.emissiveIntensity = .15 + L.level * 1.6; if (L.light) L.light.intensity = L.level * 9 }
  LETTERS.forEach((L, i) => { L.lit = lerp(L.lit, L.target || 0, 1 - Math.exp(-dt * .9)); L.m.emissiveIntensity = .02 + L.lit * (P.ended ? .9 + Math.sin(t * 2 + i) * .15 : .6) });
  // --- interactables: proximity + hover glow
  NEAR = null; let best = 1e9;
  if (mode === 'free' || mode === 'tour') IA.forEach(ia => { if (!ia.r) return; const d = Math.hypot(p.x - ia.pos.x, p.z - ia.pos.z); if (d < ia.r && d < best) { best = d; NEAR = ia } });
  IA.forEach(ia => { const on = ia === NEAR || ia === hoverIA ? 1 : 0; ia.hl = lerp(ia.hl, on, 1 - Math.exp(-dt * 8)); if (!ia.noRing) ia.ring.material.opacity = ia.hl * (.55 + Math.sin(t * 4) * .2); if (ia.marker) ia.marker.scale.setScalar(1 + ia.hl * .8 + Math.sin(t * 3) * .1) });
  const pr = $('#prompt'); if (NEAR && !isTouch && $('#panel').hidden && mode !== 'ending') { pr.hidden = false; $('#pTxt').textContent = T(NEAR.label) } else pr.hidden = true;
  // folders float + glow with proximity
  FOLDERS.forEach((F, i) => { const d = Math.hypot(p.x - F.x, p.z - F.z), near = clamp(1 - (d - 1.5) / 5, 0, 1); F.g.position.y = F.base + Math.sin(t * 1.4 + i) * .07 + near * .15; F.g.rotation.y = Math.sin(t * .6 + i) * .4 + near * Math.sin(t * 2) * .1; F.cm.emissiveIntensity = .1 + near * .55 + (P.opened.has(F.p.id) ? .1 : 0); F.ring.scale.setScalar(1 + near * .15) });
  // globe
  globe.rotation.y += dt * (hoverIA && hoverIA.marker ? .02 : .18);
  // robot
  if (mode !== 'intro') { const rx = Math.cos(AV.root.rotation.y), rz = -Math.sin(AV.root.rotation.y), bx = -Math.sin(AV.root.rotation.y), bz = -Math.cos(AV.root.rotation.y); tmpV.set(p.x + rx * .85 + bx * .35, 1.78 + Math.sin(t * 2.2) * .07 + (sitting || mode === 'ending' ? -.3 : 0), p.z + rz * .95 + bz * .35); ROBOT_G.position.lerp(tmpV, 1 - Math.exp(-dt * 3)); ROBOT_G.lookAt(camera.position.x, ROBOT_G.position.y, camera.position.z) }
  // coins
  COINS.forEach(C => { if (C.got) { if (C.t > 0) { C.t -= dt; C.g.scale.setScalar(1 + (1 - C.t) * 2); C.g.position.y += dt * 2; if (C.t <= 0) C.g.visible = false } return } C.g.rotation.y += dt * 2.4; C.g.position.y = .9 + Math.sin(t * 2 + C.g.position.x) * .08; if (Math.hypot(p.x - C.g.position.x, p.z - C.g.position.z) < 1.1 && mode !== 'intro') { C.got = true; C.t = .5; P.coins.add(C.id); save(); updateStats(); sfx.coin(); if (P.coins.size >= 5) { say(ROBOT.allCoins, 8); setTimeout(confetti, 300); sfx.win(); toast('◆ Finance Explorer ◆') } else say(ROBOT.coin, 4) } });
  // portal swirl + crystal
  if (portalTex) { const g = portalTex.g, W = 256; const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,246,.95)'); gr.addColorStop(.6, 'rgba(227,163,182,.55)'); gr.addColorStop(1, 'rgba(183,169,230,.2)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); g.save(); g.translate(128, 128); for (let k = 0; k < 6; k++) { g.rotate(t * .6 + k); g.strokeStyle = `rgba(255,255,255,${.25 + .1 * Math.sin(t * 2 + k)})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 30 + k * 16, 0, 1.6); g.stroke() } g.restore(); portalTex.tex.needsUpdate = true; PORTAL.userData.t2.rotation.z = t * .5; PORTAL.userData.t1.scale.setScalar(1 + Math.sin(t * 2) * .015) }
  CRYSTAL.rotation.y += dt; CRYSTAL.position.y = 1.7 + Math.sin(t * 1.5) * .08;
  // holographic method steps
  if (holoT >= 0) holoT += dt; HOLO.forEach((h, i) => { const on = mode === 'ending' ? 0 : holoT >= 0 ? clamp((holoT - i * .5) / .6, 0, 1) : (Math.hypot(p.x - TABLE.x, p.z - TABLE.z) < 5 ? clamp((t % 6) - i * .4, 0, 1) * .6 : 0); h.ring.material.opacity = on * .9; h.ring.rotation.z = t * (.2 + i * .05); h.lb.material.opacity = on; h.ring.position.y = h.y + Math.sin(t + i) * .03 });
  // screens (throttled) — react to the avatar
  scrT += dt; if (scrT > .1) { scrT = 0; PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FRUST.setFromProjectionMatrix(PM); SCREENS.forEach(s => { if (s.kind === 'question') return; const sp = s.pos || s.mesh.getWorldPosition(tmpV); const d = Math.hypot(p.x - sp.x, p.z - sp.z); if (d > 20) return; tmpS.center.copy(sp); if (!FRUST.intersectsSphere(tmpS)) return; s.react = lerp(s.react, clamp(1 - (d - 1.5) / 6, 0, 1), .3); if (!s.opts.holo) s.mat.color.setScalar(.72 + .28 * s.react); s.t += .1 * (1 + s.react * 1.5); s.draw(s.t) }) }
  if (mode === 'express' && !xpPaused && $('#panel').hidden) { xpT += dt; const bar = $$('#xpDots i')[xpI]; if (bar) bar.firstChild.style.width = clamp(xpT / XP[xpI].dur * 100, 0, 100) + '%'; if (xpT >= XP[xpI].dur && xpI < XP.length - 1) xpNext() }
  // tour waiting
  if (mode === 'tour' && tourWait > 0) { tourWait -= dt; if (tourWait <= 0) nextStop() }
  // bubble
  if (bubbleT > 0) { bubbleT -= dt; const b = $('#bubble'); b.hidden = mode === 'ending' || mode === 'express' || !$('#panel').hidden; if (bubbleT <= 0) b.hidden = true }
  // clouds
  CLOUDS.rotation.y += dt * .004;
  // --- camera
  if (cam.override) { camera.position.lerp(cam.override.pos, 1 - Math.exp(-dt * 2.2)); cam.look.lerp(cam.override.look, 1 - Math.exp(-dt * 2.5)); camera.lookAt(cam.look) }
  else {
    if (mode === 'tour' && !tourManual && TOUR[tourI] && tourWait !== -1) { let d = TOUR[tourI].yaw - cam.tYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.tYaw += d * (1 - Math.exp(-dt * 1.5)) }
    const k = 1 - Math.exp(-dt * (reduce ? 20 : 4.2)); let dy = cam.tYaw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.yaw += dy * k; cam.pitch = lerp(cam.pitch, cam.tPitch, k); cam.dist = lerp(cam.dist, cam.tDist, (mode === 'lift' ? .02 : k));
    tmpV.set(p.x, 1.15 + AV.body.position.y, p.z); cam.look.lerp(tmpV, 1 - Math.exp(-dt * 6));
    const cp = Math.cos(cam.pitch); camera.position.set(cam.look.x + Math.sin(cam.yaw) * cp * cam.dist, cam.look.y + Math.sin(cam.pitch) * cam.dist, cam.look.z + Math.cos(cam.yaw) * cp * cam.dist); camera.lookAt(cam.look);
  }
  // fade walls between camera and avatar
  fadeT += dt; if (fadeT > .08) { fadeT = 0; tmpV.copy(cam.look).sub(camera.position); const dist = tmpV.length(); fadeRay.set(camera.position, tmpV.normalize()); fadeRay.far = dist - .4; const hits = new Set(fadeRay.intersectObjects(WALLS, false).map(h => h.object)); WALLS.forEach(w => w.userData.fadeTarget = hits.has(w) ? .07 : 1);
    const inHall = curRoom === 'hall' || curRoom === 'lift'; if (BIGSIGN) { BIGSIGN.visible = inHall; BIGSIGN.material.opacity = clamp((camera.position.distanceTo(BIGSIGN.position) - 6) / 4, 0, 1) }
    LABELS.forEach(L => { if (L.opts.hallOnly) L.sprite.visible = inHall; const d = camera.position.distanceTo(L.sprite.getWorldPosition(tmpV)); L.sprite.material.opacity = clamp((d - 4.5) / 3, 0, 1) }) }
  WALLS.forEach(w => { const m = w.material; m.opacity = lerp(m.opacity, w.userData.fadeTarget ?? 1, 1 - Math.exp(-dt * 8)); m.depthWrite = m.opacity > .9 });
  mapT += dt; if (mapT > .15 && !MAP.hidden) { mapT = 0; drawMap(room) }
  perfTick(dt);
  renderer.render(scene, camera);
  if (firstFrame) { firstFrame = false; ready() }
}
let perfAcc = 0, perfN = 0, perfLevel = 0;
function perfTick(dt) { if (mode === 'intro' || location.search.includes('hq')) return; perfAcc += dt; perfN++; if (perfAcc > 2.5) { const avg = perfAcc / perfN; perfAcc = 0; perfN = 0; if (avg > .03 && perfLevel < 2) { perfLevel++; if (perfLevel === 1) renderer.setPixelRatio(1); if (perfLevel === 2) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true }) } } } }
renderer.setAnimationLoop(step);
window.__fv = { state: () => ({ room: curRoom, mode, moving: !!path, opened: [...P.opened], coins: [...P.coins], panel: !$('#panel').hidden, x: AV.root.position.x, z: AV.root.position.z }), tp: (x, z) => { AV.root.position.set(x, 0, z); path = null; VEL.set(0, 0) } };

// ---------------------------------------------------------------- boot
function ready() {
  refreshTargets(); const lt = $('#loadTxt'); if (lt) lt.textContent = ''; $$('.mode').forEach(b => b.disabled = false); litLetters(); updateStats(); updateMission();
  for (const k in ROOMLIGHT) ROOMLIGHT[k].target = P.visited.has(k) ? 1 : .25;
  const h = location.hash.slice(1); if (['free', 'tour', 'menu', 'express'].includes(h)) begin(h);
}
$('#loadTxt').textContent = T(UI.loading);
applyLang();
document.fonts && document.fonts.ready.then(() => { LABELS.forEach(drawLabel); SIGNS.forEach(s => s.draw()) });
