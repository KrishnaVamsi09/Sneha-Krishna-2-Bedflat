/**
 * styler.js — unified Scandi Hygge decor & single flat-wide Lights switch.
 *
 * Applies the Scandi Hygge theme across Lounge, Bedroom 1 and Bedroom 2, and
 * provides a single switch (`N`) to turn every light in the flat on or off
 * (pendants, table & floor lamps, TV/desk/bookcase LEDs, kitchen spots and
 * bathroom ceiling lights).
 */
import * as THREE from 'three';
import { buildFurniture } from './furniture.js';
import { SET as LOUNGE } from './lounge-styles.js';
import { SET as BED1 } from './bedroom-styles.js';
import { SET as BED2 } from './office-styles.js';
import { GLOWS, HALOS } from './style-kit.js';

const SETS = [LOUNGE, BED1, BED2];
const STORE = 'flat3d.styles.v2';
const OLD_STORE = 'flat3d.bed1style.v1';
const LAYOUT_STORE = 'flat3d.furniture.v1';
const POOL = 16; // point lights shared across all rooms (guaranteed 1 per room + closest accent lights)

export function createStyler({ plan, M, readOnly = false }) {
  const $ = (s) => document.querySelector(s);
  const setOf = (room) => SETS.find((s) => s.room === room);
  const valid = (set, id) => id === 'plain' || set.styles.some((s) => s.id === id);

  // ---------------------------------------------------------------- state
  let saved = {};
  if (!readOnly) {
    try { saved = JSON.parse(localStorage.getItem(STORE) || 'null') || {}; } catch { saved = {}; }
    if (!saved.rooms) {
      try {
        const old = JSON.parse(localStorage.getItem(OLD_STORE) || 'null');
        if (old) saved = { rooms: { bed1: { style: old.style, paint: old.paint } }, evening: old.evening };
      } catch { /* ignore */ }
    }
  }
  const state = { rooms: {}, evening: !!saved.evening };
  for (const set of SETS) {
    const s = saved.rooms?.[set.room] ?? {};
    state.rooms[set.room] = { style: valid(set, s.style) ? s.style : set.defaultStyle, paint: s.paint !== false };
  }
  const persist = () => { if (readOnly) return; try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode */ } };
  const active = (room) => { const s = state.rooms[room]?.style; return s === 'plain' ? null : s; };

  // ---- wall paint (Bedroom 1 only; Lounge & Bedroom 2 are rented as-is)
  for (const set of SETS.filter((s) => s.paint)) {
    const room = plan.rooms.find((r) => r.id === set.room), mats = set.paint.materials();
    M[set.paint.finish.default] = mats.wall;
    M[set.paint.finish.TL] = mats.feature;
    if (room && !room.finish) room.finish = { ...set.paint.finish };
    set.paint.apply(active(set.room), state.rooms[set.room].paint);
  }

  // ---- Scandi Hygge movable floor pieces join the furniture list
  let savedLayout = {};
  if (!readOnly) { try { savedLayout = JSON.parse(localStorage.getItem(LAYOUT_STORE) || '{}') || {}; } catch { savedLayout = {}; } }
  const planPose = (type) => {
    const def = (plan.furniture ?? []).find((f) => f.type === type);
    if (!def) return null;
    const s = savedLayout[def.id];
    return { pos: Array.isArray(s?.p) ? s.p : def.pos, rot: typeof s?.r === 'number' ? s.r : def.rot, w: def.w, d: def.d, h: def.h, def };
  };
  const styleOverrides = plan.styleOverrides ?? {};
  for (const set of SETS) {
    if ((plan.furniture ?? []).some((f) => f.opts?.styleOf === set.room)) continue;
    const extra = set.styleItems(plan, planPose);
    for (const f of extra) {
      const s = styleOverrides[f.id];
      if (!s) continue;
      if (Array.isArray(s.p)) f.pos = s.p.slice();
      if (typeof s.r === 'number') f.rot = s.r;
      if (s.w && s.d && s.h) { f.w = s.w; f.d = s.d; f.h = s.h; }
      if (typeof s.hidden === 'boolean') f.opts = { ...f.opts, hidden: s.hidden };
    }
    const at = plan.furniture.findIndex((f) => f.id === set.insertAfter);
    plan.furniture.splice(at >= 0 ? at + 1 : plan.furniture.length, 0, ...extra);
  }

  // ---------------------------------------------------- building furniture
  const ownerOf = (def) => (def.opts?.styleOf ? setOf(def.opts.styleOf) : SETS.find((s) => s.dresses(def)));
  const build = (def, F) => { const set = ownerOf(def); return set ? set.build(def, F, active(set.room), buildFurniture) : buildFurniture(def, F); };
  const isActive = (def) => !def.opts?.styleOf || state.rooms[def.opts.styleOf]?.style === def.opts.style;

  let ctx = null;
  const decor = {}, decorKey = {};
  const poseOf = (type) => {
    const it = ctx?.arranger.items.find((i) => i.def.type === type && !i.hidden);
    return it ? { pos: it.pos.slice(), rot: it.rot, w: it.def.w, d: it.def.d, h: it.def.h, def: it.def } : null;
  };
  function rebuildDecor(room, force = false) {
    if (!ctx) return;
    const set = setOf(room);
    const key = state.rooms[room].style + '|' + set.anchors.map((t) => { const p = poseOf(t); return p ? `${p.pos.map((v) => v.toFixed(3))},${p.rot.toFixed(4)},${p.w},${p.d}` : '-'; }).join('|');
    if (!force && key === decorKey[room]) return;
    decorKey[room] = key;
    if (decor[room]) { ctx.scene.remove(decor[room]); decor[room].traverse((o) => o.geometry?.dispose()); }
    decor[room] = set.decor(plan, active(room), { poseOf, F: ctx.arranger.F });
    decor[room].visible = ctx.arranger.group.visible;
    ctx.scene.add(decor[room]);
    lightsDirty = true;
    applyGlow();
  }

  // ---------------------------------------------------------------- the UI
  const SWATCHES = ['#eee6d8', '#d6c3a8', '#d8cbb4', '#f2ebdf', '#c9a476', '#97a48b'];
  function renderPanel() {
    const host = $('#roomStyles');
    if (!host) return;
    host.innerHTML = `
      <section class="lights-section">
        <h2>Flat lights <kbd>N</kbd></h2>
        <div class="seg" role="group" aria-label="Flat lights">
          <button data-lights="off" title="Daylight — all flat lights off (N)">Off</button>
          <button data-lights="on" title="Evening — turn on all flat lights (N)">On</button>
        </div>
        <p class="hint">Turns every light across the entire flat on or off — Lounge, Kitchen, Bedrooms, Bathrooms and Hallway.</p>
      </section>
      <section class="style-section">
        <h2>Theme <span class="muted">all rooms</span></h2>
        <div class="theme-banner">
          <span class="sc-swatch">${SWATCHES.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
          <span class="sc-text"><b>Scandi Hygge</b><span>Soft, light &amp; natural across Lounge, Bedroom 1 &amp; Bedroom 2</span></span>
        </div>
        <div class="hygge-toggles">
          ${SETS.map((s) => `<label class="toggle"><input type="checkbox" data-hygge-room="${s.room}"><span>${s.title} decor</span><kbd>${s.key.toUpperCase()}</kbd></label>`).join('')}
          <label class="toggle"><input type="checkbox" id="optBed1Paint"><span>Paint Bedroom 1 walls <span class="muted">· ask landlord</span></span></label>
        </div>
      </section>`;
    host.querySelectorAll('[data-lights]').forEach((b) =>
      b.addEventListener('click', () => setEvening(b.dataset.lights === 'on')));
    host.querySelectorAll('[data-hygge-room]').forEach((cb) =>
      cb.addEventListener('change', (e) => setStyle(cb.dataset.hyggeRoom, e.target.checked ? 'hygge' : 'plain')));
    host.querySelector('#optBed1Paint')?.addEventListener('change', (e) => {
      state.rooms.bed1.paint = e.target.checked;
      persist();
      BED1.paint.apply(active('bed1'), e.target.checked);
    });
  }
  function syncUI() {
    const host = $('#roomStyles');
    if (host) {
      host.querySelectorAll('[data-lights]').forEach((b) =>
        b.classList.toggle('active', (b.dataset.lights === 'on') === state.evening));
      host.querySelectorAll('[data-hygge-room]').forEach((cb) => {
        cb.checked = state.rooms[cb.dataset.hyggeRoom]?.style === 'hygge';
      });
      const p = host.querySelector('#optBed1Paint');
      if (p) {
        p.checked = state.rooms.bed1.paint;
        p.disabled = state.rooms.bed1.style !== 'hygge';
      }
    }
    document.body.classList.toggle('evening', state.evening);
  }

  /** setStyle(room, id, opts) — toggle a room between 'hygge' and 'plain'. */
  function setStyle(a, b, c) {
    let room = a, id = b, opts = c;
    if (!setOf(a)) { id = a; opts = b; room = BED1.room; }
    const set = setOf(room);
    if (!set || !valid(set, id)) return;
    const changed = id !== state.rooms[room].style;
    state.rooms[room].style = id;
    persist();
    if (changed) {
      set.paint?.apply(active(room), state.rooms[room].paint);
      ctx?.arranger.restyle((def) => ownerOf(def) === set);
      rebuildDecor(room, true);
      lightsDirty = true;
      applyGlow();
    }
    syncUI();
    if (opts?.fly && ctx) viewRoom(room, true);
  }

  /** Dynamic best-view camera spec ({ target: [x, z], dir: [dx, dz] }) for a styled room. */
  function roomView(room) {
    const set = setOf(room);
    return set?.view ? set.view(plan, poseOf) : null;
  }

  /** Fly to a 3/4 view of a room (unless the camera is already looking at it). */
  function viewRoom(room, onlyIfAway = false) {
    const { camera, controls, flyTo, walker, onViewRoom } = ctx;
    if (walker?.isActive()) { walker.goToRoom(room); onViewRoom?.(room); return; }
    const v = roomView(room);
    if (!v) return;
    const t = new THREE.Vector3(v.target[0], 0.75, v.target[1]);
    if (onlyIfAway && controls.target.distanceTo(t) < 1.6 && camera.position.distanceTo(t) < 11) return;
    const dir = new THREE.Vector3(v.dir[0], 0, v.dir[1]).normalize();
    const el = THREE.MathUtils.degToRad(50), dist = 7.9 * THREE.MathUtils.clamp(1.15 / camera.aspect, 1, 1.8);
    flyTo(t.clone().add(new THREE.Vector3(dir.x * Math.cos(el) * dist, Math.sin(el) * dist, dir.z * Math.cos(el) * dist)), t, 900);
    onViewRoom?.(room);
  }

  // ------------------------------------------------------- flat lights
  let lights = null, lightsDirty = true, anchors = [], dayLevels = null;
  const flatGlows = () => { const F = ctx.arranger.F; return [F.shade, F.barlastShade, F.lampBulb, M.bulb, M.bathLight, M.kitchenLed].filter(Boolean); };
  /** Light-emitting materials and glow halos switch cleanly ON or OFF with the single flat light switch. */
  function applyGlow() {
    const on = state.evening;
    for (const m of GLOWS) m.emissiveIntensity = on ? (m.userData.nightGlow ?? m.userData.baseGlow * 3) : 0;
    for (const m of HALOS) m.opacity = on ? m.userData.halo.night : 0;
    if (ctx) for (const m of flatGlows()) { m.userData.baseGlow ??= m.emissiveIntensity; m.emissiveIntensity = on ? m.userData.baseGlow * 3 : 0; }
  }
  const ceilingLights = new THREE.Group();
  ceilingLights.name = 'Ceiling light anchors';
  for (const f of plan.fixtures ?? []) {
    if (!['pendant', 'spotbar', 'domelight', 'vanitylight', 'undercablight'].includes(f.type)) continue;
    const o = new THREE.Object3D();
    if (f.type === 'vanitylight') {
      const r = f.rot ?? 0;
      o.position.set(f.pos[0] + Math.sin(r) * 0.22, (f.y ?? 1.9) - 0.04, f.pos[1] + Math.cos(r) * 0.22);
      o.userData.glow = { power: 0.95, color: 0xfff0d8, range: 3.4 };
    } else if (f.type === 'undercablight') {
      const r = f.rot ?? 0;
      o.position.set(f.pos[0] + Math.sin(r) * 0.16, (f.y ?? 1.42) - 0.06, f.pos[1] + Math.cos(r) * 0.16);
      o.userData.glow = { power: 0.85, color: 0xffd79e, range: 3.2 };
    } else if (f.type === 'domelight') {
      o.position.set(f.pos[0], (f.y ?? plan.heights.ceiling) - 0.24, f.pos[1]);
      o.userData.glow = { power: f.small ? 0.75 : 1.35, color: 0xfff1dc, range: f.small ? 3.2 : 4.6 };
    } else if (f.type === 'spotbar') {
      o.position.set(f.pos[0], (f.y ?? plan.heights.ceiling) - 0.22, f.pos[1]);
      o.userData.glow = { power: 1.4, color: 0xffecd0, range: 4.8 };
    } else {
      o.position.set(f.pos[0], (f.y ?? plan.heights.ceiling) - f.h - 0.12, f.pos[1]);
      o.userData.glow = { power: 0.85, color: 0xffd9a8, range: 3.8 };
    }
    o.userData.room = f.room;
    ceilingLights.add(o);
  }
  function roomIdAt(x, z) {
    for (const r of plan.rooms) {
      let inside = false;
      const poly = r.poly;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
      }
      if (inside) return r.id;
    }
    return null;
  }
  function collectAnchors() {
    anchors = [];
    const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const root of [ctx.arranger.group, ...Object.values(decor)]) root?.traverse((o) => { if (o.userData.glow && visible(o)) anchors.push(o); });
    for (const o of ceilingLights.children) if (!(state.rooms[o.userData.room] && active(o.userData.room))) anchors.push(o);
    lightsDirty = false;
  }
  function setEvening(on) {
    state.evening = !!on;
    persist();
    syncUI();
    applyGlow();
    if (!ctx) return;
    const { sun, hemi, scene, renderer } = ctx;
    dayLevels ??= { sun: sun.intensity, hemi: hemi.intensity, env: scene.environmentIntensity, exp: renderer.toneMappingExposure };
    if (on && !lights) {
      lights = Array.from({ length: POOL }, () => {
        const l = new THREE.PointLight(0xffb46b, 0, 3.2, 2);
        l.castShadow = false;
        scene.add(l);
        return l;
      });
    }
    sun.intensity = on ? 0.16 : dayLevels.sun;
    hemi.intensity = on ? 0.07 : dayLevels.hemi;
    scene.environmentIntensity = on ? 0.14 : dayLevels.env;
    renderer.toneMappingExposure = on ? 1.18 : dayLevels.exp;
    const ceiling = scene.getObjectByName('WalkCeiling');
    if (ceiling) ceiling.material.emissiveIntensity = on ? 0.012 : 0.09;
    lightsDirty = true;
    if (!on && lights) for (const l of lights) l.intensity = 0;
  }
  const tmp = new THREE.Vector3(), focus = new THREE.Vector3();
  function update() {
    if (!ctx || !state.evening || !lights) return;
    if (lightsDirty) collectAnchors();
    focus.copy(ctx.walker?.isActive() ? ctx.camera.position : ctx.controls.target);
    const scored = anchors.map((a) => {
      a.getWorldPosition(tmp);
      const d = tmp.distanceTo(focus) / 3.2;
      const room = a.userData.room ?? roomIdAt(tmp.x, tmp.z);
      return { a, p: tmp.clone(), room, power: a.userData.glow.power, score: a.userData.glow.power / (1 + d * d) };
    });
    // Guarantee every room gets its strongest light first, then fill remaining slots by score
    const bestByRoom = new Map();
    for (const s of scored) {
      if (!s.room) continue;
      const cur = bestByRoom.get(s.room);
      if (!cur || s.power > cur.power) bestByRoom.set(s.room, s);
    }
    const chosen = new Set(bestByRoom.values());
    const rest = scored.filter((s) => !chosen.has(s)).sort((p, q) => q.score - p.score);
    const ranked = [...chosen, ...rest];
    lights.forEach((l, i) => {
      const r = ranked[i];
      if (!r) { l.intensity = 0; return; }
      const g = r.a.userData.glow;
      l.position.copy(r.p);
      l.color.setHex(g.color);
      l.distance = g.range;
      l.intensity = g.power * 2.4;
    });
  }

  // ---------------------------------------------------------------- connect
  function connect(c) {
    ctx = c;
    ctx.scene.add(ceilingLights);
    renderPanel();
    for (const set of SETS) rebuildDecor(set.room, true);
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input[type="text"], input[type="number"], textarea')) return;
      const k = e.key.toLowerCase(), set = SETS.find((s) => s.key === k);
      if (set) setStyle(set.room, state.rooms[set.room].style === 'hygge' ? 'plain' : 'hygge');
      else if (k === 'n') setEvening(!state.evening);
    });
    syncUI();
    applyGlow();
    if (state.evening) setEvening(true);
  }

  return {
    build, isActive, connect, update, setStyle, setEvening, viewRoom, roomView,
    onLayoutChange: () => { for (const set of SETS) rebuildDecor(set.room); lightsDirty = true; },
    onVisibility: (v) => { for (const g of Object.values(decor)) g.visible = v; lightsDirty = true; },
    styleOf: (room) => state.rooms[room]?.style,
    decorGroups: () => Object.values(decor),
    get style() { return state.rooms.bed1.style; },
    get decor() { return decor.bed1 ?? null; },
  };
}
