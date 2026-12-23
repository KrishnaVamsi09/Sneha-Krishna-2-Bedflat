/**
 * app.js — the interactive viewer: scene, camera controls, UI, labels,
 * hover info, measuring tool and GLB download.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildFlat, createMaterials, disposeFlat, setDoorOpenness } from './flat.js';
import { makeTextures } from './textures.js';
import { createArranger } from './arrange.js';
import { createWalker } from './walk.js';
import { createStyler } from './styler.js';
import { createPanel } from './panel.js';

const $ = (s) => document.querySelector(s);
const host = $('#viewport');
const fail = (msg) => { const l = $('#loading'); l.textContent = msg; l.classList.add('error'); };
const urlParams = new URLSearchParams(location.search);
const isLocalHost = ['localhost', '127.0.0.1', ''].includes(location.hostname);
const readOnly = urlParams.has('readonly') || (!isLocalHost && !urlParams.has('edit'));
if (readOnly) document.body.classList.add('readonly');
const showSizes = !readOnly; // room measurements are for us, not for visitors
// On this machine only: switch between editing and what visitors to the GitHub page get (?readonly runs the same code as theirs)
if (isLocalHost) {
  $('#modeSwitch').hidden = false;
  document.querySelectorAll('[data-mode]').forEach((b) => {
    const on = (b.dataset.mode === 'viewer') === readOnly;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
    b.addEventListener('click', () => {
      if (on) return;
      const url = new URL(location.href);
      if (readOnly) url.searchParams.delete('readonly'); else url.searchParams.set('readonly', '');
      location.replace(url);
    });
  });
}

let plan;
try {
  plan = await (await fetch('data/plan.json')).json();
} catch (e) {
  fail('Could not load data/plan.json – open this page through the local server (see README.md).');
  throw e;
}
const roomById = Object.fromEntries(plan.rooms.map((r) => [r.id, r]));

// ------------------------------------------------------------- renderer
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (e) {
  fail('WebGL is not available in this browser.');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), plan.heights.ceiling + 0.001);
renderer.clippingPlanes = [clipPlane];
host.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'labels';
host.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

const sun = new THREE.DirectionalLight(0xfff3e2, 2.1);
sun.position.set(3.5, 16, 5.5); // high sun: short wall shadows
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 40 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const hemi = new THREE.HemisphereLight(0xffffff, 0xcdc4b6, 0.55);
scene.add(hemi);

const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.ShadowMaterial({ opacity: 0.13 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.121;
ground.receiveShadow = true;
scene.add(ground);

// ---------------------------------------------------------------- camera
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 300);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, {
  enableDamping: true, dampingFactor: 0.08, screenSpacePanning: false, zoomToCursor: true,
  minDistance: 0.6, maxDistance: 45, maxPolarAngle: Math.PI / 2 - 0.03, rotateSpeed: 0.8,
});
controls.listenToKeyEvents(window);

// The glass panel floats over the scene; --panel-space (css/app.css) is the width it covers, and views are framed beside it.
const panelSpace = () => parseFloat(getComputedStyle(document.body).getPropertyValue('--panel-space')) || 0;
// On phones the panel is a sheet at the bottom instead, so the picture moves up into the gap between it and the bars at the top (100 px).
const panelRise = () => (matchMedia('(max-width: 820px)').matches && !document.body.classList.contains('panel-hidden') ? Math.max(0, $('#panel').offsetHeight - 100) : 0);
let space = 0, shift = 0; // covered width now, and the width the picture is currently centred for (eases to `space`)
let rise = 0, lift = 0; // the same for the covered height
const viewAspect = () => Math.max(0.3, (host.clientWidth - space) / host.clientHeight);
function applyShift() {
  if (shift || lift) camera.setViewOffset(host.clientWidth, host.clientHeight, -shift / 2, lift / 2, host.clientWidth, host.clientHeight);
  else { camera.clearViewOffset(); camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); }
}
function fitDistance(spanV, spanH) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(spanV / 2 / t, spanH / 2 / (t * viewAspect()));
}
const VIEWS = {
  home: () => ({ dir: new THREE.Vector3(0.34, 0.8, 0.55), dist: fitDistance(13.5, 15.5), target: new THREE.Vector3(0, 0.3, 0.2) }),
  top: () => ({ dir: new THREE.Vector3(0, 1, 0.0008), dist: fitDistance(13.4, 13.4), target: new THREE.Vector3(0, 0, 0) }),
};

let fly = null;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function flyTo(pos, target, ms = 900) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, start: performance.now(), ms };
}
function setActiveRoom(id) {
  document.querySelectorAll('#roomBar [data-room-jump]').forEach((b) => {
    const on = b.dataset.roomJump === id;
    b.classList.toggle('active', on);
    if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  });
  panel?.current(id);
}

function setView(name, instant = false) {
  if (name === 'walk') {
    walker.enter();
    return;
  }
  if (walker?.isActive()) walker.exit({ flyHome: false });
  const v = VIEWS[name]();
  const pos = v.target.clone().add(v.dir.normalize().multiplyScalar(v.dist));
  if (instant) { camera.position.copy(pos); controls.target.copy(v.target); controls.update(); } else flyTo(pos, v.target);
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  setActiveRoom(name === 'home' ? 'home' : null);
}
controls.addEventListener('start', () => {
  fly = null;
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
  setActiveRoom(null);
});

// Hand-tuned best elevated 3/4 view for each room (wall-clearance verified at 2.40 m ceiling height).
const ROOM_VIEWS = {
  lounge:  { y: 0.72, el: 48, dist: 7.4 }, // target & dir supplied dynamically by styler.roomView('lounge')
  bed1:    { y: 0.72, el: 48, dist: 7.4 }, // target & dir supplied dynamically by styler.roomView('bed1')
  bed2:    { y: 0.75, el: 50, dist: 7.6 }, // target & dir supplied dynamically by styler.roomView('bed2')
  kitchen: { target: [3.32, -0.58], y: 0.72, dir: [-0.28, 0.96],  el: 56, dist: 5.2 },
  bath:    { target: [-1.11, 4.22], y: 0.60, dir: [0.76, -0.65],  el: 58, dist: 4.6 },
  ensuite: { target: [-1.05, 2.66], y: 0.60, dir: [-0.86, -0.51], el: 62, dist: 4.4 },
  hall:    { target: [0.67, 2.25],  y: 0.60, dir: [0.10, 0.995],  el: 50, dist: 6.2 },
};

function polyBounds(poly) {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
  return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2, size: Math.max(w, d), min: Math.min(w, d) };
}
function focusRoom(id) {
  if (id === 'home') {
    setView('home');
    return;
  }
  const r = roomById[id];
  if (!r) return;
  panel?.open(id);
  if (walker?.isActive()) {
    walker.goToRoom(id);
    setActiveRoom(id);
    return;
  }
  const spec = ROOM_VIEWS[id];
  const dyn = styler?.roomView?.(id);
  if (spec || dyn) {
    const t2 = dyn?.target ?? spec.target ?? r.label;
    const d2 = dyn?.dir ?? spec.dir ?? [0.45, 0.89];
    const target = new THREE.Vector3(t2[0], spec?.y ?? 0.72, t2[1]);
    const dir = new THREE.Vector3(d2[0], 0, d2[1]).normalize();
    const el = THREE.MathUtils.degToRad(spec?.el ?? 50);
    const dist = (spec?.dist ?? 7.5) * THREE.MathUtils.clamp(1.15 / viewAspect(), 1, 1.8);
    flyTo(target.clone().add(new THREE.Vector3(dir.x * Math.cos(el) * dist, Math.sin(el) * dist, dir.z * Math.cos(el) * dist)), target, 850);
  } else {
    const b = polyBounds(r.poly);
    const target = new THREE.Vector3(r.label[0], 0.3, r.label[1]);
    const off = camera.position.clone().sub(controls.target);
    const az = Math.atan2(off.x, off.z), polar = THREE.MathUtils.clamp(Math.atan((b.min * 0.4) / state.wallHeight), 0.22, 0.85);
    const dist = Math.max(5, fitDistance(b.size * 2, b.size * 2));
    flyTo(new THREE.Vector3(target.x + dist * Math.sin(polar) * Math.sin(az), target.y + dist * Math.cos(polar), target.z + dist * Math.sin(polar) * Math.cos(az)), target);
  }
  document.querySelectorAll('[data-view]').forEach((x) => x.classList.remove('active'));
  setActiveRoom(id);
}

// ----------------------------------------------------------------- model
const textures = makeTextures(renderer);
const M = createMaterials(textures);
const state = { wallHeight: plan.heights.ceiling, doors: false, doorT: 0, labels: false };
let flat = null;
let walker = null;
let panel = null;
// Bedroom 1 decor styles: paint finishes + the styles' rugs/plants must be in place before the flat and furniture are built
const styler = createStyler({ plan, M, readOnly });

function rebuild() {
  if (flat) { scene.remove(flat.root); disposeFlat(flat.root); }
  flat = buildFlat(plan, { wallHeight: state.wallHeight, materials: M, doorOpenness: ease(state.doorT) });
  scene.add(flat.root);
  applyState();
}
function applyState() {
  for (const f of flat.floors) f.material = M.floors[roomById[f.userData.roomId].floor];
  clipPlane.constant = state.wallHeight + 0.001;
  walker?.syncCeiling(state.wallHeight >= plan.heights.ceiling - 0.01);
}

// ----------------------------------------------------------------- labels
const fmtM = (v) => `${v.toFixed(2)} m`;
const labels = plan.rooms.map((r) => {
  const el = document.createElement('div');
  el.className = 'room-label' + (r.met && showSizes ? '' : ' small');
  el.innerHTML = `<b>${r.name}</b>${r.met && showSizes ? `<span>${r.imp.replace(/ x /, ' × ')}</span><br><span>${r.met.replace(/ x /, ' × ')}</span>` : ''}`;
  el.title = `${r.name} – click to zoom in`;
  el.addEventListener('click', () => focusRoom(r.id));
  el.addEventListener('pointerenter', () => setHover(r.id));
  el.addEventListener('pointerleave', () => setHover(null));
  const obj = new CSS2DObject(el);
  obj.position.set(r.label[0], 0.05, r.label[1]);
  obj.visible = state.labels;
  scene.add(obj);
  return obj;
});

// ------------------------------------------------------- hover highlight
const hlMat = new THREE.MeshBasicMaterial({ color: 0x2f8fbf, transparent: true, opacity: 0.2, depthWrite: false });
const hlMeshes = {};
let hovered = null;
function setHover(id) {
  if (hovered === id) return;
  if (hovered && hlMeshes[hovered]) hlMeshes[hovered].visible = false;
  hovered = id;
  document.querySelectorAll('#roomList > li').forEach((li) => li.classList.toggle('hover', li.dataset.room === id));
  if (!id) return;
  if (!hlMeshes[id]) {
    const geo = new THREE.ShapeGeometry(new THREE.Shape(roomById[id].poly.map(([x, z]) => new THREE.Vector2(x, -z))));
    geo.rotateX(-Math.PI / 2);
    hlMeshes[id] = new THREE.Mesh(geo, hlMat);
    hlMeshes[id].position.y = 0.012;
    hlMeshes[id].renderOrder = 3;
    scene.add(hlMeshes[id]);
  }
  hlMeshes[id].visible = true;
}

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(e, objects) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  return raycaster.intersectObjects(objects, true).find((h) => h.point.y <= state.wallHeight + 0.01 && shown(h.object)) ?? null;
}
const floorTargets = () => [...flat.floors, flat.groups.Base];

const tooltip = $('#tooltip');
let hoverQueued = null;
function updateHover(e) {
  if (walker?.isActive()) { setHover(null); tooltip.style.opacity = 0; return; }
  const hit = pick(e, floorTargets());
  const id = hit?.object.userData.roomId ?? null;
  setHover(id);
  if (measure.active && measure.a && hit) measure.live.update(measure.a, snapPoint(hit.point));
  if (id && !measure.active) {
    const r = roomById[id];
    const hr = host.getBoundingClientRect();
    tooltip.textContent = showSizes ? `${r.name} · ${r.area.toFixed(1)} m² floor area` : r.name;
    tooltip.style.left = `${e.clientX - hr.left}px`;
    tooltip.style.top = `${e.clientY - hr.top}px`;
    tooltip.style.opacity = 1;
  } else tooltip.style.opacity = 0;
}
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons && !measure.active) { tooltip.style.opacity = 0; return; }
  if (!hoverQueued) requestAnimationFrame(() => { updateHover(hoverQueued); hoverQueued = null; });
  hoverQueued = e;
});
renderer.domElement.addEventListener('pointerleave', () => { setHover(null); tooltip.style.opacity = 0; });

// double-click: fly in to look at that spot
renderer.domElement.addEventListener('dblclick', (e) => {
  if (measure.active || walker?.isActive()) return;
  const hit = pick(e, [flat.root]);
  if (!hit) return;
  const target = hit.point.clone();
  target.y = Math.min(target.y, 1.0);
  const off = camera.position.clone().sub(controls.target);
  const dist = THREE.MathUtils.clamp(off.length() * 0.5, 2.5, 9);
  flyTo(target.clone().add(off.normalize().multiplyScalar(dist)), target, 700);
});

// --------------------------------------------------------------- measure
const measure = { active: false, a: null, live: null, done: [], group: new THREE.Group() };
scene.add(measure.group);
const mMat = new THREE.MeshBasicMaterial({ color: 0x1f6f95, depthTest: false, transparent: true });
const unitCyl = new THREE.CylinderGeometry(0.014, 0.014, 1, 10);
const dotGeo = new THREE.SphereGeometry(0.045, 16, 12);
function ftIn(m) {
  const inches = Math.round(m / 0.0254);
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`;
}
function makeMeasure(a, b) {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(unitCyl, mMat);
  const d1 = new THREE.Mesh(dotGeo, mMat), d2 = new THREE.Mesh(dotGeo, mMat);
  for (const m of [bar, d1, d2]) m.renderOrder = 10;
  const el = document.createElement('div');
  el.className = 'measure-label';
  const label = new CSS2DObject(el);
  g.add(bar, d1, d2, label);
  measure.group.add(g);
  const up = new THREE.Vector3(0, 1, 0);
  const item = {
    group: g,
    update(p, q) {
      const len = p.distanceTo(q);
      d1.position.copy(p); d2.position.copy(q);
      bar.position.copy(p).add(q).multiplyScalar(0.5);
      bar.scale.set(1, Math.max(len, 1e-4), 1);
      if (len > 1e-4) bar.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize());
      label.position.copy(bar.position).add(new THREE.Vector3(0, 0.12, 0));
      el.textContent = `${len.toFixed(2)} m · ${ftIn(len)}`;
      bar.visible = d2.visible = label.visible = len > 0.005;
    },
    dispose() { measure.group.remove(g); el.remove(); },
  };
  item.update(a, b);
  return item;
}
const snapPoint = (p) => new THREE.Vector3(p.x, Math.max(0.02, Math.min(p.y, 2)) , p.z);
function setMeasuring(on) {
  if (on && walker?.isActive()) walker.exit({ flyHome: true });
  measure.active = on;
  $('#measureBtn').classList.toggle('active', on);
  host.classList.toggle('measuring', on);
  if (!on && measure.live) { measure.live.dispose(); measure.live = null; measure.a = null; }
  $('#measureHint').textContent = on ? 'Click the first point on the floor (Esc to stop).' : 'Click two points on the floor to measure between them.';
  tooltip.style.opacity = 0;
}
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || e.button !== 0) return;
  const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
  downAt = null;
  if (!measure.active || moved > 5) return;
  const hit = pick(e, floorTargets());
  if (!hit) return;
  const p = snapPoint(hit.point);
  if (!measure.a) {
    measure.a = p;
    measure.live = makeMeasure(p, p);
    $('#measureHint').textContent = 'Now click the second point.';
  } else {
    measure.live.update(measure.a, p);
    measure.done.push(measure.live);
    measure.live = null;
    measure.a = null;
    $('#measureHint').textContent = 'Click another first point, or press Esc to stop.';
  }
});

// -------------------------------------------------------------------- UI
document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
document.querySelectorAll('#roomBar [data-room-jump]').forEach((b) => b.addEventListener('click', () => focusRoom(b.dataset.roomJump)));

const wh = $('#wallHeight'), whOut = $('#wallHeightOut');
const syncHeightPresets = () => document.querySelectorAll('[data-h]').forEach((b) => b.classList.toggle('active', Math.abs(b.dataset.h - state.wallHeight) < 0.01));
syncHeightPresets();
let rebuildTimer = null;
function setWallHeight(h, immediate = false) {
  state.wallHeight = h;
  wh.value = h;
  whOut.textContent = `${h.toFixed(2)} m`;
  syncHeightPresets();
  clearTimeout(rebuildTimer);
  if (immediate) rebuild();
  else rebuildTimer = setTimeout(rebuild, 40);
}
wh.addEventListener('input', () => setWallHeight(parseFloat(wh.value)));
document.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => setWallHeight(parseFloat(b.dataset.h))));

const bind = (id, fn) => { const el = $(id); el.addEventListener('change', () => fn(el.checked)); return el; };
const optLabels = bind('#optLabels', (v) => { state.labels = v; labels.forEach((l) => (l.visible = v)); });
const optDoors = bind('#optDoors', (v) => { state.doors = v; });
// room labels let clicks through while furniture is shown, so pieces under a label can still be grabbed
document.body.classList.add('furniture-on');
const optFurniture = bind('#optFurniture', (v) => { arranger.setVisible(v); styler.onVisibility(v); document.body.classList.toggle('furniture-on', v); });
bind('#optSnap', (v) => arranger.setSnap(v));
$('#furnReset').addEventListener('click', () => { if (confirm('Put all furniture back where it started? Your moves will be lost.')) arranger.reset(); });
const flip = (el) => { el.checked = !el.checked; el.dispatchEvent(new Event('change')); };

$('#measureBtn').addEventListener('click', () => setMeasuring(!measure.active));
$('#clearMeasure').addEventListener('click', () => {
  measure.done.forEach((m) => m.dispose());
  measure.done = [];
  if (measure.live) { measure.live.dispose(); measure.live = null; measure.a = null; }
});

window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input[type="text"], textarea')) return;
  const k = e.key.toLowerCase();
  if (k === 'v') { if (walker.isActive()) walker.exit({ flyHome: true }); else walker.enter(); }
  else if (k === 't') setView('top');
  else if (k === 'r') setView('home');
  else if (k === 'm' && !walker.isActive()) setMeasuring(!measure.active);
  else if (k === 'l' && !walker.isActive()) flip(optLabels);
  else if (k === 'd' && !walker.isActive()) flip(optDoors);
  else if (k === 'f') flip(optFurniture);
  else if (k === 'escape') setMeasuring(false);
});

const resize = () => {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  space = shift = panelSpace();
  rise = lift = panelRise();
  applyShift();
};
new ResizeObserver(resize).observe(host);
new ResizeObserver(() => { rise = panelRise(); }).observe($('#panel'));
const togglePanel = (hidden) => {
  document.body.classList.toggle('panel-hidden', hidden);
  space = panelSpace();
  rise = panelRise();
  $(hidden ? '#panelOpen' : '#panelClose').focus({ preventScroll: true });
};
$('#panelClose').addEventListener('click', () => togglePanel(true));
if (window.matchMedia('(max-width: 820px)').matches) document.body.classList.add('panel-hidden'); // phones: start with the model
$('#panelOpen').addEventListener('click', () => togglePanel(false));

// room list + accuracy notes
const totalArea = plan.rooms.reduce((s, r) => s + r.area, 0);
$('#subtitle').textContent = `${totalArea.toFixed(1)} m² internal floor area`;
panel = createPanel({ plan, onRoom: focusRoom, onHover: setHover, showSizes, remember: !(isLocalHost && readOnly) });
const rows = plan.rooms.flatMap((r) => r.checks.map((c) => {
  const d = c.model - c.stated;
  return `<tr class="${Math.abs(d) > 0.1 ? 'warn' : ''}"><td>${c.what}</td><td>${c.stated.toFixed(2)}</td><td>${c.model.toFixed(2)}</td><td>${d >= 0 ? '+' : '−'}${Math.abs(d * 100).toFixed(0)} cm</td></tr>`;
})).join('');
const fold = (title, body) => `<details class="group fold"><summary>${title}<svg class="ico chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></summary><div class="fold-body">${body}</div></details>`;
$('#notes').innerHTML = `${showSizes ? `
  <div class="callout"><b>Check the bedroom sizes at a viewing</b><p>The agent's bedroom figures don't fit with the other rooms and the plan's layout. The model follows the plan, which makes the bedrooms about 0.4 m shorter along the outside wall.</p><p>The listing's total area backs the model: <b>679 sq ft</b> listed, <b>675 sq ft</b> here. The stated bedroom sizes would make it about 715 sq ft.</p></div>
  ${fold('Stated and modelled sizes', `<table><tr><th>Measurement</th><th>Stated</th><th>Model</th><th>Δ</th></tr>${rows}</table>`)}` : ''}
  ${fold('How the model was made', `
    <p>The drawing gives the layout, wall angles, doors and windows. It isn't drawn to a single scale, so wall positions were solved to match the agent's stated measurements while keeping every junction of the plan intact.</p>
    <p><b>From your photos:</b> lounge and kitchen finishes (grey carpet, dark grey walls, trellis feature wallpaper, oak shaker kitchen with black worktop, dark wood-effect floor), the kitchen unit layout, the radiator, lights and sockets. The kitchen window isn't drawn on the plan and was added from the photos${showSizes ? ', and the kitchen opening is ~1.2 m wide, as photographed' : ''}.</p>
    <p><b>Assumptions</b></p><ul>${plan.meta.assumptions.filter((a) => showSizes || !/\d/.test(a)).map((a) => `<li>${a}</li>`).join('')}</ul>`)}`;

// GLB download (at the current wall height)
$('#downloadGlb').addEventListener('click', () => {
  // the evening glow planes are a viewer effect: leave them out of the file
  const halos = [];
  for (const root of [arranger.group, ...styler.decorGroups()]) root.traverse((o) => { if (o.userData.isHalo && o.visible) { o.visible = false; halos.push(o); } });
  const restore = () => halos.forEach((o) => { o.visible = true; });
  new GLTFExporter().parse([flat.root, arranger.group, ...styler.decorGroups()], (glb) => {
    restore();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
    a.download = '2-bedroom-flat.glb';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, (err) => { restore(); alert(`Export failed: ${err.message ?? err}`); }, { binary: true, onlyVisible: true });
});

// ------------------------------------------------------------------ loop
resize();
rebuild();
let preWalk = null;
walker = createWalker({
  scene, camera, renderer, controls, host, plan,
  getFloors: () => flat.floors,
  onRoomChange: (roomId) => setActiveRoom(roomId),
  onEnter() {
    setMeasuring(false);
    arranger.deselect();
    setHover(null);
    tooltip.style.opacity = 0;
    fly = null;
    controls.enabled = false;
    preWalk = { wallHeight: state.wallHeight, labels: state.labels, doors: state.doors };
    if (state.wallHeight < plan.heights.ceiling - 1e-4) setWallHeight(plan.heights.ceiling, true);
    labels.forEach((l) => (l.visible = false));
    if (!state.doors) flip(optDoors);
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === 'walk'));
  },
  onExit({ flyHome }) {
    controls.enabled = true;
    if (preWalk) {
      labels.forEach((l) => (l.visible = state.labels));
      if (state.doors !== preWalk.doors) flip(optDoors);
      if (preWalk.wallHeight < plan.heights.ceiling - 1e-4) setWallHeight(preWalk.wallHeight, true);
      preWalk = null;
    }
    if (flyHome) setView('home');
  },
});
// your furniture: drag to move (see js/arrange.js); locked in viewer-only mode on public links
const arranger = createArranger({
  scene, camera, renderer, controls, host, plan, textures, flyTo, readOnly,
  isBusy: () => measure.active || walker.isActive(), getFlatRoot: () => flat.root, getClip: () => state.wallHeight,
  onSelect: () => { if (walker.isActive()) walker.exit({ flyHome: false }); },
  build: styler.build, isActive: styler.isActive, onChange: styler.onLayoutChange,
});
styler.connect({ scene, camera, controls, renderer, flyTo, walker, arranger, sun, hemi, onViewRoom: setActiveRoom });
setView('home', true);
$('#loading').remove();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const goal = state.doors ? 1 : 0;
  if (state.doorT !== goal) {
    state.doorT = goal > state.doorT ? Math.min(1, state.doorT + dt * 1.4) : Math.max(0, state.doorT - dt * 1.4);
    setDoorOpenness(flat.doors, ease(state.doorT));
  }
  if (shift !== space || lift !== rise) { // slide the picture over as the panel opens or closes
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glide = (from, to) => (still || Math.abs(to - from) < 0.5 ? to : from + (to - from) * Math.min(1, dt * 10));
    shift = glide(shift, space);
    lift = glide(lift, rise);
    applyShift();
  }
  if (walker.isActive()) {
    walker.update(dt);
  } else {
    if (fly) {
      const k = Math.min(1, (performance.now() - fly.start) / fly.ms), e = ease(k);
      camera.position.lerpVectors(fly.p0, fly.p1, e);
      controls.target.lerpVectors(fly.t0, fly.t1, e);
      if (k === 1) fly = null;
    }
    controls.update();
  }
  styler.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});

// handy for debugging from the console
Object.assign(window, { flatApp: { THREE, scene, camera, controls, plan, state, setView, focusRoom, measure, arranger, walker, styler } });
