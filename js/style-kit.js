/**
 * style-kit.js — procedural soft furnishings and accessories for the room
 * styles (see js/bedroom-styles.js): draped bedding and throws, cushions,
 * curtains, lamps and pendants, framed art, mirrors, rugs, plants, candles,
 * baskets, macramé and fairy lights.
 *
 * DOM-free: the canvas textures (linen, knit, rugs, rattan, prints...) are
 * only drawn in a browser; in Node (GLB export) the same materials fall back
 * to plain colours. Small parts are merged per material with decor.js' Batch.
 */
import * as THREE from 'three';
import { BOX, Batch, addLeaf, cylG, leafGeo, pot, rng, xf } from './decor.js';

const TAU = Math.PI * 2;
const HAS_DOM = typeof document !== 'undefined' && typeof document.createElement === 'function';
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const V2 = (x, y) => new THREE.Vector2(x, y);

// ===================================================================== textures
function mkTex(w, h, draw, { rep = [1, 1], color = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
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
/** Draw `fn` at x and wrapped copies at x ± W / y ± H so tiles repeat cleanly. */
function wrapDraw(W, H, x, y, fn) { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) fn(x + dx, y + dy); }

function drawLinen(ctx, W, H) {
  const r = rng('linen');
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) { ctx.fillStyle = `rgba(80,70,60,${0.05 + r() * 0.07})`; ctx.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 2) { ctx.fillStyle = `rgba(80,70,60,${0.04 + r() * 0.06})`; ctx.fillRect(x, 0, 1, H); }
  for (let i = 0; i < 260; i++) { // slubs
    const x = r() * W, y = (r() * H) | 0, l = 4 + r() * 26;
    ctx.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.25 + r() * 0.35})` : `rgba(70,60,50,${0.07 + r() * 0.09})`;
    ctx.fillRect(x, y, l, 1);
    if (x + l > W) ctx.fillRect(x - W, y, l, 1);
  }
  grain(ctx, W, H, 10, 'linen-g');
}
function drawKnit(ctx, S) {
  ctx.fillStyle = '#5f5b55';
  ctx.fillRect(0, 0, S, S);
  const cols = 8, rows = 10, cw = S / cols, rh = S / rows;
  for (let j = -1; j <= rows; j++) {
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * cw, cy = (j + 0.5) * rh + (i % 2 ? 0 : 0);
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + s * cw * 0.21, cy);
        ctx.rotate(s * 0.5);
        const g = ctx.createRadialGradient(-s * 2, -rh * 0.15, 1, 0, 0, cw * 0.46);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#d7d2ca');
        g.addColorStop(1, '#77726b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, cw * 0.25, rh * 0.66, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}
function drawChannels(ctx, S) { // quilted channels (velvet bedspread)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += S / 4) {
    const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(60,45,30,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 10, 0, 20, S);
    ctx.fillStyle = 'rgba(40,30,20,0.18)';
    ctx.fillRect(x - 0.5, 0, 1, S);
  }
  grain(ctx, S, S, 6, 'chan');
}
function drawKantha(ctx, S) { // rust quilt with cream running stitches
  ctx.fillStyle = '#a7552f';
  ctx.fillRect(0, 0, S, S);
  grain(ctx, S, S, 14, 'kantha-g');
  const r = rng('kantha');
  for (let y = 3, row = 0; y < S; y += 8, row++) {
    for (let x = (row % 2) * 6 - 6; x < S; x += 12) {
      ctx.fillStyle = `rgba(245,230,205,${0.55 + r() * 0.3})`;
      ctx.fillRect(x + r(), y, 6, 1.6);
    }
  }
}
function drawBerber(ctx, W, H) {
  const r = rng('berber');
  ctx.fillStyle = '#efe7d7';
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 26, 'berber-g');
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = r() * H, k = r();
    ctx.fillStyle = k < 0.5 ? 'rgba(255,252,244,0.35)' : 'rgba(190,176,152,0.22)';
    ctx.beginPath(); ctx.arc(x, y, 1 + r() * 2.2, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(58,52,48,0.85)';
  ctx.lineCap = ctx.lineJoin = 'round';
  const cols = 4, rows = 2, dx = W / cols, dy = H / rows;
  for (let k = -cols; k <= cols * 2; k++) {
    for (const sg of [1, -1]) {
      ctx.lineWidth = 3.2 + r() * 2.2;
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const y = (s / 24) * H, x = k * dx + sg * (y / dy) * (dx / 2) + (r() - 0.5) * 4;
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y + (r() - 0.5) * 3);
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { // little motifs in some diamonds
    if ((i + j) % 2) continue;
    const cx = (i + 0.5) * dx, cy = (j + 0.5) * dy;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 9, cy - 9); ctx.lineTo(cx + 9, cy + 9); ctx.moveTo(cx + 9, cy - 9); ctx.lineTo(cx - 9, cy + 9); ctx.stroke();
  }
}
function stepDiamond(ctx, cx, cy, R, st, col) {
  ctx.fillStyle = col;
  for (let y = -R; y < R; y += st) {
    const hw = Math.max(0, Math.round((R - Math.abs(y + st / 2)) / st) * st);
    if (hw > 0) ctx.fillRect(cx - hw, cy + y, hw * 2, st);
  }
}
function drawKilim(ctx, W, H) {
  const C = { rust: '#a4502f', terra: '#c46d45', mustard: '#d3a13f', navy: '#2e3a52', cream: '#eee1c6', brown: '#5d3324', blush: '#d9a089' };
  ctx.fillStyle = C.rust;
  ctx.fillRect(0, 0, W, H);
  const band = (y, h, col) => { ctx.fillStyle = col; ctx.fillRect(0, y, W, h); };
  for (const top of [true, false]) { // borders along the long sides
    const y0 = top ? 0 : H - 46;
    band(y0, 46, C.navy);
    band(top ? 40 : H - 46, 6, C.cream);
    ctx.fillStyle = C.mustard;
    for (let x = 0; x < W; x += 24) { // sawtooth
      ctx.beginPath();
      const yb = top ? 8 : H - 8, yt = top ? 30 : H - 30;
      ctx.moveTo(x, yb); ctx.lineTo(x + 12, yt); ctx.lineTo(x + 24, yb); ctx.fill();
    }
  }
  ctx.fillStyle = C.cream; // end bands where the fringe starts
  ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H);
  const n = 3;
  for (let i = 0; i < n; i++) {
    const cx = W * (i + 0.5) / n, cy = H / 2;
    [[92, C.cream], [80, C.navy], [66, C.mustard], [52, C.terra], [38, C.cream], [24, C.brown], [12, C.blush]]
      .forEach(([R, col]) => stepDiamond(ctx, cx, cy, R, 6, col));
  }
  for (let i = 0; i <= n; i++) { // half diamonds and hooks between the medallions
    const cx = W * i / n;
    for (const cy of [70, H - 70]) {
      stepDiamond(ctx, cx, cy, 22, 6, C.mustard);
      stepDiamond(ctx, cx, cy, 10, 6, C.navy);
    }
    stepDiamond(ctx, cx, H / 2, 16, 4, C.cream);
  }
  grain(ctx, W, H, 18, 'kilim-g');
  const r = rng('kilim');
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,240,220,${0.04 + r() * 0.05})`; ctx.fillRect(0, r() * H, W, 1 + r() * 3); } // weft lines
}
function drawPersian(ctx, W, H) {
  const C = { field: '#7a2e27', navy: '#1f2a3d', gold: '#d2b17e', cream: '#e6d8bd', rust: '#a9552f', teal: '#3e6262' };
  const r = rng('persian');
  ctx.fillStyle = C.field;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '40,10,10' : '160,80,60'},${0.06 + r() * 0.07})`; ctx.fillRect(0, r() * H, W, 6 + r() * 26); } // abrash
  const B = 34;
  ctx.fillStyle = C.navy; // border
  ctx.fillRect(0, 0, W, B); ctx.fillRect(0, H - B, W, B); ctx.fillRect(0, 0, B, H); ctx.fillRect(W - B, 0, B, H);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
  ctx.strokeRect(B + 3, B + 3, W - 2 * B - 6, H - 2 * B - 6);
  ctx.strokeStyle = C.cream; ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, W - 10, H - 10);
  for (let x = 20; x < W; x += 26) for (const y of [B / 2, H - B / 2]) rosette(x, y, 6, C.gold, C.rust);
  for (let y = 20; y < H; y += 26) for (const x of [B / 2, W - B / 2]) rosette(x, y, 6, C.gold, C.rust);
  function rosette(x, y, s, a, b) {
    ctx.fillStyle = a;
    for (let k = 0; k < 4; k++) { const t = k * TAU / 4; ctx.beginPath(); ctx.arc(x + Math.cos(t) * s * 0.7, y + Math.sin(t) * s * 0.7, s * 0.45, 0, TAU); ctx.fill(); }
    ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, s * 0.4, 0, TAU); ctx.fill();
  }
  const medallion = (cx, cy, rx, ry, cols) => cols.forEach((col, i) => {
    const kx = rx * (1 - i * 0.2), ky = ry * (1 - i * 0.2);
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let s = 0; s <= 64; s++) {
      const t = s / 64 * TAU, lobe = 1 + 0.13 * Math.cos(8 * t);
      const x = cx + Math.cos(t) * kx * lobe * (0.75 + 0.25 * Math.abs(Math.cos(t))), y = cy + Math.sin(t) * ky * lobe;
      if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.fill();
  });
  medallion(W / 2, H / 2, 118, 78, [C.gold, C.navy, C.cream, C.rust, C.navy]);
  for (const sx of [-1, 1]) { ctx.fillStyle = C.navy; ctx.beginPath(); ctx.ellipse(W / 2 + sx * 150, H / 2, 22, 14, 0, 0, TAU); ctx.fill(); }
  for (const [cx, cy] of [[B, B], [W - B, B], [B, H - B], [W - B, H - B]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(B, B, W - 2 * B, H - 2 * B); ctx.clip();
    medallion(cx, cy, 80, 56, [C.navy, C.gold, C.teal]);
    ctx.restore();
  }
  for (let i = 0; i < 70; i++) { // small field motifs
    const x = B + 12 + r() * (W - 2 * B - 24), y = B + 12 + r() * (H - 2 * B - 24);
    if (Math.hypot((x - W / 2) / 140, (y - H / 2) / 95) < 1) continue;
    rosette(x, y, 4 + r() * 3, r() < 0.5 ? C.gold : C.cream, r() < 0.5 ? C.teal : C.navy);
  }
  for (let i = 0; i < 26; i++) { // wear
    const x = r() * W, y = r() * H, g = ctx.createRadialGradient(x, y, 1, x, y, 30 + r() * 50);
    g.addColorStop(0, 'rgba(235,220,200,0.16)'); g.addColorStop(1, 'rgba(235,220,200,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 80, y - 80, 160, 160);
  }
  grain(ctx, W, H, 22, 'persian-g');
}
function drawFur(ctx, S) {
  const r = rng('fur');
  ctx.fillStyle = '#dcd6cc';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 3200; i++) {
    const x = r() * S, y = r() * S, a = r() * TAU, l = 6 + r() * 14, v = r();
    ctx.strokeStyle = v < 0.7 ? `rgba(255,253,248,${0.18 + r() * 0.22})` : `rgba(140,128,112,${0.08 + r() * 0.1})`;
    ctx.lineWidth = 1 + r() * 1.6;
    wrapDraw(S, S, x, y, (px, py) => {
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + Math.cos(a + 1) * l * 0.6, py + Math.sin(a + 1) * l * 0.6, px + Math.cos(a) * l, py + Math.sin(a) * l);
      ctx.stroke();
    });
  }
}
function drawRattan(ctx, S) { // cane webbing with open holes (alpha)
  ctx.clearRect(0, 0, S, S);
  const r = rng('rattan'), n = 8, st = S / n;
  const strand = (x0, y0, x1, y1, w) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#b78a52'); g.addColorStop(0.5, '#d9b27a'); g.addColorStop(1, '#b78a52');
    ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  for (let i = 0; i <= n; i++) {
    strand(i * st, -4, i * st, S + 4, 5 + r());
    strand(-4, i * st, S + 4, i * st, 5 + r());
  }
  for (let k = -n; k <= n; k++) {
    strand(k * st, 0, k * st + S, S, 3.2);
    strand(k * st + S, 0, k * st, S, 3.2);
  }
}
function drawSeagrass(ctx, S) {
  const r = rng('seagrass');
  ctx.fillStyle = '#9c8a62';
  ctx.fillRect(0, 0, S, S);
  const rows = 12, rh = S / rows;
  for (let j = 0; j < rows; j++) {
    for (let x = -rh; x < S + rh; x += rh * 0.55) {
      const g = ctx.createLinearGradient(x, j * rh, x + rh * 0.5, (j + 1) * rh);
      const t = 0.85 + r() * 0.3;
      g.addColorStop(0, `rgb(${150 * t | 0},${132 * t | 0},${92 * t | 0})`);
      g.addColorStop(0.5, `rgb(${206 * t | 0},${188 * t | 0},${140 * t | 0})`);
      g.addColorStop(1, `rgb(${140 * t | 0},${122 * t | 0},${84 * t | 0})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, j * rh + 1); ctx.lineTo(x + rh * 0.45, j * rh + 1); ctx.lineTo(x + rh * 0.75, (j + 1) * rh - 1); ctx.lineTo(x + rh * 0.3, (j + 1) * rh - 1);
      ctx.fill();
    }
  }
}
function drawLimewash(ctx, S) {
  const r = rng('limewash');
  ctx.fillStyle = '#e9e4dd';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, rad = 30 + r() * 110, dark = r() < 0.5;
    wrapDraw(S, S, x, y, (px, py) => {
      const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
      g.addColorStop(0, dark ? 'rgba(150,140,130,0.16)' : 'rgba(255,255,255,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    });
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 160; i++) { // criss-cross brush strokes
    const x = r() * S, y = r() * S, a = (r() < 0.5 ? 0.6 : -0.6) + (r() - 0.5) * 0.6, l = 40 + r() * 90;
    ctx.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(120,110,100,0.09)';
    ctx.lineWidth = 6 + r() * 14;
    wrapDraw(S, S, x, y, (px, py) => { ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + 10, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); ctx.stroke(); });
  }
  grain(ctx, S, S, 8, 'lime-g');
}
function drawMudcloth(ctx, S) {
  ctx.fillStyle = '#ece4d4';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#2c2622';
  ctx.strokeStyle = '#2c2622';
  ctx.lineCap = 'round';
  const r = rng('mud');
  for (let row = 0; row < 6; row++) {
    const y = 18 + row * 40, kind = row % 3;
    for (let x = 14; x < S; x += 26) {
      if (kind === 0) { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke(); }
      else if (kind === 1) { ctx.fillRect(x - 9, y - 2, 14 + r() * 4, 4); }
      else { for (const d of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(x + d * 0.3, y + d, 2.6, 0, TAU); ctx.fill(); } }
    }
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y + 20); ctx.lineTo(S, y + 20); ctx.stroke();
  }
  grain(ctx, S, S, 16, 'mud-g');
}
function drawStripes(ctx, S) {
  ctx.fillStyle = '#efe9df';
  ctx.fillRect(0, 0, S, S);
  const bands = [[20, 26, '#97a48b'], [58, 6, '#b8704a'], [76, 26, '#97a48b'], [132, 26, '#97a48b'], [170, 6, '#b8704a'], [188, 26, '#97a48b']];
  for (const [x, w, c] of bands) { ctx.fillStyle = c; ctx.fillRect(x, 0, w, S); }
  grain(ctx, S, S, 14, 'stripe-g');
}
function drawKilimCushion(ctx, S) {
  ctx.fillStyle = '#b4603c';
  ctx.fillRect(0, 0, S, S);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const cx = (i + 0.5) * S / 3, cy = (j + 0.5) * S / 3;
    stepDiamond(ctx, cx, cy, 36, 6, '#efe2c6');
    stepDiamond(ctx, cx, cy, 26, 6, '#2e3a52');
    stepDiamond(ctx, cx, cy, 14, 6, '#d3a13f');
  }
  grain(ctx, S, S, 14, 'kc-g');
}
function drawBamboo(ctx, S) {
  const r = rng('bamboo');
  for (let y = 0; y < S; y += 4) {
    const t = 0.85 + r() * 0.3;
    ctx.fillStyle = `rgb(${196 * t | 0},${160 * t | 0},${104 * t | 0})`;
    ctx.fillRect(0, y, S, 3);
    ctx.fillStyle = 'rgba(60,40,20,0.35)';
    ctx.fillRect(0, y + 3, S, 1);
  }
  ctx.fillStyle = 'rgba(70,50,30,0.6)';
  for (const x of [S * 0.2, S * 0.8]) ctx.fillRect(x, 0, 2, S);
}
function drawMirror(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, '#eef2f3'); g.addColorStop(0.45, '#d5dde0'); g.addColorStop(0.8, '#c3ccd0'); g.addColorStop(1, '#d9e0e2');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(205,190,170,0.35)'; ctx.fillRect(0, H * 0.62, W, H * 0.38); // a hint of the room
  for (const [x, w, a] of [[0.18, 0.12, 0.45], [0.36, 0.05, 0.3]]) {
    ctx.save(); ctx.translate(W * x, 0); ctx.transform(1, 0, -0.35, 1, 0, 0);
    ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(0, 0, W * w, H);
    ctx.restore();
  }
}
function paper(ctx, W, H, col) {
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 10, 'paper' + col);
}
function drawArtArch(ctx, W, H) { // warm minimal print: arch, sun, line
  paper(ctx, W, H, '#efe6d7');
  ctx.fillStyle = '#c98a63';
  ctx.beginPath(); ctx.moveTo(W * 0.18, H * 0.86); ctx.lineTo(W * 0.18, H * 0.52); ctx.arc(W * 0.42, H * 0.52, W * 0.24, Math.PI, 0); ctx.lineTo(W * 0.66, H * 0.86); ctx.fill();
  ctx.fillStyle = '#e1c79e';
  ctx.beginPath(); ctx.arc(W * 0.7, H * 0.3, W * 0.15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9aa58b';
  ctx.fillRect(W * 0.46, H * 0.62, W * 0.36, H * 0.24);
  ctx.strokeStyle = '#2b2725'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W * 0.1, H * 0.4); ctx.bezierCurveTo(W * 0.35, H * 0.25, W * 0.55, H * 0.6, W * 0.9, H * 0.42); ctx.stroke();
}
function drawArtLeaf(ctx, W, H) { // line-art branch + moon
  paper(ctx, W, H, '#ece2d1');
  ctx.fillStyle = '#d7c3a4';
  ctx.beginPath(); ctx.arc(W * 0.5, H * 0.72, W * 0.3, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b8704a';
  ctx.beginPath(); ctx.arc(W * 0.72, H * 0.24, W * 0.07, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2b2725'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(W * 0.32, H * 0.86); ctx.bezierCurveTo(W * 0.38, H * 0.6, W * 0.3, H * 0.4, W * 0.44, H * 0.16); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const t = 0.2 + i * 0.1, x = W * (0.33 + 0.06 * Math.sin(t * 6)), y = H * (0.86 - t * 0.7), s = i % 2 ? 1 : -1;
    ctx.beginPath(); ctx.ellipse(x + s * W * 0.07, y, W * 0.07, H * 0.025, s * -0.5, 0, TAU); ctx.stroke();
  }
}
function drawLandscape(ctx, W, H) { // moody dusk landscape oil painting
  const r = rng('land');
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#26343b'); sky.addColorStop(0.55, '#5b6461'); sky.addColorStop(0.85, '#b38a5c'); sky.addColorStop(1, '#d8a96b');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '230,200,150' : '30,40,45'},${0.05 + r() * 0.08})`; ctx.beginPath(); ctx.ellipse(r() * W, r() * H * 0.5, 40 + r() * 90, 6 + r() * 12, (r() - 0.5) * 0.2, 0, TAU); ctx.fill(); }
  const hill = (y0, amp, col, seed) => {
    const q = rng(seed); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y0 - amp * (0.5 + 0.5 * Math.sin(x / W * 5 + q() * 6)) - q() * 6);
    ctx.lineTo(W, H); ctx.fill();
  };
  hill(H * 0.58, 40, '#3b4a48', 'h1');
  hill(H * 0.64, 30, '#2c3a34', 'h2');
  const lake = ctx.createLinearGradient(0, H * 0.66, 0, H * 0.8);
  lake.addColorStop(0, '#c39565'); lake.addColorStop(1, '#4b5550');
  ctx.fillStyle = lake; ctx.fillRect(0, H * 0.66, W, H * 0.14);
  hill(H * 0.86, 20, '#1f2b25', 'h3');
  ctx.fillStyle = '#18211c'; ctx.fillRect(0, H * 0.84, W, H * 0.16);
  for (let i = 0; i < 9; i++) { // tree silhouettes
    const x = W * (0.05 + r() * 0.35) + (i > 4 ? W * 0.55 : 0), h = H * (0.18 + r() * 0.16);
    ctx.fillStyle = '#16201b';
    ctx.beginPath(); ctx.moveTo(x, H * 0.86 - h); ctx.lineTo(x - h * 0.22, H * 0.87); ctx.lineTo(x + h * 0.22, H * 0.87); ctx.fill();
  }
  grain(ctx, W, H, 18, 'land-g');
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(255,255,255,${r() * 0.035})`; ctx.fillRect(r() * W, r() * H, 6 + r() * 14, 1 + r() * 2); } // brush texture
}

let TEX = null;
/** Canvas textures for the style kit (empty object outside a browser). */
export function styleTextures() {
  if (TEX) return TEX;
  TEX = {};
  if (!HAS_DOM) return TEX;
  TEX.linen = mkTex(256, 256, drawLinen, { rep: [1 / 0.32, 1 / 0.32] });
  TEX.knit = mkTex(256, 256, drawKnit, { rep: [1 / 0.38, 1 / 0.38] });
  TEX.knitBump = mkTex(256, 256, drawKnit, { rep: [1 / 0.38, 1 / 0.38], color: false });
  TEX.channels = mkTex(256, 256, drawChannels, { rep: [1 / 0.36, 1] });
  TEX.kantha = mkTex(256, 256, drawKantha, { rep: [1 / 0.3, 1 / 0.3] });
  TEX.berber = mkTex(512, 352, drawBerber);
  TEX.kilim = mkTex(512, 352, drawKilim);
  TEX.persian = mkTex(512, 352, drawPersian);
  TEX.fur = mkTex(256, 256, drawFur, { rep: [1 / 0.22, 1 / 0.22] });
  TEX.furBump = mkTex(256, 256, drawFur, { rep: [1 / 0.22, 1 / 0.22], color: false });
  TEX.rattan = mkTex(256, 256, drawRattan, { rep: [1 / 0.1, 1 / 0.1] });
  TEX.seagrass = mkTex(256, 256, drawSeagrass, { rep: [1 / 0.18, 1 / 0.18] });
  TEX.limewash = mkTex(512, 512, drawLimewash, { rep: [1 / 1.1, 1 / 1.1] });
  TEX.mudcloth = mkTex(256, 256, drawMudcloth);
  TEX.stripes = mkTex(256, 256, drawStripes);
  TEX.kilimCushion = mkTex(256, 256, drawKilimCushion);
  TEX.bamboo = mkTex(256, 256, drawBamboo, { rep: [1, 1 / 0.25] });
  TEX.artArch = mkTex(360, 504, drawArtArch);
  TEX.artLeaf = mkTex(360, 504, drawArtLeaf);
  TEX.landscape = mkTex(600, 400, drawLandscape);
  TEX.mirror = mkTex(256, 512, drawMirror);
  for (const k of ['berber', 'kilim', 'persian', 'mudcloth', 'stripes', 'kilimCushion', 'artArch', 'artLeaf', 'landscape', 'mirror']) TEX[k].wrapS = TEX[k].wrapT = THREE.ClampToEdgeWrapping;
  return TEX;
}

// ======================================================= light-emitting materials
/** Every light-emitting material of the room styles: userData.baseGlow (day) / nightGlow (evening). */
export const GLOWS = [];
/** A light-emitting standard material, registered for evening mode (night defaults to 3 x day). */
export function glowMaterial(color, emissive, base, name, o = {}, night = base * 3) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, emissive, emissiveIntensity: base, name, ...o });
  m.userData.baseGlow = base;
  m.userData.nightGlow = night;
  GLOWS.push(m);
  return m;
}

/** Soft additive glow planes ("halos") that fake the light pool of LEDs on walls and floors. */
export const HALOS = [];
let HALO_TEX = null;
const HALO_MATS = new Map();
export function haloMaterial(color, day = 0.05, night = 0.8) {
  const key = `${color}|${day}|${night}`;
  if (!HALO_MATS.has(key)) {
    if (!HALO_TEX) {
      HALO_TEX = mkTex(128, 128, (ctx, W, H) => {
        const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.6)');
        g.addColorStop(0.65, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
      HALO_TEX.wrapS = HALO_TEX.wrapT = THREE.ClampToEdgeWrapping;
    }
    const m = new THREE.MeshBasicMaterial({ color, map: HALO_TEX, transparent: true, opacity: day, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, name: 'Halo' });
    m.userData.halo = { day, night };
    HALO_MATS.set(key, m);
    HALOS.push(m);
  }
  return HALO_MATS.get(key);
}
/** A w x h glow plane facing +z at p (rotated r). Browser only: returns null in Node (and GLB exports skip it). */
export function halo(parent, w, h, color, p = [0, 0, 0], r = [0, 0, 0], { day = 0.05, night = 0.8 } = {}) {
  if (!HAS_DOM) return null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), haloMaterial(color, day, night));
  m.position.set(...p);
  m.rotation.set(r[0], r[1], r[2]);
  m.renderOrder = 5;
  m.castShadow = m.receiveShadow = false;
  m.userData.isHalo = true;
  m.raycast = () => {}; // never picked
  parent.add(m);
  return m;
}

// =================================================================== room frames
/** Room edges with unit direction `ed` and inward normal `n`. */
export function roomWalls(room) {
  const inside = (p) => {
    let c = false;
    for (let i = 0, j = room.poly.length - 1; i < room.poly.length; j = i++) {
      const [xi, zi] = room.poly[i], [xj, zj] = room.poly[j];
      if ((zi > p[1]) !== (zj > p[1]) && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  return room.edges.map((e) => {
    const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), ed = [(e.b[0] - e.a[0]) / L, (e.b[1] - e.a[1]) / L];
    let n = [-ed[1], ed[0]];
    if (!inside([(e.a[0] + e.b[0]) / 2 + n[0] * 0.03, (e.a[1] + e.b[1]) / 2 + n[1] * 0.03])) n = [ed[1], -ed[0]];
    return { wall: e.wall, a: e.a, b: e.b, L, ed, n };
  });
}
/** The wall an item backs onto (pose: pos, rot, d): { O = point on the wall behind its centre, x0..x1 = wall extent along the item's x } or null. */
export function wallBehind(room, pose, reach = 0.4) {
  const f = [Math.sin(pose.rot), Math.cos(pose.rot)], ex = [Math.cos(pose.rot), -Math.sin(pose.rot)];
  let best = null;
  for (const w of roomWalls(room)) {
    if (w.n[0] * f[0] + w.n[1] * f[1] < 0.96) continue;
    const dist = (pose.pos[0] - w.a[0]) * w.n[0] + (pose.pos[1] - w.a[1]) * w.n[1];
    if (dist < 0 || dist > pose.d / 2 + reach || (best && dist > best.dist)) continue;
    const O = [pose.pos[0] - w.n[0] * dist, pose.pos[1] - w.n[1] * dist];
    const xa = (w.a[0] - O[0]) * ex[0] + (w.a[1] - O[1]) * ex[1], xb = (w.b[0] - O[0]) * ex[0] + (w.b[1] - O[1]) * ex[1];
    best = { dist, O, x0: Math.min(xa, xb), x1: Math.max(xa, xb), wall: w.wall, ex };
  }
  return best;
}
/** Frame at the corner of walls `along` and `other`: at(a, t) = a metres along `along`, t metres into the room. rot faces into the room. */
export function cornerFrame(room, along, other) {
  const W = roomWalls(room), wa = W.find((w) => w.wall === along), wo = W.find((w) => w.wall === other);
  if (!wa || !wo) return null;
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3;
  const O = [wa.a, wa.b].find((p) => [wo.a, wo.b].some((q) => near(p, q))) ?? wa.a;
  const ua = O === wa.a ? wa.ed : [-wa.ed[0], -wa.ed[1]];
  return { at: (a, t) => [O[0] + ua[0] * a + wa.n[0] * t, O[1] + ua[1] * a + wa.n[1] * t], rot: Math.atan2(wa.n[0], wa.n[1]), ua, n: wa.n, O };
}
/** A group on wall `wallId` of `room`, `s` metres along it from the corner with `fromWall`, local +z into the room. */
export function wallGroup(room, wallId, fromWall, s) {
  const fr = cornerFrame(room, wallId, fromWall);
  if (!fr) return null;
  const g = new THREE.Group(), p = fr.at(s, 0);
  g.position.set(p[0], 0, p[1]);
  g.rotation.y = fr.rot;
  return g;
}

// ==================================================================== materials
let MATS = null;
/** Shared materials of the style kit (made once). `glows` lists the light-emitting ones. */
export function kitMats() {
  if (MATS) return MATS;
  const T = styleTextures();
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const cloth = (color, name, o = {}) => std({ color, map: T.linen ?? null, roughness: 0.96, side: THREE.DoubleSide, name, ...o });
  const printed = (tex, fallback, name, o = {}) => std(tex ? { color: 0xffffff, map: tex, roughness: 0.95, name, ...o } : { color: fallback, roughness: 0.95, name, ...o });
  const velvet = (color, sheen, name, o = {}) => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.78, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.32, side: THREE.DoubleSide, name, ...o,
  });
  const glows = GLOWS;
  const glow = (color, emissive, base, name, o = {}) => glowMaterial(color, emissive, base, name, o);
  MATS = {
    glows,
    // --- bedding & textiles
    sheetWhite: cloth(0xf6f4ef, 'SheetWhite'),
    pillowWhite: cloth(0xf8f6f1, 'PillowWhite'),
    duvetOat: cloth(0xd8cbb4, 'DuvetOatmealLinen'),
    shamOat: cloth(0xc6b496, 'ShamOatmeal'),
    stripe: printed(T.stripes, 0x9aa58b, 'CushionSageStripe', { side: THREE.DoubleSide }),
    cushionRust: cloth(0xb8704a, 'CushionTerracotta'),
    knitCream: std(T.knit ? { color: 0xf2ebdf, map: T.knit, bumpMap: T.knitBump, bumpScale: 0.03, roughness: 1, side: THREE.DoubleSide, name: 'ChunkyKnitCream' } : { color: 0xefe8dc, roughness: 1, side: THREE.DoubleSide, name: 'ChunkyKnitCream' }),
    curtainOat: cloth(0xe3d8c6, 'CurtainOatLinen'),
    duvetCream: cloth(0xf0e8db, 'DuvetCream'),
    quiltRust: printed(T.kantha, 0xa7552f, 'QuiltRustKantha', { side: THREE.DoubleSide }),
    throwMustard: cloth(0xc89a3e, 'ThrowMustard'),
    shamRust: cloth(0xb0613e, 'ShamRustLinen'),
    velvetMustard: velvet(0xb98a2a, 0xf0d27a, 'VelvetMustard'),
    mudcloth: printed(T.mudcloth, 0xe6dccb, 'CushionMudcloth', { side: THREE.DoubleSide }),
    kilimCushion: printed(T.kilimCushion, 0xb4603c, 'CushionKilim', { side: THREE.DoubleSide }),
    curtainNatural: cloth(0xe9dfcf, 'CurtainNaturalLinen'),
    duvetIvory: cloth(0xeee8dc, 'DuvetIvory'),
    velvetOchre: velvet(0xa8731f, 0xf2c870, 'BedspreadOchreVelvet', T.channels ? { map: T.channels } : {}),
    velvetCaramel: velvet(0x9c6634, 0xe0aa72, 'VelvetCaramel'),
    velvetBlush: velvet(0xc08a80, 0xf4cfc6, 'VelvetBlush'),
    velvetRust: velvet(0x8e3f27, 0xd98a64, 'VelvetRust'),
    velvetGreen: velvet(0x2c4637, 0x7aa58a, 'VelvetForest'),
    curtainOchre: velvet(0x9c6a1e, 0xe8bc64, 'CurtainOchreVelvet'),
    faux: std(T.fur ? { color: 0xe2cfb3, map: T.fur, bumpMap: T.furBump, bumpScale: 0.02, roughness: 1, side: THREE.DoubleSide, name: 'FauxFurCaramel' } : { color: 0xd9c3a5, roughness: 1, side: THREE.DoubleSide, name: 'FauxFurCaramel' }),
    sheepskin: std(T.fur ? { color: 0xfaf6ec, map: T.fur, bumpMap: T.furBump, bumpScale: 0.03, roughness: 1, name: 'Sheepskin' } : { color: 0xf3eee2, roughness: 1, name: 'Sheepskin' }),
    // --- rugs
    rugBerber: printed(T.berber, 0xece4d4, 'RugBerberWool'),
    rugKilim: printed(T.kilim, 0xa4502f, 'RugKilim'),
    rugPersian: printed(T.persian, 0x7a2e27, 'RugPersian'),
    rugBack: std({ color: 0xcfc5b4, roughness: 1, name: 'RugEdge' }),
    fringe: std({ color: 0xefe6d4, roughness: 1, name: 'RugFringe' }),
    // --- woods, metals, ceramics
    oak: std({ color: 0xc9a476, roughness: 0.6, name: 'LightOak' }),
    oakDark: std({ color: 0x8a6440, roughness: 0.6, name: 'OakDark' }),
    walnut: std({ color: 0x5b3b26, roughness: 0.55, name: 'Walnut' }),
    brass: std({ color: 0xc29a55, roughness: 0.28, metalness: 0.9, name: 'BrassAged' }),
    gilt: std({ color: 0xc8a25a, roughness: 0.35, metalness: 0.85, name: 'GiltFrame' }),
    iron: std({ color: 0x232325, roughness: 0.5, metalness: 0.4, name: 'BlackIron' }),
    ceramicCream: std({ color: 0xeee6d8, roughness: 0.35, name: 'CeramicCream' }),
    ceramicBlack: std({ color: 0x26282a, roughness: 0.3, name: 'CeramicCharcoal' }),
    ceramicGreen: std({ color: 0x55705e, roughness: 0.32, name: 'CeramicGreen' }),
    stone: std({ color: 0xb5aea3, roughness: 0.9, name: 'StonePot' }),
    terracotta: std({ color: 0xb4663f, roughness: 0.85, name: 'TerracottaPot' }),
    glass: new THREE.MeshStandardMaterial({ color: 0xe9f1f0, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, depthWrite: false, name: 'GlassJar' }),
    amberGlass: new THREE.MeshStandardMaterial({ color: 0xc78a3a, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false, name: 'AmberGlass' }),
    mirror: std(T.mirror ? { color: 0xffffff, map: T.mirror, roughness: 0.1, metalness: 0.3, name: 'Mirror' } : { color: 0xd8dfe2, roughness: 0.1, metalness: 0.3, name: 'Mirror' }),
    mount: std({ color: 0xf7f3ea, roughness: 0.9, name: 'PrintMount' }),
    artArch: printed(T.artArch, 0xd6b394, 'PrintArch', { roughness: 0.8 }),
    artLeaf: printed(T.artLeaf, 0xd8c7aa, 'PrintBranch', { roughness: 0.8 }),
    landscape: printed(T.landscape, 0x56605a, 'PaintingLandscape', { roughness: 0.6 }),
    rattan: std(T.rattan ? { color: 0xffffff, map: T.rattan, alphaTest: 0.45, roughness: 0.85, side: THREE.DoubleSide, name: 'RattanCane' } : { color: 0xc49a5e, roughness: 0.85, side: THREE.DoubleSide, name: 'RattanCane' }),
    rattanSolid: std({ color: 0xb88a52, roughness: 0.8, name: 'RattanSolid' }),
    seagrass: std(T.seagrass ? { color: 0xffffff, map: T.seagrass, roughness: 0.95, side: THREE.DoubleSide, name: 'Seagrass' } : { color: 0xb9a274, roughness: 0.95, side: THREE.DoubleSide, name: 'Seagrass' }),
    bamboo: std(T.bamboo ? { color: 0xffffff, map: T.bamboo, roughness: 0.8, side: THREE.DoubleSide, name: 'BambooBlind' } : { color: 0xc4a06a, roughness: 0.8, side: THREE.DoubleSide, name: 'BambooBlind' }),
    rope: std({ color: 0xf0e7d7, roughness: 1, name: 'CottonRope' }),
    limewash: std(T.limewash ? { color: 0xc4714f, map: T.limewash, roughness: 0.97, name: 'LimewashTerracotta' } : { color: 0xb9694c, roughness: 0.97, name: 'LimewashTerracotta' }),
    wax: std({ color: 0xf5efe2, roughness: 0.6, name: 'CandleWax' }),
    wick: std({ color: 0x1d1a18, roughness: 0.9, name: 'Wick' }),
    wire: std({ color: 0x3a3428, roughness: 0.6, metalness: 0.3, name: 'FairyWire' }),
    // --- plants
    oliveA: std({ color: 0x75845f, roughness: 0.7, side: THREE.DoubleSide, name: 'OliveLeaf' }),
    oliveB: std({ color: 0xa4ac8c, roughness: 0.7, side: THREE.DoubleSide, name: 'OliveLeafSilver' }),
    bark: std({ color: 0x6d604f, roughness: 0.95, name: 'OliveBark' }),
    cactus: std({ color: 0x5b7c51, roughness: 0.55, name: 'Cactus' }),
    rubberA: std({ color: 0x23321f, roughness: 0.32, side: THREE.DoubleSide, name: 'RubberLeaf' }),
    rubberB: std({ color: 0x47262d, roughness: 0.32, side: THREE.DoubleSide, name: 'RubberLeafBurgundy' }),
    succulent: std({ color: 0x8aa695, roughness: 0.55, side: THREE.DoubleSide, name: 'Succulent' }),
    eucalyptus: std({ color: 0x8fa497, roughness: 0.7, side: THREE.DoubleSide, name: 'Eucalyptus' }),
    pampas: std({ color: 0xe6d6b8, roughness: 1, name: 'PampasPlume' }),
    driedStem: std({ color: 0xa08a64, roughness: 1, name: 'DriedStem' }),
    // --- light emitters (scaled up in evening mode)
    shadeLinen: glow(0xf4ecde, 0xffc98a, 0.45, 'ShadeLinenGlow', { map: T.linen ?? null, side: THREE.DoubleSide, roughness: 0.95 }),
    shadePleat: glow(0xf1e6cf, 0xffc27a, 0.45, 'ShadePleatedGlow', { side: THREE.DoubleSide, roughness: 0.9 }),
    shadeRattan: glow(0xffffff, 0xffb25e, 0.35, 'ShadeRattanGlow', T.rattan ? { map: T.rattan, alphaTest: 0.45, side: THREE.DoubleSide } : { color: 0xc49a5e, side: THREE.DoubleSide }),
    lantern: glow(0xfbf8f1, 0xffd9a0, 0.55, 'PaperLanternGlow', { side: THREE.DoubleSide, roughness: 1 }),
    opal: glow(0xfbf6ec, 0xffd8a2, 0.6, 'OpalGlassGlow', { roughness: 0.3 }),
    bulb: glow(0xfff6e2, 0xffd59a, 1.6, 'WarmBulb', { roughness: 0.3 }),
    fairy: glow(0xfff2cf, 0xffc25a, 1.4, 'FairyBulb', { roughness: 0.3 }),
    flame: glow(0xffe2a0, 0xff9a2a, 2.2, 'CandleFlame', { roughness: 0.4 }),
    picLight: glow(0xfff1d6, 0xffd09a, 1.2, 'PictureLightGlow', { roughness: 0.4 }),
  };
  return MATS;
}

// ===================================================================== geometry
/**
 * Cloth lying on a box top and hanging over its edges (duvet, quilt, throw).
 * The support's top is |x| <= hx, z <= zEdge at height `top` (a mattress with
 * square edges). The cloth sits `lift` above it, plumped by `puff` in the
 * middle, and wraps the support's edges at radius `lift` (so stacked layers
 * stay concentric and never cut through each other), hanging `maxDown` below
 * its top with soft folds shared by all layers.
 * Flat extent: x in [x0, x1], z in [z0, z1]. Free edges that lie on top can
 * roll down onto the layer below: roll = { z0: [belowLift, belowPuff], ... }.
 */
export function drapeGeo({ hx, zEdge, top, x0, x1, z0, z1, lift = 0.03, puff = 0.035, wave = 0.012, waveLen = 0.24, wrinkle = 0.004, nx = 60, nz = 76, seed = 'drape', maxDown = 9, roll = {} }) {
  const rw = rng(seed), rf = rng('bed-folds');
  const ph = [rw() * TAU, rw() * TAU, rw() * TAU, rw() * TAU], fp = [rf() * TAU, rf() * TAU];
  const R = lift, arc = Math.PI * R / 2;
  const ext = (key) => (roll[key] ? (Math.PI / 2) * (lift + puff - roll[key][0]) + 0.004 : 0);
  const X0 = x0 - ext('x0'), X1 = x1 + ext('x1'), Z0 = z0 - ext('z0'), Z1 = z1 + ext('z1');
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2);
  let k = 0;
  for (let j = 0; j <= nz; j++) {
    const q = Z0 + (Z1 - Z0) * (j / nz), qc = Math.min(z1, Math.max(z0, q));
    for (let i = 0; i <= nx; i++) {
      const s = X0 + (X1 - X0) * (i / nx), sc = Math.min(x1, Math.max(x0, s));
      const ex = Math.max(0, Math.abs(sc) - hx), ez = Math.max(0, qc - zEdge);
      let X, Y, Z, E = 0;
      if (ex === 0 && ez === 0) { // on top: plump in the middle, a few soft wrinkles
        E = smooth((hx - Math.abs(sc)) / 0.14) * smooth((zEdge - qc) / 0.14);
        const wr = Math.sin(sc * 9 + ph[0] + Math.sin(qc * 4 + ph[1])) * Math.sin(qc * 7 + ph[2]) + 0.5 * Math.sin(sc * 23 + qc * 17 + ph[3]);
        X = sc; Z = qc;
        Y = top + lift + puff * E + wrinkle * wr * (0.3 + 0.7 * E);
      } else { // round the edge (centred on the support's corner), then hang
        const e = Math.hypot(ex, ez), dx = Math.sign(sc) * ex / e, dz = ez / e;
        const bx = Math.sign(sc) * Math.min(Math.abs(sc), hx), bz = Math.min(qc, zEdge);
        let out, down;
        if (e < arc) { const th = e / R; out = R * Math.sin(th); down = R * (1 - Math.cos(th)); }
        else { const h = e - arc; out = R + h * 0.05; down = R + h; }
        const hang = clamp01((e - arc) / 0.16);
        const along = ez > 0 && ex === 0 ? sc : qc + (ez > 0 ? sc : 0);
        out += wave * hang * (Math.sin(along / waveLen * TAU + fp[0]) + 0.45 * Math.sin(along / (waveLen * 0.47) * TAU + fp[1]));
        if (down > maxDown) { out += (down - maxDown) * 0.6; down = maxDown; }
        X = bx + dx * out; Z = bz + dz * out;
        Y = top + lift - down;
      }
      // free edges roll down onto the layer below
      const rollAt = (key, over, ux, uz) => {
        if (!(over > 0) || !roll[key]) return;
        const rr = Math.max(0.004, lift - roll[key][0] + (puff - roll[key][1]) * E);
        const th = Math.min(over / rr, Math.PI / 2), rest = Math.max(0, over - rr * Math.PI / 2);
        X += ux * rr * Math.sin(th); Z += uz * rr * Math.sin(th);
        Y -= rr * (1 - Math.cos(th)) + rest;
      };
      rollAt('x0', x0 - s, -1, 0); rollAt('x1', s - x1, 1, 0); rollAt('z0', z0 - q, 0, -1); rollAt('z1', q - z1, 0, 1);
      pos[k * 3] = X; pos[k * 3 + 1] = Y; pos[k * 3 + 2] = Z;
      uv[k * 2] = s; uv[k * 2 + 1] = q;
      k++;
    }
  }
  const idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Plump cushion / pillow (w x h face, t thick) with pinched seams and pointy corners, facing +z. */
export function cushionGeo(w, h, t, { plump = 1, ears = 1, seg = 14 } = {}) {
  const g = new THREE.BoxGeometry(w, h, t, seg, seg, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = (2 * x) / w, ny = (2 * y) / h;
    const prof = Math.pow(Math.max(0, Math.cos(nx * Math.PI / 2) * Math.cos(ny * Math.PI / 2)), 0.5);
    z *= 0.1 + 0.9 * prof * plump;
    x *= 1 - 0.07 * ears * (1 - ny * ny);
    y *= 1 - 0.07 * ears * (1 - nx * nx);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** Box with rounded edges of radius r (folded blankets, boxes). */
export function softBox(w, h, d, r, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg, seg * 2), p = g.attributes.position;
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const cx = Math.max(-ix, Math.min(ix, x)), cy = Math.max(-iy, Math.min(iy, y)), cz = Math.max(-iz, Math.min(iz, z));
    const dx = x - cx, dy = y - cy, dz = z - cz, L = Math.hypot(dx, dy, dz) || 1;
    p.setXYZ(i, cx + (dx / L) * r, cy + (dy / L) * r, cz + (dz / L) * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Gathered curtain panel: heading at y = 0, hem at y = -h, folds along x, facing +z. UVs in metres. */
export function curtainGeo(w, h, { folds = 6, depth = 0.045, flare = 0.12, seed = 'curtain', nx = 72, ny = 14 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, nx, ny);
  g.translate(0, -h / 2, 0);
  const p = g.attributes.position, uv = g.attributes.uv, rnd = rng(seed);
  const amp = Array.from({ length: folds + 2 }, () => 0.7 + rnd() * 0.6);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), t = clamp01(x / w + 0.5), k = clamp01(-y / h);
    const f = t * folds, fi = Math.min(folds, Math.floor(f)), fr = f - fi, a = amp[fi] * (1 - fr) + amp[fi + 1] * fr;
    p.setXYZ(i, x * (1 + flare * k), y, depth * a * Math.sin(f * TAU) * (1 + 0.3 * k));
    uv.setXY(i, x, y);
  }
  g.computeVertexNormals();
  return g;
}

/** Lathe from [radius, height] pairs, optionally ribbed (n ribs of relative depth). */
export function lathe(prof, seg = 32, ribs = 0, ribDepth = 0.05) {
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => V2(a, b)), seg);
  if (ribs) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), s = 1 + ribDepth * Math.cos(ribs * a);
      p.setX(i, x * s); p.setZ(i, z * s);
    }
    g.computeVertexNormals();
  }
  return g;
}
/** Open lamp shade between radii rb (bottom) and rt (top), optionally pleated. */
export function shadeGeo(rb, rt, h, pleats = 0, depth = 0.04) {
  const g = new THREE.CylinderGeometry(rt, rb, h, pleats ? pleats * 4 : 40, 4, true);
  if (pleats) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), s = 1 + depth * Math.abs(Math.sin(pleats * a));
      p.setX(i, x * s); p.setZ(i, z * s);
    }
    g.computeVertexNormals();
  }
  return g;
}
const sphere = (r, ws = 16, hs = 12) => new THREE.SphereGeometry(r, ws, hs);
const torus = (r, t, seg = 24, arc = TAU) => new THREE.TorusGeometry(r, t, 8, seg, arc);

/** Tube along points (array of [x, y, z]). */
function tube(pts, r, seg = 24, radial = 6) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, radial, false);
}

// ======================================================================= pieces
/** Glow anchor: an empty object marking where a warm light sits (used by evening mode). */
export function glowAnchor(parent, x, y, z, power = 1, color = 0xffb46b, range = 3.2) {
  const o = new THREE.Object3D();
  o.name = 'GlowAnchor';
  o.position.set(x, y, z);
  o.userData.glow = { power, color, range };
  parent.add(o);
  return o;
}

/** Table lamps standing at (x, y, z). Returns the bulb height above y. */
export function tableLamp(B, K, kind, x, y, z) {
  if (kind === 'ceramic') { // ribbed cream ceramic base + linen drum
    B.add(K.ceramicCream, xf(lathe([[0, 0], [0.055, 0], [0.072, 0.03], [0.085, 0.1], [0.078, 0.17], [0.05, 0.225], [0.022, 0.26], [0.018, 0.275], [0, 0.275]], 40, 14, 0.06), { p: [x, y, z] }));
    B.add(K.brass, xf(cylG(0.008, 0.008, 0.07, 10), { p: [x, y + 0.31, z] }));
    B.add(K.shadeLinen, xf(shadeGeo(0.155, 0.15, 0.21), { p: [x, y + 0.42, z] }));
    for (const yy of [0.315, 0.525]) B.add(K.shadeLinen, xf(torus(0.152, 0.003, 40), { p: [x, y + yy, z], r: [Math.PI / 2, 0, 0] }));
    B.add(K.bulb, xf(sphere(0.03), { p: [x, y + 0.37, z] }));
    return 0.4;
  }
  if (kind === 'rattan') { // turned wood base + woven dome
    B.add(K.oakDark, xf(lathe([[0, 0], [0.07, 0], [0.07, 0.016], [0.035, 0.03], [0.028, 0.12], [0.04, 0.16], [0.026, 0.2], [0.014, 0.24], [0, 0.24]], 28), { p: [x, y, z] }));
    B.add(K.shadeRattan, xf(lathe([[0.165, 0], [0.16, 0.05], [0.145, 0.1], [0.115, 0.15], [0.07, 0.185], [0.02, 0.2], [0, 0.2]], 40), { p: [x, y + 0.24, z] }));
    B.add(K.rattanSolid, xf(torus(0.165, 0.006, 40), { p: [x, y + 0.24, z], r: [Math.PI / 2, 0, 0] }));
    B.add(K.bulb, xf(sphere(0.03), { p: [x, y + 0.3, z] }));
    return 0.32;
  }
  // brass column + pleated empire shade
  B.add(K.brass, xf(lathe([[0, 0], [0.065, 0], [0.068, 0.012], [0.03, 0.026], [0.016, 0.05], [0.016, 0.26], [0.024, 0.27], [0.012, 0.3], [0, 0.3]], 32), { p: [x, y, z] }));
  B.add(K.shadePleat, xf(shadeGeo(0.15, 0.09, 0.2, 18, 0.035), { p: [x, y + 0.42, z] }));
  B.add(K.brass, xf(torus(0.15, 0.003, 40), { p: [x, y + 0.32, z], r: [Math.PI / 2, 0, 0] }));
  B.add(K.bulb, xf(sphere(0.028), { p: [x, y + 0.38, z] }));
  return 0.4;
}

/** Ceiling pendant hanging from (x, ceil, z); returns the bulb height. */
export function pendant(B, K, kind, x, ceil, z) {
  if (kind === 'lantern') { // large paper lantern
    const R = 0.2, cy = ceil - 0.3;
    B.add(K.ceramicCream, xf(cylG(0.05, 0.05, 0.02, 20), { p: [x, ceil - 0.01, z] }));
    B.add(K.wick, xf(cylG(0.003, 0.003, 0.12, 6), { p: [x, ceil - 0.06, z] }));
    const g = new THREE.SphereGeometry(R, 48, 36), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i), lat = Math.acos(THREE.MathUtils.clamp(v.y / R, -1, 1));
      v.multiplyScalar(1 + 0.018 * Math.cos(lat * 30));
      v.y *= 0.9;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    B.add(K.lantern, xf(g, { p: [x, cy, z] }));
    B.add(K.bulb, xf(sphere(0.04), { p: [x, cy, z] }));
    return cy;
  }
  if (kind === 'rattan') { // woven bell
    const top = ceil - 0.12;
    B.add(K.rattanSolid, xf(cylG(0.05, 0.05, 0.02, 20), { p: [x, ceil - 0.01, z] }));
    B.add(K.wick, xf(cylG(0.003, 0.003, 0.12, 6), { p: [x, ceil - 0.06, z] }));
    B.add(K.shadeRattan, xf(lathe([[0.3, 0], [0.29, 0.06], [0.25, 0.15], [0.18, 0.24], [0.09, 0.3], [0.03, 0.32], [0, 0.32]], 48), { p: [x, top - 0.32, z] }));
    B.add(K.rattanSolid, xf(torus(0.3, 0.008, 48), { p: [x, top - 0.32, z], r: [Math.PI / 2, 0, 0] }));
    B.add(K.bulb, xf(sphere(0.04), { p: [x, top - 0.12, z] }));
    return top - 0.12;
  }
  // opal globe on a brass stem
  const cy = ceil - 0.36;
  B.add(K.brass, xf(cylG(0.06, 0.06, 0.025, 24), { p: [x, ceil - 0.0125, z] }));
  B.add(K.brass, xf(cylG(0.007, 0.007, 0.13, 10), { p: [x, ceil - 0.09, z] }));
  B.add(K.brass, xf(lathe([[0, 0.065], [0.012, 0.06], [0.05, 0.03], [0.064, 0], [0, 0]], 24), { p: [x, cy + 0.14, z] }));
  B.add(K.opal, xf(sphere(0.16, 40, 28), { p: [x, cy, z] }));
  return cy;
}

/** Framed print/painting group (origin at the frame's back centre, facing +z). */
export function framedArt(K, { w, h, frame = 0.03, depth = 0.028, mount = 0.05, frameMat, artMat, gilt = false }) {
  const g = new THREE.Group(), B = new Batch();
  const fm = frameMat ?? K.oak;
  const f = gilt ? frame * 1.6 : frame;
  for (const s of [-1, 1]) {
    B.add(fm, xf(BOX, { p: [0, s * (h / 2 - f / 2), depth / 2], s: [w, f, depth] }));
    B.add(fm, xf(BOX, { p: [s * (w / 2 - f / 2), 0, depth / 2], s: [f, h - 2 * f, depth] }));
    if (gilt) { // raised inner bead
      B.add(K.brass, xf(BOX, { p: [0, s * (h / 2 - f - 0.006), depth + 0.002], s: [w - 2 * f, 0.012, 0.01] }));
      B.add(K.brass, xf(BOX, { p: [s * (w / 2 - f - 0.006), 0, depth + 0.002], s: [0.012, h - 2 * f, 0.01] }));
    }
  }
  const iw = w - 2 * f, ih = h - 2 * f;
  if (mount > 0) B.add(K.mount, xf(BOX, { p: [0, 0, depth * 0.45], s: [iw, ih, 0.004] }));
  B.into(g, true);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(iw - 2 * mount, ih - 2 * mount), artMat);
  art.position.z = depth * 0.45 + 0.0025;
  art.receiveShadow = true;
  g.add(art);
  return g;
}

function outline(kind, w, h) {
  const s = new THREE.Shape(), r = w / 2;
  if (kind === 'round') { s.absarc(0, 0, r, 0, TAU, false); return s; }
  if (kind === 'capsule') {
    s.moveTo(r, -h / 2 + r); s.lineTo(r, h / 2 - r); s.absarc(0, h / 2 - r, r, 0, Math.PI, false);
    s.lineTo(-r, -h / 2 + r); s.absarc(0, -h / 2 + r, r, Math.PI, TAU, false);
    return s;
  }
  // arch: flat bottom, round top
  s.moveTo(-r, -h / 2); s.lineTo(r, -h / 2); s.lineTo(r, h / 2 - r); s.absarc(0, h / 2 - r, r, 0, Math.PI, false); s.lineTo(-r, -h / 2);
  return s;
}
/** Mirror with a frame of width f (round / capsule / arch), centred at the origin, facing +z. */
export function mirror(K, kind, w, h, f, frameMat, depth = 0.025) {
  const g = new THREE.Group();
  const inner = outline(kind, w - 2 * f, h - 2 * f), ring = outline(kind, w, h);
  ring.holes.push(new THREE.Path(inner.getPoints(48).reverse()));
  const fg = new THREE.ExtrudeGeometry(ring, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 36 });
  const fm = new THREE.Mesh(fg, frameMat);
  fm.castShadow = fm.receiveShadow = true;
  const gg = new THREE.ShapeGeometry(inner, 36), uv = gg.attributes.uv; // UVs 0..1 across the glass
  gg.computeBoundingBox();
  const bb = gg.boundingBox;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (uv.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  const gm = new THREE.Mesh(gg, K.mirror);
  gm.position.z = depth * 0.4;
  g.add(fm, gm);
  return g;
}

/** Rug: textured top, edge binding, optional fringe at the two short ends (x = ±w/2). Origin on the floor. */
export function rug(K, w, d, mat, { thick = 0.012, fringe = 0.06, seed = 'rug' } = {}) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [K.rugBack, K.rugBack, mat, K.rugBack, K.rugBack, K.rugBack]);
  top.position.y = thick / 2;
  top.receiveShadow = true;
  g.add(top);
  if (fringe > 0) {
    const B = new Batch(), rnd = rng(seed);
    for (const sx of [-1, 1]) {
      for (let z = -d / 2 + 0.01; z < d / 2 - 0.005; z += 0.014) {
        const l = fringe * (0.8 + rnd() * 0.4), a = (rnd() - 0.5) * 0.3;
        B.add(K.fringe, xf(BOX, { p: [sx * (w / 2 + l / 2 - 0.004), 0.003, z + Math.sin(a) * l / 2], r: [0, a, 0], s: [l, 0.004, 0.006] }));
      }
    }
    B.into(g, false);
  }
  return g;
}
/** Sheepskin pelt (~w x d), irregular outline with leg lobes. */
export function sheepskin(K, w, d, seed = 'pelt') {
  const rnd = rng(seed), s = new THREE.Shape(), n = 72;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * TAU;
    let k = 1 + 0.05 * Math.sin(3 * t + 1) + 0.04 * Math.sin(7 * t) + (rnd() - 0.5) * 0.03;
    for (const c of [0.62, Math.PI - 0.62, Math.PI + 0.62, TAU - 0.62]) {
      const dt = (((t - c + Math.PI) % TAU) + TAU) % TAU - Math.PI; // angular distance to a leg lobe
      k += 0.13 * Math.exp(-(dt * dt) / 0.02);
    }
    const x = Math.cos(t) * (w / 2) * k * 0.9, y = Math.sin(t) * (d / 2) * k * 0.9;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.03, bevelSegments: 3, curveSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, K.sheepskin);
  m.position.y = 0.014;
  m.castShadow = false;
  m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

/** Candle with a flame; `holder`: null | 'jar' | 'brass' (taper on a candlestick). Returns top y. */
export function candle(B, K, x, y, z, { h = 0.08, r = 0.03, holder = null } = {}) {
  let y0 = y;
  if (holder === 'brass') {
    B.add(K.brass, xf(lathe([[0, 0], [0.045, 0], [0.045, 0.008], [0.012, 0.02], [0.01, 0.15], [0.022, 0.16], [0.02, 0.18], [0, 0.18]], 24), { p: [x, y, z] }));
    y0 = y + 0.18;
    r = 0.011;
    h = 0.2;
  }
  B.add(K.wax, xf(cylG(r, r, h, 20), { p: [x, y0 + h / 2, z] }));
  if (holder === 'jar') B.add(K.amberGlass, xf(cylG(r + 0.012, r + 0.012, h + 0.03, 20, true), { p: [x, y0 + (h + 0.03) / 2, z] }));
  B.add(K.wick, xf(cylG(0.0015, 0.0015, 0.012, 5), { p: [x, y0 + h + 0.006, z] }));
  B.add(K.flame, xf(sphere(0.006, 8, 6), { p: [x, y0 + h + 0.02, z], s: [1, 2.2, 1] }));
  return y0 + h;
}

/** Woven basket (open top) standing at (x, y, z). */
export function basket(B, K, r, h, x, y, z, { mat, handles = true } = {}) {
  const m = mat ?? K.seagrass;
  B.add(m, xf(lathe([[0, 0], [r * 0.88, 0], [r * 0.97, h * 0.08], [r, h * 0.5], [r * 1.02, h], [r * 0.97, h], [r * 0.95, h * 0.5], [r * 0.85, 0.01], [0, 0.01]], 32), { p: [x, y, z] }));
  B.add(K.rattanSolid, xf(torus(r * 1.01, 0.008, 32), { p: [x, y + h, z], r: [Math.PI / 2, 0, 0] }));
  if (handles) for (const s of [-1, 1]) B.add(K.rattanSolid, xf(torus(0.035, 0.006, 12, Math.PI), { p: [x + s * r * 1.02, y + h - 0.01, z], r: [0, Math.PI / 2, 0] }));
}

/** Stack of books (n) lying flat at (x, y, z). Returns the top y. */
export function bookStack(B, F, rnd, x, y, z, n, { w = 0.17, d = 0.24, yaw = 0 } = {}) {
  let yy = y;
  for (let i = 0; i < n; i++) {
    const t = 0.022 + rnd() * 0.018;
    B.add(F.books[Math.floor(rnd() * F.books.length)], xf(BOX, { p: [x, yy + t / 2, z], r: [0, yaw + (rnd() - 0.5) * 0.25, 0], s: [w * (0.85 + rnd() * 0.2), t, d * (0.85 + rnd() * 0.2)] }));
    yy += t;
  }
  return yy;
}

/** Neatly folded blankets/towels stacked at (x, y, z). */
export function folded(B, mats, x, y, z, w, d, rnd) {
  let yy = y;
  for (const m of mats) {
    const t = 0.05 + rnd() * 0.025;
    B.add(m, xf(softBox(w, t, d, t * 0.42), { p: [x + (rnd() - 0.5) * 0.02, yy + t / 2, z + (rnd() - 0.5) * 0.015], r: [0, (rnd() - 0.5) * 0.08, 0] }));
    yy += t;
  }
  return yy;
}

/** Vase with dried pampas plumes / eucalyptus / stems. */
export function vase(B, K, x, y, z, { kind = 'pampas', mat, h = 0.24, r = 0.06, seed = 'vase' } = {}) {
  const rnd = rng(seed);
  B.add(mat ?? K.ceramicCream, xf(lathe([[0, 0], [r * 0.7, 0], [r, h * 0.2], [r * 1.05, h * 0.5], [r * 0.6, h * 0.82], [r * 0.35, h * 0.92], [r * 0.42, h], [r * 0.32, h], [0, h * 0.4]], 28), { p: [x, y, z] }));
  const n = kind === 'pampas' ? 6 : 5;
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * TAU + rnd() * 0.5, lean = 0.12 + rnd() * 0.25, L = (kind === 'pampas' ? 0.5 : 0.36) * (0.8 + rnd() * 0.35);
    const dir = [Math.sin(lean) * Math.sin(yaw), Math.cos(lean), Math.sin(lean) * Math.cos(yaw)];
    const base = [x, y + h * 0.75, z];
    B.add(K.driedStem, xf(cylG(0.0025, 0.0025, L, 4), { p: [base[0] + dir[0] * L / 2, base[1] + dir[1] * L / 2, base[2] + dir[2] * L / 2], r: [lean, yaw, 0] }));
    const tip = [base[0] + dir[0] * L, base[1] + dir[1] * L, base[2] + dir[2] * L];
    if (kind === 'pampas') B.add(K.pampas, xf(sphere(0.03, 10, 8), { p: [tip[0] + dir[0] * 0.06, tip[1] + dir[1] * 0.06, tip[2] + dir[2] * 0.06], r: [lean, yaw, 0], s: [0.9, 4.2, 0.9] }));
    else {
      const lg = leafGeo(0.035, 0.032, 'oval', 0.05);
      for (let k = 0; k < 7; k++) {
        const t = 0.35 + k * 0.1, p = [base[0] + dir[0] * L * t, base[1] + dir[1] * L * t, base[2] + dir[2] * L * t];
        addLeaf(B, K.eucalyptus, lg, p, yaw + (k % 2 ? 1.6 : -1.6), 1.1 + rnd() * 0.4);
      }
    }
  }
}

/** Little succulent rosette in a pot at (x, y, z). */
export function succulent(B, K, F, x, y, z, { potMat, r = 0.04, seed = 's' } = {}) {
  const rnd = rng(seed), top = pot(B, potMat ?? K.terracotta, r, 0.055, x, z, y, F);
  const lg = leafGeo(0.035, 0.022, 'oval', 0.35);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8; i++) {
    addLeaf(B, K.succulent, lg, [x, top + ring * 0.008, z], (i / 8) * TAU + ring * 0.4 + rnd() * 0.2, ring ? 0.55 : 1.15);
  }
}

/** Trailing pothos vines spilling over an edge (pot at x, y, z; edge plane at zEdge). */
export function trailing(B, K, F, rnd, x, y, z, zEdge, drop, { potMat } = {}) {
  const top = pot(B, potMat ?? K.ceramicCream, 0.07, 0.1, x, z, y, F);
  const lg = leafGeo(0.055, 0.05, 'heart', 0.15);
  for (let i = 0; i < 12; i++) addLeaf(B, i % 3 ? F.leaf : F.leafLight, lg, [x + (rnd() - 0.5) * 0.06, top, z + (rnd() - 0.5) * 0.06], rnd() * TAU, 0.5 + rnd() * 0.7);
  for (let v = 0; v < 5; v++) {
    const side = (rnd() - 0.5) * 0.7, len = drop * (0.45 + rnd() * 0.55);
    const path = [[x, top + 0.02, z], [x + side * 0.4, y + 0.015, zEdge - 0.01], [x + side * 0.55, y - len, zEdge + 0.03 + rnd() * 0.03]];
    for (let s = 0; s < 2; s++) {
      const [a, b] = [path[s], path[s + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.floor(L / 0.05));
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        addLeaf(B, (k + v) % 3 ? F.leaf : F.leafLight, lg, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], rnd() * 0.8 - 0.4, 1.2 + rnd() * 0.5, (rnd() - 0.5) * 0.8);
      }
    }
  }
}

/** Fairy lights strung in sagging swags through anchor points (each [x, y, z]). */
export function fairyLights(B, K, pts, { sag = 0.1, spacing = 0.085 } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y -= sag * 2;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    B.add(K.wire, new THREE.TubeGeometry(curve, 28, 0.0016, 4, false).toNonIndexed());
    const L = curve.getLength(), n = Math.max(2, Math.round(L / spacing));
    for (let k = 1; k < n; k++) {
      const p = curve.getPointAt(k / n);
      B.add(K.fairy, xf(sphere(0.0125, 7, 5), { p: [p.x, p.y - 0.01, p.z] }));
    }
  }
}

/** Macramé wall hanging: dowel at y = 0, cords knotted in a diamond net, V-cut fringe. */
export function macrame(B, K, w, h, seed = 'macrame') {
  const rnd = rng(seed), n = 16, dx = w / n;
  B.add(K.oak, xf(cylG(0.011, 0.011, w + 0.16, 10), { p: [0, 0, 0.01], r: [0, 0, Math.PI / 2] }));
  B.add(K.rope, xf(tube([[-w / 2 - 0.05, 0, 0.012], [0, 0.17, 0.004], [w / 2 + 0.05, 0, 0.012]], 0.003, 16, 4), {}));
  const netTop = -0.06, rowH = 0.045, rows = 10;
  for (let i = 0; i < n; i++) { // cords
    const x = -w / 2 + (i + 0.5) * dx, tip = -h + 0.22 * Math.abs(x) / (w / 2) - rnd() * 0.02;
    B.add(K.rope, xf(cylG(0.0045, 0.0045, -tip, 5), { p: [x, tip / 2, 0.012] }));
    B.add(K.rope, xf(torus(0.012, 0.004, 8, Math.PI), { p: [x, 0.004, 0.012], r: [0, 0, 0] }));
  }
  for (let rI = 0; rI < rows; rI++) { // alternating square knots inside a diamond
    const y = netTop - rI * rowH, off = rI % 2;
    for (let i = off; i < n - 1; i += 2) {
      const x = -w / 2 + (i + 1) * dx, u = Math.abs(x) / (w / 2), v = Math.abs(rI - (rows - 1) / 2) / ((rows - 1) / 2);
      if (u + v * 0.9 > 1.05) continue;
      B.add(K.rope, xf(sphere(0.013, 7, 5), { p: [x, y, 0.016], s: [1.5, 1, 0.8] }));
    }
  }
  for (let i = 0; i < n; i++) { // a band of gathering knots
    const x = -w / 2 + (i + 0.5) * dx;
    B.add(K.rope, xf(sphere(0.008, 6, 4), { p: [x, netTop - rows * rowH - 0.03, 0.016] }));
  }
}

/** Picture-frame wall mouldings: frames = [{x0, x1, y0, y1}] in a wall frame (x along, y up, +z out). */
export function panelling(B, mat, frames, { strip = 0.032, depth = 0.016, rails = [] } = {}) {
  for (const f of frames) {
    const w = f.x1 - f.x0, h = f.y1 - f.y0, cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
    for (const s of [-1, 1]) {
      B.add(mat, xf(BOX, { p: [cx, cy + s * (h / 2 - strip / 2), depth / 2], s: [w, strip, depth] }));
      B.add(mat, xf(BOX, { p: [cx + s * (w / 2 - strip / 2), cy, depth / 2], s: [strip, h - 2 * strip, depth] }));
    }
  }
  for (const r of rails) B.add(mat, xf(BOX, { p: [(r.x0 + r.x1) / 2, r.y, 0.02], s: [r.x1 - r.x0, 0.05, 0.04] }));
}

/** Arch shape (w wide, h tall, flat bottom at y = 0) as a flat geometry facing +z; UVs in metres. */
export function archGeo(w, h) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return new THREE.ShapeGeometry(s, 40);
}

// ======================================================================== plants
/** Olive tree in a stone pot: slender trunk, airy silver-green canopy. */
export function olivePlant(group, K, F, w, h, seed = 'olive') {
  const B = new Batch(), rnd = rng(seed), pr = Math.min(0.15, w / 2);
  const soil = pot(B, K.stone, pr, Math.min(0.3, h * 0.22), 0, 0, 0, F);
  const top = h * 0.55;
  B.add(K.bark, tube([[0, soil - 0.02, 0], [0.02, soil + (top - soil) * 0.35, 0.01], [-0.015, soil + (top - soil) * 0.7, -0.01], [0.01, top, 0.005]], 0.017, 16, 7).toNonIndexed());
  const lg = leafGeo(0.07, 0.016, 'oval', 0.1);
  const tips = [];
  for (let i = 0; i < 6; i++) {
    const yaw = i * 1.3 + rnd() * 0.5, len = 0.2 + rnd() * 0.18, up = 0.35 + rnd() * 0.35;
    const s = [0, top - 0.06 + rnd() * 0.08, 0], e = [Math.sin(yaw) * len * 0.75, s[1] + len * up + 0.12, Math.cos(yaw) * len * 0.75];
    B.add(K.bark, tube([s, [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2 + 0.03, (s[2] + e[2]) / 2], e], 0.007, 8, 5).toNonIndexed());
    tips.push(e);
  }
  for (const t of tips) {
    for (let k = 0; k < 80; k++) {
      const a = rnd() * TAU, rr = Math.sqrt(rnd()) * 0.17, yy = (rnd() - 0.4) * 0.22;
      const p = [t[0] + Math.cos(a) * rr, Math.min(h - 0.03, t[1] + yy), t[2] + Math.sin(a) * rr];
      addLeaf(B, k % 3 ? K.oliveA : K.oliveB, lg, p, rnd() * TAU, 0.5 + rnd() * 1.6, (rnd() - 0.5) * 1.2);
    }
  }
  B.into(group, true);
}
/** San Pedro cactus: three ribbed columns in a terracotta pot. */
export function cactusPlant(group, K, F, w, h, seed = 'cactus') {
  const B = new Batch(), rnd = rng(seed), pr = Math.min(0.14, w / 2);
  const soil = pot(B, K.terracotta, pr, Math.min(0.24, h * 0.2), 0, 0, 0, F);
  const cols = [[0, 0, 1, 0.055], [0.06, 0.035, 0.74, 0.048], [-0.055, -0.03, 0.56, 0.044]];
  const ribbed = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), s = 1 - 0.13 * (0.5 - 0.5 * Math.cos(7 * a));
      p.setX(i, x * s); p.setZ(i, z * s);
    }
    geo.computeVertexNormals();
    return geo;
  };
  for (const [cx, cz, k, r] of cols) {
    const L = (h - soil - 0.04) * k, lean = (rnd() - 0.5) * 0.08;
    const col = ribbed(new THREE.CylinderGeometry(r, r * 1.04, L, 42, 5, true)).translate(0, L / 2, 0);
    const cap = ribbed(new THREE.SphereGeometry(r * 0.98, 42, 5, 0, TAU, 0, Math.PI / 2)).scale(1, 0.7, 1).translate(0, L, 0);
    for (const geo of [col, cap]) B.add(K.cactus, xf(geo, { p: [cx, soil - 0.01, cz], r: [lean, 0, lean * 0.5] }));
  }
  B.into(group, true);
}
/** Rubber plant (Ficus elastica): upright stems with big glossy dark leaves. */
export function rubberPlant(group, K, F, w, h, seed = 'rubber') {
  const B = new Batch(), rnd = rng(seed), pr = Math.min(0.16, w / 2);
  const soil = pot(B, K.ceramicBlack, pr, Math.min(0.3, h * 0.24), 0, 0, 0, F);
  const stems = [[0.02, 0.0, 1], [-0.05, 0.03, 0.8], [0.04, -0.04, 0.66]];
  for (const [sx, sz, k] of stems) {
    const top = soil + (h - soil - 0.05) * k, lean = [(rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06];
    B.add(F.trunk, xf(cylG(0.006, 0.009, top - soil, 6), { p: [sx + lean[0] / 2, (soil + top) / 2, sz + lean[1] / 2], r: [lean[1], 0, -lean[0]] }));
    const n = Math.max(3, Math.round((top - soil) / 0.11));
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n, yy = soil + (top - soil) * (0.25 + 0.75 * t), yaw = i * 2.4 + rnd() * 0.5;
      const len = 0.24 - 0.08 * t, pitch = 1.25 - 0.75 * t;
      const p = [sx + lean[0] * t, yy, sz + lean[1] * t];
      addLeaf(B, i % 3 === 0 ? K.rubberB : K.rubberA, leafGeo(len, len * 0.52, 'oval', 0.08), p, yaw, pitch, (rnd() - 0.5) * 0.3);
    }
    addLeaf(B, K.rubberB, leafGeo(0.07, 0.022, 'oval', 0.02), [sx + lean[0], top, sz + lean[1]], rnd() * TAU, 0.15); // new sheath
  }
  B.into(group, true);
}
/** Pothos in a macramé hanger hanging from a ceiling hook at (x, ceil, z). Returns the pot top y. */
export function hangingPlant(B, K, F, x, ceil, z, { drop = 0.75, seed = 'hang' } = {}) {
  const rnd = rng(seed), potY = ceil - drop, pr = 0.08;
  B.add(K.brass, xf(torus(0.02, 0.004, 12), { p: [x, ceil - 0.03, z] }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4, px = x + Math.sin(a) * (pr + 0.01), pz = z + Math.cos(a) * (pr + 0.01);
    B.add(K.rope, tube([[x, ceil - 0.05, z], [x + Math.sin(a) * 0.035, ceil - drop * 0.45, z + Math.cos(a) * 0.035], [px, potY + 0.06, pz], [x + Math.sin(a) * pr * 0.6, potY - 0.02, z + Math.cos(a) * pr * 0.6]], 0.0035, 18, 4).toNonIndexed());
    B.add(K.rope, xf(sphere(0.01, 8, 6), { p: [x + Math.sin(a) * 0.035, ceil - drop * 0.45, z + Math.cos(a) * 0.035] }));
  }
  B.add(K.rope, xf(sphere(0.016, 8, 6), { p: [x, potY - 0.05, z] }));
  for (let i = 0; i < 9; i++) B.add(K.rope, xf(cylG(0.003, 0.003, 0.16, 4), { p: [x + (rnd() - 0.5) * 0.02, potY - 0.13, z + (rnd() - 0.5) * 0.02] }));
  const top = pot(B, K.ceramicCream, pr, 0.11, x, z, potY, F);
  const lg = leafGeo(0.06, 0.055, 'heart', 0.15);
  for (let i = 0; i < 14; i++) addLeaf(B, i % 3 ? F.leaf : F.leafLight, lg, [x + (rnd() - 0.5) * 0.08, top, z + (rnd() - 0.5) * 0.08], rnd() * TAU, 0.6 + rnd() * 0.6);
  for (let v = 0; v < 6; v++) { // vines tumbling down
    const a = rnd() * TAU, len = 0.35 + rnd() * 0.45;
    const path = [[x + Math.sin(a) * pr, top, z + Math.cos(a) * pr], [x + Math.sin(a) * (pr + 0.08), top - len, z + Math.cos(a) * (pr + 0.08)]];
    const n = Math.round(len / 0.05);
    for (let k = 0; k <= n; k++) {
      const t = k / n, p = [path[0][0] + (path[1][0] - path[0][0]) * t, path[0][1] + (path[1][1] - path[0][1]) * t, path[0][2] + (path[1][2] - path[0][2]) * t];
      addLeaf(B, (k + v) % 3 ? F.leaf : F.leafLight, lg, p, a + rnd() - 0.5, 1.4 + rnd() * 0.4, (rnd() - 0.5) * 0.8);
    }
  }
  return top;
}
