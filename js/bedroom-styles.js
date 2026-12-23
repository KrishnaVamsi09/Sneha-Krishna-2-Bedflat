/**
 * bedroom-styles.js — cosy, warm Scandi Hygge decor scheme for Bedroom 1, built
 * around your own furniture (ottoman bed, STORKLINTA chests, RÅDMANSÖ
 * wardrobe, MICKE desk).
 *
 * DOM-free: runs in the browser and in Node (tools/export-glb.mjs).
 */
import * as THREE from 'three';
import { Batch, BOX, cylG, fillShelf, rng, xf } from './decor.js';
import {
  basket, bookStack, cushionGeo, curtainGeo, drapeGeo, folded, framedArt,
  glowAnchor, kitMats, mirror, olivePlant, pendant, rug, sheepskin,
  succulent, tableLamp, vase, roomWalls, cornerFrame, wallBehind,
} from './style-kit.js';

export const ROOM = 'bed1';
export const DEFAULT_STYLE = 'hygge';
const PLAIN_WALL = 0xf3f0ea; // the flat's normal wall colour (js/flat.js)

export const STYLES = [
  {
    id: 'hygge', name: 'Scandi Hygge', tag: 'Soft, light & natural',
    blurb: 'Oat-white walls with a warm sand wall behind the bed. Oatmeal linen bedding and a chunky knit throw, a paper-lantern pendant, a Berber wool rug with a sheepskin, oak-framed prints, linen curtains and an olive tree.',
    swatches: ['#eee6d8', '#d6c3a8', '#d8cbb4', '#f2ebdf', '#c9a476', '#97a48b'],
    paint: { wall: 0xeee6d8, feature: 0xd2bea2 },
  },
];
export const styleById = (id) => STYLES.find((s) => s.id === id) ?? null;

// ------------------------------------------------------------------ wall paint
let PAINT = null;
/** The two paint materials of Bedroom 1 (registered as wall finishes 'bed1Paint' / 'bed1PaintFeature'). */
export function paintMaterials() {
  if (!PAINT) {
    const mk = (name) => new THREE.MeshStandardMaterial({ color: PLAIN_WALL, roughness: 0.95, metalness: 0, name });
    PAINT = { wall: mk('Bed1Paint'), feature: mk('Bed1PaintFeature') };
  }
  return PAINT;
}
/** Finish keys for plan.rooms[bed1].finish: the bed wall (TL) gets the feature colour. */
export const PAINT_FINISH = { default: 'bed1Paint', TL: 'bed1PaintFeature' };
export function applyPaint(styleId, on = true) {
  const P = paintMaterials(), s = on ? styleById(styleId) : null;
  P.wall.color.setHex(s ? s.paint.wall : PLAIN_WALL);
  P.feature.color.setHex(s ? s.paint.feature : PLAIN_WALL);
}

// ------------------------------------------------------------ room geometry
const local = (pose, lx, lz) => { const c = Math.cos(pose.rot), s = Math.sin(pose.rot); return [pose.pos[0] + lx * c + lz * s, pose.pos[1] - lx * s + lz * c]; };

// ------------------------------------------------------- movable floor pieces
const ITEM_BUILDERS = {
  'rug-berber': (g, F, K, d) => g.add(rug(K, d.w, d.d, K.rugBerber, { thick: 0.016, fringe: 0.05, seed: d.id })),
  'rug-sheepskin': (g, F, K, d) => g.add(sheepskin(K, d.w, d.d, d.id)),
  'plant-olive': (g, F, K, d) => olivePlant(g, K, F, Math.min(d.w, d.d), d.h, d.id),
};
export const isStyleItem = (def) => !!def.opts?.styleOf;

export function styleItems(plan, bedPose) {
  const room = plan.rooms.find((r) => r.id === ROOM);
  if (!room || !bedPose) return [];
  const out = [];
  const item = (style, key, name, type, w, d, h, pos, rot, extra = {}) =>
    out.push({ id: `${ROOM}-${style}-${key}`, name, type, w, d, h, pos: pos.map((v) => +v.toFixed(4)), rot: +rot.toFixed(4), opts: { styleOf: ROOM, style, ...extra } });
  const rugAt = local(bedPose, 0, 0.575);
  item('hygge', 'rug', 'Berber wool rug', 'rug-berber', 2.9, 2.0, 0.016, rugAt, bedPose.rot);
  item('hygge', 'sheepskin', 'Sheepskin', 'rug-sheepskin', 0.62, 0.95, 0.03, local(bedPose, -1.15, 0.08), bedPose.rot + 0.12);
  const win = cornerFrame(room, 'TL', 'EXT');
  if (win) item('hygge', 'olive', 'Olive tree', 'plant-olive', 0.26, 0.26, 1.6, win.at(0.155, 0.16), win.rot);
  return out;
}

// ------------------------------------------------------- dressing your pieces
const DRESSED = new Set(['ottoman-bed', 'chest-storklinta', 'chest-storklinta-6', 'wardrobe-radmanso', 'desk-micke-tall']);
export const isDressed = (def) => DRESSED.has(def.type);

export function buildStyled(def, F, styleId, buildFurniture) {
  const K = kitMats();
  const own = ITEM_BUILDERS[def.type];
  if (own) {
    const g = new THREE.Group();
    g.name = def.name;
    own(g, F, K, def);
    return g;
  }
  const style = styleById(styleId);
  if (!style || !DRESSED.has(def.type)) return buildFurniture(def, F);
  if (def.type === 'chest-storklinta') {
    const g = buildFurniture({ ...def, opts: { ...def.opts, lamp: false } }, F);
    dressBedside(g, F, K, def, !!def.opts?.lamp);
    return g;
  }
  const g = buildFurniture(def, F);
  ({ 'ottoman-bed': dressBed, 'chest-storklinta-6': dressDresser, 'wardrobe-radmanso': dressWardrobe, 'desk-micke-tall': dressDesk })[def.type](g, F, K, def);
  return g;
}

function mesh(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.rotation.set(r[0], r[1], r[2], 'YXZ');
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Bedding on the ottoman bed's lifting frame (so it rises with the mattress). */
function dressBed(g, F, K, def) {
  const lift = g.getObjectByName('OttomanLiftFrame');
  const mat = lift?.children.find((m) => m.isMesh && m.material === F.mattress);
  if (!mat) return;
  for (const m of lift.children.filter((c) => c.isMesh && [F.duvet, F.bedThrow, F.pillow].includes(c.material))) {
    lift.remove(m);
    m.geometry.dispose();
  }
  const P = mat.geometry.parameters, hx = P.width / 2, top = mat.position.y + P.height / 2;
  const zh = mat.position.z - P.depth / 2, zf = mat.position.z + P.depth / 2;
  const hem = top - (Math.min(0.38, def.h * 0.55) - lift.position.y) - 0.015, PUFF = 0.035, DUVET = [0.03, PUFF];
  const drape = (mat2, L, o) => {
    const maxDown = hem + L, side = (Math.PI / 2) * L + (maxDown - L);
    return mesh(lift, drapeGeo({ hx, zEdge: zf, top, lift: L, puff: PUFF, maxDown, ...o(side) }), mat2);
  };
  const cush = (mat2, w, h, t, p, lean, yaw = 0, o = {}) => mesh(lift, cushionGeo(w, h, t, o), mat2, p, [-lean, yaw, 0]);

  drape(K.duvetOat, DUVET[0], (side) => ({ x0: -hx - side, x1: hx + side, z0: zh + 0.58, z1: zf + side, roll: { z0: [0, 0] }, seed: 'hyggeduvet' }));
  drape(K.sheetWhite, 0.042, (side) => ({ x0: -hx - side, x1: hx + side, z0: zh + 0.58, z1: zh + 0.86, roll: { z0: [0, 0], z1: DUVET }, seed: 'hyggefold' }));
  for (const s of [-1, 1]) cush(K.shamOat, 0.64, 0.62, 0.18, [s * 0.335, top + 0.33, zh + 0.15], 0.16, s * 0.03);
  for (const s of [-1, 1]) cush(K.pillowWhite, 0.72, 0.47, 0.16, [s * 0.36, top + 0.21, zh + 0.42], 0.95, -s * 0.04, { ears: 0.6 });
  cush(K.knitCream, 0.45, 0.45, 0.16, [-0.2, top + 0.29, zh + 0.62], 0.48, 0.12);
  cush(K.cushionRust, 0.42, 0.42, 0.15, [0.22, top + 0.28, zh + 0.64], 0.5, -0.14);
  cush(K.stripe, 0.56, 0.3, 0.13, [0.0, top + 0.22, zh + 0.76], 0.55, 0);
  drape(K.knitCream, 0.058, (side) => ({ x0: -hx - side, x1: hx + side, z0: zf - 0.68, z1: zf - 0.16, roll: { z0: DUVET, z1: DUVET }, seed: 'knit' }));
}

/** Bedside chest: ribbed ceramic lamp (if lamps are enabled) and books on top. */
function dressBedside(g, F, K, def, lampOn) {
  const { w, d, h } = def, B = new Batch(), rnd = rng(def.id + 'hygge');
  const inner = /right/i.test(def.id) ? -1 : 1;
  if (lampOn) {
    const lx = -inner * w * 0.1, lz = -d * 0.14;
    const bulb = tableLamp(B, K, 'ceramic', lx, h, lz);
    glowAnchor(g, lx, h + bulb, lz, 1, 0xffb469, 3.2);
  }
  const fx = inner * w * 0.24, fz = d * 0.26;
  bookStack(B, F, rnd, fx, h, fz, 2, { w: 0.15, d: 0.2, yaw: 0.2 });
  B.into(g, true);
}

/** The 6-drawer chest as a dresser: oak capsule mirror, pampas vase, oak tray & books. */
function dressDresser(g, F, K, def) {
  const { w, d, h } = def, B = new Batch(), rnd = rng(def.id + 'hygge'), back = -d / 2;
  const m = mirror(K, 'capsule', 0.52, 0.98, 0.04, K.oak);
  m.position.set(-w * 0.2, h + 0.5, back + 0.06);
  m.rotation.x = -0.07;
  g.add(m);
  vase(B, K, w * 0.22, h, back + 0.14, { kind: 'pampas', h: 0.3, r: 0.07, seed: 'hy-vase' });
  B.add(K.oak, xf(BOX, { p: [w * 0.02, h + 0.008, 0.03], s: [0.3, 0.016, 0.18] }));
  succulent(B, K, F, w * 0.02 - 0.065, h + 0.016, 0.03, { potMat: K.ceramicCream, seed: 'hy-tray-s', r: 0.034 });
  for (const [x, s] of [[0.035, 0.042], [0.095, 0.034]]) {
    B.add(K.amberGlass, xf(cylG(s * 0.48, s * 0.52, s * 1.9, 14), { p: [w * 0.02 + x, h + 0.016 + s * 0.95, 0.025] }));
    B.add(K.oak, xf(cylG(0.011, 0.011, 0.018, 10), { p: [w * 0.02 + x, h + 0.016 + s * 1.9 + 0.009, 0.025] }));
  }
  bookStack(B, F, rnd, w * 0.4, h, 0.0, 3, { w: 0.18, d: 0.25, yaw: 0.1 });
  B.into(g, true);
}

/** RÅDMANSÖ wardrobe: folded knits, books, baskets & succulent. */
function dressWardrobe(g, F, K, def) {
  const { w, d, h } = def, B = new Batch(), rnd = rng(def.id + 'hygge');
  const legH = Math.min(0.13, h * 0.15), bodyH = Math.max(0.4, h - legH), t = 0.02;
  const bayW = (w - 3 * t) / 2, rx = w / 2 - t - bayW / 2;
  const innerH = bodyH - 2 * t, drawersH = Math.min(innerH * 0.5, 0.86), openH = Math.max(0.2, innerH - drawersH), openY0 = legH + t + drawersH;
  const y1 = openY0 + t, y2 = openY0 + openH / 2 + t / 2, h1 = openY0 + openH / 2 - t / 2 - y1;
  const x0 = rx - bayW / 2 + 0.01, x1 = rx + bayW / 2 - 0.01, zb = -d / 2 + 0.03;
  folded(B, [K.knitCream, K.duvetOat, K.sheetWhite], x0 + 0.13, y1, 0.02, 0.24, 0.34, rnd);
  fillShelf(B, F, rnd, x0 + 0.29, x1, y1, h1 - 0.02, zb, d - 0.08);
  basket(B, K, 0.12, 0.17, x0 + 0.15, y2, 0.0);
  succulent(B, K, F, x1 - 0.1, y2, 0.06, { seed: def.id, potMat: K.ceramicCream });
  basket(B, K, 0.17, 0.22, -w * 0.22, h, 0.0, { handles: true });
  basket(B, K, 0.13, 0.18, w * 0.18, h, 0.02);
  B.into(g, true);
}

/** MICKE desk: succulent, books & stoneware vase on the hutch's top shelf. */
function dressDesk(g, F, K, def) {
  const { w, d, h } = def, B = new Batch(), rnd = rng(def.id + 'hygge');
  const deskH = Math.min(0.75, h * 0.65), hutchH = h - deskH;
  if (hutchH <= 0.15) return;
  const hd = Math.min(0.17, d * 0.36), hz = -d / 2 + hd / 2, y = h - Math.min(0.115, hutchH * 0.19) + 0.013;
  succulent(B, K, F, -w * 0.3, y, hz, { potMat: K.ceramicCream, seed: 'desk' });
  bookStack(B, F, rnd, w * 0.05, y, hz, 3, { w: 0.15, d: 0.13 });
  vase(B, K, w * 0.32, y, hz, { kind: 'eucalyptus', mat: K.ceramicCream, h: 0.14, r: 0.036, seed: 'desk-v' });
  B.into(g, true);
}

// --------------------------------------------------- walls, window, ceiling
export function roomDecor(plan, styleId, { bedPose, F } = {}) {
  const g = new THREE.Group();
  g.name = 'Bedroom 1 decor';
  const style = styleById(styleId), room = plan.rooms.find((r) => r.id === ROOM);
  if (!style || !room) return g;
  const K = kitMats(), ceil = plan.heights.ceiling;
  g.name = `Bedroom 1 decor – ${style.name}`;

  // ---- paper-lantern pendant at the room's centre
  const PB = new Batch();
  const bulbY = pendant(PB, K, 'lantern', room.label[0], ceil, room.label[1]);
  PB.into(g, false);
  glowAnchor(g, room.label[0], bulbY, room.label[1], 1.2, 0xffc07a, 3.3);

  // ---- window: oatmeal-linen curtains on an oak pole + succulent & glass vase on the sill
  const walls = roomWalls(room);
  for (const w of plan.walls) {
    const edge = walls.find((e) => e.wall === w.id);
    if (!edge) continue;
    for (const o of w.openings) {
      if (o.kind !== 'window') continue;
      const c = [w.O[0] + w.u[0] * o.s, w.O[1] + w.u[1] * o.s];
      const along = (c[0] - edge.a[0]) * edge.ed[0] + (c[1] - edge.a[1]) * edge.ed[1];
      if (along < 0 || along > edge.L) continue;
      g.add(windowDecor(K, F, w, o, edge, ceil));
    }
  }

  // ---- paired oak-framed prints on the wall behind the bed
  const bw = bedPose && wallBehind(room, bedPose);
  if (bw) {
    const wg = new THREE.Group();
    wg.name = 'Bed wall';
    wg.position.set(bw.O[0], 0, bw.O[1]);
    wg.rotation.y = bedPose.rot;
    [[-0.285, K.artArch], [0.285, K.artLeaf]].forEach(([x, art]) => {
      const p = framedArt(K, { w: 0.5, h: 0.7, frame: 0.028, depth: 0.03, mount: 0.055, frameMat: K.oak, artMat: art });
      p.position.set(x, 1.66, 0.003);
      wg.add(p);
    });
    g.add(wg);
  }
  return g;
}

function windowDecor(K, F, w, o, edge, ceil) {
  const c = [w.O[0] + w.u[0] * o.s, w.O[1] + w.u[1] * o.s];
  const g = new THREE.Group();
  g.name = 'Window dressing';
  g.position.set(c[0], 0, c[1]);
  g.rotation.y = Math.atan2(-w.u[1], w.u[0]);
  const zIn = (w.n[0] * edge.n[0] + w.n[1] * edge.n[1]) > 0 ? 1 : -1;
  const face = zIn * w.t / 2, B = new Batch();
  const poleY = Math.min(ceil - 0.12, o.y1 + 0.16), panel = 0.36, drop = 0.012;
  const span = o.w / 2 + 0.36, pz = face + zIn * 0.085;
  B.add(K.oak, xf(cylG(0.014, 0.014, span * 2, 14), { p: [0, poleY, pz], r: [0, 0, Math.PI / 2] }));
  for (const s of [-1, 1]) {
    B.add(K.oak, xf(new THREE.SphereGeometry(0.03, 14, 10), { p: [s * (span + 0.02), poleY, pz] }));
    B.add(K.oak, xf(BOX, { p: [s * (o.w / 2 + 0.2), poleY, face + zIn * 0.045], s: [0.02, 0.03, 0.09] }));
    const H = poleY - 0.035 - drop, x = s * (o.w / 2 + 0.1);
    const cur = new THREE.Mesh(curtainGeo(panel, H, { folds: 6, depth: 0.045, flare: 0.1, seed: 'hygge' + s }), K.curtainOat);
    cur.position.set(x, poleY - 0.035, pz);
    if (zIn < 0) cur.rotation.y = Math.PI;
    cur.castShadow = cur.receiveShadow = true;
    g.add(cur);
    for (let k = 0; k < 7; k++) B.add(K.oak, xf(new THREE.TorusGeometry(0.022, 0.004, 6, 16), { p: [x - panel / 2 + (k + 0.5) * panel / 7, poleY - 0.008, pz] }));
  }
  const sz = zIn * (w.t / 2 - 0.02), sy = o.y0;
  if (F) succulent(B, K, F, -0.20, sy, sz, { potMat: K.ceramicCream, seed: 'sill-s', r: 0.038 });
  vase(B, K, 0.22, sy, sz, { kind: 'eucalyptus', mat: K.glass, h: 0.16, r: 0.04, seed: 'sill' });
  B.into(g, true);
  return g;
}

// ------------------------------------------------------------- GLB export
export function exportStyle(plan, styleId, F, buildFurniture) {
  const bed = (plan.furniture ?? []).find((f) => f.type === 'ottoman-bed');
  const bedPose = bed ? { pos: bed.pos, rot: bed.rot, w: bed.w, d: bed.d } : null;
  const items = styleItems(plan, bedPose).filter((d) => d.opts.style === styleId);
  const build = (def) => buildStyled(def, F, styleId, buildFurniture);
  return { items, build, decor: roomDecor(plan, styleId, { bedPose, F }) };
}

// ------------------------------------------------------- styler description
export const SET = {
  room: ROOM,
  title: 'Bedroom 1',
  hint: 'Scandi Hygge',
  key: 'b',
  styles: STYLES,
  defaultStyle: DEFAULT_STYLE,
  plainLabel: 'Plain room (as modelled)',
  plainBlurb: 'The room as modelled: your furniture with plain walls and the original bedding.',
  paint: { finish: PAINT_FINISH, materials: paintMaterials, apply: applyPaint, label: 'Paint Bedroom 1 walls', note: 'ask your landlord first' },
  anchors: ['ottoman-bed'],
  insertAfter: 'plant-monstera-bed1',
  dresses: isDressed,
  styleItems: (plan, poseOf) => styleItems(plan, poseOf('ottoman-bed')),
  build: buildStyled,
  decor: (plan, styleId, { poseOf, F }) => roomDecor(plan, styleId, { bedPose: poseOf('ottoman-bed'), F }),
  view: (plan, poseOf) => {
    const room = plan.rooms.find((r) => r.id === ROOM), pose = poseOf('ottoman-bed');
    if (!pose) return { target: room.label, dir: [0.7, 0.7] };
    const f = [Math.sin(pose.rot), Math.cos(pose.rot)], ex = [Math.cos(pose.rot), -Math.sin(pose.rot)];
    return { target: [(pose.pos[0] + room.label[0]) / 2, (pose.pos[1] + room.label[1]) / 2], dir: [f[0] + 0.14 * ex[0], f[1] + 0.14 * ex[1]] };
  },
};
