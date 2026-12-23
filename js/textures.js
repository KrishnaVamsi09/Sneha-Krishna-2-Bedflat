/**
 * textures.js — procedural floor textures drawn on <canvas> (browser only).
 * Floor UVs are in metres, so each texture's repeat = 1 / (metres it covers).
 */
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasTexture(px, metres, draw, renderer, pxH = px, metresH = metres) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = pxH;
  draw(c.getContext('2d'), px, pxH);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metresH);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  return t;
}

function oak(ctx, S) {
  const r = rng(7), planks = 12, pw = S / planks;
  for (let i = 0; i < planks; i++) {
    let y = -r() * S;
    while (y < S) {
      const len = S * (0.35 + r() * 0.4);
      const tone = 0.94 + r() * 0.1;
      const base = [206 * tone, 170 * tone, 126 * tone].map((v) => Math.min(255, v | 0));
      ctx.fillStyle = `rgb(${base})`;
      ctx.fillRect(i * pw, y, pw, len);
      // grain
      for (let k = 0; k < 18; k++) {
        const gx = i * pw + r() * pw, a = 0.04 + r() * 0.08;
        ctx.strokeStyle = `rgba(110,70,35,${a * 0.8})`;
        ctx.lineWidth = 0.6 + r() * 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        for (let s = 0; s <= 1; s += 0.1) ctx.lineTo(gx + Math.sin(s * 6 + k) * pw * 0.04, y + s * len);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(60,40,20,0.45)';
      ctx.fillRect(i * pw, y, pw, 1.5); // end joint
      y += len;
    }
    ctx.fillStyle = 'rgba(60,40,20,0.5)';
    ctx.fillRect(i * pw, 0, 1.5, S); // long joint
  }
  // wrap the vertical joints so the tile repeats cleanly
  ctx.fillRect(S - 1, 0, 1, S);
}

function carpet(ctx, S) {
  const r = rng(3);
  ctx.fillStyle = '#e3dacb';
  ctx.fillRect(0, 0, S, S);
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 18;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n * 0.9;
  }
  ctx.putImageData(img, 0, 0);
}

function tiles(base, grout, tw, th, metres) {
  return (ctx, S) => {
    const r = rng(11), px = S / metres;
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += th * px) {
      for (let x = 0; x < S; x += tw * px) {
        const v = (r() - 0.5) * 10;
        ctx.fillStyle = base(v);
        ctx.fillRect(x + 1.5, y + 1.5, tw * px - 3, th * px - 3);
      }
    }
  };
}

// grey speckled twist carpet (lounge photos)
function carpetGrey(ctx, S) {
  const r = rng(5);
  ctx.fillStyle = '#69696b';
  ctx.fillRect(0, 0, S, S);
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const k = r();
    const n = k > 0.93 ? 70 : k < 0.12 ? -38 : (r() - 0.5) * 22; // light and dark flecks
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

// dark grey-brown wood-effect vinyl planks (kitchen photos)
function vinyl(ctx, S) {
  const r = rng(21), planks = 8, pw = S / planks;
  for (let i = 0; i < planks; i++) {
    let y = -r() * S;
    while (y < S) {
      const len = S * (0.45 + r() * 0.35), tone = 0.85 + r() * 0.3;
      ctx.fillStyle = `rgb(${[86 * tone, 77 * tone, 71 * tone].map((v) => v | 0)})`;
      ctx.fillRect(i * pw, y, pw, len);
      for (let k = 0; k < 14; k++) {
        const gx = i * pw + r() * pw;
        ctx.strokeStyle = `rgba(${r() > 0.5 ? '150,140,130' : '30,25,22'},${0.06 + r() * 0.08})`;
        ctx.lineWidth = 0.8 + r() * 1.6;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        for (let s = 0; s <= 1; s += 0.1) ctx.lineTo(gx + Math.sin(s * 5 + k) * pw * 0.05, y + s * len);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(20,16,14,0.6)';
      ctx.fillRect(i * pw, y, pw, 2);
      y += len;
    }
    ctx.fillStyle = 'rgba(20,16,14,0.6)';
    ctx.fillRect(i * pw, 0, 2, S);
  }
}

// silver geometric trellis feature wallpaper (lounge photos): columns of tall
// hexagons joined by short stems, with S-curves linking neighbouring columns.
// One repeat is ~0.27 m wide x 0.53 m high.
function trellis(ctx, W, H) {
  ctx.fillStyle = '#bebbb6';
  ctx.fillRect(0, 0, W, H);
  const r = rng(9);
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 8; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
  const P = (x, y) => [x * W, y * H];
  const hex = [P(0.5, 0.2), P(0.76, 0.33), P(0.76, 0.67), P(0.5, 0.8), P(0.24, 0.67), P(0.24, 0.33)];
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(...hex[0]); for (const p of hex.slice(1)) ctx.lineTo(...p); ctx.closePath();
    ctx.moveTo(...P(0.5, 0)); ctx.lineTo(...hex[0]);
    ctx.moveTo(...P(0.5, 1)); ctx.lineTo(...hex[3]);
    ctx.moveTo(...hex[1]); ctx.bezierCurveTo(...P(0.9, 0.26), ...P(1.0, 0.12), ...P(1.0, 0));
    ctx.moveTo(...hex[2]); ctx.bezierCurveTo(...P(0.9, 0.74), ...P(1.0, 0.88), ...P(1.0, 1));
    ctx.moveTo(...hex[5]); ctx.bezierCurveTo(...P(0.1, 0.26), ...P(0.0, 0.12), ...P(0.0, 0));
    ctx.moveTo(...hex[4]); ctx.bezierCurveTo(...P(0.1, 0.74), ...P(0.0, 0.88), ...P(0.0, 1));
  };
  ctx.lineJoin = ctx.lineCap = 'round';
  path(); ctx.strokeStyle = '#918e89'; ctx.lineWidth = W * 0.05; ctx.stroke();
  path(); ctx.strokeStyle = '#f4f3ef'; ctx.lineWidth = W * 0.03; ctx.stroke();
}

// light oak grain for the shaker kitchen doors
function cabinetOak(ctx, S) {
  const r = rng(13);
  ctx.fillStyle = '#d6b88c';
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 70; k++) {
    const x = r() * S;
    ctx.strokeStyle = `rgba(150,105,60,${0.05 + r() * 0.08})`;
    ctx.lineWidth = 0.5 + r() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let s = 0; s <= 1; s += 0.05) ctx.lineTo(x + Math.sin(s * 7 + k) * 3, s * S);
    ctx.stroke();
  }
}

// small striped cotton rug (pale green / blue / white)
function rugStripe(ctx, W, H) {
  const r = rng(31);
  ctx.fillStyle = '#eef2ec';
  ctx.fillRect(0, 0, W, H);
  const cols = ['#bcd3b5', '#a6c6d0', '#f6f7f2', '#d3e2cc', '#93b8aa', '#e1e9de', '#c9d9e0'];
  for (let y = 0; y < H;) {
    const h = 1 + r() * 4;
    ctx.fillStyle = cols[(r() * cols.length) | 0];
    ctx.globalAlpha = 0.6 + r() * 0.4;
    ctx.fillRect(0, y, W, h);
    y += h + r() * 3;
  }
  ctx.globalAlpha = 1;
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 14; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

// round oriental-style rug: gold / beige / grey medallion
function rugRound(ctx, S) {
  const r = rng(77), c = S / 2;
  ctx.fillStyle = '#d9c7a1';
  ctx.fillRect(0, 0, S, S);
  const ring = (rad, col) => { ctx.beginPath(); ctx.arc(c, c, rad, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); };
  [[0.5, '#a9874d'], [0.47, '#e8dcc0'], [0.43, '#c9a560'], [0.41, '#ece2c9'], [0.3, '#cdb78a'], [0.27, '#efe6cf'], [0.14, '#b8935a'], [0.1, '#e9dcc0'], [0.05, '#8d8a82']].forEach(([f, col]) => ring(f * S, col));
  const motif = (rad, n, size, col) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ctx.save();
      ctx.translate(c + Math.cos(a) * rad, c + Math.sin(a) * rad);
      ctx.rotate(a);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -size); ctx.lineTo(size * 0.6, 0); ctx.lineTo(0, size); ctx.lineTo(-size * 0.6, 0); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
  motif(0.45 * S, 40, S * 0.012, '#8e7246');
  motif(0.355 * S, 16, S * 0.045, '#9b9387');
  motif(0.355 * S, 16, S * 0.02, '#c69c4f');
  motif(0.2 * S, 10, S * 0.035, '#a7803f');
  motif(0.2 * S, 10, S * 0.015, '#7f7a70');
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 30; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n * 0.8; }
  ctx.putImageData(img, 0, 0);
}

// IKEA Skiftebo dark grey woven polyester fabric: two-tone heathered dark grey
// cross-weave with fine horizontal/vertical slub threads.
function skiftebo(ctx, S, bumpOnly = false) {
  const r = rng(43);
  ctx.fillStyle = bumpOnly ? '#808080' : '#65686c';
  ctx.fillRect(0, 0, S, S);
  // Warp (vertical) threads
  for (let x = 0; x < S; x += 2) {
    const t = (r() - 0.5) * 26;
    const v = bumpOnly ? (128 + t * 1.4) | 0 : null;
    ctx.fillStyle = bumpOnly
      ? `rgb(${v},${v},${v})`
      : `rgba(${(102 + t) | 0},${(105 + t) | 0},${(110 + t) | 0},0.55)`;
    ctx.fillRect(x, 0, 1 + (r() > 0.7 ? 1 : 0), S);
  }
  // Weft (horizontal) threads + characteristic Skiftebo slubs
  for (let y = 0; y < S; y += 2) {
    const t = (r() - 0.5) * 30;
    const v = bumpOnly ? (128 + t * 1.6) | 0 : null;
    ctx.fillStyle = bumpOnly
      ? `rgba(${v},${v},${v},0.65)`
      : `rgba(${(100 + t) | 0},${(103 + t) | 0},${(107 + t) | 0},0.52)`;
    ctx.fillRect(0, y, S, 1 + (r() > 0.72 ? 1 : 0));
  }
  // Occasional lighter/darker slub flecks along the weave
  for (let k = 0; k < 240; k++) {
    const horiz = r() > 0.42;
    const x = r() * S, y = r() * S;
    const len = 8 + r() * 34;
    const light = r() > 0.48;
    ctx.fillStyle = bumpOnly
      ? (light ? 'rgba(185,185,185,0.35)' : 'rgba(70,70,70,0.35)')
      : (light ? 'rgba(155,158,164,0.28)' : 'rgba(54,56,60,0.30)');
    if (horiz) ctx.fillRect(x, y, len, 1.4);
    else ctx.fillRect(x, y, 1.4, len);
  }
  // Fine tactile micro-grain
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * (bumpOnly ? 22 : 16);
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

// IKEA RÅDMANSÖ brown walnut-effect wood grain
function walnutWood(ctx, S) {
  const r = rng(61);
  ctx.fillStyle = '#6f4d32';
  ctx.fillRect(0, 0, S, S);
  // Subtle plank/veneer tonal bands
  for (let x = 0; x < S; x += 24) {
    const t = (r() - 0.5) * 14;
    ctx.fillStyle = `rgb(${(111 + t) | 0},${(77 + t * 0.7) | 0},${(50 + t * 0.5) | 0})`;
    ctx.fillRect(x, 0, 24, S);
  }
  // Flowing walnut grain fibers (warm dark brown & amber streaks)
  for (let k = 0; k < 140; k++) {
    const x = r() * S;
    const dark = r() > 0.32;
    ctx.strokeStyle = dark
      ? `rgba(48,29,15,${0.08 + r() * 0.14})`
      : `rgba(148,108,72,${0.06 + r() * 0.10})`;
    ctx.lineWidth = 0.6 + r() * 2.0;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    const freq = 3 + r() * 4, amp = 1.5 + r() * 4.5, phase = r() * 6.28;
    for (let s = 0; s <= 1; s += 0.05) ctx.lineTo(x + Math.sin(s * freq + phase) * amp, s * S);
    ctx.stroke();
  }
  // Subtle cathedral grain arches
  for (let k = 0; k < 12; k++) {
    const cx = r() * S, cy = r() * S, rad = 14 + r() * 26;
    ctx.strokeStyle = 'rgba(54,34,18,0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad * 0.32, rad * 1.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// IKEA STORKLINTA dark brown oak-effect wood grain
function darkOakWood(ctx, S) {
  const r = rng(83);
  ctx.fillStyle = '#3d2e24';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 20) {
    const t = (r() - 0.5) * 10;
    ctx.fillStyle = `rgb(${(61 + t) | 0},${(46 + t * 0.8) | 0},${(36 + t * 0.6) | 0})`;
    ctx.fillRect(0, y, S, 20);
  }
  for (let k = 0; k < 150; k++) {
    const y = r() * S;
    const dark = r() > 0.38;
    ctx.strokeStyle = dark
      ? `rgba(26,18,12,${0.12 + r() * 0.16})`
      : `rgba(92,70,54,${0.08 + r() * 0.12})`;
    ctx.lineWidth = 0.6 + r() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const freq = 3 + r() * 4, amp = 1.2 + r() * 3.5, phase = r() * 6.28;
    for (let s = 0; s <= 1; s += 0.05) ctx.lineTo(s * S, y + Math.sin(s * freq + phase) * amp);
    ctx.stroke();
  }
}

// Very dark espresso / black-brown wood grain (Bedroom 2 5-drawer chest)
function espressoWood(ctx, S) {
  const r = rng(107);
  ctx.fillStyle = '#2d221c';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 18) {
    const t = (r() - 0.5) * 8;
    ctx.fillStyle = `rgb(${(45 + t) | 0},${(34 + t * 0.8) | 0},${(28 + t * 0.7) | 0})`;
    ctx.fillRect(0, y, S, 18);
  }
  for (let k = 0; k < 160; k++) {
    const y = r() * S;
    const dark = r() > 0.4;
    ctx.strokeStyle = dark
      ? `rgba(16,11,8,${0.14 + r() * 0.16})`
      : `rgba(74,57,46,${0.08 + r() * 0.12})`;
    ctx.lineWidth = 0.5 + r() * 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const freq = 2.5 + r() * 3.5, amp = 1.0 + r() * 2.8, phase = r() * 6.28;
    for (let s = 0; s <= 1; s += 0.05) ctx.lineTo(s * S, y + Math.sin(s * freq + phase) * amp);
    ctx.stroke();
  }
}

// Homaxy fluffy dark grey shaggy long-pile rug (color + aligned bump map).
// Combines organic brushed-velvet directional sheen patches with tens of thousands
// of flowing curved charcoal/silver microfiber shag strands.
function makeShaggyPair(renderer) {
  const S = 1024;
  const cCol = document.createElement('canvas'); cCol.width = cCol.height = S;
  const cBmp = document.createElement('canvas'); cBmp.width = cBmp.height = S;
  const ctx = cCol.getContext('2d'), btx = cBmp.getContext('2d');
  const r = rng(97);

  // Deep charcoal-grey under-pile base
  ctx.fillStyle = '#383b41';
  ctx.fillRect(0, 0, S, S);
  btx.fillStyle = '#242424';
  btx.fillRect(0, 0, S, S);

  // Soft brushed-pile sheen patches (light & dark directional velvet variation)
  for (let i = 0; i < 48; i++) {
    const x = r() * S, y = r() * S, rad = S * (0.10 + r() * 0.18);
    const light = r() > 0.45;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, light ? 'rgba(128,133,142,0.22)' : 'rgba(26,28,32,0.24)');
    gr.addColorStop(1, 'rgba(60,64,70,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, S, S);
  }

  // Smooth organic flow field so neighboring shag strands clump & swirl naturally
  const flow = (x, y) => {
    const u = (x / S) * Math.PI * 2, v = (y / S) * Math.PI * 2;
    return Math.sin(u * 2.3 + Math.cos(v * 2.1)) * 1.4 + Math.cos(v * 3.1 - u * 1.7) * 0.9;
  };

  ctx.lineCap = btx.lineCap = 'round';
  // 3 layered passes: deep shadow tufts -> mid charcoal pile -> silky silver-grey tips
  const passes = [
    { n: 9000,  len: 16, lw: 3.0, cols: ['#24272b', '#2f3238', '#3c4047'], bmp: '#4c4c4c', a: 0.72 },
    { n: 12000, len: 14, lw: 2.2, cols: ['#4b5058', '#595e67', '#666c75'], bmp: '#9a9a9a', a: 0.68 },
    { n: 8500,  len: 11, lw: 1.4, cols: ['#7b818c', '#8f95a0', '#a6acb6'], bmp: '#ebebeb', a: 0.52 },
  ];
  for (const P of passes) {
    ctx.lineWidth = P.lw;
    btx.lineWidth = P.lw;
    btx.strokeStyle = P.bmp;
    for (let i = 0; i < P.n; i++) {
      const x = r() * S, y = r() * S;
      const ang = flow(x, y) + (r() - 0.5) * 1.15;
      const L = P.len * (0.55 + r() * 0.85);
      const bend = (r() - 0.5) * 0.7;
      const mx = x + Math.cos(ang + bend * 0.5) * L * 0.55;
      const my = y + Math.sin(ang + bend * 0.5) * L * 0.55;
      const ex = x + Math.cos(ang + bend) * L;
      const ey = y + Math.sin(ang + bend) * L;

      ctx.globalAlpha = P.a * (0.65 + r() * 0.35);
      ctx.strokeStyle = P.cols[(r() * P.cols.length) | 0];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();

      btx.globalAlpha = 0.55;
      btx.beginPath(); btx.moveTo(x, y); btx.quadraticCurveTo(mx, my, ex, ey); btx.stroke();
    }
  }
  ctx.globalAlpha = btx.globalAlpha = 1;

  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const map = new THREE.CanvasTexture(cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = aniso;

  const bump = new THREE.CanvasTexture(cBmp);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.colorSpace = THREE.NoColorSpace;
  bump.anisotropy = aniso;
  return { rugShaggy: map, rugShaggyBump: bump };
}

// IKEA FLINTAN breathable beige mesh texture (translucent woven knit with micro-pores)
function flintanMeshTex(renderer) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  // Subtle translucent base veil
  ctx.fillStyle = 'rgba(196, 184, 174, 0.36)';
  ctx.fillRect(0, 0, S, S);
  // Fine horizontal & vertical knitted mesh ribs
  const step = 6;
  for (let y = 0; y < S; y += step) {
    ctx.fillStyle = 'rgba(208, 196, 186, 0.72)';
    ctx.fillRect(0, y, S, 2.2);
    ctx.fillStyle = 'rgba(150, 138, 128, 0.38)';
    ctx.fillRect(0, y + 2.2, S, 1.0);
  }
  for (let x = 0; x < S; x += step) {
    ctx.fillStyle = 'rgba(202, 190, 180, 0.62)';
    ctx.fillRect(x, 0, 2.0, S);
  }
  // Darkened micro-pores between knit threads
  ctx.fillStyle = 'rgba(95, 86, 80, 0.16)';
  for (let y = 3; y < S; y += step) {
    for (let x = 3; x < S; x += step) ctx.fillRect(x, y, 2.5, 2.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 12);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  return t;
}

// IKEA FLINTAN warm blush-beige woven fabric (seat & backrest trim)
function flintanFabric(ctx, S) {
  const r = rng(123);
  ctx.fillStyle = '#ddd2c8';
  ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 2) {
    const t = (r() - 0.5) * 12;
    ctx.fillStyle = `rgba(${(220 + t) | 0},${(209 + t) | 0},${(199 + t) | 0},0.55)`;
    ctx.fillRect(x, 0, 1.2, S);
  }
  for (let y = 0; y < S; y += 2) {
    const t = (r() - 0.5) * 12;
    ctx.fillStyle = `rgba(${(216 + t) | 0},${(205 + t) | 0},${(195 + t) | 0},0.5)`;
    ctx.fillRect(0, y, S, 1.2);
  }
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 10; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

// AndaSeat Kaiser 3: pebbled maroon/burgundy PVC leather (color + bump pair)
function makeKaiserLeather(renderer) {
  const S = 512;
  const cCol = document.createElement('canvas'); cCol.width = cCol.height = S;
  const cBmp = document.createElement('canvas'); cBmp.width = cBmp.height = S;
  const ctx = cCol.getContext('2d'), btx = cBmp.getContext('2d');
  const r = rng(131);
  ctx.fillStyle = '#582029'; ctx.fillRect(0, 0, S, S);
  btx.fillStyle = '#606060'; btx.fillRect(0, 0, S, S);
  // Fine leather pebble cells
  for (let i = 0; i < 6500; i++) {
    const x = r() * S, y = r() * S, rad = 1.2 + r() * 2.1;
    const tone = (r() - 0.5) * 14;
    ctx.fillStyle = `rgba(${(94 + tone) | 0},${(35 + tone * 0.4) | 0},${(45 + tone * 0.5) | 0},0.55)`;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    btx.fillStyle = `rgba(${(180 + tone * 3) | 0},${(180 + tone * 3) | 0},${(180 + tone * 3) | 0},0.55)`;
    btx.beginPath(); btx.arc(x, y, rad * 0.85, 0, Math.PI * 2); btx.fill();
  }
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const map = new THREE.CanvasTexture(cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const bump = new THREE.CanvasTexture(cBmp);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 3);
  bump.colorSpace = THREE.NoColorSpace; bump.anisotropy = aniso;
  return { kaiserLeather: map, kaiserLeatherBump: bump };
}

// AndaSeat Kaiser 3: black 2x2 diagonal carbon-fiber twill weave (color + bump pair)
function makeKaiserCarbon(renderer) {
  const S = 128;
  const cCol = document.createElement('canvas'); cCol.width = cCol.height = S;
  const cBmp = document.createElement('canvas'); cBmp.width = cBmp.height = S;
  const ctx = cCol.getContext('2d'), btx = cBmp.getContext('2d');
  ctx.fillStyle = '#141518'; ctx.fillRect(0, 0, S, S);
  btx.fillStyle = '#404040'; btx.fillRect(0, 0, S, S);
  const cell = 8;
  for (let y = 0; y < S; y += cell) {
    for (let x = 0; x < S; x += cell) {
      const diag = ((x / cell) + (y / cell)) % 4;
      const bright = diag < 2;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (bright) { g.addColorStop(0, '#363940'); g.addColorStop(0.5, '#25282e'); g.addColorStop(1, '#16171b'); }
      else { g.addColorStop(0, '#121316'); g.addColorStop(0.5, '#1e2025'); g.addColorStop(1, '#101114'); }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cell - 0.6, cell - 0.6);
      btx.fillStyle = bright ? '#c8c8c8' : '#585858';
      btx.fillRect(x + 0.5, y + 0.5, cell - 1.2, cell - 1.2);
    }
  }
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const map = new THREE.CanvasTexture(cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(9, 13);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const bump = new THREE.CanvasTexture(cBmp);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(9, 13);
  bump.colorSpace = THREE.NoColorSpace; bump.anisotropy = aniso;
  return { kaiserCarbon: map, kaiserCarbonBump: bump };
}

// Crisp embroidered white logos on transparent overlays (front: anda seaT + AD crest; back: anda seaT + KAISER)
function makeKaiserLogos(renderer) {
  const mk = (draw) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 768;
    draw(c.getContext('2d'), 512, 768);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
    return t;
  };
  const drawWordmark = (ctx, cx, y, size) => {
    ctx.save();
    ctx.fillStyle = '#f3f2f0';
    ctx.font = `italic 900 ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('anda seaT', cx, y);
    ctx.restore();
  };
  const kaiserFrontLogo = mk((ctx, W, H) => {
    drawWordmark(ctx, W / 2, H * 0.105, 36);
    // Geometric white "AD" diamond emblem on upper chest
    const cx = W / 2, cy = H * 0.345, s = 38;
    ctx.strokeStyle = '#f2f1ef'; ctx.lineWidth = 4.5; ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.55, cy - s * 0.65);
    ctx.lineTo(cx + s * 0.55, cy - s * 0.65);
    ctx.lineTo(cx + s * 1.0, cy - s * 0.02);
    ctx.lineTo(cx, cy + s * 1.0);
    ctx.lineTo(cx - s * 1.0, cy - s * 0.02);
    ctx.closePath();
    ctx.stroke();
    ctx.font = 'italic 900 38px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#f2f1ef'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('AD', cx, cy + 2);
  });
  const kaiserBackLogo = mk((ctx, W, H) => {
    drawWordmark(ctx, W / 2, H * 0.115, 34);
    ctx.fillStyle = '#f3f2f0';
    ctx.font = 'italic 900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('KAISER', W / 2, H * 0.43);
  });
  return { kaiserFrontLogo, kaiserBackLogo };
}

// High-resolution 16:9 PlayStation 5 boot / welcome screen for the 43" Bedroom 2 TV
function makePs5Screen(renderer) {
  const W = 1024, H = 576;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(555);

  // Deep luminous PlayStation blue OLED background gradient
  const bg = ctx.createRadialGradient(W * 0.50, H * 0.48, 24, W * 0.50, H * 0.50, W * 0.62);
  bg.addColorStop(0.0, '#103fa8');
  bg.addColorStop(0.32, '#092466');
  bg.addColorStop(0.68, '#041030');
  bg.addColorStop(1.0, '#020612');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Sweeping PS5 ambient aurora light ribbons
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const grad = ctx.createLinearGradient(0, H * (0.2 + i * 0.25), W, H * (0.8 - i * 0.2));
    grad.addColorStop(0, 'rgba(30, 120, 255, 0)');
    grad.addColorStop(0.45, i === 1 ? 'rgba(90, 175, 255, 0.16)' : 'rgba(55, 130, 255, 0.10)');
    grad.addColorStop(0.55, i === 1 ? 'rgba(180, 220, 255, 0.14)' : 'rgba(40, 110, 255, 0.08)');
    grad.addColorStop(1, 'rgba(20, 80, 220, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    const y0 = H * (0.34 + i * 0.14);
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(W * 0.30, y0 - 90 + i * 35, W * 0.68, y0 + 95 - i * 28, W, y0 - 25 + i * 20);
    ctx.lineTo(W, y0 + 62 + i * 16);
    ctx.bezierCurveTo(W * 0.65, y0 + 160 - i * 22, W * 0.30, y0 - 15 + i * 30, 0, y0 + 70);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle PS5 golden & ice-blue ambient light particles
  for (let i = 0; i < 110; i++) {
    const px = r() * W, py = r() * H;
    const rad = 0.8 + r() * 2.4;
    const gold = r() < 0.32;
    const alpha = 0.08 + r() * 0.35;
    ctx.fillStyle = gold ? `rgba(255, 224, 150, ${alpha.toFixed(2)})` : `rgba(145, 205, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle PlayStation face-button symbols along the bottom edge
  ctx.save();
  ctx.strokeStyle = 'rgba(155, 205, 255, 0.22)';
  ctx.lineWidth = 2.6;
  const sy = H * 0.80, sr = 10;
  // Triangle
  ctx.beginPath();
  ctx.moveTo(W * 0.425, sy - sr);
  ctx.lineTo(W * 0.425 + sr, sy + sr * 0.8);
  ctx.lineTo(W * 0.425 - sr, sy + sr * 0.8);
  ctx.closePath();
  ctx.stroke();
  // Circle
  ctx.beginPath();
  ctx.arc(W * 0.475, sy, sr * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  // Cross
  ctx.beginPath();
  ctx.moveTo(W * 0.525 - sr * 0.8, sy - sr * 0.8);
  ctx.lineTo(W * 0.525 + sr * 0.8, sy + sr * 0.8);
  ctx.moveTo(W * 0.525 + sr * 0.8, sy - sr * 0.8);
  ctx.lineTo(W * 0.525 - sr * 0.8, sy + sr * 0.8);
  ctx.stroke();
  // Square
  ctx.strokeRect(W * 0.575 - sr * 0.82, sy - sr * 0.82, sr * 1.64, sr * 1.64);
  ctx.restore();

  // Central PlayStation Emblem + crisp geometric PS5 Logotype
  ctx.save();
  ctx.shadowColor = 'rgba(110, 185, 255, 0.65)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';

  // 1) Iconic PlayStation symbol (standing "P" + perspective "S") on the left
  const ox = 258, oy = 290, sc = 1.08;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  // Standing P stem + angled right bowl (single clean non-self-intersecting silhouette)
  ctx.beginPath();
  ctx.moveTo(-13, -74);
  ctx.lineTo(-13, 62);
  ctx.lineTo(13, 72);
  ctx.lineTo(13, -36);
  ctx.quadraticCurveTo(13, -44, 21, -41);
  ctx.bezierCurveTo(32, -37, 34, -16, 29, 2);
  ctx.bezierCurveTo(26, 12, 20, 14, 18, 12);
  ctx.lineTo(18, 28);
  ctx.bezierCurveTo(42, 36, 58, 20, 60, -10);
  ctx.bezierCurveTo(62, -40, 46, -55, 18, -65);
  ctx.closePath();
  ctx.fill();
  // Foreshortened left arm of the "S"
  ctx.beginPath();
  ctx.moveTo(-21, 14);
  ctx.lineTo(-68, 31);
  ctx.bezierCurveTo(-86, 38, -86, 54, -62, 61);
  ctx.bezierCurveTo(-44, 66, -28, 62, -21, 59);
  ctx.lineTo(-21, 41);
  ctx.lineTo(-48, 50);
  ctx.bezierCurveTo(-56, 52, -60, 46, -50, 42);
  ctx.lineTo(-21, 31);
  ctx.closePath();
  ctx.fill();
  // Foreshortened right arm of the "S"
  ctx.beginPath();
  ctx.moveTo(21, 35);
  ctx.lineTo(66, 20);
  ctx.bezierCurveTo(88, 13, 92, 29, 70, 39);
  ctx.lineTo(21, 57);
  ctx.lineTo(21, 74);
  ctx.lineTo(78, 53);
  ctx.bezierCurveTo(106, 42, 108, 13, 74, 6);
  ctx.bezierCurveTo(56, 2, 37, 6, 21, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2) Authentic geometric PS5 wordmark (clean sleek strokes matching official PS5 proportions)
  const drawPs5Letters = () => {
    const lw = 14.5;
    ctx.lineWidth = lw;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    const top = 236, mid = 290, bot = 342;

    // "P"
    const px0 = 408, px1 = 500;
    ctx.beginPath();
    ctx.moveTo(px0, bot + lw * 0.5);
    ctx.lineTo(px0, top);
    ctx.lineTo(px1 - 24, top);
    ctx.bezierCurveTo(px1 + 10, top, px1 + 10, mid, px1 - 24, mid);
    ctx.lineTo(px0 + 18, mid);
    ctx.stroke();

    // "S"
    const sx0 = 540, sx1 = 640;
    ctx.beginPath();
    ctx.moveTo(sx1, top);
    ctx.lineTo(sx0 + 26, top);
    ctx.bezierCurveTo(sx0 - 6, top, sx0 - 6, mid, sx0 + 26, mid);
    ctx.lineTo(sx1 - 26, mid);
    ctx.bezierCurveTo(sx1 + 6, mid, sx1 + 6, bot, sx1 - 26, bot);
    ctx.lineTo(sx0, bot);
    ctx.stroke();

    // "5"
    const fx0 = 682, fx1 = 782;
    ctx.beginPath();
    ctx.moveTo(fx1, top);
    ctx.lineTo(fx0, top);
    ctx.lineTo(fx0, mid);
    ctx.lineTo(fx1 - 26, mid);
    ctx.bezierCurveTo(fx1 + 6, mid, fx1 + 6, bot, fx1 - 26, bot);
    ctx.lineTo(fx0, bot);
    ctx.stroke();
  };
  drawPs5Letters();

  // Sleek thin glowing PlayStation blue-white underline accent
  const barG = ctx.createLinearGradient(280, 0, 744, 0);
  barG.addColorStop(0, 'rgba(60, 150, 255, 0)');
  barG.addColorStop(0.5, 'rgba(130, 205, 255, 0.85)');
  barG.addColorStop(1, 'rgba(60, 150, 255, 0)');
  ctx.shadowBlur = 12;
  ctx.fillStyle = barG;
  ctx.fillRect(280, 396, 464, 3);
  ctx.restore();

  // Subtle screen glass sheen (diagonal specular reflection)
  const sheen = ctx.createLinearGradient(0, 0, W * 0.65, H * 0.75);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.055)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.015)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  return t;
}

// High-resolution 16:9 Apple TV 4K (tvOS) Home Screen for the Lounge TV (55" / 65")
function makeAppleTvScreen(renderer) {
  const W = 1024, H = 576;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(777);

  const rrect = (x, y, w, h, rad) => {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  };

  // 1) Cinematic Top-Shelf wallpaper backdrop (Apple TV+ twilight aerial ocean/mountain glow)
  const sky = ctx.createLinearGradient(0, 0, W, H * 0.65);
  sky.addColorStop(0.0, '#0d1b33');
  sky.addColorStop(0.35, '#19355c');
  sky.addColorStop(0.65, '#3b4a72');
  sky.addColorStop(0.85, '#8c5a5c');
  sky.addColorStop(1.0, '#d48d5d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft warm golden horizon sun-glow on upper-right cinema hero
  const sun = ctx.createRadialGradient(W * 0.78, H * 0.28, 12, W * 0.78, H * 0.28, W * 0.42);
  sun.addColorStop(0.0, 'rgba(255, 224, 165, 0.72)');
  sun.addColorStop(0.32, 'rgba(235, 145, 95, 0.36)');
  sun.addColorStop(0.7, 'rgba(90, 80, 140, 0.14)');
  sun.addColorStop(1.0, 'rgba(15, 24, 48, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H * 0.68);

  // Layered distant coastal mountain silhouettes across the hero banner
  ctx.fillStyle = 'rgba(20, 32, 56, 0.58)';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.42);
  ctx.bezierCurveTo(W * 0.18, H * 0.22, W * 0.34, H * 0.36, W * 0.54, H * 0.26);
  ctx.bezierCurveTo(W * 0.72, H * 0.18, W * 0.86, H * 0.34, W, H * 0.29);
  ctx.lineTo(W, H * 0.56);
  ctx.lineTo(0, H * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(12, 20, 38, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.46);
  ctx.bezierCurveTo(W * 0.22, H * 0.34, W * 0.44, H * 0.44, W * 0.68, H * 0.35);
  ctx.bezierCurveTo(W * 0.84, H * 0.30, W * 0.94, H * 0.40, W, H * 0.38);
  ctx.lineTo(W, H * 0.56);
  ctx.lineTo(0, H * 0.56);
  ctx.closePath();
  ctx.fill();

  // Subtle dark lower fade into the frosted tvOS home screen glass deck
  const deckGrad = ctx.createLinearGradient(0, H * 0.36, 0, H);
  deckGrad.addColorStop(0.0, 'rgba(10, 14, 24, 0)');
  deckGrad.addColorStop(0.24, 'rgba(14, 18, 30, 0.76)');
  deckGrad.addColorStop(0.45, 'rgba(22, 27, 42, 0.88)');
  deckGrad.addColorStop(1.0, 'rgba(14, 18, 28, 0.96)');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, H * 0.34, W, H * 0.66);

  // Subtle frosted glass dock plate behind Row 1
  ctx.save();
  rrect(36, 260, W - 72, 134, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 2) Apple TV+ Hero Title & Top-Right tvOS status pill
  const drawAppleGlyph = (cx, cy, sz, color = '#ffffff') => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sz / 24, sz / 24);
    ctx.fillStyle = color;
    // Main apple body (two overlapping lobes with right bite)
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(-5, -8, -11, -5, -11, 2);
    ctx.bezierCurveTo(-11, 9, -6, 14, -2, 14);
    ctx.bezierCurveTo(-0.5, 14, 0.5, 13, 2, 13);
    ctx.bezierCurveTo(3.5, 13, 4.5, 14, 6, 14);
    ctx.bezierCurveTo(9.5, 14, 12.2, 10, 12.6, 6.2);
    ctx.bezierCurveTo(9.2, 5.2, 8.8, 0.4, 12.2, -1.5);
    ctx.bezierCurveTo(10.6, -5.2, 6.5, -7.2, 3.2, -6.2);
    ctx.bezierCurveTo(1.8, -5.7, 0.8, -5, 0, -5);
    ctx.closePath();
    ctx.fill();
    // Leaf
    ctx.beginPath();
    ctx.moveTo(1, -7.5);
    ctx.bezierCurveTo(1, -12.5, 5.2, -14.8, 7.6, -14.5);
    ctx.bezierCurveTo(7.4, -10.5, 4.4, -7.4, 1, -7.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Top-left Apple TV+ featured banner text
  ctx.save();
  drawAppleGlyph(78, 86, 22, '#ffffff');
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "SF Pro Display", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('tv+', 94, 88);

  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.font = '800 50px -apple-system, BlinkMacSystemFont, "SF Pro Display", Arial, sans-serif';
  ctx.fillText('Up Next on Apple TV', 64, 148);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(235, 240, 250, 0.82)';
  ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif';
  ctx.fillText('4K Dolby Vision · Dolby Atmos · New Episodes Friday', 66, 186);

  // "Watch Now" glass pill button
  rrect(64, 206, 144, 34, 17);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.fillStyle = '#11141c';
  ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  Watch Now', 136, 224);

  // Top-right tvOS time + profile pill
  rrect(W - 156, 28, 114, 34, 17);
  ctx.fillStyle = 'rgba(20, 26, 40, 0.52)';
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('19:42', W - 140, 46);
  ctx.beginPath();
  ctx.arc(W - 64, 45, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#3b82f6';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px -apple-system, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K', W - 64, 46);
  ctx.restore();

  // 3) Helper to draw rounded tvOS 16:10 app tiles
  const drawTile = (x, y, w, h, label, focused, drawArt) => {
    ctx.save();
    const sc = focused ? 1.08 : 1.0;
    const cx = x + w / 2, cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-w / 2, -h / 2);

    ctx.shadowColor = focused ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = focused ? 24 : 12;
    ctx.shadowOffsetY = focused ? 10 : 5;
    rrect(0, 0, w, h, 16);
    ctx.fillStyle = '#181b22';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.save();
    rrect(0, 0, w, h, 16);
    ctx.clip();
    drawArt(w, h);
    // Subtle top specular glass gloss
    const gl = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    gl.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    gl.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, w, h * 0.55);
    ctx.restore();

    if (focused) {
      rrect(0, 0, w, h, 16);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();

    // App label beneath tile
    ctx.fillStyle = focused ? '#ffffff' : 'rgba(230, 236, 246, 0.78)';
    ctx.font = `${focused ? 700 : 500} 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, x + w / 2, y + h + (focused ? 10 : 7));
  };

  const cols = 6, tileW = 136, tileH = 82, gapX = 21;
  const startX = (W - (cols * tileW + (cols - 1) * gapX)) / 2;
  const row1Y = 278, row2Y = 428;

  // Row 1 (Dock): Apple TV, Netflix, Prime Video, Disney+, YouTube, Apple Music
  drawTile(startX + 0 * (tileW + gapX), row1Y, tileW, tileH, 'Apple TV', true, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2a2d36'); g.addColorStop(1, '#090a0e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    drawAppleGlyph(w * 0.37, h * 0.51, 25, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "SF Pro Display", Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('tv', w * 0.49, h * 0.53);
  });

  drawTile(startX + 1 * (tileW + gapX), row1Y, tileW, tileH, 'Netflix', false, (w, h) => {
    ctx.fillStyle = '#111113'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e50914';
    ctx.font = '900 28px -apple-system, Arial Black, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NETFLIX', w / 2, h / 2 + 1);
  });

  drawTile(startX + 2 * (tileW + gapX), row1Y, tileW, tileH, 'Prime Video', false, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#00a8e1'); g.addColorStop(1, '#0068a8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('prime video', w / 2, h * 0.42);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.28, h * 0.64); ctx.quadraticCurveTo(w * 0.5, h * 0.80, w * 0.72, h * 0.62); ctx.stroke();
  });

  drawTile(startX + 3 * (tileW + gapX), row1Y, tileW, tileH, 'Disney+', false, (w, h) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.75, 6, w * 0.5, h * 0.5, w * 0.75);
    g.addColorStop(0, '#1e5ec4'); g.addColorStop(1, '#08173c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(140, 215, 255, 0.85)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(w * 0.48, h * 0.70, 44, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 800 26px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Disney+', w / 2, h * 0.58);
  });

  drawTile(startX + 4 * (tileW + gapX), row1Y, tileW, tileH, 'YouTube', false, (w, h) => {
    ctx.fillStyle = '#f8f9fb'; ctx.fillRect(0, 0, w, h);
    rrect(w / 2 - 28, h / 2 - 19, 56, 38, 10);
    ctx.fillStyle = '#ff0000'; ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(w / 2 - 7, h / 2 - 9); ctx.lineTo(w / 2 + 12, h / 2); ctx.lineTo(w / 2 - 7, h / 2 + 9); ctx.closePath(); ctx.fill();
  });

  drawTile(startX + 5 * (tileW + gapX), row1Y, tileW, tileH, 'Music', false, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fc5c74'); g.addColorStop(1, '#fa233b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('♫', w / 2, h / 2 + 2);
  });

  // Row 2: BBC iPlayer, Spotify, Photos, App Store, Fitness+, Settings
  drawTile(startX + 0 * (tileW + gapX), row2Y, tileW, tileH, 'BBC iPlayer', false, (w, h) => {
    ctx.fillStyle = '#141519'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff4c98';
    ctx.font = '900 20px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('iPLAYER', w / 2, h / 2 + 1);
  });

  drawTile(startX + 1 * (tileW + gapX), row2Y, tileW, tileH, 'Spotify', false, (w, h) => {
    ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, w, h);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#1db954'; ctx.fill();
    ctx.strokeStyle = '#121212'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2 + 16 + i * 3, 22 - i * 4.5, Math.PI * 1.28, Math.PI * 1.72);
      ctx.stroke();
    }
  });

  drawTile(startX + 2 * (tileW + gapX), row2Y, tileW, tileH, 'Photos', false, (w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    const colsP = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#32ade6', '#007aff', '#5856d6', '#af52de'];
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = colsP[i];
      ctx.globalAlpha = 0.82;
      rrect(-6, -24, 12, 22, 6);
      ctx.fill();
      ctx.restore();
    }
  });

  drawTile(startX + 3 * (tileW + gapX), row2Y, tileW, tileH, 'App Store', false, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#27a4ff'); g.addColorStop(1, '#0b5ed7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w / 2, h * 0.22); ctx.lineTo(w / 2 - 18, h * 0.74);
    ctx.moveTo(w / 2, h * 0.22); ctx.lineTo(w / 2 + 18, h * 0.74);
    ctx.moveTo(w / 2 - 22, h * 0.60); ctx.lineTo(w / 2 + 22, h * 0.60);
    ctx.stroke();
  });

  drawTile(startX + 4 * (tileW + gapX), row2Y, tileW, tileH, 'Fitness+', false, (w, h) => {
    ctx.fillStyle = '#101216'; ctx.fillRect(0, 0, w, h);
    const rings = [['#fa114f', 24], ['#a6ff00', 17], ['#00f5ea', 10]];
    for (const [col, rad] of rings) {
      ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(w / 2, h / 2, rad, -Math.PI / 2, Math.PI * 1.15); ctx.stroke();
    }
  });

  drawTile(startX + 5 * (tileW + gapX), row2Y, tileW, tileH, 'Settings', false, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#a6adb8'); g.addColorStop(1, '#636a76');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2a2e35'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 16, h / 2 + Math.sin(a) * 16);
      ctx.lineTo(w / 2 + Math.cos(a) * 24, h / 2 + Math.sin(a) * 24);
      ctx.stroke();
    }
  });

  // Subtle ambient screen dust/sheen
  for (let i = 0; i < 25; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(0.02 + r() * 0.04).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H * 0.45, 1 + r() * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  const sheen = ctx.createLinearGradient(0, 0, W * 0.6, H * 0.7);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  return t;
}

// High-detail PS5 & DualSense textures:
//  - ps5MicroBump: subtle Sony matte micro-grain texture
//  - ps5PlateLogo: subtle laser-etched PlayStation mark on the PS5 top white wing
//  - dsBtnTri/Cir/Cro/Sqr: crisp DualSense crystal-clear action button decals
function makePs5HardwareTextures(renderer) {
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;

  // Fine Sony micro-textured matte bump map
  const cB = document.createElement('canvas'); cB.width = cB.height = 128;
  const btx = cB.getContext('2d');
  const r = rng(509);
  btx.fillStyle = '#808080'; btx.fillRect(0, 0, 128, 128);
  const img = btx.getImageData(0, 0, 128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + ((r() - 0.5) * 44) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  btx.putImageData(img, 0, 0);
  const ps5MicroBump = new THREE.CanvasTexture(cB);
  ps5MicroBump.wrapS = ps5MicroBump.wrapT = THREE.RepeatWrapping;
  ps5MicroBump.repeat.set(8, 8);
  ps5MicroBump.colorSpace = THREE.NoColorSpace;
  ps5MicroBump.anisotropy = aniso;

  // Subtle dark-grey etched PS emblem for the top-left corner of the PS5 wing
  const cL = document.createElement('canvas'); cL.width = cL.height = 256;
  const ltx = cL.getContext('2d');
  ltx.save();
  ltx.translate(128, 128);
  ltx.scale(0.95, 0.95);
  ltx.fillStyle = 'rgba(22, 26, 36, 0.42)';
  ltx.beginPath();
  ltx.moveTo(-13, -74); ltx.lineTo(-13, 62); ltx.lineTo(13, 72); ltx.lineTo(13, -36);
  ltx.quadraticCurveTo(13, -44, 21, -41);
  ltx.bezierCurveTo(32, -37, 34, -16, 29, 2);
  ltx.bezierCurveTo(26, 12, 20, 14, 18, 12);
  ltx.lineTo(18, 28);
  ltx.bezierCurveTo(42, 36, 58, 20, 60, -10);
  ltx.bezierCurveTo(62, -40, 46, -55, 18, -65);
  ltx.closePath(); ltx.fill();
  ltx.beginPath();
  ltx.moveTo(-21, 14); ltx.lineTo(-68, 31);
  ltx.bezierCurveTo(-86, 38, -86, 54, -62, 61);
  ltx.bezierCurveTo(-44, 66, -28, 62, -21, 59);
  ltx.lineTo(-21, 41); ltx.lineTo(-48, 50);
  ltx.bezierCurveTo(-56, 52, -60, 46, -50, 42);
  ltx.lineTo(-21, 31); ltx.closePath(); ltx.fill();
  ltx.beginPath();
  ltx.moveTo(21, 35); ltx.lineTo(66, 20);
  ltx.bezierCurveTo(88, 13, 92, 29, 70, 39);
  ltx.lineTo(21, 57); ltx.lineTo(21, 74); ltx.lineTo(78, 53);
  ltx.bezierCurveTo(106, 42, 108, 13, 74, 6);
  ltx.bezierCurveTo(56, 2, 37, 6, 21, 12);
  ltx.closePath(); ltx.fill();
  ltx.restore();
  const ps5PlateLogo = new THREE.CanvasTexture(cL);
  ps5PlateLogo.colorSpace = THREE.SRGBColorSpace;
  ps5PlateLogo.anisotropy = aniso;

  // DualSense right-cluster crystal-clear face buttons (△, ○, ×, □)
  const mkBtn = (draw) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(54, 48, 8, 64, 64, 60);
    g.addColorStop(0, '#fbfcfe');
    g.addColorStop(0.65, '#e2e6ee');
    g.addColorStop(1, '#bcc3cf');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#5f6878';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    draw(ctx);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };
  const dsBtnTri = mkBtn((ctx) => {
    ctx.beginPath(); ctx.moveTo(64, 30); ctx.lineTo(96, 88); ctx.lineTo(32, 88); ctx.closePath(); ctx.stroke();
  });
  const dsBtnCir = mkBtn((ctx) => {
    ctx.beginPath(); ctx.arc(64, 64, 30, 0, Math.PI * 2); ctx.stroke();
  });
  const dsBtnCro = mkBtn((ctx) => {
    ctx.beginPath(); ctx.moveTo(38, 38); ctx.lineTo(90, 90); ctx.moveTo(90, 38); ctx.lineTo(38, 90); ctx.stroke();
  });
  const dsBtnSqr = mkBtn((ctx) => {
    ctx.strokeRect(36, 36, 56, 56);
  });

  return { ps5MicroBump, ps5PlateLogo, dsBtnTri, dsBtnCir, dsBtnCro, dsBtnSqr };
}

// High-detail Bedroom 2 desk setup textures:
//  - tanDeskMat / tanDeskMatBump: warm saddle-tan pebbled leather mat with perimeter saddle stitching
//  - macScreenLeft / macScreenRight: crisp 16:9 macOS Sonoma/Sequoia dual-monitor desktop screens
//  - macAppleLogo: polished dark-chrome Apple emblem for the MacBook Pro 16" lid back
function makeDeskSetupTextures(renderer) {
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;

  // 1) Warm Saddle Tan Leather desk mat (color + bump pair with crisp perimeter stitching)
  const MW = 1024, MH = 512;
  const cMat = document.createElement('canvas'); cMat.width = MW; cMat.height = MH;
  const cBmp = document.createElement('canvas'); cBmp.width = MW; cBmp.height = MH;
  const ctxM = cMat.getContext('2d'), btxM = cBmp.getContext('2d');
  const rm = rng(842);

  // Rich saddle-tan leather base with gentle natural patina vignette
  const lg = ctxM.createRadialGradient(MW * 0.5, MH * 0.48, 80, MW * 0.5, MH * 0.5, MW * 0.62);
  lg.addColorStop(0, '#c68a53');
  lg.addColorStop(0.65, '#b67a44');
  lg.addColorStop(1, '#9d6434');
  ctxM.fillStyle = lg; ctxM.fillRect(0, 0, MW, MH);
  btxM.fillStyle = '#787878'; btxM.fillRect(0, 0, MW, MH);

  // Fine pebbled leather grain cells across the entire desk mat
  for (let i = 0; i < 14000; i++) {
    const x = rm() * MW, y = rm() * MH, rad = 1.0 + rm() * 2.2;
    const tone = (rm() - 0.5) * 20;
    ctxM.fillStyle = `rgba(${(184 + tone) | 0},${(124 + tone * 0.7) | 0},${(72 + tone * 0.45) | 0},0.42)`;
    ctxM.beginPath(); ctxM.arc(x, y, rad, 0, Math.PI * 2); ctxM.fill();
    btxM.fillStyle = `rgba(${(155 + tone * 2.4) | 0},${(155 + tone * 2.4) | 0},${(155 + tone * 2.4) | 0},0.48)`;
    btxM.beginPath(); btxM.arc(x, y, rad * 0.85, 0, Math.PI * 2); btxM.fill();
  }

  // Crisp perimeter saddle-stitching seam + subtle dark crease groove
  const pad = 18, radC = 28;
  const rr = (c, x, y, w, h, rd) => {
    c.beginPath();
    c.moveTo(x + rd, y); c.arcTo(x + w, y, x + w, y + h, rd);
    c.arcTo(x + w, y + h, x, y + h, rd); c.arcTo(x, y + h, x, y, rd);
    c.arcTo(x, y, x + w, y, rd); c.closePath();
  };
  ctxM.save();
  rr(ctxM, pad, pad, MW - pad * 2, MH - pad * 2, radC);
  ctxM.strokeStyle = 'rgba(72, 42, 18, 0.45)'; ctxM.lineWidth = 3.5; ctxM.stroke();
  ctxM.setLineDash([10, 7]);
  ctxM.strokeStyle = '#e8c494'; ctxM.lineWidth = 2.2; ctxM.stroke();
  ctxM.restore();

  btxM.save();
  rr(btxM, pad, pad, MW - pad * 2, MH - pad * 2, radC);
  btxM.strokeStyle = '#303030'; btxM.lineWidth = 4; btxM.stroke();
  btxM.setLineDash([10, 7]);
  btxM.strokeStyle = '#ececec'; btxM.lineWidth = 2.4; btxM.stroke();
  btxM.restore();

  const tanDeskMat = new THREE.CanvasTexture(cMat);
  tanDeskMat.colorSpace = THREE.SRGBColorSpace; tanDeskMat.anisotropy = aniso;
  const tanDeskMatBump = new THREE.CanvasTexture(cBmp);
  tanDeskMatBump.colorSpace = THREE.NoColorSpace; tanDeskMatBump.anisotropy = aniso;

  // 2) Crisp macOS Sonoma / Sequoia dual-monitor desktop screens (1024 x 576 each)
  const drawAppleIcon = (ctx, cx, cy, sz, col = '#ffffff') => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sz / 24, sz / 24);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(-5, -8, -11, -5, -11, 2);
    ctx.bezierCurveTo(-11, 9, -6, 14, -2, 14);
    ctx.bezierCurveTo(-0.5, 14, 0.5, 13, 2, 13);
    ctx.bezierCurveTo(3.5, 13, 4.5, 14, 6, 14);
    ctx.bezierCurveTo(9.5, 14, 12.2, 10, 12.6, 6.2);
    ctx.bezierCurveTo(9.2, 5.2, 8.8, 0.4, 12.2, -1.5);
    ctx.bezierCurveTo(10.6, -5.2, 6.5, -7.2, 3.2, -6.2);
    ctx.bezierCurveTo(1.8, -5.7, 0.8, -5, 0, -5);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1, -7.5);
    ctx.bezierCurveTo(1, -12.5, 5.2, -14.8, 7.6, -14.5);
    ctx.bezierCurveTo(7.4, -10.5, 4.4, -7.4, 1, -7.5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  const makeMacScreen = (side) => {
    const W = 1024, H = 576;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Vibrant macOS Sonoma / Sequoia dusk-horizon scenic wallpaper
    const sky = ctx.createLinearGradient(0, 0, W, H);
    if (side === 'left') {
      sky.addColorStop(0.0, '#132458');
      sky.addColorStop(0.28, '#28458a');
      sky.addColorStop(0.55, '#6a4b8c');
      sky.addColorStop(0.76, '#cc6a6e');
      sky.addColorStop(1.0, '#f2a463');
    } else {
      sky.addColorStop(0.0, '#182b62');
      sky.addColorStop(0.32, '#3a4988');
      sky.addColorStop(0.60, '#8d537c');
      sky.addColorStop(0.80, '#dc7b60');
      sky.addColorStop(1.0, '#f4b36d');
    }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // Luminous sunset horizon glow
    const sunX = side === 'left' ? W * 0.72 : W * 0.28;
    const sun = ctx.createRadialGradient(sunX, H * 0.50, 20, sunX, H * 0.50, W * 0.55);
    sun.addColorStop(0, 'rgba(255, 226, 170, 0.65)');
    sun.addColorStop(0.4, 'rgba(255, 145, 110, 0.28)');
    sun.addColorStop(1, 'rgba(30, 40, 95, 0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);

    // Sweeping layered Sonoma coastal ridges (panoramic flow from left screen to right screen!)
    const ridge = (yBase, amp1, amp2, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) {
        const t = (x / W) + (side === 'right' ? 1 : 0);
        const y = yBase + Math.sin(t * Math.PI * 1.4 + 0.4) * amp1 + Math.cos(t * Math.PI * 2.9) * amp2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    ridge(H * 0.55, 42, 18, 'rgba(62, 52, 108, 0.72)');
    ridge(H * 0.67, 36, 22, 'rgba(32, 42, 86, 0.86)');
    ridge(H * 0.80, 28, 14, 'rgba(18, 28, 62, 0.94)');

    // Authentic frosted macOS Menu Bar at top (28 px tall)
    ctx.fillStyle = 'rgba(18, 22, 34, 0.46)';
    ctx.fillRect(0, 0, W, 28);
    drawAppleIcon(ctx, 20, 14, 13, '#ffffff');
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText('Finder', 40, 14);
    ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText('File    Edit    View    Go    Window    Help', 96, 14);
    ctx.textAlign = 'right';
    ctx.fillText('100%   Wi-Fi   Mon 21 Dec  18:35', W - 18, 14);

    if (side === 'left') {
      // Frosted macOS Desktop Widgets on top-left (Calendar + Weather)
      ctx.save();
      rr(ctx, 26, 48, 162, 162, 22);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'; ctx.fill();
      ctx.fillStyle = '#e53935'; ctx.font = '700 14px -apple-system, Arial, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('MONDAY', 42, 72);
      ctx.fillStyle = '#14171f'; ctx.font = '300 44px -apple-system, Arial, sans-serif';
      ctx.fillText('21', 40, 114);
      ctx.fillStyle = '#4e5566'; ctx.font = '500 12px -apple-system, Arial, sans-serif';
      ctx.fillText('2 Bedroom Flat 3D', 42, 154);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(42, 168, 128, 3);
      ctx.fillStyle = '#6c7385'; ctx.fillText('19:00 · Setup Review', 42, 186);

      // Weather widget right next to Calendar
      rr(ctx, 202, 48, 162, 162, 22);
      const wg = ctx.createLinearGradient(202, 48, 202, 210);
      wg.addColorStop(0, '#2a6cd4'); wg.addColorStop(1, '#5ca1eb');
      ctx.fillStyle = wg; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '600 15px -apple-system, Arial, sans-serif';
      ctx.fillText('London', 218, 72);
      ctx.font = '200 48px -apple-system, Arial, sans-serif';
      ctx.fillText('11°', 216, 120);
      ctx.font = '500 13px -apple-system, Arial, sans-serif';
      ctx.fillText('Mostly Clear', 218, 168);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillText('H:13°  L:7°', 218, 188);
      ctx.restore();

      // Authentic Floating Glass macOS Dock at bottom center with 12 iconic squircle app icons
      const icons = [
        ['#2684ff', '#62b0ff', '☺'], // Finder
        ['#1e88e5', '#42c4ff', '◎'], // Safari
        ['#2bd963', '#56f07e', '💬'], // Messages
        ['#1c7ef2', '#52b2ff', '✉'], // Mail
        ['#ffffff', '#f0f2f7', '✿'], // Photos
        ['#ffca28', '#ffe066', '▤'], // Notes
        ['#ffffff', '#eef1f6', '21'], // Calendar
        ['#007acc', '#23a6f5', '⟨⟩'], // VS Code
        ['#1e2128', '#333844', '>_'], // Terminal
        ['#fa233b', '#ff5a70', '♫'], // Music
        ['#1db954', '#26d666', '◉'], // Spotify
        ['#8e94a0', '#b7bcc7', '⚙'], // Settings
      ];
      const icSz = 42, icGap = 11, dockPad = 14;
      const dockW = icons.length * icSz + (icons.length - 1) * icGap + dockPad * 2;
      const dockX = (W - dockW) / 2, dockY = H - 68;
      rr(ctx, dockX, dockY, dockW, 58, 18);
      ctx.fillStyle = 'rgba(240, 245, 255, 0.28)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'; ctx.lineWidth = 1.4; ctx.stroke();

      icons.forEach(([c1, c2, sym], i) => {
        const ix = dockX + dockPad + i * (icSz + icGap), iy = dockY + 7;
        rr(ctx, ix, iy, icSz, icSz, 10);
        const ig = ctx.createLinearGradient(ix, iy, ix, iy + icSz);
        ig.addColorStop(0, c2); ig.addColorStop(1, c1);
        ctx.fillStyle = ig; ctx.fill();
        ctx.fillStyle = c1 === '#ffffff' ? '#2c3340' : '#ffffff';
        ctx.font = '700 20px -apple-system, Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sym, ix + icSz / 2, iy + icSz / 2 + 1);
        if (i === 0 || i === 1 || i === 7 || i === 8) {
          ctx.beginPath(); ctx.arc(ix + icSz / 2, iy + icSz + 5, 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fill();
        }
      });
    } else {
      // Right Monitor: Clean macOS translucent productivity window + subtle desktop icons
      ctx.save();
      rr(ctx, 130, 82, 760, 412, 16);
      ctx.fillStyle = 'rgba(22, 26, 38, 0.86)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
      // Window titlebar + macOS red/yellow/green traffic lights
      ctx.fillStyle = 'rgba(34, 40, 56, 0.92)';
      rr(ctx, 130, 82, 760, 34, 16); ctx.fill();
      ctx.fillRect(130, 100, 760, 16);
      for (const [ox, col] of [[22, '#ff5f57'], [42, '#febc2e'], [62, '#28c840']]) {
        ctx.beginPath(); ctx.arc(130 + ox, 99, 6, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
      }
      ctx.fillStyle = 'rgba(230,236,248,0.85)';
      ctx.font = '600 13px -apple-system, Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('2 Bedroom Flat — Workspace', 510, 99);
      // Left sidebar + clean syntax-highlighted editor lines
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(130, 116, 165, 378);
      const codeCols = ['#7aa2f7', '#bb9af7', '#9ece6a', '#e0af68', '#7dcfff', '#c0caf5'];
      for (let row = 0; row < 15; row++) {
        const y = 142 + row * 22;
        if (row < 10) {
          ctx.fillStyle = row === 2 ? 'rgba(90, 155, 255, 0.28)' : 'rgba(255,255,255,0.16)';
          rr(ctx, 146, y - 5, 110 - (row % 3) * 18, 9, 4); ctx.fill();
        }
        const indent = ((row * 3) % 4) * 18;
        let cx = 322 + indent;
        for (let seg = 0; seg < 4; seg++) {
          const sw = 32 + ((row * 17 + seg * 29) % 78);
          if (cx + sw > 855) break;
          ctx.fillStyle = codeCols[(row + seg) % codeCols.length];
          ctx.globalAlpha = 0.78;
          rr(ctx, cx, y - 4, sw, 8, 4); ctx.fill();
          cx += sw + 10;
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    // Subtle glass sheen across display
    const sheen = ctx.createLinearGradient(0, 0, W * 0.6, H * 0.7);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.055)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, W, H);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    return t;
  };

  // 3) Mirror-dark Apple emblem for the Space Grey MacBook Pro 16" lid
  const cAp = document.createElement('canvas'); cAp.width = cAp.height = 128;
  drawAppleIcon(cAp.getContext('2d'), 64, 68, 66, 'rgba(24, 26, 32, 0.85)');
  const macAppleLogo = new THREE.CanvasTexture(cAp);
  macAppleLogo.colorSpace = THREE.SRGBColorSpace; macAppleLogo.anisotropy = aniso;

  // 4) Subtle matte-silver "logi" emblem for the Logitech MX Master 3S left click plate
  const cLg = document.createElement('canvas'); cLg.width = 256; cLg.height = 128;
  const ltx = cLg.getContext('2d');
  ltx.fillStyle = 'rgba(155, 162, 174, 0.72)';
  ltx.font = '700 72px -apple-system, BlinkMacSystemFont, "SF Pro Display", Arial, sans-serif';
  ltx.textAlign = 'center'; ltx.textBaseline = 'middle';
  ltx.fillText('logi', 128, 66);
  const mxLogiLogo = new THREE.CanvasTexture(cLg);
  mxLogiLogo.colorSpace = THREE.SRGBColorSpace; mxLogiLogo.anisotropy = aniso;

  return {
    tanDeskMat,
    tanDeskMatBump,
    macScreenLeft: makeMacScreen('left'),
    macScreenRight: makeMacScreen('right'),
    macAppleLogo,
    mxLogiLogo,
  };
}

// Ensuite shower & basin splashback: 24 mm square cool-to-warm grey glass-ceramic mosaic tiles (photo 8/11)
function mosaicGrey(ctx, S) {
  const r = rng(107), n = 16, step = S / n, grout = 2.4;
  ctx.fillStyle = '#c5c7c4';
  ctx.fillRect(0, 0, S, S);
  const palette = [
    [110, 114, 116], [122, 126, 127], [134, 137, 138], [146, 148, 148],
    [156, 158, 156], [102, 107, 109], [140, 139, 134], [164, 166, 165],
  ];
  for (let iy = 0; iy < n; iy++) {
    for (let ix = 0; ix < n; ix++) {
      const c = palette[(r() * palette.length) | 0];
      const jitter = (r() - 0.5) * 14;
      const rr = Math.min(245, Math.max(60, (c[0] + jitter) | 0));
      const gg = Math.min(245, Math.max(60, (c[1] + jitter) | 0));
      const bb = Math.min(245, Math.max(60, (c[2] + jitter) | 0));
      const x = ix * step + grout / 2, y = iy * step + grout / 2;
      const w = step - grout, h = step - grout;
      // Subtle glass-tile vertical gradient + bevel highlight
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, `rgb(${Math.min(255, rr + 16)},${Math.min(255, gg + 16)},${Math.min(255, bb + 16)})`);
      grad.addColorStop(0.55, `rgb(${rr},${gg},${bb})`);
      grad.addColorStop(1, `rgb(${Math.max(40, rr - 14)},${Math.max(40, gg - 14)},${Math.max(40, bb - 14)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x, y, w, 1.5);
      ctx.fillRect(x, y, 1.5, h);
    }
  }
}

// Main bathroom bath surround & basin splashback: glossy white stacked mini-brick tiles ~60 x 25 mm (photo 5/11)
function tileMiniBrick(ctx, W, H) {
  const r = rng(113), cols = 8, rows = 16, cw = W / cols, rh = H / rows, grout = 2.0;
  ctx.fillStyle = '#d3d5d7';
  ctx.fillRect(0, 0, W, H);
  for (let iy = 0; iy < rows; iy++) {
    for (let ix = 0; ix < cols; ix++) {
      const v = 244 + ((r() - 0.5) * 6) | 0;
      const x = ix * cw + grout / 2, y = iy * rh + grout / 2;
      const w = cw - grout, h = rh - grout;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, `rgb(${Math.min(255, v + 8)},${Math.min(255, v + 8)},${Math.min(255, v + 7)})`);
      grad.addColorStop(0.45, `rgb(${v},${v},${v - 1})`);
      grad.addColorStop(1, `rgb(${v - 9},${v - 9},${v - 10})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      // Crisp white pillowed top sheen
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x + 1, y + 1, w - 2, 1.8);
    }
  }
}

export function makeTextures(renderer) {
  const wallpaper = canvasTexture(256, 0.27, trellis, renderer, 512, 0.53);
  const cabinet = canvasTexture(256, 1, cabinetOak, renderer);
  const walnut = canvasTexture(256, 1, walnutWood, renderer);
  const darkOak = canvasTexture(256, 1, darkOakWood, renderer);
  const espresso = canvasTexture(256, 1, espressoWood, renderer);
  const skifteboGrey = canvasTexture(256, 0.45, (ctx, S) => skiftebo(ctx, S, false), renderer);
  const skifteboBump = canvasTexture(256, 0.45, (ctx, S) => skiftebo(ctx, S, true), renderer);
  skifteboBump.colorSpace = THREE.NoColorSpace;
  const { rugShaggy, rugShaggyBump } = makeShaggyPair(renderer);
  const flintanMesh = flintanMeshTex(renderer);
  const flintanCloth = canvasTexture(256, 0.35, flintanFabric, renderer);
  const { kaiserLeather, kaiserLeatherBump } = makeKaiserLeather(renderer);
  const { kaiserCarbon, kaiserCarbonBump } = makeKaiserCarbon(renderer);
  const { kaiserFrontLogo, kaiserBackLogo } = makeKaiserLogos(renderer);
  const tvPs5Screen = makePs5Screen(renderer);
  const tvAppleScreen = makeAppleTvScreen(renderer);
  const ps5Hw = makePs5HardwareTextures(renderer);
  const deskHw = makeDeskSetupTextures(renderer);
  return {
    wallpaper,
    cabinet,
    walnut,
    darkOak,
    espresso,
    skifteboGrey,
    skifteboBump,
    rugShaggy,
    rugShaggyBump,
    flintanMesh,
    flintanCloth,
    kaiserLeather,
    kaiserLeatherBump,
    kaiserCarbon,
    kaiserCarbonBump,
    kaiserFrontLogo,
    kaiserBackLogo,
    tvPs5Screen,
    tvAppleScreen,
    ...ps5Hw,
    ...deskHw,
    rugStripe: canvasTexture(256, 1, rugStripe, renderer, 160, 1),
    rugRound: canvasTexture(512, 1, rugRound, renderer),
    carpetGrey: canvasTexture(256, 0.5, carpetGrey, renderer),
    vinylDark: canvasTexture(1024, 1.6, vinyl, renderer),     // 8 planks x 200 mm
    oak: canvasTexture(1024, 2.16, oak, renderer),        // 12 planks x 180 mm
    carpet: canvasTexture(256, 0.6, carpet, renderer),
    tile: canvasTexture(1024, 1.2, tiles((v) => `rgb(${205 + v},${200 + v},${192 + v})`, '#9f9a92', 0.6, 0.3, 1.2), renderer),
    tileBath: canvasTexture(1024, 1.2, tiles((v) => `rgb(${232 + v},${236 + v},${238 + v})`, '#bcc3c7', 0.3, 0.3, 1.2), renderer),
    mosaicGrey: canvasTexture(512, 0.384, mosaicGrey, renderer),
    tileMiniBrick: canvasTexture(512, 0.48, tileMiniBrick, renderer, 512, 0.40),
  };
}
