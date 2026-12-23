/**
 * decor.js — accessories that dress the furniture: TV, books and ornaments,
 * clothes on the coat stand, lamps, and procedural house plants.
 *
 * DOM-free. Small parts are collected in a Batch and merged into one mesh per
 * material, so a shelf full of books costs a handful of draw calls.
 * Everything is seeded, so a piece looks the same every time it's rebuilt.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function decorMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o });
  const ds = (o) => std({ side: THREE.DoubleSide, ...o });
  return {
    tvBody: std({ color: 0x111113, roughness: 0.4, name: 'TVBody' }),
    screen: std({ color: 0x06070a, roughness: 0.08, metalness: 0.2, name: 'TVScreen' }),
    books: [0x2c3e5a, 0x7a2e2e, 0x2f5242, 0xc4993c, 0xe9e2d0, 0x6f7377, 0x1f1f22, 0x2f6b6b, 0xb5603e, 0xf2f0ea, 0x8c6b8f, 0x9aa88c]
      .map((c, i) => std({ color: c, roughness: 0.75, name: `Book${i}` })),
    ceramicWhite: std({ color: 0xf1efea, roughness: 0.3, name: 'CeramicWhite' }),
    ceramicSage: std({ color: 0xa9b89f, roughness: 0.35, name: 'CeramicSage' }),
    ceramicSand: std({ color: 0xd8c6a6, roughness: 0.4, name: 'CeramicSand' }),
    ceramicDS: ds({ color: 0xece8e0, roughness: 0.3, name: 'Bowl' }),
    terracotta: std({ color: 0xb4653f, roughness: 0.8, name: 'Terracotta' }),
    concrete: std({ color: 0x8d8c88, roughness: 0.9, name: 'ConcretePot' }),
    rattan: std({ color: 0xb48a57, roughness: 0.9, name: 'Rattan' }),
    rattanDark: std({ color: 0x8c6639, roughness: 0.9, name: 'RattanBand' }),
    brass: std({ color: 0xbe9a52, roughness: 0.3, metalness: 0.85, name: 'Brass' }),
    frameBlack: std({ color: 0x1b1b1d, roughness: 0.5, name: 'Frame' }),
    photos: [0x7fa3b8, 0xd9b48f, 0x8aa57c].map((c, i) => std({ color: c, roughness: 0.5, name: `Photo${i}` })),
    candle: std({ color: 0xf4efe3, roughness: 0.6, name: 'Candle' }),
    soil: std({ color: 0x3b2c20, roughness: 1, name: 'Soil' }),
    trunk: std({ color: 0x6b5236, roughness: 0.9, name: 'Trunk' }),
    stem: std({ color: 0x4f6b35, roughness: 0.8, name: 'Stem' }),
    leaf: ds({ color: 0x2f6130, roughness: 0.5, name: 'Leaf' }),
    leafDark: ds({ color: 0x214a24, roughness: 0.5, name: 'LeafDark' }),
    leafLight: ds({ color: 0x4f8a3c, roughness: 0.55, name: 'LeafLight' }),
    snakeA: ds({ color: 0x2e5530, roughness: 0.45, name: 'SnakeLeaf' }),
    snakeB: ds({ color: 0x5c7a37, roughness: 0.45, name: 'SnakeLeafLight' }),
    pampas: std({ color: 0xe2d3b5, roughness: 1, name: 'Pampas' }),
    coatCamel: ds(woolTexture() ? { color: 0xb58a5e, map: woolTexture(), bumpMap: woolTexture(), bumpScale: 0.0015, roughness: 0.97, name: 'CoatCamelWool' } : { color: 0xa47a4f, roughness: 0.97, name: 'CoatCamelWool' }),
    // coat stand garments: wool, quilted nylon, denim + trims
    pufferNavy: new THREE.MeshPhysicalMaterial({ color: 0x222b40, roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color(0x6b7ca8), sheenRoughness: 0.4, side: THREE.DoubleSide, name: 'PufferNavyNylon' }),
    pufferRib: std({ color: 0x161c2b, roughness: 0.9, side: THREE.DoubleSide, name: 'PufferRibCuff' }),
    denim: ds(denimTexture() ? { color: 0xffffff, map: denimTexture(), roughness: 0.95, name: 'Denim' } : { color: 0x4f6f96, roughness: 0.95, name: 'Denim' }),
    coatLining: ds({ color: 0x2b2a2e, roughness: 0.85, name: 'CoatLining' }),
    coatEdge: std({ color: 0x5b3f29, roughness: 0.95, name: 'CoatFrontEdge' }),
    zip: std({ color: 0x9a9ea5, roughness: 0.32, metalness: 0.75, name: 'Zip' }),
    buttonHorn: std({ color: 0x3a281d, roughness: 0.35, name: 'ButtonHorn' }),
    buttonCopper: std({ color: 0xb27a43, roughness: 0.32, metalness: 0.8, name: 'ButtonCopper' }),
    // foldable gym bench: black PU pads with red sides, black steel frame, foam rollers
    benchPU: std({ color: 0x151515, roughness: 0.42, name: 'BenchBlackPU' }),
    benchRed: std({ color: 0xb0171d, roughness: 0.5, name: 'BenchRedPU' }),
    benchStripe: std({ color: 0x5a5a5c, roughness: 0.5, name: 'BenchStripe' }),
    benchSteel: std({ color: 0x141414, roughness: 0.38, metalness: 0.55, name: 'BenchSteel' }),
    benchFoam: std({ color: 0x1b1b1b, roughness: 0.95, name: 'BenchFoam' }),

    shade: new THREE.MeshStandardMaterial({ color: 0xf4ede0, emissive: 0xffdca8, emissiveIntensity: 0.35, roughness: 0.9, side: THREE.DoubleSide, name: 'LampShade' }),
    wood: std({ color: 0x9c6b3c, roughness: 0.55, name: 'TrayWood' }),
  };
}

// ------------------------------------------------------------- helpers
export function rng(seed) {
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  s = s || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const tmp = new THREE.Object3D();
/** Copy of geo transformed by position / rotation (YXZ) / scale, non-indexed for merging. */
export function xf(geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  tmp.position.set(...p);
  tmp.rotation.set(r[0], r[1], r[2], 'YXZ');
  tmp.scale.set(...s);
  tmp.updateMatrix();
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  return g.applyMatrix4(tmp.matrix);
}
export class Batch {
  constructor() { this.map = new Map(); }
  add(mat, geo) { if (!this.map.has(mat)) this.map.set(mat, []); this.map.get(mat).push(geo); return this; }
  into(group, castShadow = false) {
    for (const [mat, geos] of this.map) {
      const m = new THREE.Mesh(mergeGeometries(geos), mat);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      m.name = mat.name;
      group.add(m);
    }
    this.map.clear();
  }
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const cylG = (rt, rb, h, seg = 20, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);

/** Leaf in the XY plane, base at the origin, tip at +y, gently cupped. */
export function leafGeo(len, wid, shape = 'oval', bend = 0.12) {
  const s = new THREE.Shape(), w = wid / 2;
  if (shape === 'fiddle') { // wide towards the tip
    s.moveTo(0, 0);
    s.bezierCurveTo(w * 0.5, len * 0.1, w * 0.7, len * 0.45, w, len * 0.72);
    s.bezierCurveTo(w * 1.05, len * 0.95, w * 0.2, len * 1.02, 0, len);
    s.bezierCurveTo(-w * 0.2, len * 1.02, -w * 1.05, len * 0.95, -w, len * 0.72);
    s.bezierCurveTo(-w * 0.7, len * 0.45, -w * 0.5, len * 0.1, 0, 0);
  } else if (shape === 'heart') { // monstera / pothos
    s.moveTo(0, len * 0.06);
    s.bezierCurveTo(w * 0.3, -len * 0.06, w * 1.1, -len * 0.02, w, len * 0.42);
    s.bezierCurveTo(w * 0.92, len * 0.78, w * 0.25, len * 0.96, 0, len);
    s.bezierCurveTo(-w * 0.25, len * 0.96, -w * 0.92, len * 0.78, -w, len * 0.42);
    s.bezierCurveTo(-w * 1.1, -len * 0.02, -w * 0.3, -len * 0.06, 0, len * 0.06);
  } else if (shape === 'sword') { // snake plant
    s.moveTo(-w, 0); s.lineTo(w, 0);
    s.quadraticCurveTo(w * 1.05, len * 0.6, w * 0.45, len * 0.9);
    s.lineTo(0, len);
    s.lineTo(-w * 0.45, len * 0.9);
    s.quadraticCurveTo(-w * 1.05, len * 0.6, -w, 0);
  } else {
    s.moveTo(0, 0);
    s.quadraticCurveTo(w * 1.3, len * 0.4, 0, len);
    s.quadraticCurveTo(-w * 1.3, len * 0.4, 0, 0);
  }
  if (shape === 'heart' && len > 0.15) { // monstera splits
    for (const side of [-1, 1]) for (const [t, r] of [[0.35, 0.18], [0.6, 0.16]]) {
      const h = new THREE.Path(), cx = side * w * 0.55, cy = len * t, a = w * 0.32, b = len * 0.035;
      h.absellipse(cx, cy, a, b, 0, Math.PI * 2, false, side * r);
      s.holes.push(h);
    }
  }
  const g = new THREE.ShapeGeometry(s, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, bend * len * (y / len) ** 2 - Math.abs(x) * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

/** Leaf whose base sits at p, tilted `pitch` from vertical, facing direction `yaw`. */
export function addLeaf(B, mat, geo, p, yaw, pitch, roll = 0) { B.add(mat, xf(geo, { p, r: [pitch, yaw, roll] })); }

export function pot(B, mat, r, h, x = 0, z = 0, y0 = 0, F) {
  B.add(mat, xf(cylG(r, r * 0.8, h, 28), { p: [x, y0 + h / 2, z] }));
  B.add(mat, xf(new THREE.TorusGeometry(r * 0.98, 0.008, 6, 28), { p: [x, y0 + h, z], r: [Math.PI / 2, 0, 0] }));
  B.add(F.soil, xf(cylG(r * 0.93, r * 0.93, 0.01, 24), { p: [x, y0 + h - 0.02, z] }));
  return y0 + h - 0.015;
}

// ------------------------------------------------------------ ornaments
/** Small decorative piece standing at (cx, y, cz); returns its width. */
export function ornament(B, F, rnd, cx, y, cz, hMax, kind = 'any') {
  const choices = kind === 'small' ? ['orb', 'bowl'] : ['vase', 'plant', 'frame', 'bowl', 'vase', 'frame', 'plant'];
  const t = pick(choices, rnd);
  if (t === 'vase' && hMax > 0.14) {
    const r = 0.035 + rnd() * 0.02, h = Math.min(hMax - 0.03, 0.12 + rnd() * 0.1);
    const prof = [[0, 0], [r * 0.8, 0], [r, h * 0.12], [r * 1.05, h * 0.4], [r * 0.6, h * 0.78], [r * 0.42, h * 0.9], [r * 0.5, h], [r * 0.4, h]].map(([a, b]) => new THREE.Vector2(a, b));
    B.add(pick([F.ceramicWhite, F.ceramicSage, F.ceramicSand, F.terracotta], rnd), xf(new THREE.LatheGeometry(prof, 24), { p: [cx, y, cz] }));
    if (rnd() < 0.5 && hMax > h + 0.1) { // a few dried stems
      for (let i = 0; i < 3; i++) {
        const lean = (rnd() - 0.5) * 0.4, yaw = rnd() * Math.PI * 2, sl = Math.min(hMax - h - 0.02, 0.1 + rnd() * 0.06);
        B.add(F.stem, xf(cylG(0.002, 0.002, sl + h * 0.5, 4), { p: [cx + Math.sin(yaw) * lean * 0.05, y + h * 0.5 + (sl + h * 0.5) / 2, cz + Math.cos(yaw) * lean * 0.05], r: [lean, yaw, 0] }));
      }
    }
    return 2 * r + 0.02;
  }
  if (t === 'plant' && hMax > 0.12) {
    const r = 0.045, top = pot(B, pick([F.ceramicWhite, F.terracotta, F.concrete], rnd), r, 0.07, cx, cz, y, F);
    const lg = leafGeo(0.06, 0.035, 'oval', 0.2);
    for (let i = 0; i < 9; i++) addLeaf(B, i % 2 ? F.leaf : F.leafLight, lg, [cx, top, cz], (i / 9) * Math.PI * 2 + rnd() * 0.4, 0.4 + rnd() * 0.6);
    return 2 * r + 0.03;
  }
  if (t === 'frame' && hMax > 0.2) {
    const w = 0.13 + rnd() * 0.04, h = Math.min(hMax - 0.03, w * 1.3), tilt = -0.12;
    const zc = cz - 0.03;
    B.add(pick([F.frameBlack, F.brass, F.ceramicWhite], rnd), xf(BOX, { p: [cx, y + h / 2 * Math.cos(tilt), zc], r: [tilt, 0, 0], s: [w, h, 0.012] }));
    B.add(pick(F.photos, rnd), xf(BOX, { p: [cx, y + h / 2 * Math.cos(tilt), zc + 0.0065], r: [tilt, 0, 0], s: [w - 0.03, h - 0.03, 0.002] }));
    return w + 0.02;
  }
  if (t === 'bowl') {
    const r = 0.07;
    B.add(F.ceramicDS, xf(new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), { p: [cx, y + r * 0.55, cz], s: [1, 0.55, 1] }));
    for (let i = 0; i < 3; i++) B.add(F.brass, xf(new THREE.SphereGeometry(0.022, 12, 8), { p: [cx + (i - 1) * 0.03, y + 0.035, cz + (i % 2) * 0.015] }));
    return 2 * r + 0.02;
  }
  B.add(F.brass, xf(new THREE.SphereGeometry(0.04, 18, 12), { p: [cx, y + 0.04, cz] })); // orb
  return 0.09;
}

/** Fill one shelf with runs of books, stacks and ornaments. */
export function fillShelf(B, F, rnd, x0, x1, y, hMax, zBack, depth) {
  let x = x0 + 0.008, lastDecor = true;
  while (x < x1 - 0.05) {
    const k = rnd(), room = x1 - x;
    if (k < 0.6 || lastDecor || room < 0.22) { // ornaments only where they fit
      const n = 4 + Math.floor(rnd() * 9), tall = Math.min(hMax - 0.025, 0.2 + rnd() * 0.1);
      for (let i = 0; i < n; i++) {
        const th = 0.016 + rnd() * 0.03, bh = Math.min(hMax - 0.02, tall * (0.78 + rnd() * 0.24)), bd = Math.min(depth - 0.01, 0.13 + rnd() * 0.08);
        if (x + th > x1 - 0.005) break;
        B.add(pick(F.books, rnd), xf(BOX, { p: [x + th / 2, y + bh / 2, zBack + bd / 2], s: [th, bh, bd] }));
        x += th + 0.0015;
      }
      if (rnd() < 0.35 && x1 - x > 0.09) { // one leaning book
        const th = 0.025, bh = Math.min(hMax - 0.04, 0.22), bd = 0.16, a = 0.25;
        B.add(pick(F.books, rnd), xf(BOX, { p: [x + Math.sin(a) * bh / 2 + th / 2, y + Math.cos(a) * bh / 2 + 0.004, zBack + bd / 2], r: [0, 0, -a], s: [th, bh, bd] }));
        x += Math.sin(a) * bh + th + 0.01;
      }
      x += 0.02 + rnd() * 0.04;
      lastDecor = false;
    } else if (k < 0.75 && room > 0.28) {
      const n = 2 + Math.floor(rnd() * 3), bw = 0.18 + rnd() * 0.06;
      let yy = y;
      for (let i = 0; i < n; i++) {
        const t = 0.024 + rnd() * 0.02;
        B.add(pick(F.books, rnd), xf(BOX, { p: [x + bw / 2, yy + t / 2, zBack + 0.085], r: [0, (rnd() - 0.5) * 0.15, 0], s: [bw * (0.88 + rnd() * 0.12), t, 0.15] }));
        yy += t;
      }
      if (y + hMax - yy > 0.07) ornament(B, F, rnd, x + bw / 2, yy, zBack + 0.085, y + hMax - yy, 'small');
      x += bw + 0.03;
      lastDecor = true;
    } else {
      x += ornament(B, F, rnd, x + 0.07, y, zBack + Math.min(depth, 0.2) / 2 + 0.02, hMax) + 0.04;
      lastDecor = true;
    }
  }
}

// ------------------------------------------------------------- the TV
/** 16:9 TV of the given diagonal (inches) on a pedestal stand, standing at y = 0. */
export function tv(B, F, inches, x, z) {
  const diag = inches * 0.0254, tw = diag * 0.8716, th = diag * 0.4903, bz = 0.016;
  B.add(F.tvBody, xf(BOX, { p: [x, 0.006, z], s: [0.34, 0.012, 0.21] }));
  B.add(F.tvBody, xf(BOX, { p: [x, 0.05, z - 0.03], s: [0.06, 0.08, 0.025] }));
  const y0 = 0.08;
  B.add(F.tvBody, xf(BOX, { p: [x, y0 + (th + bz) / 2, z - 0.03], s: [tw + bz, th + bz, 0.045] }));
  B.add(F.tvAppleScreen ?? F.screen, xf(new THREE.PlaneGeometry(1, 1), { p: [x, y0 + (th + bz) / 2, z - 0.03 + 0.0238], s: [tw, th, 1] }));
  return { width: tw + bz, height: th + bz };
}

// ------------------------------------------------------ coat stand + coats
// A classic black metal coat stand (six hooks round the top, three below) with a
// long wool coat and two jackets on every other top hook, so they hang a third of
// a turn apart and side by side. Each hangs by its
// collar loop: the shoulders fall away from the collar, the body hangs in soft
// folds to the hem with its sides curving back round the pole, and the sleeves
// fall forward over the front (or are tucked in at the side next to a wall).
const sstep = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const deg = (d) => (d * Math.PI) / 180;
/** Hook directions (radians; a hook points along (cos a, 0, -sin a)): overcoat, puffer, denim jacket. With the
 * stand's back (+z) to a wall, the overcoat faces the room and the puffer's wall-side sleeve is tucked in. */
export const COAT_HOOKS = [deg(125), deg(245), deg(5)];
const HOOK_REACH = 0.115, HOOK_DROP = 0.085; // hook tips: distance from the pole, and below the top of the stand

let DENIM;
/** Blue twill denim (browser only; plain colour in Node). */
function denimTexture() {
  if (DENIM !== undefined) return DENIM;
  DENIM = null;
  if (typeof document === 'undefined') return DENIM;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d', { willReadFrequently: true }), r = rng('denim');
  ctx.fillStyle = '#4c6d96';
  ctx.fillRect(0, 0, 256, 256);
  for (let k = -256; k < 512; k += 3) {
    ctx.strokeStyle = r() < 0.5 ? `rgba(178,200,228,${0.16 + r() * 0.2})` : `rgba(28,42,68,${0.14 + r() * 0.16})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 256, 256); ctx.stroke();
  }
  const img = ctx.getImageData(0, 0, 256, 256), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 24; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  ctx.putImageData(img, 0, 0);
  DENIM = new THREE.CanvasTexture(c);
  DENIM.wrapS = DENIM.wrapT = THREE.RepeatWrapping;
  DENIM.repeat.set(1 / 0.14, 1 / 0.14);
  DENIM.colorSpace = THREE.SRGBColorSpace;
  DENIM.anisotropy = 8;
  return DENIM;
}

let WOOL;
/** Fine woven wool (tinted by the material colour; browser only). */
function woolTexture() {
  if (WOOL !== undefined) return WOOL;
  WOOL = null;
  if (typeof document === 'undefined') return WOOL;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d', { willReadFrequently: true }), r = rng('wool');
  ctx.fillStyle = '#e6e2dc';
  ctx.fillRect(0, 0, 256, 256);
  for (let k = -256; k < 512; k += 2) { ctx.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,80,70'},${0.06 + r() * 0.08})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 128, 256); ctx.stroke(); }
  const img = ctx.getImageData(0, 0, 256, 256), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 30; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  ctx.putImageData(img, 0, 0);
  WOOL = new THREE.CanvasTexture(c);
  WOOL.wrapS = WOOL.wrapT = THREE.RepeatWrapping;
  WOOL.repeat.set(1 / 0.12, 1 / 0.12);
  WOOL.colorSpace = THREE.SRGBColorSpace;
  WOOL.anisotropy = 8;
  return WOOL;
}

/** Smooth surface from fn(u, v) -> [x, y, z] over a (nu x nv) grid, UVs from uvFn; non-indexed for batching. */
function surfaceGeo(nu, nv, fn, uvFn) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v), q = uvFn ? uvFn(u, v) : [u, v];
    pos.push(p[0], p[1], p[2]);
    uv.push(q[0], q[1]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}
/** Tube along points with a radius r(k), k = 0..1 along it (sleeves with creases). */
function taperTube(pts, rFn, seg = 22, radial = 12) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false), p = g.attributes.position, n = g.attributes.normal, c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const r = rFn(i / seg);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; p.setXYZ(k, c.x + n.getX(k) * r, c.y + n.getY(k) * r, c.z + n.getZ(k) * r); }
  }
  g.computeVertexNormals();
  return { geo: g.toNonIndexed(), curve };
}

/**
 * One coat or jacket hanging from the hook at angle a (top = height of its collar).
 * hw / hwHem: half-width at the shoulders / hem; depth: half its thickness; wrap:
 * how far its sides curve back round the pole. Returns frame(t, s, out) to put
 * trims on its front: t = 0..1 collar to hem, s = -1..1 across, out = metres proud.
 */
function garment(B, mats, o) {
  const { a, top, len, hw = 0.2, hwHem = 0.22, depth = 0.05, reach = HOOK_REACH, wrap = 0.055, drop = 0.16, fold = 0.008, quilt = 0, bands = 0, seed = 1,
    sleeveLen = 0.6, sleeveR = 0.048, hemBand = 0, collarBand = 0, vNeck = 0, sleeveQuilt = 0, sleeves = ['front', 'front'] } = o;
  const { mat, lining, cuff } = mats;
  const ts = Math.min(0.42, drop / len), ur = [Math.cos(a), -Math.sin(a)], ut = [Math.sin(a), Math.cos(a)];
  const body = (t) => sstep((t - ts * 0.5) / (ts * 0.9 + 0.08));
  const W = (t) => (t < ts ? 0.05 + (hw - 0.05) * Math.pow(Math.sin((Math.PI / 2) * (t / ts)), 1.15) : hw + (hwHem - hw) * Math.pow((t - ts) / (1 - ts), 1.2));
  const C = (t) => reach + 0.012 * body(t), Dd = (t) => 0.02 + (depth - 0.02) * body(t), Wr = (t) => wrap * body(t);
  const vMask = (t, s) => (vNeck && t < vNeck ? sstep((0.22 * (1 - t / vNeck) - Math.abs(s)) / 0.05) : 0);
  const radF = (t, s) => { // front surface: plump middle, folds, quilting, sides curving back
    const c = Math.max(0, Math.cos((s * Math.PI) / 2)), b = body(t);
    let r = C(t) + Dd(t) * Math.pow(c, 0.7) - Wr(t) * s * s;
    r += fold * b * (0.6 * Math.sin(s * 7 + seed) + 0.4 * Math.sin(s * 13 + seed * 1.7)) * (0.35 + 0.65 * t) * c;
    if (quilt) r += quilt * b * Math.pow(Math.abs(Math.sin((Math.PI * bands * (t - ts)) / (1 - ts))), 0.5) * c;
    if (hemBand && t > 1 - hemBand) r += 0.004 * c;
    if (collarBand && t < collarBand) r += 0.008 * c;
    return r - 0.014 * vMask(t, s);
  };
  const radB = (t, s) => { const c = Math.max(0, Math.cos((s * Math.PI) / 2)); return C(t) - Dd(t) * 0.7 * Math.pow(c, 0.7) - Wr(t) * s * s; };
  const at = (t, s, rad) => { const tg = W(t) * Math.sin((s * Math.PI) / 2); return [ur[0] * rad + ut[0] * tg, top - t * len, ur[1] * rad + ut[1] * tg]; };
  const Fp = (t, s) => at(t, s, radF(t, s)), Bp = (t, s) => at(t, s, radB(t, s));
  const lerp = (A, Bv, k) => A.map((x, i) => x + (Bv[i] - x) * k);
  const uvf = (u, v) => [u * 2 * hw, v * len];
  B.add(mat, surfaceGeo(44, 50, (u, v) => Fp(v, u * 2 - 1), uvf)); // front
  B.add(lining, surfaceGeo(16, 22, (u, v) => Bp(v, u * 2 - 1), uvf)); // back, towards the pole
  B.add(mat, surfaceGeo(34, 2, (u, v) => lerp(Fp(1, u * 2 - 1), Bp(1, u * 2 - 1), v), uvf)); // hem
  B.add(mat, surfaceGeo(12, 2, (u, v) => lerp(Fp(0, u * 2 - 1), Bp(0, u * 2 - 1), v), uvf)); // collar
  if (vNeck) { // open neck: the dark lining shows between the lapels
    B.add(lining, surfaceGeo(10, 10, (u, v) => { const t = 0.005 + v * vNeck * 0.98, sv = (u * 2 - 1) * 0.2 * (1 - t / vNeck); return at(t, sv, radF(t, sv) + 0.008); })); // clear of the coarser front mesh where it dips into the V
  }
  for (const sg of [-1, 1]) { // sleeves: tucked into the shoulders, falling forward over the front with a slight elbow bend
    const tl = sleeveLen / len, pick = (k, sOff, rOff) => { const t = Math.min(0.995, ts * 0.7 + k * tl), sv = sg * sOff; return at(t, sv, radF(t, sv) + rOff); };
    const style = sleeves[sg < 0 ? 0 : 1];
    const pts = style === 'tuck' // pressed in against the coat's side (e.g. next to a wall)
      ? [pick(0, 0.7, -0.03), pick(0.28, 0.8, -0.012), pick(0.62, 0.82, -0.008), pick(1, 0.8, -0.012)]
      : [pick(0, 0.6, -0.03), pick(0.28, 0.68, sleeveR * 0.72), pick(0.62, 0.71, sleeveR * 0.86), pick(1, 0.69, sleeveR * 0.7)];
    // the sleeve head starts slim inside the shoulder and swells as it comes out, so no tube end shows on the shoulder
    const rr = (k) => sleeveR * (0.4 + 0.6 * sstep(k / 0.15)) * (1 - 0.16 * k) * (1 + 0.05 * Math.sin(k * 23 + seed + sg) + (sleeveQuilt ? sleeveQuilt * Math.abs(Math.sin(k * Math.PI * 5)) : 0));
    const { geo, curve } = taperTube(pts, rr);
    B.add(mat, geo);
    const end = curve.getPointAt(1), dir = curve.getTangentAt(1);
    if (cuff) B.add(cuff, taperTube([curve.getPointAt(0.92).toArray(), end.toArray()], () => sleeveR * 0.86, 3).geo);
    const m = new THREE.Matrix4().compose(end, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir), new THREE.Vector3(1, 1, 1));
    B.add(lining, new THREE.CircleGeometry(sleeveR * 0.78, 14).toNonIndexed().applyMatrix4(m)); // cuff opening
  }
  return (t, s, out = 0) => { // a point on the front with its outward normal: facing (ry) and tilt (rx)
    const e = 0.012, p = Fp(t, s), tc = Math.max(0, Math.min(1 - e, t)); // differences stay inside the garment
    const ds = Fp(t, Math.min(1, s + e)).map((x, i) => x - Fp(t, Math.max(-1, s - e))[i]), dt = Fp(tc + e, s).map((x, i) => x - Fp(tc, s)[i]);
    let n = [dt[1] * ds[2] - dt[2] * ds[1], dt[2] * ds[0] - dt[0] * ds[2], dt[0] * ds[1] - dt[1] * ds[0]];
    if (n[0] * ur[0] + n[2] * ur[1] < 0) n = n.map((x) => -x);
    const L = Math.hypot(...n);
    n = n.map((x) => x / L);
    return { p: p.map((x, i) => x + n[i] * out), ry: Math.atan2(n[0], n[2]), rx: -Math.asin(Math.max(-1, Math.min(1, n[1]))) };
  };
}
/** A trim (box) on a garment surface: w x h x d, turned `rz` in the surface plane. */
const trim = (B, mat, f, w, h, d, rz = 0) => B.add(mat, xf(BOX, { p: f.p, r: [f.rx, f.ry, rz], s: [w, h, d] }));
const button = (B, mat, f, r = 0.011) => B.add(mat, xf(cylG(r, r, 0.006, 14), { p: f.p, r: [Math.PI / 2 + f.rx, f.ry, 0] }));
/** A strip following the surface along s = sFn(t) from t0 to t1 (zips, front edges, lapels); side shifts it across. */
const seam = (B, mat, frame, sFn, t0, t1, w, out = 0.002, thick = 0.004, side = 0) => {
  const S = typeof sFn === 'function' ? sFn : () => sFn, n = 16, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let k = 0; k < n; k++) {
    const ta = t0 + ((t1 - t0) * k) / n, tb = t0 + ((t1 - t0) * (k + 1)) / n, fa = frame(ta, S(ta), out), fb = frame(tb, S(tb), out);
    const nz = [Math.cos(fa.rx) * Math.sin(fa.ry), -Math.sin(fa.rx), Math.cos(fa.rx) * Math.cos(fa.ry)];
    Y.set(fa.p[0] - fb.p[0], fa.p[1] - fb.p[1], fa.p[2] - fb.p[2]);
    const L = Y.length();
    Z.set(...nz); Y.normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
    m.makeBasis(X, Y, Z).setPosition((fa.p[0] + fb.p[0]) / 2 + X.x * side, (fa.p[1] + fb.p[1]) / 2 + X.y * side, (fa.p[2] + fb.p[2]) / 2 + X.z * side);
    B.add(mat, BOX.clone().toNonIndexed().scale(w, L + 0.003, thick).applyMatrix4(m));
  }
};

/** A long wool coat and two jackets on the top hooks of a coat stand of height h. */
export function clothes(B, F, h) {
  const tip = h - HOOK_DROP, [aCoat, aPuffer, aDenim] = COAT_HOOKS, lining = F.coatLining;
  // long camel wool overcoat, facing the room: open neck with lapels, horn buttons, pocket flaps
  const coat = garment(B, { mat: F.coatCamel, lining }, { a: aCoat, top: tip + 0.035, len: 1.02, hw: 0.215, hwHem: 0.235, depth: 0.055, drop: 0.17, fold: 0.009, seed: 1.3, sleeveLen: 0.62, sleeveR: 0.05, vNeck: 0.3 });
  for (const s of [-1, 1]) seam(B, F.coatCamel, coat, (t) => s * (0.22 * (1 - t / 0.3) + 0.05), 0.02, 0.29, 0.045, 0.006, 0.008); // lapels along the V
  seam(B, F.coatEdge, coat, -0.03, 0.3, 1, 0.003, 0.002, 0.003); // front edge of the overlapping panel
  for (const t of [0.4, 0.53]) button(B, F.buttonHorn, coat(t, 0.06, 0.004), 0.012);
  for (const s of [-1, 1]) { trim(B, F.coatCamel, coat(0.68, s * 0.4, 0.006), 0.13, 0.05, 0.008, s * 0.05); trim(B, lining, coat(0.7, s * 0.4, 0.003), 0.115, 0.004, 0.006, s * 0.05); }
  // navy quilted puffer: stitched baffles, padded collar, zip, ribbed cuffs (wall-side sleeve tucked in)
  const puf = garment(B, { mat: F.pufferNavy, lining, cuff: F.pufferRib }, { a: aPuffer, top: tip + 0.04, len: 0.7, hw: 0.16, hwHem: 0.165, depth: 0.058, drop: 0.15, fold: 0.003, quilt: 0.018, bands: 6, seed: 2.1, sleeveLen: 0.6, sleeveR: 0.052, sleeveQuilt: 0.1, hemBand: 0.06, collarBand: 0.07, sleeves: ['tuck', 'front'] });
  seam(B, F.zip, puf, 0, 0.02, 0.99, 0.008, 0.006, 0.005);
  trim(B, F.zip, puf(0.08, 0.03, 0.009), 0.012, 0.032, 0.006);
  // light-wash denim jacket: shirt collar, copper buttons, chest pocket flaps, waistband
  const den = garment(B, { mat: F.denim, lining }, { a: aDenim, top: tip + 0.035, len: 0.6, hw: 0.17, hwHem: 0.175, depth: 0.045, drop: 0.15, fold: 0.006, seed: 4.2, sleeveLen: 0.58, sleeveR: 0.046, hemBand: 0.09 });
  for (const s of [-1, 1]) trim(B, F.denim, den(0.05, s * 0.14, 0.007), 0.075, 0.055, 0.006, s * 0.6);
  for (const t of [0.16, 0.33, 0.5, 0.67, 0.84, 0.95]) button(B, F.buttonCopper, den(t, 0.04, 0.004), 0.009);
  for (const s of [-1, 1]) { trim(B, F.denim, den(0.3, s * 0.45, 0.007), 0.1, 0.038, 0.007); button(B, F.buttonCopper, den(0.31, s * 0.45, 0.011), 0.007); }
}

/** Classic black metal coat stand: weighted domed base, slim pole with a ball finial, six curved top hooks and three lower ones with ball tips. */
export function coatStandModel(g, F, w, d, h, o = {}) {
  const B = new Batch(), r = Math.min(w, d) / 2;
  B.add(F.black, xf(cylG(r * 0.55, r * 0.92, 0.035, 40), { p: [0, 0.0175, 0] }));
  B.add(F.black, xf(new THREE.SphereGeometry(r * 0.55, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, 0.035, 0], s: [1, 0.2, 1] }));
  B.add(F.black, xf(cylG(0.028, 0.04, 0.06, 20), { p: [0, 0.075, 0] }));
  B.add(F.black, xf(cylG(0.0125, 0.0125, h - 0.12, 16), { p: [0, 0.06 + (h - 0.12) / 2, 0] }));
  B.add(F.black, xf(new THREE.SphereGeometry(0.026, 18, 12), { p: [0, h - 0.035, 0] }));
  const hook = (a, y, reach, rise) => {
    const dx = Math.cos(a), dz = -Math.sin(a), V = (k, yy) => new THREE.Vector3(dx * k, yy, dz * k);
    B.add(F.black, new THREE.TubeGeometry(new THREE.CubicBezierCurve3(V(0.01, y), V(reach * 0.55, y - 0.012), V(reach, y + rise * 0.3), V(reach * 1.02, y + rise)), 16, 0.0065, 8, false).toNonIndexed());
    B.add(F.black, xf(new THREE.SphereGeometry(0.012, 12, 8), { p: [dx * reach * 1.02, y + rise, dz * reach * 1.02] }));
  };
  for (let i = 0; i < 6; i++) hook(COAT_HOOKS[0] + (i * Math.PI) / 3, h - HOOK_DROP - 0.05, HOOK_REACH, 0.05);
  for (let i = 0; i < 3; i++) hook(COAT_HOOKS[0] + ((2 * i + 1) * Math.PI) / 3, h - 0.45, 0.1, 0.045);
  B.into(g, true);
  if (o.clothes) { const C = new Batch(); clothes(C, F, h); C.into(g, true); }
}

// ------------------------------------------------------- foldable gym bench
/**
 * Foldable adjustable weight bench, 114.3 x 42.5 x 44 cm open (33 cm seat + 74 cm backrest, 28 cm wide) and
 * 78 x 42.5 x 23.5 cm folded. Long axis along z with the backrest end at +z; folded (o.open === false) it stands
 * upright at that end, so put that end against a wall.
 */
export function gymBenchModel(g, F, w, d, h, o = {}) {
  const B = new Batch(), Z = 1.143 / 2, open = o.open !== false;
  const put = (mat, geo, p, m) => { geo.translate(...p); B.add(mat, m ? geo.applyMatrix4(m) : geo); };
  const box = (mat, sx, sy, sz, p, m) => put(mat, new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(), p, m);
  const rod = (mat, r, len, p, m) => put(mat, new THREE.CylinderGeometry(r, r, len, 20).toNonIndexed().rotateZ(Math.PI / 2), p, m); // along x
  const strut = (a, b, t = 0.04) => { // square steel tube from a = [y, z] to b, on the centre line
    const dy = b[0] - a[0], dz = b[1] - a[1];
    put(F.benchSteel, new THREE.BoxGeometry(t, Math.hypot(dy, dz), t).toNonIndexed().rotateX(Math.atan2(dz, dy)), [0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  };
  const at = (x, y, z, rx = 0) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z);
  const pad = (len, m, stripes) => { // centred on m: length along z, top (y = +0.032) up
    box(F.benchRed, 0.28, 0.05, len, [0, -0.007, 0], m);
    box(F.benchPU, 0.284, 0.016, len + 0.004, [0, 0.024, 0], m);
    box(F.benchPU, 0.25, 0.012, len - 0.03, [0, -0.037, 0], m); // base board
    if (stripes) for (const x of [-0.055, 0.055]) box(F.benchStripe, 0.012, 0.002, len - 0.05, [x, 0.0325, 0], m);
  };
  const foot = (y, z) => { rod(F.benchSteel, 0.03, 0.36, [0, y, z]); for (const s of [-1, 1]) rod(F.benchFoam, 0.036, 0.035, [s * 0.195, y, z]); };
  const rollers = (y, z) => { rod(F.benchSteel, 0.011, 0.4, [0, y, z]); for (const s of [-1, 1]) rod(F.benchFoam, 0.05, 0.15, [s * 0.11, y, z]); };
  if (open) {
    pad(0.33, at(0, 0.408, -0.3435));
    pad(0.74, at(0, 0.408, 0.2015), true);
    box(F.benchSteel, 0.05, 0.04, 0.96, [0, 0.35, 0.0]); // main rail under the pads
    for (const x of [-0.035, 0.035]) box(F.benchSteel, 0.008, 0.07, 0.09, [x, 0.34, -0.17]); // hinge plates
    foot(0.036, -Z + 0.036);
    foot(0.036, 0.44);
    strut([0.34, -0.26], [0.06, -Z + 0.05]); // front leg
    rollers(0.19, -0.41);
    const a = [0.33, -0.12], b = [0.06, 0.41]; // adjustment ladder with its notches
    strut(a, b);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]];
    for (let k = 0; k < 6; k++) { const t = 0.12 + k * 0.11; box(F.benchSteel, 0.03, 0.022, 0.018, [0, a[0] + (b[0] - a[0]) * t + n[0] * 0.026, a[1] + (b[1] - a[1]) * t + n[1] * 0.026]); }
    strut([0.35, 0.5], [0.06, 0.45]); // rear leg
  } else {
    const f = Z - 0.235; // folded: front face of the upright backrest
    pad(0.74, at(0, 0.41, f + 0.033, -Math.PI / 2), true); // backrest upright, facing the room
    pad(0.33, at(0, 0.57, Z - 0.035, Math.PI / 2)); // seat folded up behind it
    box(F.benchSteel, 0.05, 0.7, 0.04, [0, 0.41, Z - 0.12]); // rail
    foot(0.036, f + 0.04);
    foot(0.036, Z - 0.05);
    rollers(0.2, Z - 0.12);
  }
  B.into(g, true);
}

// ------------------------------------------------------- lamp, pothos
export function tableLamp(B, F, x, y, z) {
  const prof = [[0, 0], [0.05, 0], [0.07, 0.05], [0.075, 0.12], [0.05, 0.2], [0.02, 0.24], [0.012, 0.29]].map(([a, b]) => new THREE.Vector2(a, b));
  B.add(F.ceramicSage, xf(new THREE.LatheGeometry(prof, 24), { p: [x, y, z] }));
  B.add(F.shade, xf(cylG(0.1, 0.14, 0.18, 28, true), { p: [x, y + 0.34, z] }));
}

/** Trailing pothos in a pot at (x, y, z), vines falling over the edge at zEdge. */
export function pothos(B, F, rnd, x, y, z, zEdge, drop) {
  const top = pot(B, F.ceramicWhite, 0.075, 0.11, x, z, y, F);
  const lg = leafGeo(0.055, 0.05, 'heart', 0.15);
  for (let i = 0; i < 12; i++) addLeaf(B, i % 3 ? F.leaf : F.leafLight, lg, [x + (rnd() - 0.5) * 0.06, top, z + (rnd() - 0.5) * 0.06], rnd() * Math.PI * 2, 0.5 + rnd() * 0.7);
  for (let v = 0; v < 5; v++) {
    const side = (rnd() - 0.5) * 0.5;
    const path = [[x, top + 0.02, z], [x + side * 0.5, y + 0.015, zEdge - 0.02], [x + side * 0.6, y - drop * (0.4 + rnd() * 0.6), zEdge + 0.03]];
    for (let s = 0; s < 2; s++) {
      const [a, b] = [path[s], path[s + 1]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const n = Math.max(2, Math.floor(L / 0.05));
      for (let k = 1; k <= n; k++) {
        const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        addLeaf(B, (k + v) % 3 ? F.leaf : F.leafLight, lg, p, rnd() * 0.8 - 0.4, 1.2 + rnd() * 0.5, (rnd() - 0.5) * 0.8);
      }
    }
  }
}

// ----------------------------------------------------------- floor plants
/** Pot diameter = min(w, d); overall height h; foliage spread o.spread. */
export function plant(group, F, w, d, h, o = {}) {
  const B = new Batch(), rnd = rng(o.species + ':' + (o.seed ?? ''));
  const potR = Math.min(w, d) / 2, spread = o.spread ?? potR * 3, reach = spread / 2;
  if (o.species === 'fiddle') {
    const soil = pot(B, F.ceramicWhite, potR, Math.min(0.34, h * 0.22), 0, 0, 0, F);
    const top = h - 0.06;
    B.add(F.trunk, xf(cylG(0.012, 0.018, top - soil, 8), { p: [0.01, soil + (top - soil) / 2, 0], r: [0.03, 0, 0.02] }));
    for (const [yy, yaw] of [[0.55, 0.6], [0.7, 3.4]]) B.add(F.trunk, xf(cylG(0.006, 0.009, 0.3, 6), { p: [Math.sin(yaw) * 0.07, soil + (top - soil) * yy + 0.12, Math.cos(yaw) * 0.07], r: [0.5, yaw, 0] }));
    const lg = [leafGeo(0.26, 0.17, 'fiddle', 0.15), leafGeo(0.21, 0.14, 'fiddle', 0.15)];
    for (let i = 0; i < 34; i++) {
      const t = 0.32 + 0.68 * (i / 33) ** 0.8, yaw = i * 2.4 + rnd() * 0.6, rho = (1 - t) * reach * 0.35 + rnd() * 0.04;
      const pitch = 0.55 + (1 - t) * 0.6 + rnd() * 0.3;
      const g = lg[i % 2], len = i % 2 ? 0.21 : 0.26;
      const s = Math.min(1, (reach - rho) / (len * Math.sin(pitch) + 1e-6));
      const y = soil + (top - soil) * t - len * Math.cos(pitch) * 0.5;
      B.add(i % 3 ? F.leaf : F.leafDark, xf(g, { p: [Math.sin(yaw) * rho, Math.min(y, h - len * Math.cos(pitch)), Math.cos(yaw) * rho], r: [pitch, yaw, (rnd() - 0.5) * 0.6], s: [s, s, s] }));
    }
  } else if (o.species === 'monstera') {
    const soil = pot(B, F.rattan, potR, Math.min(0.3, h * 0.32), 0, 0, 0, F);
    for (const yy of [0.08, 0.16, 0.24]) if (yy < soil) B.add(F.rattanDark, xf(new THREE.TorusGeometry(potR * (1 - yy * 0.6), 0.006, 6, 28), { p: [0, yy, 0], r: [Math.PI / 2, 0, 0] }));
    const n = 11;
    for (let i = 0; i < n; i++) {
      const yaw = (i / n) * Math.PI * 2 + rnd() * 0.4, alpha = 0.22 + rnd() * 0.45;
      let lp = (h - soil) * (0.45 + rnd() * 0.35), len = 0.24 + rnd() * 0.1;
      const phi = Math.min(1.45, alpha + 0.65);
      const k = Math.min(1, reach / (lp * Math.sin(alpha) + len * Math.sin(phi)), (h - soil) / (lp * Math.cos(alpha) + len * Math.cos(phi)));
      lp *= k; len *= k;
      const dir = [Math.sin(alpha) * Math.sin(yaw), Math.cos(alpha), Math.sin(alpha) * Math.cos(yaw)];
      B.add(F.stem, xf(cylG(0.005, 0.007, lp, 6), { p: [dir[0] * lp / 2, soil + dir[1] * lp / 2, dir[2] * lp / 2], r: [alpha, yaw, 0] }));
      addLeaf(B, i % 2 ? F.leaf : F.leafDark, leafGeo(len, len * 0.95, 'heart', 0.1), [dir[0] * lp, soil + dir[1] * lp, dir[2] * lp], yaw, phi, (rnd() - 0.5) * 0.4);
    }
  } else { // snake plant
    const soil = pot(B, o.pot === 'terracotta' ? F.terracotta : F.concrete, potR, Math.min(0.26, h * 0.3), 0, 0, 0, F);
    for (let i = 0; i < 11; i++) {
      const len = (h - soil) * (0.55 + 0.45 * rnd()), wid = 0.045 + rnd() * 0.03, yaw = rnd() * Math.PI * 2, rho = rnd() * potR * 0.55;
      addLeaf(B, i % 2 ? F.snakeA : F.snakeB, leafGeo(len, wid, 'sword', 0.05), [Math.sin(yaw) * rho, soil - 0.01, Math.cos(yaw) * rho], yaw, 0.04 + rnd() * 0.2, (rnd() - 0.5) * 1.2);
    }
  }
  B.into(group, true);
}
