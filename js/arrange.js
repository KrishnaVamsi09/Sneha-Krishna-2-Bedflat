/**
 * arrange.js — move your furniture around the flat.
 *
 * Click a piece to select it and drag it across the floor. While it's
 * selected you get its distances to the surrounding walls, a red outline if it
 * overlaps a wall, a fitted unit or another piece, rotate/resize/hide controls,
 * and optional snapping flush to walls. The layout is saved in this browser.
 */
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildFurniture, createFurnitureMaterials, footprintParts, isRug, poseItem } from './furniture.js';
import { pointInPoly, wallFootprints } from './flat.js';

const STORE = 'flat3d.furniture.v1';
const SNAP = 0.08; // metres: how close an edge must be to a wall to stick to it
const BLUE = 0x2f8fbf, RED = 0xd64545;

// ------------------------------------------------------------- 2D geometry
const toWorld = (pos, rot, lx, lz) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [pos[0] + lx * c + lz * s, pos[1] - lx * s + lz * c];
};
const partsPolys = (pos, rot, parts) => parts.map(([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => toWorld(pos, rot, x, z)));

/** Separating-axis test for two convex polygons; touching within 5 mm doesn't count. */
function overlap(A, B) {
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1e-9) continue;
      const nx = -(z2 - z1) / len, nz = (x2 - x1) / len;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const [x, z] of A) { const d = x * nx + z * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
      for (const [x, z] of B) { const d = x * nx + z * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      if (a1 <= b0 + 0.005 || b1 <= a0 + 0.005) return false;
    }
  }
  return true;
}

/** Distance along ray o + t·dir to segment ab, or null. */
function raySeg(o, dir, a, b) {
  const ex = b[0] - a[0], ez = b[1] - a[1];
  const den = dir[0] * ez - dir[1] * ex;
  if (Math.abs(den) < 1e-9) return null;
  const wx = a[0] - o[0], wz = a[1] - o[1];
  const t = (wx * ez - wz * ex) / den, u = (wx * dir[1] - wz * dir[0]) / den;
  return t >= -1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? t : null;
}

function resizeDef(def, w, d, h) {
  if (def.opts?.mainDepth) def.opts.mainDepth *= d / def.d;
  if (def.opts?.chaiseW) def.opts.chaiseW *= w / def.w;
  Object.assign(def, { w, d, h });
}
function setTvOnDef(def, inches) {
  def.opts = { ...def.opts, tv: inches };
  if (/\d+["″]\s*TV/.test(def.name)) def.name = def.name.replace(/\d+["″]\s*TV/, `${inches}" TV`);
}
const BOARD_PRESETS = {
  120: { w: 1.26, d: 0.54, h: 1.81 },
  180: { w: 1.86, d: 0.54, h: 1.88 },
};
function setBoardOnDef(def, size) {
  const p = BOARD_PRESETS[size];
  if (!p) return;
  def.opts = { ...def.opts, size };
  Object.assign(def, p);
  def.name = `Rolling whiteboard (${size} cm)`;
}
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------- arranger
export function createArranger({
  scene, camera, renderer, controls, host, plan, textures, flyTo, isBusy, getFlatRoot, getClip, onSelect, readOnly = false,
  build = buildFurniture,   // (def, F) => Group; lets room styles dress pieces (js/styler.js)
  isActive = () => true,    // false = the piece belongs to a style that isn't chosen: not shown, listed or collided
  onChange,                 // called after every layout change
}) {
  const $ = (s) => document.querySelector(s);
  const F = createFurnitureMaterials(textures);
  const group = new THREE.Group();
  group.name = 'Furniture';
  const helpers = new THREE.Group();
  helpers.name = 'Furniture helpers';
  scene.add(group, helpers);

  // rooms with inward wall normals (for snapping and distances)
  const rooms = plan.rooms.map((r) => ({
    ...r,
    walls: r.edges.map((e) => {
      const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      const ed = [(e.b[0] - e.a[0]) / L, (e.b[1] - e.a[1]) / L];
      let n = [-ed[1], ed[0]];
      if (!pointInPoly([(e.a[0] + e.b[0]) / 2 + n[0] * 0.03, (e.a[1] + e.b[1]) / 2 + n[1] * 0.03], r.poly)) n = [ed[1], -ed[0]];
      return { a: e.a, b: e.b, L, ed, n };
    }).filter((w) => w.L > 0.02),
  }));
  const roomAt = (p) => rooms.find((r) => pointInPoly(p, r.poly)) ?? null;

  // fixed obstacles: walls (doorways open), kitchen units, radiator, bathroom fittings
  const fixtureNames = { radiator: 'the radiator', bath: 'the bath', shower: 'the shower', toilet: 'the toilet', basin: 'the basin' };
  const obstacles = [
    ...wallFootprints(plan).map((o) => ({ name: 'a wall', poly: o.poly })),
    ...plan.fixtures.filter((f) => f.type === 'worktop').map((f) => ({ name: 'the kitchen units', poly: f.poly })),
    ...plan.fixtures.filter((f) => fixtureNames[f.type]).map((f) => ({ name: fixtureNames[f.type], poly: partsPolys(f.pos, f.rot ?? 0, [[-f.w / 2, -f.d / 2, f.w / 2, f.d / 2]])[0] })),
  ];

  // ------------------------------------------------------------- items
  let saved = {};
  if (!readOnly) {
    try { saved = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { saved = {}; }
  }
  const items = (plan.furniture ?? []).map((base) => {
    const s = saved[base.id] ?? {};
    const def = clone(base);
    if (s.tv && def.opts?.tv) setTvOnDef(def, s.tv);
    if (typeof s.open === 'boolean' && (def.type === 'ottoman-bed' || def.type === 'wardrobe-sliding' || def.type === 'gym-bench')) def.opts = { ...def.opts, open: s.open };
    if (s.sofaMode && def.type === 'sofa-chaise') def.opts = { ...def.opts, mode: s.sofaMode };
    if (typeof s.lamp === 'boolean' && def.type === 'chest-storklinta') def.opts = { ...def.opts, lamp: s.lamp };
    if (s.boardSize && def.type === 'whiteboard-rolling') setBoardOnDef(def, s.boardSize);
    if (s.chairColor && (def.type === 'wing-chair' || def.type === 'footstool-storage')) def.opts = { ...def.opts, color: s.chairColor };
    if (s.w && s.d && s.h) resizeDef(def, s.w, s.d, s.h);
    const it = { base, def, pos: Array.isArray(s.p) ? s.p.slice() : base.pos.slice(), rot: typeof s.r === 'number' ? s.r : base.rot, hidden: typeof s.hidden === 'boolean' ? s.hidden : !!base.opts?.hidden, obj: null, warn: [] };
    rebuild(it);
    return it;
  });

  function rebuild(it) {
    if (it.obj) { group.remove(it.obj); it.obj.traverse((o) => o.geometry?.dispose()); }
    it.obj = build(it.def, F);
    it.obj.traverse((o) => { o.userData.furnId = it.def.id; });
    poseItem(it.obj, it.pos, it.rot);
    it.obj.visible = shownNow(it);
    group.add(it.obj);
  }
  function shownNow(it) { return !it.hidden && isActive(it.def); }

  function serializeLayout(full = false) {
    const out = {};
    for (const it of items) {
      const sized = it.def.w !== it.base.w || it.def.d !== it.base.d || it.def.h !== it.base.h;
      const tvChanged = it.def.opts?.tv && it.def.opts.tv !== it.base.opts?.tv;
      const isOpenable = it.def.type === 'ottoman-bed' || it.def.type === 'wardrobe-sliding' || it.def.type === 'gym-bench';
      const bedChanged = isOpenable && !!it.def.opts?.open !== !!it.base.opts?.open;
      const sofaChanged = it.def.type === 'sofa-chaise' && (it.def.opts?.mode ?? 'sofa') !== (it.base.opts?.mode ?? 'sofa');
      const lampChanged = it.def.type === 'chest-storklinta' && !!it.def.opts?.lamp !== !!it.base.opts?.lamp;
      const boardChanged = it.def.type === 'whiteboard-rolling' && (it.def.opts?.size ?? 180) !== (it.base.opts?.size ?? 180);
      const isChairSet = it.def.type === 'wing-chair' || it.def.type === 'footstool-storage';
      const chairColChanged = isChairSet && (it.def.opts?.color ?? 'red') !== (it.base.opts?.color ?? 'red');
      const hiddenChanged = it.hidden !== !!it.base.opts?.hidden;
      out[it.def.id] = {
        p: it.pos.map((v) => +v.toFixed(4)),
        r: +it.rot.toFixed(5),
        ...((full && it.hidden) || hiddenChanged ? { hidden: it.hidden } : {}),
        ...(full || sized ? { w: it.def.w, d: it.def.d, h: it.def.h } : {}),
        ...(it.def.opts?.tv && (full || tvChanged) ? { tv: it.def.opts.tv } : {}),
        ...(isOpenable && (full || bedChanged) ? { open: !!it.def.opts?.open } : {}),
        ...(it.def.type === 'sofa-chaise' && (full || sofaChanged) ? { sofaMode: it.def.opts?.mode ?? 'sofa' } : {}),
        ...(it.def.type === 'chest-storklinta' && (full || lampChanged) ? { lamp: !!it.def.opts?.lamp } : {}),
        ...(it.def.type === 'whiteboard-rolling' && (full || boardChanged) ? { boardSize: it.def.opts?.size ?? 180 } : {}),
        ...(isChairSet && (full || chairColChanged) ? { chairColor: it.def.opts?.color ?? 'red' } : {}),
      };
    }
    return out;
  }

  function save() {
    onChange?.();
    if (readOnly) return;
    try { localStorage.setItem(STORE, JSON.stringify(serializeLayout())); } catch { /* private mode etc. */ }
  }

  function collisions(it) {
    if (!shownNow(it) || isRug(it.def)) return [];
    const mine = partsPolys(it.pos, it.rot, footprintParts(it.def));
    const hits = new Set();
    for (const o of obstacles) if (mine.some((P) => overlap(P, o.poly))) hits.add(o.name);
    for (const other of items) {
      if (other === it || !shownNow(other) || isRug(other.def)) continue;
      const theirs = partsPolys(other.pos, other.rot, footprintParts(other.def));
      if (mine.some((P) => theirs.some((Q) => overlap(P, Q)))) hits.add(other.def.name);
    }
    return [...hits];
  }

  function snap(it) {
    const room = roomAt(it.pos);
    if (!room) return;
    const pts = partsPolys(it.pos, it.rot, footprintParts(it.def)).flat();
    const axes = [[Math.cos(it.rot), -Math.sin(it.rot)], [Math.sin(it.rot), Math.cos(it.rot)]];
    const cands = [];
    for (const w of room.walls) {
      if (!axes.some((a) => Math.abs(a[0] * w.ed[1] - a[1] * w.ed[0]) < 0.035)) continue; // not parallel
      const ts = pts.map((p) => (p[0] - w.a[0]) * w.ed[0] + (p[1] - w.a[1]) * w.ed[1]);
      if (Math.max(...ts) < 0.02 || Math.min(...ts) > w.L - 0.02) continue; // not alongside this wall
      const dmin = Math.min(...pts.map((p) => (p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1]));
      if (Math.abs(dmin) < SNAP) cands.push({ dmin, n: w.n });
    }
    cands.sort((p, q) => Math.abs(p.dmin) - Math.abs(q.dmin));
    const used = [];
    for (const c of cands) {
      if (used.some((u) => Math.abs(u.n[0] * c.n[0] + u.n[1] * c.n[1]) > 0.5)) continue;
      it.pos = [it.pos[0] - c.n[0] * c.dmin, it.pos[1] - c.n[1] * c.dmin];
      used.push(c);
      if (used.length === 2) break;
    }
  }

  // ------------------------------------------------- selection visuals
  const outlineMat = new THREE.LineBasicMaterial({ color: BLUE, depthTest: false, transparent: true });
  const fillMat = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.16, depthWrite: false, depthTest: false });
  const dimMat = new THREE.LineDashedMaterial({ color: 0x1f6f95, dashSize: 0.06, gapSize: 0.04, depthTest: false, transparent: true });
  let outline = null;
  const dims = [0, 1, 2, 3].map(() => {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(geo, dimMat);
    line.renderOrder = 32;
    line.frustumCulled = false;
    const el = document.createElement('div');
    el.className = 'dim-label';
    const lab = new CSS2DObject(el);
    helpers.add(line, lab);
    return { line, lab, el };
  });
  const hideDims = () => dims.forEach((d) => { d.line.visible = d.lab.visible = false; });
  hideDims();

  function drawOutline(it, bad) {
    if (outline) { helpers.remove(outline); outline.traverse((o) => o.geometry?.dispose()); outline = null; }
    if (!it) return;
    outline = new THREE.Group();
    for (const P of partsPolys(it.pos, it.rot, footprintParts(it.def))) {
      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(P.map(([x, z]) => new THREE.Vector3(x, 0.03, z))), outlineMat);
      loop.renderOrder = 31;
      const fg = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))));
      fg.rotateX(-Math.PI / 2);
      const fill = new THREE.Mesh(fg, fillMat);
      fill.position.y = 0.025;
      fill.renderOrder = 30;
      outline.add(loop, fill);
    }
    outlineMat.color.setHex(bad ? RED : BLUE);
    fillMat.color.setHex(bad ? RED : BLUE);
    helpers.add(outline);
  }

  function drawDims(it) {
    const room = roomAt(it.pos);
    const { w, d } = it.def;
    const c = Math.cos(it.rot), s = Math.sin(it.rot);
    [[0, d / 2, 0, 1], [0, -d / 2, 0, -1], [w / 2, 0, 1, 0], [-w / 2, 0, -1, 0]].forEach(([lx, lz, dx, dz], i) => {
      const D = dims[i];
      const o = toWorld(it.pos, it.rot, lx, lz);
      const dir = [dx * c + dz * s, -dx * s + dz * c];
      let best = Infinity;
      if (room) for (const wl of room.walls) { const t = raySeg(o, dir, wl.a, wl.b); if (t !== null && t < best) best = t; }
      const show = Number.isFinite(best) && best > 0.005 && best < 8;
      D.line.visible = D.lab.visible = show;
      if (!show) return;
      const e = [o[0] + dir[0] * best, o[1] + dir[1] * best];
      const pa = D.line.geometry.attributes.position;
      pa.setXYZ(0, o[0], 0.035, o[1]);
      pa.setXYZ(1, e[0], 0.035, e[1]);
      pa.needsUpdate = true;
      D.line.computeLineDistances();
      D.lab.position.set((o[0] + e[0]) / 2, 0.06, (o[1] + e[1]) / 2);
      D.el.textContent = best < 1 ? `${Math.round(best * 100)} cm` : `${best.toFixed(2)} m`;
    });
  }

  // ------------------------------------------------------------ the UI
  const bar = $('#furnBar'), barName = $('#fbName'), barWarn = $('#fbWarn'), fbTvRow = $('#fbTvRow'), fbBedRow = $('#fbBedRow'), fbSofaRow = $('#fbSofaRow'), fbLampRow = $('#fbLampRow'), fbBoardRow = $('#fbBoardRow'), fbChairColRow = $('#fbChairColRow'), fbWardRow = $('#fbWardRow'), fbBenchRow = $('#fbBenchRow');
  const inW = $('#fbW'), inD = $('#fbD'), inH = $('#fbH');
  const lists = new Map([...document.querySelectorAll('[data-furn-room]')].map((ul) => [ul.dataset.furnRoom, ul])); // one per room card (js/panel.js)
  let sel = null, snapOn = true;

  // ------------------------------------------------------- undo / redo
  const MAX_HISTORY = 50;
  const undoStack = [];
  const redoStack = [];
  let lastNudge = { id: null, at: 0 };
  const undoBtn = $('#furnUndo');

  function captureSnapshot() {
    return {
      selId: sel?.def.id ?? null,
      items: items.map((it) => ({
        id: it.def.id,
        pos: it.pos.slice(),
        rot: it.rot,
        hidden: it.hidden,
        def: clone(it.def),
      })),
    };
  }
  function syncUndoUI() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
  }
  function pushUndo(snap = captureSnapshot()) {
    undoStack.push(snap);
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack.length = 0;
    syncUndoUI();
  }
  function applySnapshot(snap) {
    for (const s of snap.items) {
      const it = items.find((i) => i.def.id === s.id);
      if (!it) continue;
      const needRebuild =
        it.def.w !== s.def.w || it.def.d !== s.def.d || it.def.h !== s.def.h ||
        it.def.name !== s.def.name || JSON.stringify(it.def.opts ?? {}) !== JSON.stringify(s.def.opts ?? {});
      it.pos = s.pos.slice();
      it.rot = s.rot;
      it.hidden = s.hidden;
      if (needRebuild) {
        it.def = clone(s.def);
        rebuild(it);
      } else {
        poseItem(it.obj, it.pos, it.rot);
        it.obj.visible = shownNow(it);
      }
    }
    const nextSel = snap.selId ? items.find((i) => i.def.id === snap.selId && !i.hidden) : null;
    if (nextSel) sel = nextSel;
    else if (sel && sel.hidden) deselect();
    if (sel) {
      bar.hidden = false;
      barName.textContent = sel.def.name;
      fbTvRow.hidden = !sel.def.opts?.tv;
      fbBedRow.hidden = sel.def.type !== 'ottoman-bed';
      fbSofaRow.hidden = sel.def.type !== 'sofa-chaise';
      fbLampRow.hidden = sel.def.type !== 'chest-storklinta';
      fbBoardRow.hidden = sel.def.type !== 'whiteboard-rolling';
      fbChairColRow.hidden = sel.def.type !== 'wing-chair' && sel.def.type !== 'footstool-storage';
      fbWardRow.hidden = sel.def.type !== 'wardrobe-sliding';
      fbBenchRow.hidden = sel.def.type !== 'gym-bench';
      inW.value = Math.round(sel.def.w * 100);
      inD.value = Math.round(sel.def.d * 100);
      inH.value = Math.round(sel.def.h * 100);
    }
    syncTvUI();
    syncBedUI();
    syncSofaUI();
    syncLampUI();
    syncBoardUI();
    syncChairColUI();
    syncWardUI();
    syncBenchUI();
    save();
    refreshAll();
    syncUndoUI();
  }
  function undo() {
    if (!undoStack.length) return false;
    redoStack.push(captureSnapshot());
    applySnapshot(undoStack.pop());
    return true;
  }
  function redo() {
    if (!redoStack.length) return false;
    undoStack.push(captureSnapshot());
    applySnapshot(redoStack.pop());
    return true;
  }
  undoBtn?.addEventListener('click', () => undo());
  const copyBtn = $('#furnCopy');
  copyBtn?.addEventListener('click', async () => {
    const json = JSON.stringify(serializeLayout(true));
    try {
      await navigator.clipboard.writeText(json);
      const prev = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = prev; }, 1600);
    } catch {
      window.prompt('Copy this layout JSON:', json);
    }
  });

  const tvItem = () => items.find((i) => i.def.opts?.tv);
  const bedItem = () => items.find((i) => i.def.type === 'ottoman-bed');
  const sofaItem = () => items.find((i) => i.def.type === 'sofa-chaise');
  const lampItems = () => items.filter((i) => i.def.type === 'chest-storklinta');
  const boardItem = () => items.find((i) => i.def.type === 'whiteboard-rolling');
  const chairSetItems = () => items.filter((i) => i.def.type === 'wing-chair' || i.def.type === 'footstool-storage');
  const wardItem = () => items.find((i) => i.def.type === 'wardrobe-sliding');
  const benchItem = () => items.find((i) => i.def.type === 'gym-bench');
  function syncTvUI() {
    const tv = tvItem()?.def.opts?.tv;
    document.querySelectorAll('[data-tv]').forEach((b) => b.classList.toggle('active', +b.dataset.tv === tv));
  }
  function syncBedUI() {
    const open = !!bedItem()?.def.opts?.open;
    document.querySelectorAll('[data-bed]').forEach((b) => b.classList.toggle('active', (b.dataset.bed === 'open') === open));
  }
  function syncSofaUI() {
    const mode = sofaItem()?.def.opts?.mode ?? 'sofa';
    document.querySelectorAll('[data-sofa]').forEach((b) => b.classList.toggle('active', b.dataset.sofa === mode));
  }
  function syncLampUI() {
    const chests = lampItems();
    const anyOn = chests.some((i) => !!i.def.opts?.lamp);
    const allOn = chests.length > 0 && chests.every((i) => !!i.def.opts?.lamp);
    document.querySelectorAll('[data-lamps]').forEach((b) => b.classList.toggle('active', b.dataset.lamps === 'on' ? allOn : !anyOn));
    if (sel?.def.type === 'chest-storklinta') {
      const on = !!sel.def.opts?.lamp;
      document.querySelectorAll('[data-lamp]').forEach((b) => b.classList.toggle('active', (b.dataset.lamp === 'on') === on));
    }
  }
  function syncBoardUI() {
    const size = boardItem()?.def.opts?.size ?? 180;
    document.querySelectorAll('[data-board]').forEach((b) => b.classList.toggle('active', +b.dataset.board === size));
  }
  function syncChairColUI() {
    const col = chairSetItems()[0]?.def.opts?.color ?? 'red';
    document.querySelectorAll('[data-chair-col]').forEach((b) => b.classList.toggle('active', b.dataset.chairCol === col));
  }
  function syncWardUI() {
    const open = !!wardItem()?.def.opts?.open;
    document.querySelectorAll('[data-ward]').forEach((b) => b.classList.toggle('active', (b.dataset.ward === 'open') === open));
  }
  function syncBenchUI() {
    const open = benchItem()?.def.opts?.open !== false;
    document.querySelectorAll('[data-bench]').forEach((b) => b.classList.toggle('active', (b.dataset.bench === 'open') === open));
  }
  function setBenchOpen(open) {
    const it = benchItem();
    if (!it || (it.def.opts?.open !== false) === !!open) return;
    pushUndo();
    it.def.opts = { ...it.def.opts, open: !!open };
    rebuild(it);
    syncBenchUI();
    save();
    refreshAll();
  }
  function setTvSize(inches) {
    const it = tvItem();
    if (!it || it.def.opts.tv === inches) return;
    pushUndo();
    setTvOnDef(it.def, inches);
    rebuild(it);
    if (sel === it) barName.textContent = it.def.name;
    syncTvUI();
    save();
    refreshAll();
  }
  function setBedOpen(open) {
    const it = bedItem();
    if (!it || !!it.def.opts?.open === !!open) return;
    pushUndo();
    it.def.opts = { ...it.def.opts, open: !!open };
    rebuild(it);
    syncBedUI();
    save();
    refreshAll();
  }
  function setSofaMode(mode) {
    const it = sofaItem();
    if (!it || (it.def.opts?.mode ?? 'sofa') === mode) return;
    pushUndo();
    it.def.opts = { ...it.def.opts, mode };
    rebuild(it);
    syncSofaUI();
    save();
    refreshAll();
  }
  function setBedsideLamps(on, target = null) {
    const listToSet = target ? [target] : lampItems();
    if (!listToSet.some((i) => !!i.def.opts?.lamp !== !!on)) return;
    pushUndo();
    for (const it of listToSet) {
      it.def.opts = { ...it.def.opts, lamp: !!on };
      rebuild(it);
    }
    syncLampUI();
    save();
    refreshAll();
  }
  function setBoardSize(size) {
    const it = boardItem();
    if (!it || (it.def.opts?.size ?? 180) === size) return;
    pushUndo();
    setBoardOnDef(it.def, size);
    rebuild(it);
    if (sel === it) {
      barName.textContent = it.def.name;
      inW.value = Math.round(it.def.w * 100);
      inD.value = Math.round(it.def.d * 100);
      inH.value = Math.round(it.def.h * 100);
    }
    syncBoardUI();
    save();
    refreshAll();
  }
  function setChairColor(color) {
    const set = chairSetItems();
    if (!set.some((i) => (i.def.opts?.color ?? 'red') !== color)) return;
    pushUndo();
    for (const it of set) {
      it.def.opts = { ...it.def.opts, color };
      rebuild(it);
    }
    syncChairColUI();
    save();
    refreshAll();
  }
  function setWardOpen(open) {
    const it = wardItem();
    if (!it || !!it.def.opts?.open === !!open) return;
    pushUndo();
    it.def.opts = { ...it.def.opts, open: !!open };
    rebuild(it);
    syncWardUI();
    syncBenchUI();
    save();
    refreshAll();
  }
  document.querySelectorAll('[data-tv]').forEach((b) => b.addEventListener('click', () => setTvSize(+b.dataset.tv)));
  document.querySelectorAll('[data-bed]').forEach((b) => b.addEventListener('click', () => setBedOpen(b.dataset.bed === 'open')));
  document.querySelectorAll('[data-sofa]').forEach((b) => b.addEventListener('click', () => setSofaMode(b.dataset.sofa)));
  document.querySelectorAll('[data-lamps]').forEach((b) => b.addEventListener('click', () => setBedsideLamps(b.dataset.lamps === 'on')));
  document.querySelectorAll('[data-lamp]').forEach((b) => b.addEventListener('click', () => sel?.def.type === 'chest-storklinta' && setBedsideLamps(b.dataset.lamp === 'on', sel)));
  document.querySelectorAll('[data-board]').forEach((b) => b.addEventListener('click', () => setBoardSize(+b.dataset.board)));
  document.querySelectorAll('[data-chair-col]').forEach((b) => b.addEventListener('click', () => setChairColor(b.dataset.chairCol)));
  document.querySelectorAll('[data-ward]').forEach((b) => b.addEventListener('click', () => setWardOpen(b.dataset.ward === 'open')));
  document.querySelectorAll('[data-bench]').forEach((b) => b.addEventListener('click', () => setBenchOpen(b.dataset.bench === 'open')));

  function renderList() {
    const at = document.activeElement?.closest?.('[data-furn]'), refocus = at && [at.dataset.furn, document.activeElement.tagName];
    for (const ul of lists.values()) ul.innerHTML = '';
    for (const it of items) {
      if ((readOnly && it.hidden) || !isActive(it.def)) continue;
      const li = document.createElement('li');
      li.dataset.furn = it.def.id;
      li.className = (it === sel ? 'sel ' : '') + (it.warn.length ? 'bad' : '');
      li.title = readOnly ? 'Zoom to this piece' : it.warn.length ? `Overlaps ${it.warn.join(', ')}` : 'Select and zoom to this piece';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !it.hidden;
      cb.title = 'Show / hide';
      cb.setAttribute('aria-label', `Show ${it.def.name}`);
      cb.addEventListener('click', (e) => e.stopPropagation());
      cb.addEventListener('change', () => setHidden(it, !cb.checked));
      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'fname';
      name.textContent = it.def.name.replace(/ \(Bed \d\)$/, ''); // it's listed under its room
      const size = document.createElement('span');
      size.className = 'fsize';
      size.textContent = `${Math.round(it.def.w * 100)}×${Math.round(it.def.d * 100)}`;
      li.append(cb, name, size);
      li.addEventListener('click', () => {
        if (readOnly) { onSelect?.(); focusOn(it); return; }
        if (it.hidden) setHidden(it, false);
        select(it);
        focusOn(it);
      });
      const room = roomAt(it.pos) ?? roomAt(it.base.pos);
      (lists.get(room?.id) ?? lists.values().next().value)?.appendChild(li);
      if (refocus?.[0] === it.def.id) li.querySelector(refocus[1])?.focus({ preventScroll: true });
    }
  }

  function refreshAll() {
    for (const it of items) it.warn = collisions(it);
    if (sel) {
      drawOutline(sel, sel.warn.length > 0);
      drawDims(sel);
      barWarn.textContent = sel.warn.length ? `⚠ Overlaps ${sel.warn.join(', ')}` : isRug(sel.def) ? 'Rugs can go under furniture' : '✓ Fits';
      barWarn.classList.toggle('bad', sel.warn.length > 0);
    }
    renderList();
  }
  // light-weight refresh while dragging (only the selected piece)
  function refreshSel() {
    poseItem(sel.obj, sel.pos, sel.rot);
    sel.warn = collisions(sel);
    drawOutline(sel, sel.warn.length > 0);
    drawDims(sel);
    barWarn.textContent = sel.warn.length ? `⚠ Overlaps ${sel.warn.join(', ')}` : isRug(sel.def) ? 'Rugs can go under furniture' : '✓ Fits';
    barWarn.classList.toggle('bad', sel.warn.length > 0);
  }

  function select(it) {
    onSelect?.();
    sel = it;
    bar.hidden = false;
    barName.textContent = it.def.name;
    fbTvRow.hidden = !it.def.opts?.tv;
    fbBedRow.hidden = it.def.type !== 'ottoman-bed';
    fbSofaRow.hidden = it.def.type !== 'sofa-chaise';
    fbLampRow.hidden = it.def.type !== 'chest-storklinta';
    fbBoardRow.hidden = it.def.type !== 'whiteboard-rolling';
    fbChairColRow.hidden = it.def.type !== 'wing-chair' && it.def.type !== 'footstool-storage';
    fbWardRow.hidden = it.def.type !== 'wardrobe-sliding';
    fbBenchRow.hidden = it.def.type !== 'gym-bench';
    inW.value = Math.round(it.def.w * 100);
    inD.value = Math.round(it.def.d * 100);
    inH.value = Math.round(it.def.h * 100);
    syncTvUI();
    syncBedUI();
    syncSofaUI();
    syncLampUI();
    syncBoardUI();
    syncChairColUI();
    syncWardUI();
    syncBenchUI();
    refreshAll();
  }
  function deselect() {
    sel = null;
    bar.hidden = true;
    drawOutline(null);
    hideDims();
    renderList();
  }
  function setHidden(it, hidden) {
    if (it.hidden === !!hidden) return;
    pushUndo();
    it.hidden = hidden;
    it.obj.visible = shownNow(it);
    if (hidden && sel === it) deselect();
    save();
    refreshAll();
  }
  function rotate(deg) {
    if (!sel) return;
    pushUndo();
    let r = sel.rot + THREE.MathUtils.degToRad(deg);
    r = Math.atan2(Math.sin(r), Math.cos(r));
    sel.rot = Math.abs(r) < 1e-6 ? 0 : r;
    if (snapOn) snap(sel);
    refreshSel();
    save();
    refreshAll();
  }
  function focusOn(it) {
    const target = new THREE.Vector3(it.pos[0], 0.4, it.pos[1]);
    const off = camera.position.clone().sub(controls.target).normalize();
    if (off.y < 0.5) { off.y = 0.75; off.normalize(); }
    // If a wall would hide the piece from here, swing round to the nearest side it can be seen from
    const room = roomAt(it.pos), flat = Math.hypot(off.x, off.z), az = Math.atan2(off.x, off.z);
    const clear = (a) => {
      for (let s = 0.1; 0.4 + off.y * s < 2.4; s += 0.1) if (roomAt([target.x + Math.sin(a) * flat * s, target.z + Math.cos(a) * flat * s]) !== room) return false;
      return true;
    };
    const turn = room && flat > 0.01 ? [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180].map((d) => az + d * Math.PI / 180).find(clear) : az;
    if (turn !== undefined) { off.x = Math.sin(turn) * flat; off.z = Math.cos(turn) * flat; }
    const dist = Math.max(3.5, Math.max(it.def.w, it.def.d) * 2.4);
    flyTo(target.clone().add(off.multiplyScalar(dist)), target, 700);
  }

  bar.querySelectorAll('[data-rot]').forEach((b) => b.addEventListener('click', () => rotate(+b.dataset.rot)));
  $('#fbHide').addEventListener('click', () => sel && setHidden(sel, true));
  $('#fbDone').addEventListener('click', deselect);
  for (const inp of [inW, inD, inH]) {
    inp.addEventListener('change', () => {
      if (!sel) return;
      const cm = (el, fallback) => THREE.MathUtils.clamp(parseFloat(el.value) || fallback * 100, 2, 500) / 100;
      const nw = cm(inW, sel.def.w), nd = cm(inD, sel.def.d), nh = cm(inH, sel.def.h);
      if (nw !== sel.def.w || nd !== sel.def.d || nh !== sel.def.h) pushUndo();
      resizeDef(sel.def, nw, nd, nh);
      rebuild(sel);
      inW.value = Math.round(sel.def.w * 100); inD.value = Math.round(sel.def.d * 100); inH.value = Math.round(sel.def.h * 100);
      refreshSel();
      save();
      refreshAll();
    });
  }

  // ------------------------------------------------------- pointer input
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.004);
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function setRay(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  function itemAt(e) {
    if (!group.visible) return null;
    setRay(e);
    const hit = ray.intersectObjects([group, getFlatRoot()], true).find((h) => shown(h.object) && h.point.y <= getClip() + 0.01);
    const id = hit?.object.userData.furnId;
    return id ? items.find((i) => i.def.id === id) : null;
  }
  const floorPoint = (e) => { setRay(e); const p = new THREE.Vector3(); return ray.ray.intersectPlane(floor, p) ? p : null; };

  let drag = null, downAt = null, hoverQueued = null;
  host.addEventListener('pointerdown', (e) => {
    if (readOnly || e.target !== renderer.domElement || e.button !== 0 || isBusy()) return;
    const it = itemAt(e);
    if (!it) { downAt = [e.clientX, e.clientY]; return; }
    e.stopPropagation(); // keep the camera still while moving furniture
    e.preventDefault();
    if (sel !== it) select(it);
    const p = floorPoint(e);
    if (!p) return;
    drag = { id: e.pointerId, off: [it.pos[0] - p.x, it.pos[1] - p.z], pos0: it.pos.slice(), snap: captureSnapshot() };
    controls.enabled = false;
    host.classList.add('dragging');
  }, true);

  window.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const p = floorPoint(e);
      if (!p) return;
      sel.pos = [p.x + drag.off[0], p.z + drag.off[1]];
      if (snapOn && !e.altKey) snap(sel);
      refreshSel();
      return;
    }
    if (readOnly || e.buttons || e.target !== renderer.domElement) return;
    if (!hoverQueued) requestAnimationFrame(() => { host.classList.toggle('over-furniture', !isBusy() && !!itemAt(hoverQueued)); hoverQueued = null; });
    hoverQueued = e;
  });

  window.addEventListener('pointerup', (e) => {
    if (drag && e.pointerId === drag.id) {
      const moved = Math.hypot(sel.pos[0] - drag.pos0[0], sel.pos[1] - drag.pos0[1]) > 1e-4;
      if (moved) pushUndo(drag.snap);
      drag = null;
      controls.enabled = true;
      host.classList.remove('dragging');
      save();
      refreshAll();
      return;
    }
    if (downAt && sel && e.target === renderer.domElement && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 5) deselect();
    downAt = null;
  });

  // ------------------------------------------------------------ keyboard
  window.addEventListener('keydown', (e) => {
    if (readOnly || e.target.matches('input:not([type="checkbox"]), textarea, select')) return;
    const k = e.key.toLowerCase();
    // Cmd+Z / Ctrl+Z to undo, Cmd+Shift+Z / Ctrl+Shift+Z / Ctrl+Y to redo
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !drag) {
      if (k === 'z' && !e.shiftKey) {
        if (undo()) { e.preventDefault(); e.stopPropagation(); }
        return;
      }
      if ((k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey)) {
        if (redo()) { e.preventDefault(); e.stopPropagation(); }
        return;
      }
    }
    if (!sel || e.metaKey || e.ctrlKey) return;
    const step = e.shiftKey ? 0.1 : 0.01;
    let handled = true;
    if (k === 'q') rotate(e.shiftKey ? 90 : 15);
    else if (k === 'e') rotate(e.shiftKey ? -90 : -15);
    else if (k.startsWith('arrow')) {
      const now = performance.now();
      if (lastNudge.id !== sel.def.id || now - lastNudge.at > 500) pushUndo();
      lastNudge = { id: sel.def.id, at: now };
      const f = new THREE.Vector3();
      camera.getWorldDirection(f);
      f.y = 0;
      f.normalize();
      const r = [-f.z, f.x];
      const [dx, dz] = { arrowup: [f.x, f.z], arrowdown: [-f.x, -f.z], arrowright: r, arrowleft: [-r[0], -r[1]] }[k];
      sel.pos = [sel.pos[0] + dx * step, sel.pos[1] + dz * step];
      refreshSel();
      save();
      refreshAll();
    } else if (k === 'delete' || k === 'backspace') setHidden(sel, true);
    else if (k === 'escape') deselect();
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // ---------------------------------------------------------------- API
  function setVisible(v) {
    group.visible = helpers.visible = v;
    if (!v) deselect();
  }
  function reset() {
    pushUndo();
    try { localStorage.removeItem(STORE); } catch { /* ignore */ }
    for (const it of items) {
      it.def = clone(it.base);
      it.pos = it.base.pos.slice();
      it.rot = it.base.rot;
      it.hidden = !!it.base.opts?.hidden;
      rebuild(it);
    }
    onChange?.();
    deselect();
    syncTvUI();
    syncBedUI();
    syncSofaUI();
    syncLampUI();
    syncBoardUI();
    syncChairColUI();
    syncWardUI();
    syncBenchUI();
    refreshAll();
  }
  /** Rebuild pieces whose look depends on outside state (room styles), and re-check what's shown. */
  function restyle(pred = () => true) {
    for (const it of items) {
      if (pred(it.def)) rebuild(it);
      else it.obj.visible = shownNow(it);
    }
    if (sel && !shownNow(sel)) deselect();
    refreshAll();
  }
  syncTvUI();
  syncBedUI();
  syncSofaUI();
  syncLampUI();
  syncBoardUI();
  syncChairColUI();
  syncWardUI();
  syncBenchUI();
  syncUndoUI();
  refreshAll();
  return { group, items, F, setVisible, setSnap: (v) => { snapOn = v; }, setTvSize, setBedOpen, setSofaMode, setBedsideLamps, setBoardSize, setChairColor, setWardOpen, undo, redo, reset, restyle, deselect, select: (id) => { const it = items.find((i) => i.def.id === id); if (it) select(it); return it; } };
}
