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
    rugStripe: canvasTexture(256, 1, rugStripe, renderer, 160, 1),
    rugRound: canvasTexture(512, 1, rugRound, renderer),
    carpetGrey: canvasTexture(256, 0.5, carpetGrey, renderer),
    vinylDark: canvasTexture(1024, 1.6, vinyl, renderer),     // 8 planks x 200 mm
    oak: canvasTexture(1024, 2.16, oak, renderer),        // 12 planks x 180 mm
    carpet: canvasTexture(256, 0.6, carpet, renderer),
    tile: canvasTexture(1024, 1.2, tiles((v) => `rgb(${205 + v},${200 + v},${192 + v})`, '#9f9a92', 0.6, 0.3, 1.2), renderer),
    tileBath: canvasTexture(1024, 1.2, tiles((v) => `rgb(${232 + v},${236 + v},${238 + v})`, '#bcc3c7', 0.3, 0.3, 1.2), renderer),
  };
}
