/**
 * office-styles.js — Scandi Hygge office / gaming scheme for Bedroom 2, built
 * around your pieces there (standing desk + Kaiser chair, the TV stand with the
 * PS5, the wing chair and footstool, wardrobe, 5-drawer chest, whiteboard).
 *
 * Rented flat: no wall paint and no candles. Every light plugs in or sticks
 * on, and wall pieces hang on removable strips. DOM-free.
 */
import * as THREE from 'three';
import { BOX, Batch, rng, xf } from './decor.js';
import {
  basket, bookStack, cornerFrame, cushionGeo, framedArt, glowAnchor, halo, kitMats, olivePlant, roomWalls, rug,
  sheepskin, succulent, tableLamp, trailing, vase, wallBehind,
} from './style-kit.js';
import {
  monitorBars, officeMats, romanBlind, sideTable, tripodLamp, tvBiasStrip,
} from './office-kit.js';

export const ROOM = 'bed2';
export const DEFAULT_STYLE = 'hygge';

export const STYLES = [
  {
    id: 'hygge', name: 'Scandi Hygge', tag: 'Soft, light & natural',
    blurb: 'Matches Bedroom 1 and Lounge. A pleated paper-lantern shade on the ceiling light, warm TV bias light with a floating oak picture ledge and trailing pothos above the TV, warm monitor light bars and under-desk glow, a Berber wool rug with a sheepskin, a ceramic lamp with pampas on the chest, woven baskets on the wardrobe, oak-framed Scandi prints and an olive tree (the gym bench sits where a floor lamp would go).',
    swatches: ['#eee6d8', '#d6c3a8', '#d8cbb4', '#f2ebdf', '#c9a476', '#97a48b'],
  },
];
export const styleById = (id) => STYLES.find((s) => s.id === id) ?? null;

const COL = { bias: 0xffc07a, desk: 0xffc07a, pendant: 0xffc885, task: 0xffe4be };

// ------------------------------------------------------- movable floor pieces
const flatMat = (g, w, d, h, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.y = h / 2; m.receiveShadow = true; g.add(m); };
const ITEM_BUILDERS = {
  'rug-berber': (g, F, K, M, d) => g.add(rug(K, d.w, d.d, K.rugBerber, { thick: 0.016, fringe: 0.05, seed: d.id })),
  'rug-sheepskin': (g, F, K, M, d) => g.add(sheepskin(K, d.w, d.d, d.id)),
  'rug-chairmat-clear': (g, F, K, M, d) => flatMat(g, d.w, d.d, 0.004, M.matClear),
  'floor-lamp-tripod': (g, F, K, M, d) => tripodLamp(g, M, K, d.h),
  'side-table-round': (g, F, K, M, d) => sideTable(g, M, K, F, d.w, d.h, d.id, (B, rnd, h) => {
    bookStack(B, F, rnd, -0.04, h, 0.03, 2, { w: 0.15, d: 0.2, yaw: 0.2 });
    succulent(B, K, F, 0.09, h, -0.07, { seed: d.id });
  }),
  'plant-olive': (g, F, K, M, d) => olivePlant(g, K, F, Math.min(d.w, d.d), d.h, d.id),
};

/** Default positions of Bedroom 2 Scandi Hygge floor pieces (the Kaiser chair's mat follows the chair). */
export function styleItems(plan, poseOf) {
  const room = plan.rooms.find((r) => r.id === ROOM), fr = room && cornerFrame(room, 'B2TR', 'TL');
  if (!fr) return [];
  const out = [];
  const item = (style, key, name, type, w, d, h, pos, rot, extra = {}) =>
    out.push({ id: `${ROOM}-${style}-${key}`, name, type, w, d, h, pos: pos.map((v) => +v.toFixed(4)), rot: +rot.toFixed(4), opts: { styleOf: ROOM, style, ...extra } });
  const R = fr.rot;
  const chair = poseOf('chair-kaiser3');
  const matAt = chair ? chair.pos : fr.at(2.1, 1.05);
  const lounge = fr.at(0.78, 1.62), doorCorner = fr.at(2.5, 3.38);

  item('hygge', 'rug', 'Berber wool rug (Bed 2)', 'rug-berber', 1.4, 2.0, 0.016, lounge, R);
  item('hygge', 'sheepskin', 'Sheepskin (Bed 2)', 'rug-sheepskin', 0.58, 0.88, 0.03, fr.at(1.25, 1.82), R + 0.25);
  item('hygge', 'mat', 'Clear chair mat (Bed 2)', 'rug-chairmat-clear', 1.2, 0.9, 0.004, matAt, R);
  item('hygge', 'table', 'Round oak side table (Bed 2)', 'side-table-round', 0.42, 0.42, 0.55, fr.at(1.42, 2.24), R);
  item('hygge', 'olive', 'Olive tree (Bed 2)', 'plant-olive', 0.28, 0.28, 1.55, doorCorner, R);
  return out;
}

// ------------------------------------------------------- dressing your pieces
const DRESSED = new Set(['tv-stand-aframe', 'desk-standing', 'chest-5drawer', 'wardrobe-sliding', 'wing-chair']);
export const isDressed = (def) => DRESSED.has(def.type);

function tvGeom(def) {
  const inches = def.opts?.tvInches ?? 43;
  if (inches <= 0) return null;
  const topY = def.h - 0.014, shelfY = Math.min(0.36, def.h * 0.34), diag = inches * 0.0254;
  const w = diag * 0.8716 + 0.013, h = diag * 0.4903 + 0.0215;
  return { w, h, cy: Math.max(shelfY + h / 2 + 0.24, Math.min(topY - 0.14, 0.97)), shelfY };
}

export function buildStyled(def, F, styleId, buildFurniture) {
  const K = kitMats(), M = officeMats();
  const own = ITEM_BUILDERS[def.type];
  if (own) {
    const g = new THREE.Group();
    g.name = def.name;
    own(g, F, K, M, def);
    return g;
  }
  const g = buildFurniture(def, F), style = styleById(styleId);
  if (style && DRESSED.has(def.type)) DRESS[def.type](g, F, K, M, def);
  return g;
}

const DRESS = {
  /** TV stand: warm LED bias strip round the back of the TV. */
  'tv-stand-aframe'(g, F, K, M, def) {
    const tv = tvGeom(def), B = new Batch();
    if (tv) {
      tvBiasStrip(B, M.ledWarm, tv.w, tv.h, tv.cy, 0.066);
      glowAnchor(g, 0, tv.cy, -0.14, 0.55, COL.bias, 1.6);
    }
    B.into(g, false);
  },
  /** Desk: warm LED strip under the back edge + light bars on both 27" monitors. */
  'desk-standing'(g, F, K, M, def) {
    const { w, d, h } = def, B = new Batch();
    B.add(M.ledWarm, xf(BOX, { p: [0, h - 0.028, -d / 2 + 0.035], s: [Math.max(0.2, w - 0.4), 0.008, 0.012] }));
    B.into(g, false);
    halo(g, w + 0.3, 1.0, COL.desk, [0, 0.01, -0.06], [-Math.PI / 2, 0, 0], { day: 0, night: 0.5 });
    glowAnchor(g, 0, h - 0.12, -d / 2 + 0.06, 0.4, COL.desk, 1.4);
    const bars = monitorBars(g, M, M.screenGlow, null);
    if (bars.length) {
      const c = bars.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / bars.length);
      glowAnchor(g, c.x, c.y - 0.08, c.z + 0.2, 0.35, COL.task, 1.5);
    }
  },
  /** 5-drawer chest: ribbed ceramic lamp, books, and pampas vase. */
  'chest-5drawer'(g, F, K, M, def) {
    const { w, h } = def, B = new Batch(), rnd = rng(def.id + 'hygge');
    const bulb = tableLamp(B, K, 'ceramic', -w * 0.28, h, -0.03);
    glowAnchor(g, -w * 0.28, h + bulb, -0.03, 0.65, 0xffb870, 2.7);
    bookStack(B, F, rnd, w * 0.06, h, 0.04, 2, { w: 0.17, d: 0.22, yaw: 0.14 });
    vase(B, K, w * 0.31, h, -0.02, { kind: 'pampas', mat: K.ceramicCream, h: 0.24, r: 0.058, seed: 'b2-hy-v' });
    B.into(g, true);
  },
  /** Sliding wardrobe: woven seagrass baskets on top. */
  'wardrobe-sliding'(g, F, K, M, def) {
    const { w, h } = def, B = new Batch();
    basket(B, K, 0.17, 0.22, -w * 0.22, h, 0.0, { handles: true });
    basket(B, K, 0.14, 0.18, w * 0.20, h, 0.02, { handles: true });
    B.into(g, true);
  },
  /** Wing chair: chunky cream-knit cushion. */
  'wing-chair'(g, F, K) {
    const m = new THREE.Mesh(cushionGeo(0.42, 0.42, 0.15), K.knitCream);
    m.position.set(0, 0.68, -0.17);
    m.rotation.set(-0.3, 0, 0, 'YXZ');
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  },
};

// --------------------------------------------------- walls, window, ceiling
function paperLanternShade(B, K, x, bulbY, z) {
  const R = 0.20;
  const g = new THREE.SphereGeometry(R, 44, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), lat = Math.acos(THREE.MathUtils.clamp(v.y / R, -1, 1));
    v.multiplyScalar(1 + 0.018 * Math.cos(lat * 28));
    v.y *= 0.88;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  B.add(K.lantern, xf(g, { p: [x, bulbY + 0.02, z] }));
  B.add(K.bulb, xf(new THREE.SphereGeometry(0.036, 12, 8), { p: [x, bulbY + 0.02, z] }));
}

function wallSpot(plan, room, pose, reach, margin = 0.3) {
  const w = pose && wallBehind(room, pose, reach);
  if (!w) return null;
  const g = new THREE.Group();
  g.position.set(w.O[0], 0, w.O[1]);
  g.rotation.y = pose.rot;
  let x0 = w.x0 + 0.05, x1 = w.x1 - 0.05;
  const wall = plan.walls.find((q) => q.id === w.wall);
  for (const o of wall?.openings ?? []) {
    const c = [wall.O[0] + wall.u[0] * o.s, wall.O[1] + wall.u[1] * o.s];
    const xo = (c[0] - w.O[0]) * w.ex[0] + (c[1] - w.O[1]) * w.ex[1], half = o.w / 2 + (o.kind === 'window' ? margin : 0.1);
    if (xo > 0) x1 = Math.min(x1, xo - half); else x0 = Math.max(x0, xo + half);
  }
  const place = (width, at = 0) => Math.min(Math.max(at, x0 + width / 2), x1 - width / 2);
  return { g, x0, x1, place, fits: (width) => x1 - x0 >= width };
}
const sub = (parent, x, y, z) => { const s = new THREE.Group(); s.position.set(x, y, z); parent.add(s); return s; };

/** Wall, window and ceiling decor for Bedroom 2 (Scandi Hygge). */
export function roomDecor(plan, styleId, { poseOf = () => null, F } = {}) {
  const g = new THREE.Group();
  g.name = 'Bedroom 2 decor';
  const style = styleById(styleId), room = plan.rooms.find((r) => r.id === ROOM);
  if (!style || !room) return g;
  const K = kitMats(), ceil = plan.heights.ceiling;
  g.name = `Bedroom 2 decor – ${style.name}`;

  // ---- paper lantern over bare-bulb pendant
  const pend = plan.fixtures.find((f) => f.type === 'pendant' && f.room === ROOM);
  if (pend) {
    const NB = new Batch(), bulbY = (pend.y ?? ceil) - pend.h - 0.09;
    paperLanternShade(NB, K, pend.pos[0], bulbY, pend.pos[1]);
    NB.into(g, false);
    glowAnchor(g, pend.pos[0], bulbY - 0.05, pend.pos[1], 0.95, COL.pendant, 3.6);
  }

  // ---- oatmeal-linen roman blind inside window reveal
  const walls = roomWalls(room);
  for (const w of plan.walls) {
    const edge = walls.find((e) => e.wall === w.id);
    if (!edge) continue;
    for (const o of w.openings) {
      if (o.kind !== 'window') continue;
      const c = [w.O[0] + w.u[0] * o.s, w.O[1] + w.u[1] * o.s];
      const along = (c[0] - edge.a[0]) * edge.ed[0] + (c[1] - edge.a[1]) * edge.ed[1];
      if (along < 0 || along > edge.L) continue;
      const wg = new THREE.Group(), B = new Batch();
      wg.position.set(c[0], 0, c[1]);
      wg.rotation.y = Math.atan2(-w.u[1], w.u[0]);
      const zIn = (w.n[0] * edge.n[0] + w.n[1] * edge.n[1]) > 0 ? 1 : -1, bz = zIn * (w.t / 2 - 0.035), bw = o.w - 0.07, top = o.y1 - 0.02;
      romanBlind(B, K.curtainOat, bw, (o.y1 - o.y0) * 0.36, top, bz);
      B.into(wg, true);
      g.add(wg);
    }
  }

  // ---- floating oak picture ledge above the 43" PS5 TV with minimalist oak prints & trailing pothos
  const tvPose = poseOf('tv-stand-aframe'), tvw = wallSpot(plan, room, tvPose, 0.55);
  if (tvw) {
    const tv = tvGeom(tvPose.def ?? tvPose), W = new Batch(), rnd = rng('b2-tv-hygge');
    if (tv) halo(tvw.g, tv.w + 0.8, tv.h + 0.6, COL.bias, [0, tv.cy, 0.006], [0, 0, 0], { day: 0, night: 0.6 });
    const lw = Math.min(1.12, tvw.x1 - tvw.x0 - 0.06), x = tvw.place(lw), ledgeY = 1.56;
    if (lw > 0.55) {
      const s = sub(tvw.g, x, ledgeY, 0);
      W.add(K.oak, xf(BOX, { p: [0, -0.012, 0.055], s: [lw, 0.024, 0.11] }));
      W.add(K.oak, xf(BOX, { p: [0, 0.008, 0.104], s: [lw, 0.024, 0.012] }));
      [[-0.22, 0.36, 0.48, K.artArch], [0.14, 0.30, 0.40, K.artLeaf]].forEach(([px, aw, ah, art]) => {
        const pr = framedArt(K, { w: aw, h: ah, frame: 0.02, depth: 0.022, mount: 0.035, frameMat: K.oak, artMat: art });
        pr.position.set(px, 0.005 + (ah / 2) * Math.cos(0.1), 0.052);
        pr.rotation.x = -0.1;
        s.add(pr);
      });
      if (F) trailing(W, K, F, rnd, lw / 2 - 0.12, 0, 0.055, 0.11, 0.32, { potMat: K.ceramicCream });
      W.into(s, true);
    }
    g.add(tvw.g);
  }

  // ---- warm back-glow behind the standing desk
  const deskPose = poseOf('desk-standing'), dw = wallSpot(plan, room, deskPose, 0.6);
  if (dw) {
    halo(dw.g, 1.8, 0.95, COL.desk, [0, 1.25, 0.02], [0, 0, 0], { day: 0, night: 0.32 });
    g.add(dw.g);
  }

  // ---- oak-framed print above the 5-drawer chest
  const chestPose = poseOf('chest-5drawer'), cw = wallSpot(plan, room, chestPose, 0.35);
  if (cw) {
    const p = framedArt(K, { w: 0.5, h: 0.7, frame: 0.028, depth: 0.03, mount: 0.05, frameMat: K.oak, artMat: K.artArch });
    p.position.set(cw.place(0.5, 0.1), 1.78, 0.003);
    cw.g.add(p);
    g.add(cw.g);
  }

  // ---- paired oak prints along the long side wall (TL) beside the wing chair
  const tl = cornerFrame(room, 'TL', 'B2TR');
  if (tl) {
    const sg = new THREE.Group(), p = tl.at(2.0, 0);
    sg.position.set(p[0], 0, p[1]);
    sg.rotation.y = tl.rot;
    [[-0.28, K.artArch], [0.28, K.artLeaf]].forEach(([x, art]) => {
      const pr = framedArt(K, { w: 0.46, h: 0.64, frame: 0.026, depth: 0.028, mount: 0.05, frameMat: K.oak, artMat: art });
      pr.position.set(x, 1.62, 0.003);
      sg.add(pr);
    });
    g.add(sg);
  }
  return g;
}

// ------------------------------------------------------- styler description
function view(plan) {
  const room = plan.rooms.find((r) => r.id === ROOM), fr = cornerFrame(room, 'B2TR', 'TL');
  const t = fr ? fr.at(1.9, 1.5) : room.label;
  return { target: t, dir: fr ? [fr.n[0] + 0.3 * fr.ua[0], fr.n[1] + 0.3 * fr.ua[1]] : [-0.7, 0.7] };
}

export const SET = {
  room: ROOM,
  title: 'Bedroom 2',
  hint: 'Scandi Hygge',
  key: 'g',
  styles: STYLES,
  defaultStyle: DEFAULT_STYLE,
  plainLabel: 'Plain room (as modelled)',
  plainBlurb: 'The room as modelled: your desk setup, TV stand, chairs and storage, with no extra decor.',
  anchors: ['tv-stand-aframe', 'chest-5drawer', 'desk-standing'],
  insertAfter: 'bed2-kaiser3',
  dresses: isDressed,
  styleItems,
  build: buildStyled,
  decor: roomDecor,
  view,
};
