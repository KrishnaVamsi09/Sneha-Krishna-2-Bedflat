/**
 * lounge-styles.js — cosy Scandi Hygge decor scheme for the Lounge/Diner,
 * built around your lounge furniture (FRIHETEN corner sofa, TV bench + 65"/55" TV,
 * coffee tables, side table, glass bookcases, shoe cabinet, BARLAST lamp, plants)
 * and existing dark-grey walls + silver trellis wallpaper (rental-safe: no paint).
 *
 * Same SET shape as js/bedroom-styles.js and js/office-styles.js. DOM-free.
 */
import * as THREE from 'three';
import { BOX, Batch, cylG, rng, xf } from './decor.js';
import {
  basket, bookStack, cornerFrame, curtainGeo, cushionGeo, drapeGeo, framedArt,
  glowAnchor, halo, kitMats, mirror, olivePlant, roomWalls, sheepskin, succulent, trailing,
  vase, wallBehind,
} from './style-kit.js';
import { officeMats, tvBiasStrip } from './office-kit.js';

export const ROOM = 'lounge';
export const DEFAULT_STYLE = 'hygge';

export const STYLES = [
  {
    id: 'hygge', name: 'Scandi Hygge', tag: 'Soft, airy & warm',
    blurb: 'Matches Bedroom 1 and Bedroom 2. Twin paper-lantern pendants, warm TV bias light and glowing glass bookcases, oatmeal-linen curtains on an oak pole, an oak picture ledge with minimalist prints, a chunky cream knit throw and cushions, styled oak tray, oak capsule mirror, blanket basket, olive tree and sheepskin.',
    swatches: ['#eee6d8', '#c9a476', '#d8cbb4', '#97a48b', '#b8704a', '#ffcf8a'],
  },
];
export const styleById = (id) => STYLES.find((s) => s.id === id) ?? null;

// ------------------------------------------------------- movable floor pieces
function blanketBasket(g, K, w, h, matThrow, seed) {
  const B = new Batch(), rnd = rng(seed), r = w / 2;
  basket(B, K, r, h, 0, 0, 0, { handles: true });
  // Rolled/tucked cosy throw peeking over the seagrass basket rim
  B.add(matThrow, xf(cylG(r * 0.42, r * 0.44, h * 0.95, 16), { p: [-r * 0.22, h * 0.65, 0.02], r: [0.22, 0.3, 0.32] }));
  B.add(K.duvetOat, xf(cylG(r * 0.36, r * 0.38, h * 0.85, 14), { p: [r * 0.24, h * 0.6, -0.02], r: [-0.18, -0.4, -0.25] }));
  void rnd;
  B.into(g, true);
}

const ITEM_BUILDERS = {
  'rug-sheepskin': (g, F, K, M, d) => g.add(sheepskin(K, d.w, d.d, d.id)),
  'basket-throw-hygge': (g, F, K, M, d) => blanketBasket(g, K, d.w, d.h, K.knitCream, d.id),
  'plant-olive': (g, F, K, M, d) => olivePlant(g, K, F, Math.min(d.w, d.d), d.h, d.id),
};

/** Default positions of the lounge Scandi Hygge floor pieces (clear of sofa, tables, doors & plants). */
export function styleItems(plan) {
  const room = plan.rooms.find((r) => r.id === ROOM);
  if (!room) return [];
  const out = [];
  const item = (style, key, name, type, w, d, h, pos, rot, extra = {}) =>
    out.push({ id: `${ROOM}-${style}-${key}`, name, type, w, d, h, pos: pos.map((v) => +v.toFixed(4)), rot: +rot.toFixed(4), opts: { styleOf: ROOM, style, ...extra } });

  // Clear lounge coordinates verified against sofa, side-table, lamp-barlast, plant-fig, bookcases & shoe-cabinet:
  const basketCorner = [4.28, 0.78];   // between LT wall, side-table & lamp-barlast
  const alcoveBot = [2.44, 4.82];      // open wall left of shoe-cabinet along BOT
  const peltSpot = [2.72, 3.46];       // cosy sheepskin by south edge of coffee table / chaise

  item('hygge', 'sheepskin', 'Sheepskin (Lounge)', 'rug-sheepskin', 0.64, 0.96, 0.03, peltSpot, 0.35);
  item('hygge', 'basket', 'Blanket basket (Lounge)', 'basket-throw-hygge', 0.34, 0.34, 0.34, basketCorner, 0);
  item('hygge', 'olive', 'Olive tree (Lounge)', 'plant-olive', 0.28, 0.28, 1.55, alcoveBot, 0);
  return out;
}

// ------------------------------------------------------- dressing your pieces
const DRESSED = new Set(['sofa-chaise', 'tv-bench', 'nightstand', 'nest-tables', 'bookcase-glass', 'shoe-cabinet']);
export const isDressed = (def) => DRESSED.has(def.type);

/** TV screen centre and size above the lounge TV bench (matches js/decor.js tv()). */
function loungeTvGeom(def) {
  const inches = def.opts?.tv ?? 65;
  if (!inches) return null;
  const diag = inches * 0.0254, tw = diag * 0.8716 + 0.016, th = diag * 0.4903 + 0.016;
  const cy = def.h + 0.08 + th / 2;
  const zBack = -def.d / 2 + 0.16 - 0.03 - 0.024;
  return { w: tw, h: th, cy, zBack };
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
  const style = styleById(styleId);
  if (!style || !DRESSED.has(def.type)) return buildFurniture(def, F);
  if (def.type === 'nightstand') { // style the side table cleanly without a small lamp
    const g = buildFurniture({ ...def, opts: { ...def.opts, decor: false, lamp: false } }, F);
    DRESS.nightstand(g, F, K, M, def);
    return g;
  }
  if (def.type === 'nest-tables') { // replace default plain tray with styled oak tray
    const g = buildFurniture({ ...def, opts: { ...def.opts, decor: false } }, F);
    DRESS['nest-tables'](g, F, K, M, def);
    return g;
  }
  const g = buildFurniture(def, F);
  DRESS[def.type](g, F, K, M, def);
  return g;
}

function addMesh(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.rotation.set(r[0], r[1], r[2], 'YXZ');
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const DRESS = {
  /** FRIHETEN sofa: plump textured cushions + draped chunky knit throw over the chaise foot. */
  'sofa-chaise'(g, F, K, M, def) {
    const mode = def.opts?.mode ?? 'sofa';
    if (mode === 'bed') return;
    const { w, d } = def;
    const side = def.opts?.chaiseSide ?? 1;
    const cw = Math.min(def.opts?.chaiseW ?? 0.85, w * 0.55);
    const armW = Math.min(0.13, w * 0.08);
    const seatH = 0.44, back = -d / 2, backZ = back + 0.12 + 0.21;

    const cush = (mat, cw2, ch, t, p, lean, yaw) => addMesh(g, cushionGeo(cw2, ch, t), mat, p, [-lean, yaw, 0]);
    cush(K.knitCream, 0.46, 0.46, 0.16, [-side * 0.72, seatH + 0.21, backZ + 0.09], 0.28, side * 0.22);
    cush(K.duvetOat, 0.44, 0.44, 0.15, [-side * 0.42, seatH + 0.20, backZ + 0.12], 0.34, -side * 0.14);
    cush(K.stripe, 0.52, 0.30, 0.13, [side * 0.14, seatH + 0.15, backZ + 0.11], 0.32, side * 0.06);
    cush(K.cushionRust, 0.45, 0.45, 0.16, [side * 0.66, seatH + 0.21, backZ + 0.10], 0.28, -side * 0.34);

    if (mode !== 'storage') {
      const chaiseInW = Math.max(0.35, cw - armW);
      const chaiseInX = side * (w / 2 - armW - chaiseInW / 2);
      const thr = new THREE.Mesh(
        drapeGeo({
          hx: chaiseInW / 2, zEdge: d / 2, top: seatH, lift: 0.018, puff: 0.014, maxDown: 0.28,
          x0: -chaiseInW / 2 - 0.18, x1: chaiseInW / 2 - 0.02, z0: d / 2 - 0.58, z1: d / 2 + 0.22,
          roll: { z0: [0, 0], x1: [0, 0] }, seed: 'sofa-throw-hygge', nx: 34, nz: 38,
        }),
        K.knitCream,
      );
      thr.position.x = chaiseInX;
      thr.castShadow = thr.receiveShadow = true;
      g.add(thr);
    }
  },

  /** TV bench: warm 2700K LED bias strip behind the TV. */
  'tv-bench'(g, F, K, M, def) {
    const tv = loungeTvGeom(def), B = new Batch();
    if (tv) {
      tvBiasStrip(B, M.ledWarm, tv.w, tv.h, tv.cy, tv.zBack, 0.05);
      glowAnchor(g, 0, tv.cy, -def.d / 2 + 0.04, 0.65, 0xffb86c, 2.2);
    }
    B.into(g, false);
  },

  /** Side table: ceramic succulent on top + stacked books on the lower shelf (no table lamp). */
  nightstand(g, F, K, M, def) {
    const { h } = def, B = new Batch(), rnd = rng(def.id + 'hygge');
    succulent(B, K, F, 0, h, 0, { seed: 'lg-side-hygge', potMat: K.ceramicCream, r: 0.042 });
    bookStack(B, F, rnd, 0, 0.169, 0, 3, { w: 0.19, d: 0.24, yaw: 0.08 });
    B.into(g, true);
  },

  /** Nest of coffee tables: styled oak tray with ceramic vase, succulent & books. */
  'nest-tables'(g, F, K, M, def) {
    const { w, h } = def, bw = Math.min(0.9, w * 0.82), cx = -w / 2 + bw / 2;
    const B = new Batch(), rnd = rng(def.id + 'hygge');
    B.add(K.oak, xf(BOX, { p: [cx - 0.10, h + 0.008, 0], s: [0.36, 0.014, 0.22] }));
    vase(B, K, cx - 0.18, h + 0.015, -0.01, { kind: 'eucalyptus', mat: K.ceramicCream, h: 0.16, r: 0.042, seed: 'ct-h' });
    succulent(B, K, F, cx - 0.02, h + 0.015, 0.02, { potMat: K.ceramicCream, seed: 'ct-hs', r: 0.034 });
    bookStack(B, F, rnd, cx + 0.19, h, 0.02, 2, { w: 0.19, d: 0.25, yaw: -0.14 });
    bookStack(B, F, rnd, cx + 0.12, 0.076, 0, 3, { w: 0.22, d: 0.28, yaw: 0.06 });
    B.into(g, true);
  },

  /** Glass-door bookcases: warm built-in cabinet LED strips inside the glass shelves. */
  'bookcase-glass'(g, F, K, M, def) {
    const { w, d, h } = def, split = Math.min(0.98, h * 0.48), step = (h - split) / 3;
    const B = new Batch();
    for (let i = 1; i <= 3; i++) {
      const y = (i === 3 ? h - 0.024 : split + step * i - 0.014);
      B.add(M.ledWarm, xf(BOX, { p: [0, y, -d / 2 + 0.05], s: [w - 0.08, 0.007, 0.009] }));
    }
    glowAnchor(g, 0, split + (h - split) * 0.55, d / 2 + 0.08, 0.35, 0xffba70, 2.0);
    B.into(g, false);
  },

  /** Shoe cabinet: warm oak capsule wall mirror above the hallway entry. */
  'shoe-cabinet'(g, F, K, M, def) {
    const { d, h } = def, back = -d / 2;
    const m = mirror(K, 'capsule', 0.50, 0.84, 0.032, K.oak, 0.024);
    m.position.set(0, h + 0.14 + 0.42, back + 0.012);
    g.add(m);
  },
};

// --------------------------------------------------- walls, window, ceiling
/** Pleated paper-lantern shade fitted over an existing bare-bulb pendant drop. */
function paperLanternShade(B, K, x, bulbY, z) {
  const R = 0.21;
  const g = new THREE.SphereGeometry(R, 44, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), lat = Math.acos(THREE.MathUtils.clamp(v.y / R, -1, 1));
    v.multiplyScalar(1 + 0.02 * Math.cos(lat * 28));
    v.y *= 0.86;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  B.add(K.lantern, xf(g, { p: [x, bulbY + 0.03, z] }));
  B.add(K.bulb, xf(new THREE.SphereGeometry(0.038, 12, 8), { p: [x, bulbY + 0.03, z] }));
  return bulbY + 0.03;
}

/** Wall, French-door curtains and twin ceiling shades for the Lounge. */
export function roomDecor(plan, styleId, { poseOf = () => null, F } = {}) {
  const g = new THREE.Group();
  g.name = 'Lounge decor';
  const style = styleById(styleId), room = plan.rooms.find((r) => r.id === ROOM);
  if (!style || !room) return g;
  const K = kitMats(), ceil = plan.heights.ceiling;
  g.name = `Lounge decor – ${style.name}`;

  // ---- 1) Both bare-bulb ceiling pendants dressed with paper-lantern shades + light anchors
  const pends = (plan.fixtures ?? []).filter((f) => f.type === 'pendant' && f.room === ROOM);
  const PB = new Batch();
  for (const pend of pends) {
    const bulbY = (pend.y ?? ceil) - pend.h - 0.08;
    const ly = paperLanternShade(PB, K, pend.pos[0], bulbY, pend.pos[1]);
    glowAnchor(g, pend.pos[0], ly - 0.06, pend.pos[1], 0.85, 0xffc07a, 3.8);
  }
  PB.into(g, false);

  // ---- 2) French doors (LR): floor-to-ceiling oatmeal-linen curtains on an oak pole
  const walls = roomWalls(room);
  const lrWall = plan.walls.find((w) => w.id === 'LR');
  const lrEdge = walls.find((e) => e.wall === 'LR');
  const fd = lrWall?.openings.find((o) => o.id === 'french-doors');
  if (lrWall && lrEdge && fd) {
    const c = [lrWall.O[0] + lrWall.u[0] * fd.s, lrWall.O[1] + lrWall.u[1] * fd.s];
    const cg = new THREE.Group();
    cg.name = 'French door curtains';
    cg.position.set(c[0], 0, c[1]);
    cg.rotation.y = Math.atan2(-lrWall.u[1], lrWall.u[0]);
    const zIn = (lrWall.n[0] * lrEdge.n[0] + lrWall.n[1] * lrEdge.n[1]) > 0 ? 1 : -1;
    const face = zIn * lrWall.t / 2, B = new Batch(), poleY = ceil - 0.11;
    const span = fd.w / 2 + 0.19, pz = face + zIn * 0.085, panelW = 0.28;
    B.add(K.oak, xf(cylG(0.014, 0.014, span * 2, 14), { p: [0, poleY, pz], r: [0, 0, Math.PI / 2] }));
    for (const s of [-1, 1]) {
      B.add(K.oak, xf(new THREE.SphereGeometry(0.028, 14, 10), { p: [s * (span + 0.02), poleY, pz] }));
      B.add(K.oak, xf(BOX, { p: [s * (fd.w / 2 + 0.12), poleY, face + zIn * 0.045], s: [0.02, 0.03, 0.09] }));
      const Hc = poleY - 0.045, x = s * (fd.w / 2 + 0.02);
      const cur = new THREE.Mesh(curtainGeo(panelW, Hc, { folds: 5, depth: 0.042, flare: 0.08, seed: `lounge-cur-hygge-${s}` }), K.curtainOat);
      cur.position.set(x, poleY - 0.035, pz);
      if (zIn < 0) cur.rotation.y = Math.PI;
      cur.castShadow = cur.receiveShadow = true;
      cg.add(cur);
      for (let k = 0; k < 6; k++) B.add(K.oak, xf(new THREE.TorusGeometry(0.022, 0.004, 6, 16), { p: [x - panelW / 2 + (k + 0.5) * panelW / 6, poleY - 0.008, pz] }));
    }
    B.into(cg, true);
    g.add(cg);
  }

  // ---- 3) TV wall (HR): warm TV bias halo + floating oak picture ledge with minimalist prints & trailing vine
  const tvPose = poseOf('tv-bench');
  const tvw = tvPose && wallBehind(room, tvPose, 0.45);
  if (tvw) {
    const tv = loungeTvGeom(tvPose.def ?? tvPose);
    const wg = new THREE.Group();
    wg.name = 'Lounge TV wall';
    wg.position.set(tvw.O[0], 0, tvw.O[1]);
    wg.rotation.y = tvPose.rot;
    if (tv) halo(wg, tv.w + 0.85, tv.h + 0.65, 0xffb86c, [0, tv.cy, 0.008], [0, 0, 0], { day: 0, night: 0.65 });

    const W = new Batch(), rnd = rng('lounge-tv-hygge'), ledgeY = 1.66, len = 1.48;
    W.add(K.oak, xf(BOX, { p: [0, ledgeY - 0.012, 0.055], s: [len, 0.024, 0.11] }));
    W.add(K.oak, xf(BOX, { p: [0, ledgeY + 0.008, 0.104], s: [len, 0.026, 0.012] }));
    [[-0.30, 0.42, 0.54, K.artArch], [0.16, 0.36, 0.46, K.artLeaf]].forEach(([x, aw, ah, art]) => {
      const p = framedArt(K, { w: aw, h: ah, frame: 0.022, depth: 0.024, mount: 0.04, frameMat: K.oak, artMat: art });
      p.position.set(x, ledgeY + 0.005 + (ah / 2) * Math.cos(0.1), 0.055);
      p.rotation.x = -0.1;
      wg.add(p);
    });
    if (F) {
      trailing(W, K, F, rnd, 0.56, ledgeY, 0.055, 0.11, 0.38, { potMat: K.ceramicCream });
      succulent(W, K, F, -0.60, ledgeY, 0.06, { potMat: K.ceramicCream, seed: 'tv-ledge', r: 0.036 });
    }
    W.into(wg, true);
    g.add(wg);
  }

  // ---- 4) Wall above the radiator (LR, north of French doors)
  const rad = (plan.fixtures ?? []).find((f) => f.type === 'radiator' && f.room === ROOM);
  if (rad && lrEdge) {
    const rg = new THREE.Group();
    rg.name = 'Radiator wall art';
    rg.position.set(lrEdge.a[0], 0, rad.pos[1]);
    rg.rotation.y = Math.atan2(lrEdge.n[0], lrEdge.n[1]);
    const p = framedArt(K, { w: 0.54, h: 0.72, frame: 0.026, depth: 0.028, mount: 0.05, frameMat: K.oak, artMat: K.artLeaf });
    p.position.set(0, 1.54, 0.004);
    rg.add(p);
    g.add(rg);
  }

  // ---- 5) Kitchen-side wall (LT, right of the kitchen opening)
  const lt = cornerFrame(room, 'LT', 'LR');
  if (lt) {
    const kg = new THREE.Group(), p = lt.at(0.56, 0);
    kg.position.set(p[0], 0, p[1]);
    kg.rotation.y = lt.rot;
    const pr = framedArt(K, { w: 0.48, h: 0.66, frame: 0.025, depth: 0.026, mount: 0.045, frameMat: K.oak, artMat: K.artArch });
    pr.position.set(0, 1.54, 0.004);
    kg.add(pr);
    g.add(kg);
  }

  return g;
}

// ------------------------------------------------------- styler description
function view(plan) {
  const room = plan.rooms.find((r) => r.id === ROOM);
  return { target: room ? [room.label[0] - 0.1, room.label[1] - 0.1] : [3.1, 2.7], dir: [0.52, 0.85] };
}

export const SET = {
  room: ROOM,
  title: 'Lounge',
  hint: 'Scandi Hygge',
  key: 'h',
  styles: STYLES,
  defaultStyle: DEFAULT_STYLE,
  plainLabel: 'Plain lounge (as modelled)',
  plainBlurb: 'The lounge as modelled: your furniture, grey carpet, trellis wallpaper and bare-bulb pendants.',
  anchors: ['tv-bench', 'sofa-chaise'],
  insertAfter: 'lamp-barlast',
  dresses: isDressed,
  styleItems,
  build: buildStyled,
  decor: roomDecor,
  view,
};
