#!/usr/bin/env node
/**
 * fit-plan.mjs — turns the estate-agent floor plan into metric geometry.
 *
 * The drawing (assets/floorplan-reference.png) is the reference for layout, wall
 * angles, doors and windows, but it is NOT drawn to a single consistent scale
 * (e.g. bedroom 2 is drawn ~20% smaller than the lounge relative to the stated
 * sizes). So instead of one uniform scale we solve a small weighted
 * least-squares problem:
 *
 *   unknowns : the offset of every wall line (angles fixed from the drawing),
 *              plus one global metres-per-pixel factor
 *   hard-ish : wall junctions stay closed (e.g. three walls meeting in one point)
 *   strong   : every room's interior size matches the agent's stated dimensions
 *   weak     : every wall stays as close as possible to where it is drawn
 *
 * Output: data/plan.json (walls, openings, rooms, finishes, fixtures), consumed
 * by the web viewer (js/flat.js) and the GLB exporter.
 *
 * Usage: node tools/fit-plan.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- assumptions
const TI = 0.10;      // internal (stud) wall thickness, m
const TE = 0.25;      // external wall thickness, m
const TI_PX = 7;      // internal wall thickness as drawn, px
const CEILING = 2.40; // typical UK flat ceiling height, m
const DOOR_H = 2.04;  // door opening height (1981 mm leaf + frame)

// ------------------------------------------- 1. walls measured from the image
// Centre-line fits of the dark wall pixels (RMS error < 1 px). Angles are in
// image coordinates (x right, y down) and snapped to the plan's angle families:
// 0/90 (main block), 45 (both bedrooms), 60/-30 (kitchen). `room` = the room an
// external wall encloses (tells us which side is inside).
const WALLS = {
  BOT:  { ang: 0,      c: [1307.9, 1455.3], ext: true, th: 12,   room: 'lounge' },
  LR:   { ang: 90,     c: [1757.7, 1058.8], ext: true, th: 10,   room: 'lounge' },
  BL:   { ang: 90,     c: [753.4, 1339.5],  ext: true, th: 10.5, room: 'bath' },
  EXT:  { ang: 45,     c: [569.7, 1039.5],  ext: true, th: 11,   room: 'bed1' },
  TL:   { ang: -45,    c: [757.0, 421.7],   ext: true, th: 11.5, room: 'bed1' },
  B2TR: { ang: 45,     c: [1349.4, 192.3],  ext: true, th: 11,   room: 'bed2' },
  KR:   { ang: 60,     c: [1657.6, 543.3],  ext: true, th: 11.5, room: 'kitchen' },
  HL:   { ang: 90,     c: [1016.5, 1057.1] },  // hallway left
  HR:   { ang: 90,     c: [1223.0, 1014.5] },  // hallway right
  LT:   { ang: 0,      c: [1479.6, 708.9] },   // lounge top / kitchen bottom
  HT:   { ang: 0,      c: [1118.0, 606.0] },   // hallway top
  SKV:  { ang: 90,     c: [1337.0, 646.0] },   // storage | kitchen (vertical)
  BT:   { ang: 0,      c: [884.0, 1207.2] },   // bathroom top / ensuite bottom
  ET:   { ang: 0,      c: [912.8, 1016.5] },   // ensuite top
  ED:   { ang: -45,    c: [707.6, 1070.8] },   // ensuite diagonal
  B12:  { ang: 45,     c: [912.2, 493.4] },    // bedroom 1 | bedroom 2
  KTL:  { ang: -30,    c: [1418.4, 446.6] },   // kitchen | bedroom 2
  BS:   { ang: -50.73, c: [1254.6, 559.7] },   // storage | bedroom 2
  SKD:  { ang: 60,     c: [1313.8, 553.8] },   // storage | kitchen (diagonal)
};
const EXT_RING = ['TL', 'B2TR', 'KR', 'LR', 'BOT', 'BL', 'EXT']; // perimeter order

// A point inside each room (px) + the walls bounding it, in order.
const ROOMS = {
  bed1:    { pt: [700, 750],   faces: ['EXT', 'TL', 'B12', 'HL', 'ET', 'ED'] },
  bed2:    { pt: [1150, 300],  faces: ['TL', 'B2TR', 'KTL', 'BS', 'HT', 'B12'] },
  kitchen: { pt: [1550, 600],  faces: ['KTL', 'KR', 'LT', 'SKV', 'SKD'] },
  storage: { pt: [1280, 660],  faces: ['BS', 'SKD', 'SKV', 'LT', 'HR'] },
  hall:    { pt: [1120, 1000], faces: ['HL', 'HT', 'HR', 'BOT'] },
  lounge:  { pt: [1490, 1080], faces: ['HR', 'LT', 'LR', 'BOT'] },
  ensuite: { pt: [880, 1110],  faces: ['ED', 'ET', 'HL', 'BT', 'EXT'] },
  bath:    { pt: [880, 1330],  faces: ['BL', 'BT', 'HL', 'BOT'] },
};

// Bathroom "7'0 x 5'8" (2.13 x 1.73): which way round? See README / report.
// Taken as 2.13 wide x 1.73 deep: matches the drawing's orientation and gives a
// far more consistent fit than the transposed reading (checked both).
const BATH_W = Number(process.env.BATH_W ?? 2.13); // across (x)
const BATH_H = Number(process.env.BATH_H ?? 1.73); // down (y)

// --------------------------------------------- 2. linear-expression algebra
const ids = Object.keys(WALLS);
const idx = Object.fromEntries(ids.map((id, i) => [id, i]));
const K = ids.length;        // metres-per-pixel variable
const TIV = ids.length + 1;  // internal-wall-thickness pseudo-variable
const NV = ids.length + 2;
const E = () => new Float64Array(NV + 1);                 // [coeffs..., const]
const evar = (i, s = 1) => { const e = E(); e[i] = s; return e; };
const add = (...es) => { const r = E(); for (const e of es) for (let i = 0; i <= NV; i++) r[i] += e[i]; return r; };
const mul = (e, s) => e.map((v) => v * s);
const ev = (e, x) => { let s = e[NV]; for (let i = 0; i < NV; i++) s += e[i] * x[i]; return s; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

for (const id of ids) {
  const w = WALLS[id];
  w.id = id;
  w.u = [Math.cos(w.ang * D2R), Math.sin(w.ang * D2R)];
  w.n = [-w.u[1], w.u[0]];
  w.D = dot(w.n, w.c);
  if (w.ext) {
    w.inSide = Math.sign(dot(w.n, ROOMS[w.room].pt) - w.D);
    w.Dref = w.D + w.inSide * w.th / 2; // drawn interior face
  } else w.Dref = w.D;
}

// For external walls the variable IS the interior face; for internal walls it
// is the centre line and each room sees a face at +/- ti/2.
const centre = (id) => ({ n: WALLS[id].n, off: evar(idx[id]) });
function face(id, room) {
  const w = WALLS[id];
  if (w.ext) return centre(id);
  const side = Math.sign(dot(w.n, ROOMS[room].pt) - w.D);
  return { n: w.n, off: add(evar(idx[id]), evar(TIV, side / 2)) };
}
function meet(f1, f2) {
  const [a, b] = f1.n, [c, d] = f2.n, det = a * d - b * c;
  return {
    x: add(mul(f1.off, d / det), mul(f2.off, -b / det)),
    y: add(mul(f1.off, -c / det), mul(f2.off, a / det)),
  };
}
const rv = (room, a, b) => meet(face(a, room), face(b, room));
const proj = (P, Q, dir) => add(mul(Q.x, dir[0]), mul(Q.y, dir[1]), mul(P.x, -dir[0]), mul(P.y, -dir[1]));
const onLine = (P, f) => add(mul(P.x, f.n[0]), mul(P.y, f.n[1]), mul(f.off, -1));

// ------------------------------------------------------------ 3. equations
const rows = [];
const row = (e, t, sigma, label, kind) => rows.push({ e, t, w: 1 / (sigma * sigma), label, kind });
const S2 = Math.SQRT1_2, A45 = [S2, S2], B45 = [S2, -S2], K60 = [0.5, Math.sqrt(3) / 2];
const X = [1, 0], Y = [0, 1];

// Stated interior dimensions. sigma = how tightly each is enforced: simple
// wall-to-wall measurements of rectangular rooms are trusted (1 cm); "max"
// measurements of the angled rooms are looser, because they are mutually
// inconsistent with the plan's topology (see report).
const N_KTL = [0.5, Math.sqrt(3) / 2], U_KTL = [Math.sqrt(3) / 2, -0.5]; // kitchen's own frame
const DIMS = [
  ['Lounge/diner width',  proj(rv('lounge', 'BOT', 'HR'), rv('lounge', 'LR', 'BOT'), X), 3.61, 0.01],
  ['Lounge/diner length', proj(rv('lounge', 'HR', 'LT'), rv('lounge', 'BOT', 'HR'), Y), 4.57, 0.01],
  ['Hallway width',       proj(rv('hall', 'BOT', 'HL'), rv('hall', 'HR', 'BOT'), X), 1.22, 0.01],
  ['Hallway length',      proj(rv('hall', 'HL', 'HT'), rv('hall', 'BOT', 'HL'), Y), 5.44, 0.01],
  ['Bathroom width',      proj(rv('bath', 'BOT', 'BL'), rv('bath', 'HL', 'BOT'), X), BATH_W, 0.01],
  ['Bathroom depth',      proj(rv('bath', 'BL', 'BT'), rv('bath', 'BOT', 'BL'), Y), BATH_H, 0.01],
  ['Ensuite depth',       proj(rv('ensuite', 'ET', 'HL'), rv('ensuite', 'HL', 'BT'), Y), 1.21, 0.01],
  ['Ensuite width (max)', proj(rv('ensuite', 'EXT', 'ED'), rv('ensuite', 'ET', 'HL'), X), 2.43, 0.03],
  ['Bedroom 1 length',    proj(rv('bed1', 'EXT', 'TL'), rv('bed1', 'TL', 'B12'), B45), 4.55, 0.05],
  ['Bedroom 1 width (max)', proj(rv('bed1', 'EXT', 'TL'), rv('bed1', 'HL', 'ET'), A45), 4.42, 0.05],
  ['Bedroom 2 width',     proj(rv('bed2', 'B12', 'TL'), rv('bed2', 'TL', 'B2TR'), B45), 4.08, 0.05],
  ['Bedroom 2 length (max)', proj(rv('bed2', 'TL', 'B2TR'), rv('bed2', 'B2TR', 'KTL'), A45), 4.20, 0.05],
  ['Kitchen width (max)', proj(rv('kitchen', 'KTL', 'KR'), rv('kitchen', 'KR', 'LT'), N_KTL), 2.79, 0.05],
  ['Kitchen length (max)', proj(rv('kitchen', 'LT', 'SKV'), rv('kitchen', 'KTL', 'KR'), U_KTL), 2.57, 0.05],
];
for (const [label, e, t, s] of DIMS) row(e, t, s, label, 'dim');

// junctions that must stay closed
const TOPO = [
  ['B12 meets hallway corner', onLine(meet(centre('HL'), centre('HT')), centre('B12'))],
  ['Storage wall starts at hallway corner', onLine(meet(centre('HR'), centre('HT')), centre('BS'))],
  ['Storage apex (3 walls)', onLine(meet(centre('BS'), centre('SKD')), centre('KTL'))],
  ['Kitchen wall hits outer corner', onLine(meet(centre('B2TR'), centre('KR')), centre('KTL'))],
  ['Kitchen outer wall meets lounge corner', onLine(meet(centre('KR'), centre('LR')), centre('LT'))],
  ['Ensuite outer wall meets bathroom corner', onLine(meet(centre('EXT'), centre('BL')), centre('BT'))],
];
for (const [label, e] of TOPO) row(e, 0, 0.003, label, 'topo');

// keep the storage cupboard's pitched "roof": its apex sits the same fraction
// of the way from the hallway wall to the kitchen wall as drawn
const xd = ids.map((id) => WALLS[id].Dref); xd.push(1, TI_PX); // drawing-space solution (px)
{
  const apexX = meet(centre('BS'), centre('SKD')).x;  // HR/SKV are vertical: x = -d
  const r = (ev(apexX, xd) + xd[idx.HR]) / (xd[idx.HR] - xd[idx.SKV]);
  row(add(apexX, evar(idx.HR, 1 - r), evar(idx.SKV, r)), 0, 0.02, 'storage roof shape', 'shape');
}

// stay close to the drawing (weak), with a free global scale
const SIGMA_DRAW = 0.12;
for (const id of ids) row(add(evar(idx[id]), evar(K, -WALLS[id].Dref)), 0, SIGMA_DRAW, `wall ${id}`, 'draw');
row(evar(TIV), TI, 1e-6, 'ti', 'fix');

// --------------------------------------------------------------- 4. solve
function solveLSQ(rows) {
  const N = NV, M = Array.from({ length: N }, () => new Float64Array(N + 1));
  for (const { e, t, w } of rows) {
    const rhs = t - e[NV];
    for (let i = 0; i < N; i++) {
      if (!e[i]) continue;
      for (let j = 0; j < N; j++) M[i][j] += w * e[i] * e[j];
      M[i][N] += w * e[i] * rhs;
    }
  }
  for (let c = 0; c < N; c++) { // Gauss-Jordan, partial pivoting
    let p = c;
    for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < N; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (f) for (let j = c; j <= N; j++) M[r][j] -= f * M[c][j];
    }
  }
  return Array.from({ length: N }, (_, i) => M[i][N] / M[i][i]);
}
const x = solveLSQ(rows);
const k = x[K];


// ------------------------------------------------------------- 5. report
const report = [];
const log = (s) => { report.push(s); console.log(s); };
log(`Scale: ${(1 / k).toFixed(1)} px/m (global), bathroom taken as ${BATH_W} wide x ${BATH_H} deep`);
log('\nRoom dimensions (model vs stated):');
for (const [label, e, t] of DIMS) log(`  ${label.padEnd(28)} ${ev(e, x).toFixed(3)} m   stated ${t.toFixed(2)} m   diff ${((ev(e, x) - t) * 1000).toFixed(0).padStart(4)} mm`);
log('\nJunction closure errors:');
for (const [label, e] of TOPO) log(`  ${label.padEnd(42)} ${(ev(e, x) * 1000).toFixed(1)} mm`);
log('\nWall shift vs. uniformly-scaled drawing:');
let cost = 0;
for (const id of ids) { const s = x[idx[id]] - k * WALLS[id].Dref; cost += s * s; log(`  ${id.padEnd(5)} ${(s * 100).toFixed(1).padStart(6)} cm`); }
log(`  RMS shift: ${(Math.sqrt(cost / ids.length) * 100).toFixed(1)} cm`);

// ====================================================== 6. numeric geometry
// A "line" is {n, c}: points p with n·p = c. Everything below is in metres in
// image orientation (x right, y down), recentred at the end.
const V = (a, b) => [a[0] + b[0], a[1] + b[1]];
const Sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const Sc = (a, s) => [a[0] * s, a[1] * s];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => Sc(a, 1 / len(a));
const lineMeet = (l1, l2) => {
  const [a, b] = l1.n, [c, d] = l2.n, det = a * d - b * c;
  return [(d * l1.c - b * l2.c) / det, (-c * l1.c + a * l2.c) / det];
};
const shift = (l, s) => ({ n: l.n, c: l.c + s });
const faceLine = (id, room, sol = x) => ({ n: WALLS[id].n, c: ev(face(id, room).off, sol) });
const centreLine = (id) => { // true centre line (for external walls: mid-thickness)
  const w = WALLS[id], c = x[idx[id]];
  return { n: w.n, c: w.ext ? c - w.inSide * TE / 2 : c };
};
const outerLine = (id) => ({ n: WALLS[id].n, c: x[idx[id]] - WALLS[id].inSide * TE });
const innerLine = (id) => ({ n: WALLS[id].n, c: x[idx[id]] });

// room polygons (metres + drawing px)
const roomPoly = (room, sol, ti) => {
  const f = ROOMS[room].faces;
  return f.map((id, i) => {
    const j = f[(i + 1) % f.length];
    const save = sol[TIV]; sol[TIV] = ti;
    const p = lineMeet(faceLine(id, room, sol), faceLine(j, room, sol));
    sol[TIV] = save;
    return p;
  });
};
const polyM = {}, polyPx = {};
for (const r of Object.keys(ROOMS)) { polyM[r] = roomPoly(r, x, TI); polyPx[r] = roomPoly(r, xd, TI_PX); }

// the edge of `room` lying on wall `id`, as {A, B} (metres and px)
function roomEdge(room, id) {
  const f = ROOMS[room].faces, i = f.indexOf(id), n = f.length;
  if (i < 0) throw new Error(`${id} does not bound ${room}`);
  const pick = (P) => ({ A: P[(i - 1 + n) % n], B: P[i] });
  return { m: pick(polyM[room]), px: pick(polyPx[room]) };
}
// inward unit normal of a room edge
function inward(room, A, B) {
  const u = unit(Sub(B, A)), nrm = [-u[1], u[0]], cen = centroid(polyM[room]);
  return Math.sign((cen[0] - A[0]) * nrm[0] + (cen[1] - A[1]) * nrm[1]) >= 0 ? nrm : Sc(nrm, -1);
}
function centroid(P) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < P.length; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length], cr = x0 * y1 - x1 * y0;
    a += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr;
  }
  return [cx / (3 * a), cy / (3 * a)];
}
const area = (P) => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);

// ------------------------------------------------------------------ walls
// Each wall = centre-line origin O, direction u, normal n, thickness t and the
// two corner points at each end (on the -n and +n faces). Openings are given as
// distance s along u from O.
const wallsOut = [];
function mkWall(id, kind, O, u, t, start, end) {
  const n = [-u[1], u[0]];
  wallsOut.push({ id, kind, O, u, n, t, start, end, openings: [] });
}
// external ring: mitred corners from inner/outer ring intersections
const R = EXT_RING, nR = R.length;
const innerV = R.map((id, i) => lineMeet(innerLine(id), innerLine(R[(i + 1) % nR])));
const outerV = R.map((id, i) => lineMeet(outerLine(id), outerLine(R[(i + 1) % nR])));
R.forEach((id, i) => {
  const j = (i - 1 + nR) % nR;
  const ci = centreLine(id);
  const a = lineMeet(ci, centreLine(R[j])), b = lineMeet(ci, centreLine(R[(i + 1) % nR]));
  const u = unit(Sub(b, a)), n = [-u[1], u[0]];
  // order the two corners at each end as (-n face, +n face)
  const ord = (p, q) => ((Sub(p, a)[0] * n[0] + Sub(p, a)[1] * n[1]) < (Sub(q, a)[0] * n[0] + Sub(q, a)[1] * n[1]) ? [p, q] : [q, p]);
  mkWall(id, 'ext', a, u, TE, ord(innerV[j], outerV[j]), ord(innerV[i], outerV[i]));
  const rc = centroid(polyM[WALLS[id].room]);
  wallsOut[wallsOut.length - 1].inside = Math.sign((rc[0] - a[0]) * n[0] + (rc[1] - a[1]) * n[1]);
});
// internal walls: centre-line segment P0->P1, extended by e0/e1, square ends
const cl = centreLine, fl = (id) => innerLine(id);
const INTERNAL = [
  ['HL',  lineMeet(cl('HL'), cl('HT')), TI / 2, lineMeet(cl('HL'), fl('BOT')), 0.02],
  ['HR',  lineMeet(cl('HR'), cl('HT')), TI / 2, lineMeet(cl('HR'), fl('BOT')), 0.02],
  ['HT',  lineMeet(cl('HT'), cl('HL')), 0, lineMeet(cl('HT'), cl('HR')), 0],
  ['B12', lineMeet(cl('B12'), fl('TL')), 0.02, lineMeet(cl('HL'), cl('HT')), TI / 2],
  ['BS',  lineMeet(cl('HR'), cl('HT')), TI / 2, lineMeet(cl('BS'), cl('SKD')), TI / 2],
  ['KTL', lineMeet(cl('BS'), cl('SKD')), TI / 2, lineMeet(fl('B2TR'), fl('KR')), 0.03],
  ['SKD', lineMeet(cl('BS'), cl('SKD')), 0, lineMeet(cl('SKD'), cl('SKV')), TI / 2],
  ['SKV', lineMeet(cl('SKD'), cl('SKV')), TI / 2, lineMeet(cl('SKV'), cl('LT')), 0],
  ['LT',  lineMeet(cl('LT'), cl('HR')), 0, lineMeet(cl('LT'), fl('LR')), 0.02],
  ['BT',  lineMeet(cl('BT'), fl('BL')), 0.02, lineMeet(cl('BT'), cl('HL')), 0],
  ['ET',  lineMeet(cl('ET'), cl('ED')), 0, lineMeet(cl('ET'), cl('HL')), 0],
  ['ED',  lineMeet(cl('ED'), fl('EXT')), 0.02, lineMeet(cl('ED'), cl('ET')), 0],
];
for (const [id, P0, e0, P1, e1] of INTERNAL) {
  const u = unit(Sub(P1, P0)), n = [-u[1], u[0]], h = TI / 2;
  const s0 = V(P0, Sc(u, -e0)), s1 = V(P1, Sc(u, e1));
  mkWall(id, 'int', P0, u, TI, [V(s0, Sc(n, -h)), V(s0, Sc(n, h))], [V(s1, Sc(n, -h)), V(s1, Sc(n, h))]);
}
// mitre the ensuite's L-corner (ED/ET) so it is crisp
{
  const ed = wallsOut.find((w) => w.id === 'ED'), et = wallsOut.find((w) => w.id === 'ET');
  const lp = (w, s) => ({ n: w.n, c: w.n[0] * w.O[0] + w.n[1] * w.O[1] + s * TI / 2 });
  // ED runs EXT -> corner, ET runs corner -> HL: matching faces meet
  ed.end = [lineMeet(lp(ed, -1), lp(et, -1)), lineMeet(lp(ed, 1), lp(et, 1))];
  et.start = [...ed.end];
}

// --------------------------------------------------------------- openings
const SHOWER_W = 0.70; // ensuite shower tray 1200 x 700
const OPENINGS = [
  { id: 'entrance',      label: 'Front door',          kind: 'door',    wall: 'BOT',  room: 'hall',    px: [[1061, 1455], [1157, 1455]], width: 0.84, hinge: [1061, 1455], swing: 'hall' },
  { id: 'bed2-door',     label: 'Bedroom 2 door',      kind: 'door',    wall: 'HT',   room: 'hall',    px: [[1077, 606], [1160, 606]],   width: 0.76, hinge: [1077, 606],  swing: 'bed2' },
  { id: 'bed1-door',     label: 'Bedroom 1 door',      kind: 'door',    wall: 'HL',   room: 'hall',    px: [[1017, 753], [1017, 827]],   width: 0.76, hinge: [1017, 753],  swing: 'bed1' },
  { id: 'storage-door',  label: 'Storage door',        kind: 'door',    wall: 'HR',   room: 'storage', px: [[1223, 615], [1223, 694]],   width: 0.60, hinge: [1223, 615],  swing: 'hall' },
  // Measured on site: 87 cm of wall between the lounge's south corner and the door frame
  // (the lounge HR edge starts at that corner). The drawing put it at ~0.48 m.
  { id: 'lounge-door',   label: 'Lounge door',         kind: 'door',    wall: 'HR',   room: 'lounge',  at: 0.87 + 0.76 / 2, width: 0.76, hingeEnd: 'A', swing: 'lounge', measured: true },
  { id: 'ensuite-door',  label: 'Ensuite door',        kind: 'door',    wall: 'ET',   room: 'ensuite', px: [[794, 1016], [896, 1016]],   width: 0.686, hinge: [794, 1016], swing: 'bed1', clearOfB: SHOWER_W + 0.03 },
  { id: 'bathroom-door', label: 'Bathroom door (not drawn on plan – inferred)', kind: 'door', wall: 'HL', room: 'bath', at: 0.48, width: 0.76, hingeEnd: 'A', swing: 'bath', inferred: true },
  // Photos show a wide, plastered opening (no door or frame), ~1.2 m wide and ~2.1 m high.
  { id: 'kitchen-opening', label: 'Kitchen opening',   kind: 'opening', wall: 'LT',   room: 'kitchen', px: [[1455, 709], [1575, 709]], width: 1.20, head: 2.10 },
  // Photos show glazing down to a low threshold with a deep white board.
  { id: 'french-doors',  label: 'French doors',        kind: 'double',  wall: 'LR',   room: 'lounge',  px: [[1758, 1030], [1758, 1237]], swing: 'lounge', sill: 0.12, head: 2.10 },
  // Not drawn on the plan; the listing photo shows a wide Georgian-barred window with silver venetian blind above the sink.
  { id: 'kitchen-window', label: 'Kitchen window (from photos – not on plan)', kind: 'window', wall: 'KR', room: 'kitchen', at: 0.98, width: 1.02, sill: 1.12, head: 2.08, bars: true, blind: true },
  // Matched to Bedroom 2's Georgian-barred 2-casement window dimensions (1.18 m wide, 0.94–2.08 m).
  { id: 'bed1-window',   label: 'Bedroom 1 window',    kind: 'window',  wall: 'EXT',  room: 'bed1',    px: [[464, 930], [551, 1013]],    width: 1.18, sill: 0.94, head: 2.08, bars: true },
  // Photo shows Georgian-barred 2-casement window with grey eyelet curtains & radiator underneath.
  { id: 'bed2-window',   label: 'Bedroom 2 window',    kind: 'window',  wall: 'B2TR', room: 'bed2',    px: [[1300, 149], [1392, 234]],   width: 1.18, sill: 0.94, head: 2.08, bars: true, curtains: true },
  // Photo 5/11 shows Georgian-barred frosted window directly above the basin with a half-lowered black roller blind.
  { id: 'bath-window',   label: 'Bathroom window',     kind: 'window',  wall: 'BL',   room: 'bath',    px: [[752, 1279], [752, 1351]],   sill: 1.18, head: 2.02, frosted: true, bars: true, rollerBlind: 'black' },
];
const projT = (P, A, B) => { const d = Sub(B, A); return ((P[0] - A[0]) * d[0] + (P[1] - A[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]); };
for (const o of OPENINGS) {
  const wall = wallsOut.find((w) => w.id === o.wall);
  const { m, px } = roomEdge(o.room, o.wall);
  const Lm = len(Sub(m.B, m.A)), Lpx = len(Sub(px.B, px.A));
  let centre, width, hingeSign = 0;
  if (o.px) {
    const mid = Sc(V(o.px[0], o.px[1]), 0.5);
    const f = projT(mid, px.A, px.B);
    width = o.width ?? len(Sub(o.px[1], o.px[0])) * (Lm / Lpx);
    // keep clear of a fixture at the B end of the edge (e.g. the ensuite shower)
    const fc = o.clearOfB ? Math.min(f, (Lm - o.clearOfB - width / 2) / Lm) : f;
    centre = V(m.A, Sc(Sub(m.B, m.A), fc));
    if (o.hinge) hingeSign = Math.sign(projT(o.hinge, px.A, px.B) - f) * Math.sign((m.B[0] - m.A[0]) * wall.u[0] + (m.B[1] - m.A[1]) * wall.u[1]);
  } else {
    const ue = unit(Sub(m.B, m.A));
    centre = V(m.A, Sc(ue, o.at));
    width = o.width;
    hingeSign = (o.hingeEnd === 'A' ? -1 : 1) * Math.sign(ue[0] * wall.u[0] + ue[1] * wall.u[1]);
  }
  const s = (centre[0] - wall.O[0]) * wall.u[0] + (centre[1] - wall.O[1]) * wall.u[1];
  let swing = 0;
  if (o.swing) { const c = centroid(polyM[o.swing]); swing = Math.sign((c[0] - centre[0]) * wall.n[0] + (c[1] - centre[1]) * wall.n[1]); }
  const isWin = o.kind === 'window';
  wall.openings.push({
    id: o.id, label: o.label, kind: o.kind, s: +s.toFixed(4), w: +width.toFixed(3),
    y0: o.sill ?? 0, y1: o.head ?? (isWin ? 2.1 : DOOR_H),
    hinge: hingeSign, swing, frosted: !!o.frosted, inferred: !!o.inferred, bars: !!o.bars, blind: !!o.blind, curtains: !!o.curtains,
    ...(o.rollerBlind ? { rollerBlind: o.rollerBlind } : {}),
  });
}
for (const w of wallsOut) w.openings.sort((a, b) => a.s - b.s);

// ----------------------------------------------------------- fixtures
// place(): an object whose back sits against the edge of `room` on `wall`,
// `s` metres along that edge (or fraction f), `gap` off the wall.
function edgeFrame(room, wall) {
  const { m } = roomEdge(room, wall);
  const u = unit(Sub(m.B, m.A)), inn = inward(room, m.A, m.B);
  return { A: m.A, B: m.B, u, inn, L: len(Sub(m.B, m.A)) };
}
const rotOf = (dir) => Math.atan2(dir[0], dir[1]); // local +z (front) -> dir
function place(type, room, wall, { s, f, w, d, h, gap = 0, ...rest }) {
  const E = edgeFrame(room, wall);
  const along = s ?? f * E.L;
  const p = V(V(E.A, Sc(E.u, along)), Sc(E.inn, gap + d / 2));
  return { type, room, pos: p, rot: rotOf(E.inn), w, d, h, ...rest };
}
const pxAlong = (room, wall, P) => { const { px } = roomEdge(room, wall); return projT(P, px.A, px.B); };
const fixtures = [];

// Kitchen (layout from the listing photo): L of light-oak shaker units with a
// black worktop + black upstand, leaving a little wall space at both far ends.
// Hob wall (KTL): small left gap, 5-slot wine rack, built-in oven under hob
// (with integrated oak extractor hood + white ceiling duct boxing above),
// drawer-door unit, and a deeper lower-hanging boiler wall cabinet in the corner.
// Sink wall (KR): corner drawer-door unit, two open appliance bays with oak
// divider/end panels and white backing, sink under the wide Georgian-barred
// window, and a double wall cabinet to the right, leaving space at the lounge end.
{
  const kf = (id) => faceLine(id, 'kitchen');
  const inK = (id, dist) => { const l = kf(id); const E = edgeFrame('kitchen', id); return shift(l, (l.n[0] * E.inn[0] + l.n[1] * E.inn[1]) * dist); };
  const DEP = 0.62, CARC = 0.60, WTOP = 0.91;
  const KT = edgeFrame('kitchen', 'KTL'), KRe = edgeFrame('kitchen', 'KR');
  const leftStart = 0.15; // space to the left of the photo before the angled wall
  const runEnd = Math.min(2.34, KRe.L - 0.36); // space to the right of the photo before the lounge wall
  const endLine = (E, sAlong) => { const p = V(E.A, Sc(E.u, sAlong)); return { n: E.u, c: p[0] * E.u[0] + p[1] * E.u[1] }; };
  const run1 = [lineMeet(kf('KTL'), endLine(KT, leftStart)), lineMeet(kf('KTL'), kf('KR')), lineMeet(inK('KTL', DEP), kf('KR')), lineMeet(inK('KTL', DEP), endLine(KT, leftStart))];
  const run2 = [lineMeet(inK('KTL', DEP), kf('KR')), lineMeet(kf('KR'), endLine(KRe, runEnd)), lineMeet(inK('KR', DEP), endLine(KRe, runEnd)), lineMeet(inK('KR', DEP), inK('KTL', DEP))];
  fixtures.push({ type: 'worktop', room: 'kitchen', poly: run1, h: WTOP }, { type: 'worktop', room: 'kitchen', poly: run2, h: WTOP });
  // Black worktop upstand along both walls
  fixtures.push(place('upstand', 'kitchen', 'KTL', { s: (leftStart + KT.L) / 2, w: KT.L - leftStart, d: 0.022, h: 0.10, y: WTOP }));
  fixtures.push(place('upstand', 'kitchen', 'KR', { s: runEnd / 2, w: runEnd, d: 0.022, h: 0.10, y: WTOP }));
  // which way the unit's local +x points along the run (+1 = away from the run start)
  const xSign = (E) => { const r = rotOf(E.inn); return Math.sign(Math.cos(r) * E.u[0] - Math.sin(r) * E.u[1]); };
  const base = (wall, E, v, a, b, extra = {}) => fixtures.push(place('base', 'kitchen', wall, { s: (a + b) / 2, w: b - a, d: CARC, h: WTOP - 0.04, variant: v, xs: xSign(E), ...extra }));
  const upper = (wall, E, v, a, b, extra = {}) => fixtures.push(place('wallunit', 'kitchen', wall, { s: (a + b) / 2, w: b - a, d: 0.32, h: 0.72, y: 1.45, variant: v, xs: xSign(E), ...extra }));
  const L1 = KT.L;
  // Hob wall (KTL) base & upper units
  base('KTL', KT, 'winerack', leftStart, leftStart + 0.20);
  base('KTL', KT, 'oven', leftStart + 0.20, leftStart + 0.80);
  base('KTL', KT, 'drawerdoor', leftStart + 0.80, L1 - DEP);
  upper('KTL', KT, 'winerack', leftStart, leftStart + 0.20);
  upper('KTL', KT, 'hood', leftStart + 0.20, leftStart + 0.80);
  upper('KTL', KT, 'door', leftStart + 0.80, L1 - 0.67);
  upper('KTL', KT, 'boiler', L1 - 0.67, L1, { d: 0.39, h: 0.80, y: 1.37 });
  // Sink wall (KR) base & upper units
  base('KR', KRe, 'drawerdoor', DEP, DEP + 0.44);
  base('KR', KRe, 'bay', DEP + 0.44, DEP + 1.06, { pipe: true });
  base('KR', KRe, 'bay', DEP + 1.06, runEnd);
  upper('KR', KRe, 'double', 1.54, runEnd);
  // Hob, sink, sockets, switches & curved ceiling spotlight bar
  fixtures.push(place('hob', 'kitchen', 'KTL', { s: leftStart + 0.50, w: 0.58, d: 0.51, h: 0.02, gap: 0.05, y: WTOP }));
  fixtures.push(place('sink', 'kitchen', 'KR', { s: 0.98, w: 0.95, d: 0.50, h: 0.02, gap: 0.06, y: WTOP, xs: -xSign(KRe) }));
  fixtures.push(place('switch', 'kitchen', 'KTL', { s: leftStart + 0.10, w: 0.086, d: 0.012, h: 0.086, y: 1.12 }));
  fixtures.push(place('socket', 'kitchen', 'KR', { s: 0.44, w: 0.086, d: 0.012, h: 0.086, y: 1.05 }));
  fixtures.push(place('switch', 'kitchen', 'KR', { s: 1.84, w: 0.086, d: 0.012, h: 0.086, y: 1.10 }));
  fixtures.push(place('switch', 'kitchen', 'KR', { s: 1.96, w: 0.086, d: 0.012, h: 0.086, y: 1.10 }));
  fixtures.push(place('socket', 'kitchen', 'KR', { s: 2.15, w: 0.146, d: 0.012, h: 0.086, y: 1.10 }));
  fixtures.push(place('socket', 'kitchen', 'KR', { s: 1.38, w: 0.086, d: 0.012, h: 0.086, y: 0.55 }));
  fixtures.push(place('socket', 'kitchen', 'KR', { s: 2.12, w: 0.086, d: 0.012, h: 0.086, y: 0.55 }));
  const kc = centroid(polyM.kitchen);
  fixtures.push({ type: 'spotbar', room: 'kitchen', pos: kc, rot: rotOf(KRe.u), w: 0.72, d: 0.18, h: 0.05, y: CEILING });
  // Under-cabinet & extractor hood warm task light points along KTL (hob run) and KR (sink/cabinet run)
  fixtures.push(place('undercablight', 'kitchen', 'KTL', { s: (leftStart + L1) / 2, w: 0.8, d: 0.30, h: 0.02, y: 1.42 }));
  fixtures.push(place('undercablight', 'kitchen', 'KR', { s: (1.54 + runEnd) / 2, w: 0.7, d: 0.30, h: 0.02, y: 1.42 }));
}
// Ensuite (from listing photo 8/11): dark wood-effect vinyl floor, off-white walls & skirting,
// grey glass-mosaic lined shower along HL with raised white tray & white-framed glass enclosure,
// pedestal basin + grey mosaic splashback + filigree shelf + mirror + shaver socket on BT,
// close-coupled WC + twin filigree wall shelves on ED, and enclosed ceiling dome light.
{
  const E = edgeFrame('ensuite', 'HL');
  const BT = edgeFrame('ensuite', 'BT');
  const ED = edgeFrame('ensuite', 'ED');
  // BT edge in ensuite runs HL -> EXT (east -> west); keep basin ~22 cm clear of shower glass (s = 0.70)
  const basinS = 1.16;
  fixtures.push(place('shower', 'ensuite', 'HL', { s: E.L / 2, w: E.L, d: SHOWER_W, h: 2.04 }));
  fixtures.push(place('basin', 'ensuite', 'BT', { s: basinS, w: 0.48, d: 0.40, h: 0.84 }));
  fixtures.push(place('tilepanel', 'ensuite', 'BT', { s: basinS, w: 0.48, d: 0.008, h: 0.22, y: 0.84, mat: 'mosaicGrey', name: 'Basin mosaic splashback' }));
  fixtures.push(place('wallshelf', 'ensuite', 'BT', { s: basinS, w: 0.40, d: 0.11, h: 0.08, y: 1.13, airFresh: true }));
  fixtures.push(place('mirror', 'ensuite', 'BT', { s: basinS, w: 0.42, d: 0.01, h: 0.46, y: 1.32 }));
  fixtures.push(place('vanitylight', 'ensuite', 'BT', { s: basinS, w: 0.40, d: 0.08, h: 0.05, y: 1.85 }));
  fixtures.push(place('shaver', 'ensuite', 'BT', { s: basinS + 0.44, w: 0.086, d: 0.014, h: 0.146, y: 1.56 }));
  // Close-coupled WC + twin white filigree shelves on ED diagonal wall
  const wcS = ED.L * 0.56;
  fixtures.push(place('toilet', 'ensuite', 'ED', { s: wcS, w: 0.38, d: 0.65, h: 0.82 }));
  fixtures.push(place('wallshelf', 'ensuite', 'ED', { s: wcS, w: 0.68, d: 0.13, h: 0.08, y: 1.42 }));
  fixtures.push(place('wallshelf', 'ensuite', 'ED', { s: wcS, w: 0.68, d: 0.13, h: 0.08, y: 1.76 }));
  // Main enclosed ceiling light + IP44 shower ceiling light
  const shPos = place('shower', 'ensuite', 'HL', { s: E.L / 2, w: E.L, d: SHOWER_W, h: 2.04 }).pos;
  fixtures.push({ type: 'domelight', room: 'ensuite', pos: centroid(polyM.ensuite), w: 0.28, d: 0.28, h: 0.08, y: CEILING });
  fixtures.push({ type: 'domelight', room: 'ensuite', pos: shPos, w: 0.18, d: 0.18, h: 0.05, y: CEILING, small: true });
}
// Bathroom (from listing photo 5/11): dark wood-effect vinyl floor, off-white walls & skirting,
// white panelled bath along BOT with grab handle, twin taps & glossy white mini-brick tile surround,
// low boxed pipework ledge along BL, pedestal basin + mini-brick splashback directly under Georgian
// frosted window (black roller blind), close-coupled WC + stoneware brush, frameless mirror &
// square extractor fan above WC, shaver socket + chrome ladder towel radiator on BT wall.
{
  const BL = edgeFrame('bath', 'BL');   // runs BOT (south) -> BT (north), L ≈ 1.715 m
  const BOT = edgeFrame('bath', 'BOT'); // runs HL (east) -> BL (west), L ≈ 2.14 m
  const BT = edgeFrame('bath', 'BT');   // runs BL (west) -> HL (east), L ≈ 2.14 m
  const bathL = 1.80, bathD = 0.72;
  const sB = Sub(BOT.B, BOT.A)[0] < 0 ? BOT.L - bathL / 2 : bathL / 2; // bath against BL (west) wall
  fixtures.push(place('bath', 'bath', 'BOT', { s: sB, w: bathL, d: bathD, h: 0.56 }));
  // Glossy white mini-brick tile surround along both walls of the bath (y = 0.55..1.03 m)
  fixtures.push(place('tilepanel', 'bath', 'BOT', { s: sB, w: bathL, d: 0.008, h: 0.48, y: 0.55, mat: 'tileMiniBrick', name: 'Bath side tiles' }));
  fixtures.push(place('tilepanel', 'bath', 'BL', { s: bathD / 2, w: bathD, d: 0.008, h: 0.48, y: 0.55, mat: 'tileMiniBrick', name: 'Bath end tiles' }));
  // Low boxed-in pipework ledge along BL from bath edge (0.72) to BT corner
  const ledgeLen = BL.L - bathD;
  fixtures.push(place('pipeledge', 'bath', 'BL', { s: bathD + ledgeLen / 2, w: ledgeLen, d: 0.09, h: 0.14 }));
  // Pedestal basin centered under bath-window (s ≈ 0.965 along BL) + matching white mini-brick splashback
  const basinS = 0.965;
  fixtures.push(place('basin', 'bath', 'BL', { s: basinS, w: 0.46, d: 0.40, h: 0.84, gap: 0.02 }));
  fixtures.push(place('tilepanel', 'bath', 'BL', { s: basinS, w: 0.46, d: 0.008, h: 0.22, y: 0.84, mat: 'tileMiniBrick', name: 'Basin tile splashback' }));
  // Close-coupled WC to the right of the basin + stoneware brush tucked in the BT corner
  const wcS = 1.44;
  fixtures.push(place('toilet', 'bath', 'BL', { s: wcS, w: 0.36, d: 0.65, h: 0.82, gap: 0.03, airFresh: true }));
  fixtures.push(place('toiletbrush', 'bath', 'BL', { s: BL.L - 0.065, w: 0.09, d: 0.09, h: 0.36, y: 0.154, gap: 0.005 }));
  // Frameless mirror to the right of the window (above WC) + chrome vanity bar light + high square extractor fan
  fixtures.push(place('mirror', 'bath', 'BL', { s: 1.455, w: 0.40, d: 0.01, h: 0.46, y: 1.41 }));
  fixtures.push(place('vanitylight', 'bath', 'BL', { s: 1.455, w: 0.38, d: 0.08, h: 0.05, y: 1.93 }));
  fixtures.push(place('extractor', 'bath', 'BL', { s: 1.455, w: 0.16, d: 0.032, h: 0.16, y: 2.08 }));
  // Shaver socket & chrome heated ladder towel radiator on BT (right wall in photo 5/11)
  fixtures.push(place('shaver', 'bath', 'BT', { s: 0.24, w: 0.086, d: 0.014, h: 0.146, y: 1.62 }));
  fixtures.push(place('towelrail', 'bath', 'BT', { s: 0.88, w: 0.50, d: 0.08, h: 1.12, y: 0.86 }));
  fixtures.push({ type: 'domelight', room: 'bath', pos: centroid(polyM.bath), w: 0.28, d: 0.28, h: 0.08, y: CEILING });
}
// Hallway ceiling lights (two flush ceiling domes along the hallway)
{
  const hc = centroid(polyM.hall);
  const hl = edgeFrame('hall', 'HL');
  const along = unit(Sub(hl.B, hl.A));
  for (const k of [-0.26, 0.26]) {
    fixtures.push({ type: 'domelight', room: 'hall', pos: V(hc, Sc(along, k * hl.L)), w: 0.24, d: 0.24, h: 0.07, y: CEILING });
  }
}
// Lounge/diner details from the viewing photos: radiator beside the French doors,
// two pendant lights, sockets, light switch on the latch side of the door.
{
  const wallById = (id) => wallsOut.find((w) => w.id === id);
  // an opening's extent along a room edge, as [t0, t1] from the edge start
  const span = (room, wallId, openingId) => {
    const w = wallById(wallId), o = w.openings.find((q) => q.id === openingId), E = edgeFrame(room, wallId);
    const t = (sw) => { const p = V(w.O, Sc(w.u, sw)); return (p[0] - E.A[0]) * E.u[0] + (p[1] - E.A[1]) * E.u[1]; };
    return [t(o.s - o.w / 2), t(o.s + o.w / 2)].sort((a, b) => a - b);
  };
  const plate = (type, wall, s, y, w = 0.146) => fixtures.push(place(type, 'lounge', wall, { s, w, d: 0.012, h: 0.086, y }));
  const fd = span('lounge', 'LR', 'french-doors');
  const LRe = edgeFrame('lounge', 'LR');
  const towardsA = fd[0] > LRe.L - fd[1] ? 1 : -1; // radiator on the side with more wall (north, towards the kitchen)
  const radS = towardsA > 0 ? fd[0] - 0.15 - 0.35 : fd[1] + 0.15 + 0.35;
  fixtures.push(place('radiator', 'lounge', 'LR', { s: radS, w: 0.7, d: 0.1, h: 0.6, gap: 0.03, y: 0.15 }));
  plate('socket', 'LR', (fd[1] + LRe.L) / 2, 0.3);
  plate('aerial', 'LR', (fd[1] + LRe.L) / 2 + 0.17, 0.3, 0.086);
  const ld = span('lounge', 'HR', 'lounge-door');
  const HRe = edgeFrame('lounge', 'HR');
  const hingeAtStart = Math.abs(ld[0] - HRe.L) > Math.abs(ld[1] - HRe.L); // lounge door hinges at the south end
  plate('switch', 'HR', hingeAtStart ? ld[1] + 0.12 : ld[0] - 0.12, 1.2, 0.086);
  plate('socket', 'HR', 0.22, 0.3);
  const ko = span('lounge', 'LT', 'kitchen-opening');
  plate('socket', 'LT', ko[0] - 0.4, 0.3);
  const c = centroid(polyM.lounge), along = unit(Sub(HRe.B, HRe.A));
  for (const k of [-0.25, 0.25]) fixtures.push({ type: 'pendant', room: 'lounge', pos: V(c, Sc(along, k * HRe.L)), w: 0.1, d: 0.1, h: 0.45, y: CEILING });
  // Bedroom 2 details from photo: radiator under the window (B2TR), double socket on TL, central ceiling pendant
  const b2w = span('bed2', 'B2TR', 'bed2-window');
  fixtures.push(place('radiator', 'bed2', 'B2TR', { s: (b2w[0] + b2w[1]) / 2, w: 1.10, d: 0.10, h: 0.60, gap: 0.03, y: 0.16 }));
  fixtures.push(place('socket', 'bed2', 'TL', { s: 0.65, w: 0.146, d: 0.012, h: 0.086, y: 0.28 }));
  fixtures.push({ type: 'pendant', room: 'bed2', pos: centroid(polyM.bed2), w: 0.1, d: 0.1, h: 0.26, y: CEILING });
}

// --------------------------------------------------- your furniture (lounge)
// Default arrangement copied from your room-planner screenshot (door wall = the
// hallway wall). Sizes are typical for these pieces (IKEA-style); every item can
// be moved, rotated and resized in the viewer.
const furniture = [];
{
  const HRe = edgeFrame('lounge', 'HR');   // starts at the south-west corner, runs north
  const BOTe = edgeFrame('lounge', 'BOT'); // starts at the south-east corner, runs west
  const [x0, z0] = HRe.A;
  const at = (u, v) => [x0 + u, z0 - v]; // u: metres east of the hallway wall, v: metres north of the front wall
  const west = rotOf([-1, 0]);
  const item = (id, name, type, w, d, h, pos, rot, opts) => furniture.push({ id, name, type, w, d, h, pos, rot, ...(opts ? { opts } : {}) });
  const onWall = (id, name, type, wall, s, w, d, h, gap = 0.01, opts) => { const q = place(type, 'lounge', wall, { s, w, d, h, gap }); item(id, name, type, w, d, h, q.pos, q.rot, opts); };
  const BL = BOTe.L;
  onWall('bookcase-1', 'Glass-door bookcase', 'bookcase-glass', 'BOT', BL - 3.224, 0.80, 0.30, 2.02, 0.01, { books: true, top: 'vase' });
  onWall('bookcase-2', 'Glass-door bookcase', 'bookcase-glass', 'BOT', BL - 2.42, 0.80, 0.30, 2.02, 0.01, { books: true, top: 'basket' });
  onWall('shoe-cabinet', 'Shoe cabinet', 'shoe-cabinet', 'BOT', BL - 1.705, 0.61, 0.30, 1.30, 0.01, { decor: true });
  item('coat-stand', 'Coat stand', 'coat-stand', 0.35, 0.35, 1.80, at(0.24, 0.42), west, { clothes: true });
  onWall('tv-bench', 'TV bench + 65" TV', 'tv-bench', 'HR', 2.60, 1.80, 0.41, 0.53, 0.02, { tv: 65, decor: true });
  onWall('fridge', 'Fridge-freezer', 'fridge', 'HR', HRe.L - 0.06 - 0.30, 0.60, 0.66, 1.86, 0.03);
  item('sofa', 'FRIHETEN sofa-bed (Skiftebo grey)', 'sofa-chaise', 2.30, 1.51, 0.86, at(2.275, 2.05), west, { mainDepth: 0.90, chaiseW: 0.85, chaiseSide: 1, mode: 'sofa' });
  item('side-table', 'Side table', 'nightstand', 0.46, 0.35, 0.70, at(2.62, 3.48), west, { decor: true });
  item('rug-round', 'Round rug', 'rug-round', 1.40, 1.40, 0.01, at(1.25, 2.45), 0, { hidden: true });
  // Lounge: Homaxy fluffy dark grey shaggy rug (160 x 120 cm, 3 cm plush pile) between sofa & TV
  item('rug-shaggy', 'Fluffy dark grey rug', 'rug-shaggy', 1.60, 1.20, 0.03, at(1.28, 2.55), west);
  item('coffee-tables', 'Nest of coffee tables', 'nest-tables', 1.10, 0.50, 0.50, at(1.30, 2.45), west, { decor: true });
  // Plants (pot diameter = w/d, foliage spread in opts):
  //  - fiddle-leaf fig: corner beside the French doors, the brightest spot and out of every walkway
  //  - monstera: far corner beyond the side table, clear of the kitchen opening and the radiator
  //  - snake plant: the 42 cm gap between the TV bench and the fridge; copes with low light
  item('plant-fig', 'Fiddle-leaf fig', 'plant', 0.34, 0.34, 1.55, at(3.30, 0.74), west, { species: 'fiddle', spread: 0.6 });
  item('plant-monstera', 'Monstera', 'plant', 0.38, 0.38, 1.15, at(3.22, 4.16), west, { species: 'monstera', spread: 0.8 });
  item('plant-snake', 'Snake plant', 'plant', 0.26, 0.26, 0.85, at(0.20, 3.71), west, { species: 'snake', spread: 0.3 });
  item('rug-door', 'Striped rug', 'rug-stripe', 0.85, 0.55, 0.01, at(0.32, 1.25), west);
  // Lounge: IKEA BARLAST floor lamp (34 cm base, 30 cm shade, 150 cm tall) beside the sofa & side table
  item('lamp-barlast', 'BARLAST floor lamp', 'floor-lamp-barlast', 0.34, 0.34, 1.50, at(3.16, 3.55), 0);
  // Bedroom 1: UK King ottoman storage bed (166 x 209 x 100 cm; 150 x 200 cm mattress; 151 x 201 x 27 cm storage)
  const TLe = edgeFrame('bed1', 'TL');
  const bed = place('ottoman-bed', 'bed1', 'TL', { s: TLe.L / 2, w: 1.66, d: 2.09, h: 1.00, gap: 0.01 });
  item('bed-ottoman', 'Ottoman bed (King)', 'ottoman-bed', 1.66, 2.09, 1.00, bed.pos, bed.rot, { open: false });
  // Bedroom 1: two IKEA STORKLINTA 2-drawer chests (40 x 50 x 53 cm, dark brown oak) left & right of the bed
  const sideOff = 1.66 / 2 + 0.08 + 0.40 / 2;
  const sideL = place('chest-storklinta', 'bed1', 'TL', { s: TLe.L / 2 - sideOff, w: 0.40, d: 0.50, h: 0.53, gap: 0.01 });
  const sideR = place('chest-storklinta', 'bed1', 'TL', { s: TLe.L / 2 + sideOff, w: 0.40, d: 0.50, h: 0.53, gap: 0.01 });
  item('bedside-left', 'STORKLINTA bedside (left)', 'chest-storklinta', 0.40, 0.50, 0.53, sideL.pos, sideL.rot, { lamp: true });
  item('bedside-right', 'STORKLINTA bedside (right)', 'chest-storklinta', 0.40, 0.50, 0.53, sideR.pos, sideR.rot, { lamp: true });
  // Bedroom 1: IKEA RÅDMANSÖ wardrobe (118 x 64 x 190 cm, brown walnut effect) along wall B12
  const ward = place('wardrobe-radmanso', 'bed1', 'B12', { s: 2.00, w: 1.18, d: 0.64, h: 1.90, gap: 0.02 });
  item('wardrobe-1', 'RÅDMANSÖ wardrobe', 'wardrobe-radmanso', 1.18, 0.64, 1.90, ward.pos, ward.rot);
  // Bedroom 1: IKEA MICKE tall desk (105 x 50 x 140 cm, white) along wall ED (beside the window, facing the room)
  // + IKEA FLINTAN beige office chair with armrests (71 x 71 x 108 cm) facing the desk knee-hole
  const EDe = edgeFrame('bed1', 'ED');
  const desk = place('desk-micke-tall', 'bed1', 'ED', { s: 0.80, w: 1.05, d: 0.50, h: 1.40, gap: 0.02 });
  item('desk-micke', 'MICKE desk + hutch', 'desk-micke-tall', 1.05, 0.50, 1.40, desk.pos, desk.rot);
  const chairPos = V(V(desk.pos, Sc(EDe.inn, 0.65)), Sc(EDe.u, 0.16)); // aligned with desk's left knee-hole, clear of desk footprint
  item('chair-flintan', 'FLINTAN office chair', 'chair-flintan', 0.71, 0.71, 1.08, chairPos, rotOf(Sc(EDe.inn, -1)));
  // Bedroom 1: Monstera floor plant (38 cm pot, 115 cm tall) beside the bright window on wall EXT
  const bedMonstera = place('plant', 'bed1', 'EXT', { s: 2.38, w: 0.38, d: 0.38, h: 1.15, gap: 0.18 });
  item('plant-monstera-bed1', 'Monstera (Bed 1)', 'plant', 0.38, 0.38, 1.15, bedMonstera.pos, bedMonstera.rot, { species: 'monstera', spread: 0.8 });
  // Bedroom 2: 5-drawer dark espresso chest (80 x 39 x 98 cm) along wall B2TR south of the window
  const b2TR = edgeFrame('bed2', 'B2TR');
  const b2Chest = place('chest-5drawer', 'bed2', 'B2TR', { s: 3.12, w: 0.80, d: 0.39, h: 0.98, gap: 0.02 });
  item('bed2-drawers', '5-drawer chest (Bed 2)', 'chest-5drawer', 0.80, 0.39, 0.98, b2Chest.pos, b2Chest.rot);
  // Bedroom 2: IKEA STORKLINTA chest of 6 drawers (140 x 50 x 75 cm, white) along wall KTL
  const b2Stork6 = place('chest-storklinta-6', 'bed2', 'KTL', { s: 1.35, w: 1.40, d: 0.50, h: 0.75, gap: 0.02 });
  item('bed2-storklinta6', 'STORKLINTA 6-drawer (Bed 2)', 'chest-storklinta-6', 1.40, 0.50, 0.75, b2Stork6.pos, b2Stork6.rot);
  // Bedroom 2: rolling aluminum-frame whiteboard on wheels (switchable 180x90 cm [186x54x188] or 120x90 cm [126x54x181]) along wall B12
  const b2Board = place('whiteboard-rolling', 'bed2', 'B12', { s: 1.25, w: 1.86, d: 0.54, h: 1.88, gap: 0.04 });
  item('bed2-whiteboard', 'Rolling whiteboard (180 cm)', 'whiteboard-rolling', 1.86, 0.54, 1.88, b2Board.pos, b2Board.rot, { size: 180 });
  // Bedroom 2: rolling A-frame TV stand (137 x 59.5 x 113 cm) with mounted 43" 4K PS5 TV along wall TL
  const b2TL = edgeFrame('bed2', 'TL');
  const tvStand = place('tv-stand-aframe', 'bed2', 'TL', { s: 1.48, w: 1.37, d: 0.595, h: 1.13, gap: 0.04 });
  item('bed2-tv-stand', 'Rolling TV stand + 43" TV (Bed 2)', 'tv-stand-aframe', 1.37, 0.595, 1.13, tvStand.pos, tvStand.rot, { tvInches: 43, screen: 'ps5' });
  // Bedroom 2: OSKARSHAMN wing chair (82 x 86 x 99 cm) + storage footstool (57 x 40 x 42 cm), facing the TV stand
  // Colour switchable between red, black and grey
  const chairPosB2 = V(V(tvStand.pos, Sc(b2TL.inn, 2.22)), Sc(b2TL.u, -0.10));
  const stoolPosB2 = V(V(tvStand.pos, Sc(b2TL.inn, 1.44)), Sc(b2TL.u, -0.10));
  const faceStand = rotOf(Sc(b2TL.inn, -1));
  item('bed2-armchair', 'OSKARSHAMN wing chair (Bed 2)', 'wing-chair', 0.82, 0.86, 0.99, chairPosB2, faceStand, { color: 'red' });
  item('bed2-footstool', 'OSKARSHAMN footstool (Bed 2)', 'footstool-storage', 0.57, 0.40, 0.42, stoolPosB2, faceStand, { color: 'red' });
  // Bedroom 2: white 2-door sliding wardrobe (117 x 55 x 176 cm) along wall B2TR north of the window & curtains
  const b2Ward = place('wardrobe-sliding', 'bed2', 'B2TR', { s: 0.72, w: 1.17, d: 0.55, h: 1.76, gap: 0.02 });
  item('bed2-wardrobe', 'Sliding wardrobe (Bed 2)', 'wardrobe-sliding', 1.17, 0.55, 1.76, b2Ward.pos, b2Ward.rot, { open: false });
  // Bedroom 2: light-oak & white electric standing desk (120 x 60 x 75 cm) by the bright window (clear of radiator)
  // paired with the AndaSeat Kaiser 3 Regular gaming chair (69 x 69 x 128 cm)
  const b2Desk = place('desk-standing', 'bed2', 'B2TR', { s: 2.04, w: 1.20, d: 0.60, h: 0.75, gap: 0.16 });
  item('bed2-desk', 'Standing desk (Bed 2)', 'desk-standing', 1.20, 0.60, 0.75, b2Desk.pos, b2Desk.rot);
  const kaiserPos = V(b2Desk.pos, Sc(b2TR.inn, 0.69));
  item('bed2-kaiser3', 'AndaSeat Kaiser 3 (Bed 2)', 'chair-kaiser3', 0.69, 0.69, 1.28, kaiserPos, rotOf(Sc(b2TR.inn, -1)));
  // foldable gym bench (114.3 x 42.5 x 44 cm open, 78 x 42.5 x 23.5 cm folded), backrest end against the TL wall
  // between the wing chair and the wardrobe; its position comes from data/layout-overrides.json
  item('bed2-bench', 'Foldable gym bench (Bed 2)', 'gym-bench', 0.425, 1.143, 0.44, [-0.9233, -2.5613], -2.35619, { open: true });
}

// ------------------------------------------------------- recentre + write
const allPts = [...outerV];
const minX = Math.min(...allPts.map((p) => p[0])), maxX = Math.max(...allPts.map((p) => p[0]));
const minY = Math.min(...allPts.map((p) => p[1])), maxY = Math.max(...allPts.map((p) => p[1]));
const C0 = [(minX + maxX) / 2, (minY + maxY) / 2];
const r4 = (v) => +v.toFixed(4);
const P = (p) => [r4(p[0] - C0[0]), r4(p[1] - C0[1])];
const D = (v) => [r4(v[0]), r4(v[1])];

const ROOM_INFO = {
  bed1:    { name: 'Bedroom 1',    imp: "14'11\" x 14'6\"", met: '4.55 m x 4.42 m', floor: 'carpetGrey', plan: '#f1e7ad', skirting: true },
  bed2:    { name: 'Bedroom 2',    imp: "13'9\" x 13'5\"",  met: '4.20 m x 4.08 m', floor: 'carpetGrey', plan: '#f1e7ad', skirting: true, finish: { default: 'paintOffWhite' } },
  kitchen: { name: 'Kitchen',      imp: "9'2\" x 8'5\"",    met: '2.79 m x 2.57 m', floor: 'vinylDark',  plan: '#faf3e3', finish: { default: 'paintGrey' } },
  storage: { name: 'Storage',      imp: '',                 met: '',                floor: 'oak',        plan: '#c3c5c2' },
  hall:    { name: 'Hallway',      imp: "17'10\" x 4'0\"",  met: '5.44 m x 1.22 m', floor: 'oak',        plan: '#c7b192', skirting: true },
  lounge:  { name: 'Lounge/Diner', imp: "15'0\" x 11'10\"", met: '4.57 m x 3.61 m', floor: 'carpetGrey', plan: '#fbf4e4', skirting: true, finish: { default: 'paintGrey', HR: 'wallpaper' } },
  ensuite: { name: 'Ensuite',      imp: "8'0\" x 4'0\"",    met: '2.43 m x 1.21 m', floor: 'vinylDark',  plan: '#b8dbe2', skirting: true, finish: { default: 'paintOffWhite' } },
  bath:    { name: 'Bathroom',     imp: "7'0\" x 5'8\"",    met: '2.13 m x 1.73 m', floor: 'vinylDark',  plan: '#b8dbe2', skirting: true, finish: { default: 'paintOffWhite' } },
};
const DIM_ROOM = (label) => ({ Lounge: 'lounge', Hallway: 'hall', Bathroom: 'bath', Ensuite: 'ensuite', Bedroom: label.startsWith('Bedroom 1') ? 'bed1' : 'bed2', Kitchen: 'kitchen' })[label.split(/[ /]/)[0]];
const rooms = Object.keys(ROOMS).map((id) => {
  const poly = polyM[id];
  return {
    id, ...ROOM_INFO[id], poly: poly.map(P), label: P(centroid(poly)), area: +area(poly).toFixed(2),
    // wall edges in polygon order: edge i lies on wall faces[i]
    edges: ROOMS[id].faces.map((wall, i) => ({ wall, a: P(poly[(i - 1 + poly.length) % poly.length]), b: P(poly[i]) })),
    checks: DIMS.filter(([l]) => DIM_ROOM(l) === id).map(([l, e, t]) => ({ what: l, stated: t, model: +ev(e, x).toFixed(3) })),
  };
});
const outObj = (o) => {
  const r = { ...o };
  if (o.pos) r.pos = P(o.pos);
  if (o.poly) r.poly = o.poly.map(P);
  if (typeof o.rot === 'number') r.rot = r4(o.rot);
  return r;
};
const plan = {
  meta: {
    source: 'assets/floorplan-reference.png',
    generatedBy: 'tools/fit-plan.mjs',
    units: 'metres; x = right on plan, z = down on plan (towards front door), y = up',
    pxPerMetre: +(1 / k).toFixed(2),
    rmsWallShiftCm: +(Math.sqrt(cost / ids.length) * 100).toFixed(1),
    assumptions: [
      'Ceiling height 2.40 m (not on plan)',
      'External walls 250 mm, internal walls 100 mm',
      'Doors 2.04 m high; standard UK leaf widths (762 mm internal, 838 mm front door)',
      'Window sills 0.85 m (bedrooms) / 1.20 m (bathroom), heads 2.10 m',
      'Bathroom door is not drawn on the plan; placed on the hallway wall (the only practical position)',
      'Bathroom read as 2.13 m wide x 1.73 m deep (fits the drawing and the other rooms best)',
      'From your photos: lounge and kitchen finishes, kitchen unit layout, radiator, lights and sockets',
      'Kitchen window is not drawn on the plan; added above the sink from the photos',
      'Kitchen opening widened to ~1.2 m x 2.1 m (plastered, no door) to match the photos',
      'Lounge–hallway door: 87 cm of wall between the corner and the door frame (your measurement)',
    ],
  },
  heights: { ceiling: CEILING, door: DOOR_H },
  outline: { inner: innerV.map(P), outer: outerV.map(P) },
  walls: wallsOut.map((w) => ({ id: w.id, kind: w.kind, O: P(w.O), u: D(w.u), n: D(w.n), t: w.t, inside: w.inside ?? 0, start: w.start.map(P), end: w.end.map(P), openings: w.openings })),
  rooms,
  fixtures: fixtures.map(outObj),
  furniture: furniture.map(outObj),
  overlay: { image: 'assets/floorplan-overlay.png', size: [r4(2336 * k), r4(1512 * k)], centre: P([2336 * k / 2, 1512 * k / 2]) },
  report,
};
const overridesPath = path.join(ROOT, 'data/layout-overrides.json');
if (fs.existsSync(overridesPath)) {
  const ov = JSON.parse(fs.readFileSync(overridesPath, 'utf8'));
  const matched = new Set();
  for (const f of plan.furniture) {
    const s = ov[f.id];
    if (!s) continue;
    matched.add(f.id);
    if (Array.isArray(s.p)) f.pos = s.p.slice();
    if (typeof s.r === 'number') f.rot = s.r;
    if (s.w && s.d && s.h) {
      if (f.opts?.mainDepth) f.opts.mainDepth *= s.d / f.d;
      if (f.opts?.chaiseW) f.opts.chaiseW *= s.w / f.w;
      f.w = s.w; f.d = s.d; f.h = s.h;
    }
    if (typeof s.hidden === 'boolean') f.opts = { ...f.opts, hidden: s.hidden };
    if (s.tv && f.opts?.tv) {
      f.opts = { ...f.opts, tv: s.tv };
      f.name = f.name.replace(/\d+["″]\s*TV/, `${s.tv}" TV`);
    }
    if (typeof s.open === 'boolean' && (f.type === 'ottoman-bed' || f.type === 'wardrobe-sliding' || f.type === 'gym-bench')) f.opts = { ...f.opts, open: s.open };
    if (s.sofaMode && f.type === 'sofa-chaise') f.opts = { ...f.opts, mode: s.sofaMode };
    if (typeof s.lamp === 'boolean' && f.type === 'chest-storklinta') f.opts = { ...f.opts, lamp: s.lamp };
    if (s.boardSize && f.type === 'whiteboard-rolling') {
      f.opts = { ...f.opts, size: s.boardSize };
      f.name = `Rolling whiteboard (${s.boardSize} cm)`;
    }
    if (s.chairColor && (f.type === 'wing-chair' || f.type === 'footstool-storage')) f.opts = { ...f.opts, color: s.chairColor };
  }
  const styleOverrides = {};
  for (const [id, s] of Object.entries(ov)) {
    if (!matched.has(id)) styleOverrides[id] = s;
  }
  if (Object.keys(styleOverrides).length) plan.styleOverrides = styleOverrides;
}
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data/plan.json'), JSON.stringify(plan, null, 1));
const tot = rooms.reduce((s, r) => s + r.area, 0);
console.log(`\nRoom floor areas: ${rooms.map((r) => `${r.name} ${r.area} m²`).join(', ')}`);
console.log(`Total internal floor area: ${tot.toFixed(1)} m²`);
console.log(`Footprint (outer): ${(maxX - minX).toFixed(2)} x ${(maxY - minY).toFixed(2)} m`);
console.log('Wrote data/plan.json');
