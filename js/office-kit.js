/**
 * office-kit.js — lighting and accessories for the Bedroom 2 office / gaming
 * styles (js/office-styles.js): LED strips and light bars, hexagon light
 * panels, a neon sign, floor lamps, monitor light bars, acoustic panels,
 * posters and prints, rugs and chair mats, blinds, a bean bag, a lava lamp,
 * headphones and game cases. Everything is plug-in, stick-on or freestanding
 * (no paint, no candles).
 *
 * DOM-free like style-kit.js: canvas textures only exist in a browser.
 */
import * as THREE from 'three';
import { BOX, Batch, cylG, rng, xf } from './decor.js';
import { glowAnchor, glowMaterial, kitMats, lathe, shadeGeo, softBox } from './style-kit.js';

const TAU = Math.PI * 2;
const HAS_DOM = typeof document !== 'undefined' && typeof document.createElement === 'function';

// ===================================================================== textures
function mkTex(w, h, draw, { rep = [1, 1], color = true, clamp = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function grain(ctx, W, H, amt, seed) {
  const r = rng(seed), img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * amt; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  ctx.putImageData(img, 0, 0);
}
function drawSynthwave(ctx, W, H) {
  const r = rng('synth'), hz = H * 0.6;
  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#140a33'); sky.addColorStop(0.55, '#5a1a78'); sky.addColorStop(1, '#ff5d8f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; ctx.fillRect(r() * W, r() * hz * 0.6, 1.5, 1.5); }
  const cx = W / 2, cy = hz - W * 0.12, R = W * 0.28;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  const sun = ctx.createLinearGradient(0, cy - R, 0, cy + R);
  sun.addColorStop(0, '#ffe76a'); sun.addColorStop(0.6, '#ff7f6a'); sun.addColorStop(1, '#ff3f9a');
  ctx.fillStyle = sun; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#5a1a78'; ctx.fillRect(cx - R, cy + R * (0.12 + i * 0.15), 2 * R, 2 + i * 1.8); }
  ctx.restore();
  ctx.fillStyle = '#2a0f3f'; // mountains
  ctx.beginPath(); ctx.moveTo(0, hz);
  for (let x = 0; x <= W; x += 18) ctx.lineTo(x, hz - 18 - Math.abs(Math.sin(x * 0.035 + 1)) * 46 * (0.4 + r() * 0.6));
  ctx.lineTo(W, hz); ctx.fill();
  ctx.fillStyle = '#0e0620'; ctx.fillRect(0, hz, W, H - hz);
  ctx.strokeStyle = '#ff3fd2'; ctx.lineWidth = 1.6; // perspective grid
  for (let k = 1; k < 14; k++) { const y = hz + (H - hz) * Math.pow(k / 13, 2.1); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 10, hz); ctx.lineTo(cx + k * 70, H); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('NIGHT DRIVE', cx, H * 0.08 + 18);
}
function drawNeonCity(ctx, W, H) {
  const r = rng('city'), base = H * 0.86;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#060a1d'); sky.addColorStop(0.6, '#1d1448'); sky.addColorStop(1, '#3d1757');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; ctx.fillRect(r() * W, r() * H * 0.45, 1.4, 1.4); }
  const moon = ctx.createRadialGradient(W * 0.72, H * 0.2, 2, W * 0.72, H * 0.2, 46);
  moon.addColorStop(0, '#ffe3f6'); moon.addColorStop(0.55, '#ff9bd8'); moon.addColorStop(1, 'rgba(255,120,210,0)');
  ctx.fillStyle = moon; ctx.fillRect(W * 0.72 - 50, H * 0.2 - 50, 100, 100);
  let x = -10;
  while (x < W) { // skyline with lit windows
    const bw = 26 + r() * 46, bh = H * (0.22 + r() * 0.42);
    ctx.fillStyle = '#0a0b1a'; ctx.fillRect(x, base - bh, bw, bh);
    const lit = [r() < 0.5 ? '#3ff0ff' : '#ff4fd8', '#ffcf6a'];
    for (let wy = base - bh + 8; wy < base - 6; wy += 9) for (let wx = x + 4; wx < x + bw - 5; wx += 7) if (r() < 0.32) { ctx.fillStyle = lit[r() < 0.75 ? 0 : 1]; ctx.fillRect(wx, wy, 3, 4); }
    if (r() < 0.35) { ctx.strokeStyle = lit[0]; ctx.lineWidth = 2; ctx.strokeRect(x + 1, base - bh + 1, bw - 2, bh); }
    x += bw + 2;
  }
  ctx.fillStyle = '#070815'; ctx.fillRect(0, base, W, H - base);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '63,240,255' : '255,79,216'},0.35)`; ctx.fillRect(r() * W, base + 4 + r() * (H - base - 8), 8 + r() * 30, 1.5); }
}
function drawMountain(ctx, W, H) { // monochrome line-art mountains
  ctx.fillStyle = '#f1efe9'; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 8, 'mono');
  ctx.strokeStyle = '#1d1d1f'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W * 0.68, H * 0.3, H * 0.11, 0, TAU); ctx.stroke();
  [[0.72, 0.34, 2.6], [0.8, 0.22, 2], [0.88, 0.14, 1.4]].forEach(([y0, amp, lw], k) => {
    const q = rng('ridge' + k);
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const x = (i / 24) * W, y = H * (y0 - amp * Math.max(0, Math.sin(i / 24 * Math.PI * (1.4 + k * 0.6) + k)) * (0.6 + q() * 0.4));
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  });
}
function drawMonoArch(ctx, W, H) { // monochrome arches, portrait
  ctx.fillStyle = '#efede8'; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 8, 'monoarch');
  ctx.fillStyle = '#1d1d1f';
  ctx.beginPath(); ctx.moveTo(W * 0.2, H * 0.82); ctx.lineTo(W * 0.2, H * 0.5); ctx.arc(W * 0.42, H * 0.5, W * 0.22, Math.PI, 0); ctx.lineTo(W * 0.64, H * 0.82); ctx.fill();
  ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W * 0.62, H * 0.6, W * 0.2, Math.PI, 0); ctx.lineTo(W * 0.82, H * 0.82); ctx.moveTo(W * 0.42, H * 0.82); ctx.lineTo(W * 0.42, H * 0.6); ctx.stroke();
  ctx.fillStyle = '#9a9a96'; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.24, W * 0.07, 0, TAU); ctx.fill();
}
function drawHills(ctx, W, H) { // warm layered hills, portrait
  ctx.fillStyle = '#efe5d3'; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 10, 'hills');
  ctx.fillStyle = '#e3b36a'; ctx.beginPath(); ctx.arc(W * 0.62, H * 0.36, W * 0.16, 0, TAU); ctx.fill();
  [['#c97b4f', 0.58, 0.07], ['#8f8b4e', 0.68, 0.06], ['#b5532f', 0.78, 0.05], ['#6f6a3a', 0.88, 0.04]].forEach(([c, y0, a], k) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H);
    for (let i = 0; i <= 30; i++) ctx.lineTo((i / 30) * W, H * (y0 - a * Math.sin(i / 30 * Math.PI * (1.2 + k * 0.3) + k * 1.3)));
    ctx.lineTo(W, H); ctx.fill();
  });
}
function drawRugNeon(ctx, W, H) {
  ctx.fillStyle = '#141219'; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 16, 'rn');
  ctx.lineCap = 'round';
  [['#5b2fd0', 26, 0.2], ['#1aa6b8', 18, 0.45], ['#c43b95', 14, 0.7], ['#3d2aa0', 10, 0.86]].forEach(([c, lw, y0], k) => {
    ctx.strokeStyle = c; ctx.globalAlpha = 0.85; ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const x = (i / 60) * W, y = H * (y0 + 0.09 * Math.sin(i / 60 * TAU * 1.5 + k * 1.7)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#2c2838'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8);
  grain(ctx, W, H, 10, 'rn2');
}
function drawRugWarm(ctx, W, H) {
  ctx.fillStyle = '#ece2cf'; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 18, 'rw');
  const cols = 5, rows = 3, dx = W / cols, dy = H / rows;
  ctx.lineCap = 'round';
  for (const [c, lw, off] of [['#b5532f', 7, 0], ['#7d7a3c', 3, 6]]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw;
    for (let k = -cols; k <= cols * 2; k++) for (const sg of [1, -1]) {
      ctx.beginPath(); ctx.moveTo(k * dx + off, 0); ctx.lineTo(k * dx + off + sg * (H / dy) * (dx / 2), H); ctx.stroke();
    }
  }
  ctx.fillStyle = '#c8952e';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { ctx.beginPath(); ctx.arc((i + 0.5) * dx, (j + 0.5) * dy, 6, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#b5532f'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, W - 14, H - 14);
}
function drawRugCharcoal(ctx, W, H) {
  ctx.fillStyle = '#2e3035'; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 14, 'rc');
  for (let y = 0; y < H; y += 12) for (let x = 0; x < W; x += 12) { // herringbone
    ctx.strokeStyle = ((x + y) / 12) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3; ctx.beginPath(); const flip = ((x / 12) | 0) % 2;
    ctx.moveTo(x, y + (flip ? 0 : 12)); ctx.lineTo(x + 12, y + (flip ? 12 : 0)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, W - 12, H - 12);
}
function drawChairMat(ctx, W, H) {
  ctx.fillStyle = '#0f0f13'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,90,255,0.18)'; ctx.lineWidth = 2; // faint hex grid
  const R = 22;
  for (let c = -1; c < W / (R * 1.5) + 1; c++) for (let rr = -1; rr < H / (R * 1.73) + 1; rr++) {
    const cx = c * R * 1.5, cy = rr * R * 1.732 + (c % 2 ? R * 0.866 : 0);
    ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#2fd6ff'); g.addColorStop(0.5, '#8a4dff'); g.addColorStop(1, '#ff3fa8');
  ctx.strokeStyle = g; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2 - 16, 0, TAU); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2 - 40, 0, TAU); ctx.stroke();
}
function drawFelt(ctx, S) {
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(0, 0, S, S);
  grain(ctx, S, S, 40, 'felt');
}
let TEX = null;
function officeTextures() {
  if (TEX) return TEX;
  TEX = {};
  if (!HAS_DOM) return TEX;
  TEX.synth = mkTex(360, 504, drawSynthwave);
  TEX.city = mkTex(360, 504, drawNeonCity);
  TEX.mountain = mkTex(504, 360, drawMountain);
  TEX.hills = mkTex(360, 504, drawHills);
  TEX.monoArch = mkTex(360, 504, drawMonoArch);
  TEX.rugNeon = mkTex(512, 352, drawRugNeon);
  TEX.rugWarm = mkTex(512, 352, drawRugWarm);
  TEX.rugCharcoal = mkTex(512, 352, drawRugCharcoal);
  TEX.chairMat = mkTex(512, 512, drawChairMat);
  TEX.felt = mkTex(256, 256, drawFelt, { rep: [1 / 0.3, 1 / 0.3], color: false, clamp: false });
  return TEX;
}

// ==================================================================== materials
let OM = null;
/** Materials for the office/gaming pieces (made once); light-emitting ones join the evening-mode registry. */
export function officeMats() {
  if (OM) return OM;
  const T = officeTextures(), K = kitMats();
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  const printed = (tex, fallback, name, o = {}) => std(tex ? { color: 0xffffff, map: tex, roughness: 0.9, name, ...o } : { color: fallback, roughness: 0.9, name, ...o });
  const led = (emissive, name, base = 0.9, night = 2.2, color = 0xf4f1ff) => glowMaterial(color, emissive, base, name, { roughness: 0.4 }, night);
  OM = {
    // LED / neon light sources
    ledPurple: led(0x8a4dff, 'LedPurple'),
    ledCyan: led(0x2fd6ff, 'LedCyan'),
    ledMagenta: led(0xff3fc0, 'LedMagenta'),
    ledWarm: led(0xffb867, 'LedWarm', 0.8, 2.0, 0xfff3df),
    ledCool: led(0xd7e9ff, 'LedCool', 0.8, 2.0, 0xf6faff),
    neonCyan: led(0x22e6ff, 'NeonCyan', 1.0, 1.5, 0x9fe9f5),
    neonPink: led(0xff2f6d, 'NeonPink', 1.0, 1.5, 0xf5a3bd),
    neonMagenta: led(0xe13bff, 'NeonMagenta', 1.0, 1.5, 0xe0a6f5),
    hex: [0x22d3ff, 0x3a6bff, 0x7a4dff, 0xb23dff, 0xff3fa8].map((c, i) => glowMaterial(0xb4b9c3, c, 0.5, `HexPanel${i}`, { roughness: 0.35 }, 0.95)),
    smartBulb: glowMaterial(0xf3e6ff, 0xa45bff, 1.1, 'SmartBulbViolet', { roughness: 0.3 }, 2.6),
    lavaBlob: glowMaterial(0xffc070, 0xff6a2a, 0.9, 'LavaBlob', { roughness: 0.3 }, 2.2),
    shadeDrum: glowMaterial(0xf2e9d8, 0xffc98a, 0.45, 'ShadeDrumLinen', { map: K.sheetWhite.map, side: THREE.DoubleSide, roughness: 0.95 }, 1.35),
    domeInner: glowMaterial(0xfff3dc, 0xffcf8f, 0.5, 'DomeInnerGlow', { side: THREE.DoubleSide, roughness: 0.6 }, 1.7),
    screenGlow: glowMaterial(0xfafcff, 0xe6f0ff, 0.6, 'LightBarGlow', { roughness: 0.3 }, 1.8),
    // solids
    alu: std({ color: 0xb9bec6, roughness: 0.3, metalness: 0.85, name: 'Aluminium' }),
    blackMetal: std({ color: 0x1b1c1f, roughness: 0.45, metalness: 0.55, name: 'BlackMetal' }),
    blackPlastic: std({ color: 0x18181b, roughness: 0.55, name: 'BlackPlastic' }),
    acrylic: new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false, name: 'Acrylic' }),
    lavaGlass: new THREE.MeshStandardMaterial({ color: 0x7b2bff, transparent: true, opacity: 0.42, roughness: 0.08, depthWrite: false, name: 'LavaGlass' }),
    felt: std({ color: 0x5a5d64, map: T.felt ?? null, roughness: 1, name: 'FeltCharcoal' }),
    feltBlack: std({ color: 0x1c1c1f, roughness: 1, name: 'FeltBacking' }),
    beanbag: new THREE.MeshPhysicalMaterial({ color: 0x2b1f44, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color(0x7a5ab8), name: 'BeanBagPurple' }),
    cushionPurple: new THREE.MeshPhysicalMaterial({ color: 0x5a2fa0, roughness: 0.75, sheen: 1, sheenColor: new THREE.Color(0xb28cff), sheenRoughness: 0.35, side: THREE.DoubleSide, name: 'VelvetPurple' }),
    cushionGrey: std({ color: 0x8c8f95, map: T.felt ?? null, roughness: 1, name: 'FeltGreyCushion' }),
    cushionRust: K.cushionRust,
    caseBlue: std({ color: 0x1f4fa8, roughness: 0.4, name: 'GameCaseBlue' }),
    caseBlack: std({ color: 0x141416, roughness: 0.45, name: 'GameCaseBlack' }),
    caseWhite: std({ color: 0xeef0f3, roughness: 0.4, name: 'GameCaseWhite' }),
    padRubber: std({ color: 0x2a2b2f, roughness: 0.9, name: 'EarPad' }),
    blackout: std({ color: 0x3a3b40, map: K.sheetWhite.map, roughness: 0.95, side: THREE.DoubleSide, name: 'BlackoutBlind' }),
    roman: std({ color: 0xe3d6bf, map: K.sheetWhite.map, roughness: 0.95, side: THREE.DoubleSide, name: 'RomanBlindLinen' }),
    // prints and floor coverings
    posterSynth: printed(T.synth, 0x5a1a78, 'PosterNightDrive'),
    posterCity: printed(T.city, 0x1d1448, 'PosterNeonCity'),
    printMountain: printed(T.mountain, 0xf1efe9, 'PrintMountains'),
    printHills: printed(T.hills, 0xd9b48f, 'PrintHills'),
    printMonoArch: printed(T.monoArch, 0xefede8, 'PrintMonoArches'),
    rugNeon: printed(T.rugNeon, 0x18161e, 'RugNeonWave', { roughness: 1 }),
    rugWarm: printed(T.rugWarm, 0xe6dccb, 'RugWarmWool', { roughness: 1 }),
    rugCharcoal: printed(T.rugCharcoal, 0x2e3035, 'RugCharcoal', { roughness: 1 }),
    chairMat: printed(T.chairMat, 0x111114, 'ChairMatGaming', { roughness: 0.7 }),
    matClear: new THREE.MeshStandardMaterial({ color: 0xf4f8fa, transparent: true, opacity: 0.22, roughness: 0.12, depthWrite: false, name: 'ChairMatClear' }),
    matBlack: std({ color: 0x151517, roughness: 0.75, name: 'ChairMatBlack' }),
  };
  return OM;
}

// ==================================================================== helpers
/** Thin rod between points a and b (each [x, y, z]). */
function rod(B, mat, a, b, r, seg = 8) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), dir = Bv.clone().sub(A), L = dir.length();
  const geo = cylG(r, r, L, seg).toNonIndexed();
  const m = new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()), new THREE.Vector3(1, 1, 1));
  B.add(mat, geo.applyMatrix4(m));
}
const tubeAlong = (pts, r, seg = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal'), seg, r, 8, closed).toNonIndexed();

// ======================================================================= pieces
/** Honeycomb of hexagon light panels (R = corner radius), centred on the origin, facing +z. */
export function hexPanels(B, M, R = 0.12) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; const x = R * Math.cos(a), y = R * Math.sin(a); if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
  sh.closePath();
  const face = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 });
  const back = new THREE.ShapeGeometry(sh).scale(1.07, 1.07, 1);
  const cells = [[-2, 0], [-1, 0], [-1, 1], [0, 0], [0, 1], [1, 0], [1, -1], [2, -1], [2, 0]];
  const gap = 1.08, xs = cells.map(([c]) => c);
  const cx0 = (Math.min(...xs) + Math.max(...xs)) / 2;
  cells.forEach(([c, r], i) => {
    const x = (c - cx0) * 1.5 * R * gap, y = (r + (Math.abs(c) % 2 ? 0.5 : 0) - 0.4) * Math.sqrt(3) * R * gap;
    const t = (c - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs));
    B.add(M.hex[Math.min(4, Math.round(t * 4))], xf(face, { p: [x, y, 0.004] }));
    B.add(M.blackPlastic, xf(back, { p: [x, y, 0.002] }));
    void i;
  });
}

/** "P1 ♥ P2" neon sign on a clear acrylic plate (≈ 0.9 x 0.3 m), facing +z. */
export function neonSign(B, M) {
  const r = 0.0055, z = 0.03;
  const P = (ox) => [[[ox, 0], [ox, 0.2]], [[ox, 0.2], [ox + 0.055, 0.2], [ox + 0.092, 0.182], [ox + 0.104, 0.15], [ox + 0.092, 0.118], [ox + 0.055, 0.1], [ox, 0.1]]];
  const ONE = (ox) => [[[ox - 0.04, 0.15], [ox - 0.012, 0.18], [ox, 0.2], [ox, 0]], [[ox - 0.035, 0], [ox + 0.035, 0]]];
  const TWO = (ox) => [[[ox - 0.052, 0.14], [ox - 0.04, 0.18], [ox, 0.2], [ox + 0.042, 0.185], [ox + 0.056, 0.148], [ox + 0.036, 0.1], [ox - 0.056, 0.002], [ox + 0.06, 0.002]]];
  const word = (paths, mat) => paths.forEach((pts) => B.add(mat, tubeAlong(pts.map(([x, y]) => [x, y - 0.1, z]), r, 48)));
  word([...P(-0.42), ...ONE(-0.21)], M.neonCyan);
  word([...P(0.14), ...TWO(0.35)], M.neonMagenta);
  const heart = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * TAU;
    heart.push([0.0057 * 16 * Math.sin(t) ** 3 - 0.01, 0.0057 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.005, z]);
  }
  B.add(M.neonPink, tubeAlong(heart, r, 80, true));
  B.add(M.acrylic, xf(BOX, { p: [-0.02, 0, 0.016], s: [0.98, 0.34, 0.006] }));
  for (const [x, y] of [[-0.47, 0.14], [0.43, 0.14], [-0.47, -0.14], [0.43, -0.14]]) B.add(M.alu, xf(cylG(0.009, 0.009, 0.016, 10), { p: [x, y, 0.008], r: [Math.PI / 2, 0, 0] }));
}

/** LED strip round the back of a TV panel (w x h, centred at y = cy), on the plane z. */
export function tvBiasStrip(B, mat, w, h, cy, z, inset = 0.03) {
  const t = 0.01, W = w - 2 * inset, H = h - 2 * inset;
  for (const s of [-1, 1]) {
    B.add(mat, xf(BOX, { p: [0, cy + s * H / 2, z], s: [W, t, t] }));
    B.add(mat, xf(BOX, { p: [s * W / 2, cy, z], s: [t, H, t] }));
  }
}

/** Free-standing RGB light bar (like a play bar) at (x, y, z), lighting the wall behind it (-z). */
export function lightBar(B, M, x, y, z, h, glow) {
  B.add(M.blackPlastic, xf(cylG(0.035, 0.035, 0.012, 20), { p: [x, y + 0.006, z] }));
  B.add(M.alu, xf(BOX, { p: [x, y + 0.012 + h / 2, z], s: [0.04, h, 0.04] }));
  B.add(glow, xf(BOX, { p: [x, y + 0.012 + h / 2, z - 0.021], s: [0.03, h - 0.02, 0.004] }));
  B.add(glow, xf(BOX, { p: [x, y + 0.012 + h / 2, z + 0.021], s: [0.008, h - 0.04, 0.003] }));
}

/** Lava lamp standing at (x, y, z); returns its height. */
export function lavaLamp(B, M, x, y, z) {
  B.add(M.alu, xf(lathe([[0, 0], [0.066, 0], [0.062, 0.02], [0.04, 0.11], [0.043, 0.115], [0, 0.115]], 28), { p: [x, y, z] }));
  B.add(M.lavaGlass, xf(lathe([[0.042, 0], [0.056, 0.07], [0.05, 0.16], [0.03, 0.25], [0, 0.25]], 28), { p: [x, y + 0.115, z] }));
  B.add(M.alu, xf(lathe([[0.031, 0], [0.022, 0.06], [0, 0.06]], 24), { p: [x, y + 0.365, z] }));
  for (const [dx, dy, dz, rr, sy] of [[0, 0.135, 0, 0.032, 0.5], [0.01, 0.21, 0, 0.018, 1.4], [-0.008, 0.28, 0.006, 0.013, 1.2], [0.006, 0.32, -0.004, 0.009, 1]]) {
    B.add(M.lavaBlob, xf(new THREE.SphereGeometry(rr, 14, 10), { p: [x + dx, y + dy, z + dz], s: [1.3, sy, 1.3] }));
  }
  return 0.425;
}

/** Small black mushroom table lamp (dome shade, warm glow underneath); returns its height. */
export function mushroomLamp(B, M, x, y, z) {
  B.add(M.blackMetal, xf(cylG(0.07, 0.075, 0.016, 28), { p: [x, y + 0.008, z] }));
  B.add(M.blackMetal, xf(cylG(0.011, 0.011, 0.2, 12), { p: [x, y + 0.116, z] }));
  const prof = [[0.15, 0], [0.145, 0.025], [0.12, 0.07], [0.07, 0.1], [0, 0.11]];
  B.add(M.blackMetal, xf(lathe(prof, 36), { p: [x, y + 0.2, z] }));
  B.add(M.domeInner, xf(lathe(prof.map(([a, b]) => [a * 0.96, b * 0.96]), 36), { p: [x, y + 0.198, z] }));
  B.add(kitMats().bulb, xf(new THREE.SphereGeometry(0.025, 12, 8), { p: [x, y + 0.24, z] }));
  return 0.31;
}

/** Headphones hanging on a desk stand at (x, y, z). */
export function headphones(B, M, x, y, z, yaw = 0) {
  B.add(M.blackMetal, xf(cylG(0.055, 0.06, 0.012, 24), { p: [x, y + 0.006, z] }));
  B.add(M.alu, xf(cylG(0.008, 0.008, 0.25, 10), { p: [x, y + 0.13, z] }));
  B.add(M.blackMetal, xf(BOX, { p: [x, y + 0.258, z], r: [0, yaw, 0], s: [0.035, 0.014, 0.05] }));
  const top = y + 0.27;
  B.add(M.blackPlastic, xf(new THREE.TorusGeometry(0.082, 0.011, 8, 24, Math.PI), { p: [x, top - 0.075, z], r: [0, yaw, 0] }));
  for (const s of [-1, 1]) {
    const c = Math.cos(yaw), si = Math.sin(yaw);
    B.add(M.padRubber, xf(cylG(0.046, 0.046, 0.034, 24), { p: [x + s * 0.082 * c, top - 0.12, z - s * 0.082 * si], r: [0, yaw, Math.PI / 2] }));
  }
}

/** A row of game cases standing on a surface at (x, y, z). */
export function gameCases(B, M, x, y, z, n, rnd, yaw = 0) {
  const mats = [M.caseBlue, M.caseBlue, M.caseBlack, M.caseWhite, M.caseBlue];
  for (let i = 0; i < n; i++) B.add(mats[Math.floor(rnd() * mats.length)], xf(BOX, { p: [x + (i - (n - 1) / 2) * 0.016 * Math.cos(yaw), y + 0.085, z - (i - (n - 1) / 2) * 0.016 * Math.sin(yaw)], r: [0, yaw, 0], s: [0.014, 0.17, 0.135] }));
}

/** Soft-cornered storage box. */
export const storageBox = (B, mat, w, h, d, x, y, z) => B.add(mat, xf(softBox(w, h, d, 0.012), { p: [x, y + h / 2, z] }));

/** Oak slat acoustic panel (w x h) standing on the floor against the wall, facing +z. */
export function slatPanel(B, M, K, w, h, y0 = 0.02) {
  B.add(M.feltBlack, xf(BOX, { p: [0, y0 + h / 2, 0.006], s: [w, h, 0.012] }));
  const n = Math.floor(w / 0.042);
  for (let i = 0; i < n; i++) B.add(K.oak, xf(BOX, { p: [-w / 2 + (w - (n - 1) * 0.042) / 2 + i * 0.042, y0 + h / 2, 0.02], s: [0.027, h - 0.004, 0.016] }));
}

/** Grid of square felt acoustic panels (cols x rows of size s), centred on the origin, facing +z. */
export function feltPanels(B, M, cols, rows, s, gap) {
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    B.add(M.felt, xf(softBox(s, s, 0.026, 0.005), { p: [(c - (cols - 1) / 2) * (s + gap), (r - (rows - 1) / 2) * (s + gap), 0.013] }));
  }
}

/** Slim black picture ledge (len long) with its shelf at y = 0, facing +z. */
export function pictureLedge(B, M, len) {
  B.add(M.blackMetal, xf(BOX, { p: [0, -0.01, 0.045], s: [len, 0.02, 0.09] }));
  B.add(M.blackMetal, xf(BOX, { p: [0, 0.008, 0.086], s: [len, 0.035, 0.01] }));
  B.add(M.blackMetal, xf(BOX, { p: [0, -0.03, 0.005], s: [len, 0.06, 0.01] }));
}

/** Roller blind (cassette at yTop), drop metres down, width w, at depth z. */
export function rollerBlind(B, mat, cassette, w, drop, yTop, z) {
  B.add(cassette, xf(BOX, { p: [0, yTop - 0.028, z], s: [w, 0.056, 0.06] }));
  B.add(mat, xf(BOX, { p: [0, yTop - 0.056 - drop / 2, z + 0.01], s: [w - 0.02, drop, 0.003] }));
  B.add(cassette, xf(BOX, { p: [0, yTop - 0.056 - drop, z + 0.01], s: [w - 0.02, 0.02, 0.014] }));
}
/** Roman blind: flat fabric with soft folds gathered at the bottom. */
export function romanBlind(B, mat, w, drop, yTop, z) {
  B.add(mat, xf(BOX, { p: [0, yTop - (drop - 0.1) / 2, z], s: [w, drop - 0.1, 0.004] }));
  for (let i = 0; i < 3; i++) B.add(mat, xf(softBox(w, 0.055, 0.045 + i * 0.012, 0.02), { p: [0, yTop - drop + 0.03 + i * 0.04, z + 0.012 + i * 0.008] }));
}

/** Shades that fit over the room's existing bare-bulb pendant (bulb centre at bulbY). Returns the light height. */
export function bulbShade(B, M, kind, x, bulbY, z) {
  if (kind === 'smart') { B.add(M.smartBulb, xf(new THREE.SphereGeometry(0.046, 20, 14), { p: [x, bulbY, z], s: [1, 1.3, 1] })); return bulbY; }
  if (kind === 'drum') {
    B.add(M.shadeDrum, xf(shadeGeo(0.22, 0.22, 0.25), { p: [x, bulbY + 0.07, z] }));
    for (const yy of [-0.055, 0.195]) B.add(M.alu, xf(new THREE.TorusGeometry(0.22, 0.003, 6, 48), { p: [x, bulbY + yy, z], r: [Math.PI / 2, 0, 0] }));
    for (const a of [0, Math.PI / 2]) B.add(M.alu, xf(BOX, { p: [x, bulbY + 0.19, z], r: [0, a, 0], s: [0.44, 0.004, 0.004] }));
    return bulbY;
  }
  const prof = [[0.2, 0], [0.195, 0.03], [0.16, 0.1], [0.09, 0.16], [0.03, 0.19], [0.02, 0.21], [0, 0.21]];
  B.add(M.blackMetal, xf(lathe(prof, 40), { p: [x, bulbY - 0.04, z] }));
  B.add(M.domeInner, xf(lathe(prof.map(([a, b]) => [a * 0.97, b * 0.97]), 40), { p: [x, bulbY - 0.042, z] }));
  return bulbY;
}

/** Light bar clipped onto each desk monitor (found by their screens) with a front task light and an optional back glow. */
export function monitorBars(g, M, front, back) {
  g.updateMatrixWorld(true);
  const screens = [];
  g.traverse((o) => { if (o.isMesh && /MacScreen(Left|Right)/.test(o.material?.name ?? '') && (o.geometry?.parameters?.width ?? 0) > 0.4) screens.push(o); });
  const out = [];
  for (const s of screens) {
    const { width: w, height: h } = s.geometry.parameters;
    const pos = new THREE.Vector3(0, h / 2 + 0.024, -0.012).applyMatrix4(s.matrixWorld);
    const q = new THREE.Quaternion();
    s.matrixWorld.decompose(new THREE.Vector3(), q, new THREE.Vector3());
    const B = new Batch(), bar = new THREE.Group();
    bar.position.copy(pos);
    bar.quaternion.copy(q);
    B.add(M.alu, xf(cylG(0.012, 0.012, w * 0.72, 16), { r: [0, 0, Math.PI / 2] }));
    B.add(front, xf(BOX, { p: [0, -0.011, 0.004], s: [w * 0.66, 0.003, 0.01] }));
    if (back) B.add(back, xf(BOX, { p: [0, 0, -0.013], s: [w * 0.66, 0.008, 0.003] }));
    B.add(M.blackPlastic, xf(BOX, { p: [0, -0.02, -0.018], s: [0.05, 0.04, 0.012] }));
    B.into(bar, false);
    g.add(bar);
    out.push(pos.clone());
  }
  return out;
}

// ================================================================= floor pieces
/** Slim RGB corner floor light (pole with a three-colour LED strip). */
export function rgbFloorLight(g, M, h) {
  const B = new Batch();
  B.add(M.blackMetal, xf(cylG(0.11, 0.12, 0.018, 32), { p: [0, 0.009, 0] }));
  B.add(M.blackMetal, xf(BOX, { p: [0, h / 2 + 0.01, 0], s: [0.034, h - 0.02, 0.034] }));
  [M.ledCyan, M.ledPurple, M.ledMagenta].forEach((m, i) => {
    const y0 = 0.08 + i * (h - 0.12) / 3, y1 = y0 + (h - 0.12) / 3;
    B.add(m, xf(BOX, { p: [0, (y0 + y1) / 2, -0.0185], s: [0.026, y1 - y0 - 0.004, 0.004] }));
    B.add(m, xf(BOX, { p: [0, (y0 + y1) / 2, 0.0185], s: [0.01, y1 - y0 - 0.004, 0.003] }));
  });
  B.into(g, true);
  glowAnchor(g, 0, h * 0.6, -0.06, 0.6, 0x8a4dff, 2.2);
}
/** Tripod floor lamp: oak legs, linen drum shade. */
export function tripodLamp(g, M, K, h) {
  const B = new Batch(), apex = h - 0.3;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 2; rod(B, K.oak, [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [Math.cos(a) * 0.02, apex, Math.sin(a) * 0.02], 0.013); }
  B.add(K.brass, xf(cylG(0.012, 0.012, 0.16, 10), { p: [0, apex + 0.06, 0] }));
  const S = new Batch();
  S.add(M.shadeDrum, xf(shadeGeo(0.21, 0.19, 0.28), { p: [0, h - 0.14, 0] }));
  S.add(kitMats().bulb, xf(new THREE.SphereGeometry(0.03, 12, 8), { p: [0, h - 0.2, 0] }));
  B.into(g, true);
  S.into(g, false);
  glowAnchor(g, 0, h - 0.2, 0, 0.85, 0xffbd78, 3.2);
}
/** Black reading floor lamp with an arm reaching forward (+z) and a dome shade. */
export function domeFloorLamp(g, M, h) {
  const B = new Batch(), reach = 0.4, top = h - 0.04;
  B.add(M.blackMetal, xf(cylG(0.14, 0.15, 0.022, 32), { p: [0, 0.011, 0] }));
  B.add(M.blackMetal, xf(cylG(0.011, 0.011, top - 0.02, 12), { p: [0, (top + 0.02) / 2, 0] }));
  B.add(M.blackMetal, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, top - 0.01, 0), new THREE.Vector3(0, top + 0.06, reach * 0.55), new THREE.Vector3(0, top - 0.06, reach)), 20, 0.009, 8, false).toNonIndexed());
  const prof = [[0.16, 0], [0.155, 0.02], [0.13, 0.07], [0.08, 0.11], [0.025, 0.13], [0, 0.13]];
  B.add(M.blackMetal, xf(lathe(prof, 36), { p: [0, top - 0.2, reach] }));
  B.add(M.domeInner, xf(lathe(prof.map(([a, b]) => [a * 0.96, b * 0.96]), 36), { p: [0, top - 0.202, reach] }));
  B.add(kitMats().bulb, xf(new THREE.SphereGeometry(0.028, 12, 8), { p: [0, top - 0.15, reach] }));
  B.into(g, true);
  glowAnchor(g, 0, top - 0.22, reach, 0.8, 0xffc88e, 3);
}
/** Bean bag: a soft pear shape with a seat dent at the front (+z). */
export function beanBag(g, M, w, d, h) {
  const geo = new THREE.SphereGeometry(0.5, 48, 32), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2;
    const widen = 1 + 0.16 * (1 - y) * 0.5;
    let Y = ((y + 1) / 2) * h;
    const top = Math.max(0, y), front = Math.max(0, z);
    Y -= h * 0.34 * top * (0.35 + 0.65 * front) * (1 - 0.45 * x * x);
    Y += h * 0.1 * Math.max(0, -z) * top;
    p.setXYZ(i, x * widen * w / 2, Math.max(0.006, Y), z * widen * d / 2);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.beanbag);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
}
/** Small round side table with a book stack and a little plant. */
export function sideTable(g, M, K, F, w, h, seed, extras) {
  const B = new Batch(), r = w / 2;
  B.add(K.oak, xf(cylG(r, r, 0.025, 36), { p: [0, h - 0.0125, 0] }));
  B.add(M.blackMetal, xf(cylG(0.018, 0.018, h - 0.045, 12), { p: [0, (h - 0.025) / 2 + 0.01, 0] }));
  B.add(M.blackMetal, xf(cylG(0.15, 0.16, 0.018, 32), { p: [0, 0.009, 0] }));
  extras?.(B, rng(seed), h);
  B.into(g, true);
}
