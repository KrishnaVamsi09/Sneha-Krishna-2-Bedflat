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
    coatCamel: std({ color: 0xa47a4f, roughness: 0.95, name: 'CoatCamel' }),
    coatNavy: std({ color: 0x27324a, roughness: 0.9, name: 'JacketNavy' }),
    hoodie: std({ color: 0x8b8e92, roughness: 1, name: 'Hoodie' }),
    scarf: std({ color: 0xc8962c, roughness: 1, name: 'Scarf' }),
    felt: std({ color: 0x3a312c, roughness: 0.95, name: 'HatFelt' }),
    canvasBag: std({ color: 0xcfbb98, roughness: 1, name: 'ToteBag' }),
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
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const tmp = new THREE.Object3D();
/** Copy of geo transformed by position / rotation (YXZ) / scale, non-indexed for merging. */
function xf(geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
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
const BOX = new THREE.BoxGeometry(1, 1, 1);
const cylG = (rt, rb, h, seg = 20, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);

/** Leaf in the XY plane, base at the origin, tip at +y, gently cupped. */
function leafGeo(len, wid, shape = 'oval', bend = 0.12) {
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
function addLeaf(B, mat, geo, p, yaw, pitch, roll = 0) { B.add(mat, xf(geo, { p, r: [pitch, yaw, roll] })); }

function pot(B, mat, r, h, x = 0, z = 0, y0 = 0, F) {
  B.add(mat, xf(cylG(r, r * 0.8, h, 28), { p: [x, y0 + h / 2, z] }));
  B.add(mat, xf(new THREE.TorusGeometry(r * 0.98, 0.008, 6, 28), { p: [x, y0 + h, z], r: [Math.PI / 2, 0, 0] }));
  B.add(F.soil, xf(cylG(r * 0.93, r * 0.93, 0.01, 24), { p: [x, y0 + h - 0.02, z] }));
  return y0 + h - 0.015;
}

// ------------------------------------------------------------ ornaments
/** Small decorative piece standing at (cx, y, cz); returns its width. */
export function ornament(B, F, rnd, cx, y, cz, hMax, kind = 'any') {
  const choices = kind === 'small' ? ['orb', 'candle'] : ['vase', 'plant', 'frame', 'bowl', 'candle', 'vase', 'frame', 'plant'];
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
  if (t === 'candle' || hMax <= 0.12) {
    const h = Math.min(hMax - 0.02, 0.06 + rnd() * 0.05);
    B.add(F.candle, xf(cylG(0.03, 0.03, h, 20), { p: [cx, y + h / 2, cz] }));
    B.add(F.frameBlack, xf(cylG(0.002, 0.002, 0.012, 4), { p: [cx, y + h + 0.006, cz] }));
    return 0.08;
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

// ---------------------------------------------------------- clothes
function garmentGeo(len, shoulder, hem, thick) {
  const s = new THREE.Shape();
  s.moveTo(-0.045, 0);
  s.lineTo(0.045, 0);
  s.quadraticCurveTo(shoulder * 0.85, -0.02, shoulder, -0.13);
  s.lineTo(hem, -len);
  s.lineTo(-hem, -len);
  s.lineTo(-shoulder, -0.13);
  s.quadraticCurveTo(-shoulder * 0.85, -0.02, -0.045, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 2, curveSegments: 5 });
  g.translate(0, 0, -thick / 2);
  return g;
}
/** Coats, a hoodie, scarf, hat and tote bag hanging on a coat stand of height h. */
export function clothes(B, F, h) {
  const hang = (geo, mat, a, y, R, tilt = 0.08) =>
    B.add(mat, xf(geo, { p: [Math.cos(a) * R, y, -Math.sin(a) * R], r: [-tilt, a + Math.PI / 2, 0] })); // hem swings outwards
  hang(garmentGeo(1.0, 0.21, 0.27, 0.09), F.coatCamel, 0, h - 0.03, 0.15);
  hang(garmentGeo(0.68, 0.2, 0.22, 0.08), F.coatNavy, Math.PI, h - 0.03, 0.14);
  hang(garmentGeo(0.6, 0.19, 0.2, 0.08), F.hoodie, 0.5 + (4 * Math.PI) / 3, h - 0.31, 0.14, 0.05);
  hang(garmentGeo(0.55, 0.06, 0.07, 0.02), F.scarf, Math.PI / 2, h - 0.03, 0.1, 0.02);
  // hat on top of the pole
  B.add(F.felt, xf(cylG(0.17, 0.17, 0.012, 32), { p: [0, h + 0.012, 0] }));
  B.add(F.felt, xf(cylG(0.085, 0.095, 0.1, 28), { p: [0, h + 0.065, 0] }));
  // tote bag
  const a = 0.5, R = 0.12, by = h - 0.62;
  B.add(F.canvasBag, xf(BOX, { p: [Math.cos(a) * R, by - 0.15, -Math.sin(a) * R], r: [0.06, a + Math.PI / 2, 0], s: [0.3, 0.32, 0.06] }));
  B.add(F.canvasBag, xf(new THREE.TorusGeometry(0.11, 0.008, 6, 20, Math.PI), { p: [Math.cos(a) * (R - 0.04), by + 0.0, -Math.sin(a) * (R - 0.04)], r: [0, a + Math.PI / 2, 0] }));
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
