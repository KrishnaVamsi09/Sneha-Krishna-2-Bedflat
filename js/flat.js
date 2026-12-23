/**
 * flat.js — builds the 3D flat from data/plan.json.
 *
 * DOM-free so it runs both in the browser (js/app.js) and in Node
 * (tools/export-glb.mjs). Plan coordinates are [x, z] in metres, x to the
 * right of the drawing and z towards the bottom of it; y is up.
 */
import * as THREE from 'three';

// ------------------------------------------------------------------ materials
export function createMaterials(tex = {}) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const mapped = (key, fallback, extra = {}) =>
    tex[key] ? std({ color: 0xffffff, map: tex[key], ...extra }) : std({ color: fallback, ...extra });
  const glass = (color, opacity) => new THREE.MeshStandardMaterial({
    color, transparent: true, opacity, roughness: 0.08, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide,
  });
  return {
    wall: std({ color: 0xf3f0ea, roughness: 0.95, name: 'Wall' }),
    wallCap: std({ color: 0x33363b, roughness: 0.75, name: 'WallCut' }),
    slabTop: std({ color: 0xd2ccc2, name: 'Threshold' }),
    slabSide: std({ color: 0x9a948a, name: 'Slab' }),
    floors: {
      oak: mapped('oak', 0xc9a273, { roughness: 0.55, name: 'FloorOak' }),
      carpet: mapped('carpet', 0xd9cfbf, { roughness: 1, name: 'FloorCarpet' }),
      carpetGrey: mapped('carpetGrey', 0x69696b, { roughness: 1, name: 'FloorCarpetGrey' }),
      vinylDark: mapped('vinylDark', 0x4b4440, { roughness: 0.45, name: 'FloorVinyl' }),
      tile: mapped('tile', 0xcfc9c0, { roughness: 0.4, name: 'FloorTile' }),
      tileBath: mapped('tileBath', 0xe3e7e9, { roughness: 0.35, name: 'FloorTileBath' }),
      plain: std({ color: 0xd4d1cb, name: 'FloorPlain' }),
    },
    // wall finishes (keys used by rooms[].finish in plan.json)
    paintGrey: std({ color: 0x8a8b8f, roughness: 0.92, name: 'PaintGrey' }),
    paintOffWhite: std({ color: 0xe6e4dc, roughness: 0.94, name: 'PaintOffWhite' }),
    curtainGrey: std({ color: 0x676562, roughness: 0.96, side: THREE.DoubleSide, name: 'CurtainGrey' }),
    wallpaper: mapped('wallpaper', 0xc9c6c1, { roughness: 0.42, metalness: 0.22, name: 'WallpaperTrellis' }),
    skirting: std({ color: 0xf8f8f6, roughness: 0.45, name: 'Skirting' }),
    door: std({ color: 0xf8f7f3, roughness: 0.5, name: 'Door' }),
    lining: std({ color: 0xffffff, roughness: 0.5, name: 'DoorLining' }),
    chrome: std({ color: 0xd8dce0, metalness: 0.9, roughness: 0.22, name: 'Chrome' }),
    mirrorGlass: std({ color: 0xdce4ea, metalness: 0.96, roughness: 0.05, name: 'MirrorGlass' }),
    mosaicGrey: mapped('mosaicGrey', 0x878a8b, { roughness: 0.26, metalness: 0.08, name: 'MosaicGrey' }),
    tileMiniBrick: mapped('tileMiniBrick', 0xf4f4f2, { roughness: 0.16, metalness: 0.04, name: 'TileMiniBrick' }),
    rollerBlack: std({ color: 0x16171a, roughness: 0.88, side: THREE.DoubleSide, name: 'RollerBlindBlack' }),
    stoneware: std({ color: 0xa49b8e, roughness: 0.72, name: 'Stoneware' }),
    airFreshTeal: std({ color: 0x359691, roughness: 0.4, name: 'AirFreshTeal' }),
    frame: std({ color: 0xfafafa, roughness: 0.5, name: 'WindowFrame' }),
    glass: glass(0x9fd3ea, 0.28),
    frosted: glass(0xeef5f8, 0.78),
    showerGlass: glass(0xd5eef6, 0.22),
    blind: std({ color: 0xc8ccd0, metalness: 0.55, roughness: 0.35, name: 'SilverBlind' }),
    copper: std({ color: 0xb87344, metalness: 0.75, roughness: 0.35, name: 'CopperPipe' }),
    cabinet: mapped('cabinet', 0xd3b488, { roughness: 0.55, name: 'OakShaker' }),
    cabinetDark: std({ color: 0x9c7c55, roughness: 0.7, name: 'OakShadow' }),
    worktop: std({ color: 0x1f1f21, roughness: 0.35, metalness: 0.05, name: 'Worktop' }),
    hob: std({ color: 0x0d0d0f, roughness: 0.1, metalness: 0.2, name: 'Hob' }),
    hobRing: std({ color: 0x3a3a3e, roughness: 0.4, name: 'HobRing' }),
    steel: std({ color: 0xc4c9ce, metalness: 0.85, roughness: 0.3, name: 'Steel' }),
    satin: std({ color: 0xc9cdd2, metalness: 0.3, roughness: 0.35, name: 'SatinSilver' }),
    ovenGlass: std({ color: 0x17181b, roughness: 0.1, metalness: 0.3, name: 'OvenGlass' }),
    ceramic: std({ color: 0xfcfcfb, roughness: 0.2, name: 'Ceramic' }),
    water: std({ color: 0xdbe9ee, roughness: 0.1, name: 'BathInside' }),
    plastic: std({ color: 0xfbfbfa, roughness: 0.35, name: 'WhitePlastic' }),
    dark: std({ color: 0x2c2d30, roughness: 0.5, name: 'Dark' }),
    radiator: std({ color: 0xf4f4f1, roughness: 0.35, name: 'Radiator' }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe3a8, emissiveIntensity: 2.2, roughness: 0.3, name: 'Bulb' }),
    bathLight: new THREE.MeshStandardMaterial({ color: 0xfbfaf6, emissive: 0xffeacc, emissiveIntensity: 2.0, roughness: 0.25, name: 'BathLightGlass' }),
    kitchenLed: new THREE.MeshStandardMaterial({ color: 0xfff7e8, emissive: 0xffd599, emissiveIntensity: 2.4, roughness: 0.25, name: 'KitchenUnderCabLED' }),
  };
}

// --------------------------------------------------------------- primitives
const xz = ([x, z]) => new THREE.Vector2(x, -z);

/** Vertical prism from a plan polygon. mats: one material, or [top, side, bottom]. */
export function prism(pts, y0, y1, mats) {
  const shape = new THREE.Shape(pts.map(xz));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);
  let material = mats;
  if (Array.isArray(mats)) {
    // ExtrudeGeometry puts bottom+top lids in group 0 (bottom first) and sides in group 1
    const [caps, sides] = geo.groups;
    const half = caps.count / 2;
    geo.clearGroups();
    geo.addGroup(caps.start, half, 2);
    geo.addGroup(caps.start + half, half, 0);
    geo.addGroup(sides.start, sides.count, 1);
    material = [mats[0], mats[1], mats[2] ?? mats[1]];
  }
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Small detail that doesn't need to cast shadows (handles, mouldings, plates). */
function bit(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = box(w, h, d, mat, x, y, z);
  m.castShadow = false;
  return m;
}
function cyl(rTop, rBot, h, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Thin tiled panel whose UVs are in true physical metres so mosaic/brick tiles stay unstretched. */
function tileRect(w, h, t, mat, x = 0, y = 0, z = 0) {
  const geo = new THREE.BoxGeometry(w, h, t);
  const uv = geo.attributes.uv, nor = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    if (nx > 0.5) uv.setXY(i, uv.getX(i) * t, uv.getY(i) * h);
    else if (ny > 0.5) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * t);
    else uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}
/** Group whose local +x runs along u and local +z along n (plan vectors). */
function frameGroup(point, u, name) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(point[0], 0, point[1]);
  g.rotation.y = Math.atan2(-u[1], u[0]);
  return g;
}

// ------------------------------------------------------------------- walls
function wallPieces(w, H) {
  const { O, u, n, t } = w;
  const at = (s, side) => [O[0] + u[0] * s + n[0] * side * t / 2, O[1] + u[1] * s + n[1] * side * t / 2];
  const quad = (a, b) => [
    a === null ? w.start[0] : at(a, -1),
    b === null ? w.end[0] : at(b, -1),
    b === null ? w.end[1] : at(b, 1),
    a === null ? w.start[1] : at(a, 1),
  ];
  const out = [];
  let prev = null;
  for (const o of w.openings) {
    const a = o.s - o.w / 2, b = o.s + o.w / 2;
    out.push({ poly: quad(prev, a), y0: 0, y1: H });
    if (o.y0 > 0) out.push({ poly: quad(a, b), y0: 0, y1: Math.min(o.y0, H) });
    if (o.y1 < H) out.push({ poly: quad(a, b), y0: o.y1, y1: H });
    prev = b;
  }
  out.push({ poly: quad(prev, null), y0: 0, y1: H });
  return out.filter((p) => p.y1 - p.y0 > 1e-4);
}

/** Floor-level footprints of solid wall (doorways excluded), for furniture collision checks. */
export function wallFootprints(plan) {
  const out = [];
  for (const w of plan.walls) for (const p of wallPieces(w, plan.heights.ceiling)) if (p.y0 === 0) out.push({ wall: w.id, poly: p.poly });
  return out;
}

// ---------------------------------------------- wall finishes + skirting
export function pointInPoly([x, z], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Paint/wallpaper panels on room-side wall faces (with holes for openings) and skirting boards. */
function buildFinishes(plan, H, M) {
  const g = new THREE.Group();
  g.name = 'Wall finishes';
  const wallsById = Object.fromEntries(plan.walls.map((w) => [w.id, w]));
  const buckets = new Map(); // material -> { pos, nor, uv }
  const quad = (mat, a, ed, nIn, x0, x1, y0, y1) => {
    if (!buckets.has(mat)) buckets.set(mat, { pos: [], nor: [], uv: [] });
    const b = buckets.get(mat), off = 0.0015;
    const P = (x, y) => [a[0] + ed[0] * x + nIn[0] * off, y, a[1] + ed[1] * x + nIn[1] * off];
    const v = [[P(x0, y0), [x0, y0]], [P(x1, y0), [x1, y0]], [P(x1, y1), [x1, y1]], [P(x0, y1), [x0, y1]]];
    const isLeft = Math.abs(nIn[0] + ed[1]) < 1e-6 && Math.abs(nIn[1] - ed[0]) < 1e-6;
    const tris = isLeft ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of tris) { b.pos.push(...v[i][0]); b.nor.push(nIn[0], 0, nIn[1]); b.uv.push(...v[i][1]); }
  };
  for (const r of plan.rooms) {
    if (!r.finish && !r.skirting) continue;
    for (const e of r.edges) {
      const w = wallsById[e.wall];
      const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (L < 0.02) continue;
      const ed = [(e.b[0] - e.a[0]) / L, (e.b[1] - e.a[1]) / L];
      let nIn = [-ed[1], ed[0]];
      const probe = [(e.a[0] + e.b[0]) / 2 + nIn[0] * 0.03, (e.a[1] + e.b[1]) / 2 + nIn[1] * 0.03];
      if (!pointInPoly(probe, r.poly)) nIn = [ed[1], -ed[0]];
      // openings on this wall, as [t0, t1] along the edge
      const cuts = [];
      for (const o of w.openings) {
        const t = (sw) => (w.O[0] + w.u[0] * sw - e.a[0]) * ed[0] + (w.O[1] + w.u[1] * sw - e.a[1]) * ed[1];
        let t0 = t(o.s - o.w / 2), t1 = t(o.s + o.w / 2);
        if (t0 > t1) [t0, t1] = [t1, t0];
        if (t1 <= 1e-4 || t0 >= L - 1e-4) continue;
        cuts.push({ t0: Math.max(0, t0), t1: Math.min(L, t1), y0: o.y0, y1: o.y1, doorway: o.kind !== 'window' });
      }
      const key = r.finish?.[e.wall] ?? r.finish?.default;
      if (key && M[key]) {
        const xs = [...new Set([0, L, ...cuts.flatMap((c) => [c.t0, c.t1])])].sort((p, q) => p - q);
        for (let i = 0; i < xs.length - 1; i++) {
          const x0 = xs[i], x1 = xs[i + 1];
          if (x1 - x0 < 1e-4) continue;
          const hole = cuts.find((c) => (x0 + x1) / 2 > c.t0 && (x0 + x1) / 2 < c.t1);
          const spans = hole ? [[0, Math.min(hole.y0, H)], [hole.y1, H]] : [[0, H]];
          for (const [y0, y1] of spans) if (y1 - y0 > 1e-4) quad(M[key], e.a, ed, nIn, x0, x1, y0, y1);
        }
      }
      if (r.skirting) {
        let segs = [[0, L]];
        for (const c of cuts.filter((q) => q.doorway)) {
          segs = segs.flatMap(([a, b]) => [[a, Math.min(b, c.t0)], [Math.max(a, c.t1), b]]).filter(([a, b]) => b - a > 0.01);
        }
        const T = 0.016, SH = 0.1;
        for (let [a, b] of segs) {
          if (a < 1e-3) a -= T; // run into the corner
          if (b > L - 1e-3) b += T;
          const c = [e.a[0] + ed[0] * (a + b) / 2 + nIn[0] * (T / 2 + 0.0015), e.a[1] + ed[1] * (a + b) / 2 + nIn[1] * (T / 2 + 0.0015)];
          const s = bit(b - a, SH, T, M.skirting, c[0], SH / 2, c[1]);
          s.rotation.y = Math.atan2(-ed[1], ed[0]);
          g.add(s);
        }
      }
    }
  }
  for (const [mat, b] of buckets) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = mat.name;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

// ----------------------------------------------------------- doors/windows
/** Classic white 4-panel door leaf, hinge edge at local x = 0. */
function panelLeaf(W, Hd, thick, M) {
  const leaf = new THREE.Group();
  leaf.add(box(W, Hd, thick, M.door, W / 2, Hd / 2, 0));
  const stile = Math.min(0.11, W * 0.15), mid = 0.09, top = 0.12, bot = 0.22, lockLo = 0.92, lockHi = 1.1;
  const pw = (W - 2 * stile - mid) / 2;
  for (const side of [-1, 1]) {
    for (const [y0, y1] of [[bot, lockLo], [lockHi, Hd - top]]) {
      if (y1 - y0 < 0.1) continue;
      for (const cx of [stile + pw / 2, W - stile - pw / 2]) leaf.add(bit(pw, y1 - y0, 0.008, M.door, cx, (y0 + y1) / 2, side * (thick / 2 + 0.002)));
    }
  }
  return leaf;
}

function buildDoorway(w, o, H, M, doors) {
  const centre = [w.O[0] + w.u[0] * o.s, w.O[1] + w.u[1] * o.s];
  const g = frameGroup(centre, w.u, o.label);
  const t = w.t, base = o.y0 || 0, hTop = Math.min(o.y1, H);

  if (o.kind === 'opening') {
    // plain plastered opening, reveals painted like the walls
    const p = 0.004;
    g.add(bit(p, hTop, t + 0.003, M.paintGrey, -o.w / 2 + p / 2, hTop / 2, 0));
    g.add(bit(p, hTop, t + 0.003, M.paintGrey, o.w / 2 - p / 2, hTop / 2, 0));
    if (o.y1 <= H) g.add(bit(o.w, p, t + 0.003, M.paintGrey, 0, o.y1 - p / 2, 0));
    return g;
  }

  const lt = 0.025;
  const jambH = hTop - base;
  g.add(box(lt, jambH, t + 0.02, M.lining, -o.w / 2 + lt / 2, base + jambH / 2, 0));
  g.add(box(lt, jambH, t + 0.02, M.lining, o.w / 2 - lt / 2, base + jambH / 2, 0));
  if (o.y1 <= H) g.add(box(o.w, lt, t + 0.02, M.lining, 0, o.y1 - lt / 2, 0));

  if (o.kind === 'door') {
    // architraves on both faces
    const aw = 0.07, ad = 0.015;
    for (const side of [-1, 1]) {
      const z = side * (t / 2 + ad / 2);
      for (const sx of [-1, 1]) g.add(bit(aw, o.y1 + aw - 0.01, ad, M.lining, sx * (o.w / 2 + aw / 2 - 0.01), (o.y1 + aw - 0.01) / 2, z));
      g.add(bit(o.w + 2 * aw - 0.02, aw, ad, M.lining, 0, o.y1 + aw / 2 - 0.01, z));
    }
  }
  if (base > 0) {
    // deep internal board at the threshold (French doors)
    const dz = t / 2 + 0.07;
    g.add(box(o.w + 0.1, 0.03, dz, M.frame, 0, base - 0.015, o.swing * dz / 2));
  }

  const leaves = o.kind === 'double'
    ? [{ hinge: -1, width: o.w / 2 - lt - 0.003 }, { hinge: 1, width: o.w / 2 - lt - 0.003 }]
    : [{ hinge: o.hinge || -1, width: o.w - 2 * lt - 0.006 }];
  const leafH = Math.min(o.y1 - lt - 0.012, H) - base;
  if (leafH < 0.05) return g;
  const thick = 0.04;
  for (const L of leaves) {
    const pivot = new THREE.Group();
    pivot.position.set(L.hinge * (o.w / 2 - lt), base + 0.006, o.swing * (t / 2 - thick / 2 - 0.005));
    let leaf;
    if (o.kind === 'double') {
      // glazed French-door leaf: frame + glass
      leaf = new THREE.Group();
      const fw = 0.07;
      leaf.add(box(fw, leafH, thick, M.door, fw / 2, leafH / 2, 0));
      leaf.add(box(fw, leafH, thick, M.door, L.width - fw / 2, leafH / 2, 0));
      leaf.add(box(L.width, fw * 1.6, thick, M.door, L.width / 2, fw * 0.8, 0));
      leaf.add(box(L.width, fw, thick, M.door, L.width / 2, leafH - fw / 2, 0));
      const gl = box(L.width - 2 * fw, leafH - fw * 2.6, 0.01, M.glass, L.width / 2, fw * 1.6 + (leafH - fw * 2.6) / 2, 0);
      gl.castShadow = false;
      leaf.add(gl);
    } else {
      leaf = panelLeaf(L.width, leafH, thick, M);
    }
    // lever handles on both faces near the free edge
    const hx = L.width - 0.07;
    for (const side of [-1, 1]) {
      leaf.add(cyl(0.025, 0.025, 0.012, M.chrome, hx, 1.0, side * (thick / 2 + 0.006)).rotateX(Math.PI / 2));
      leaf.add(bit(0.13, 0.018, 0.018, M.chrome, hx - 0.055, 1.0, side * (thick / 2 + 0.035)));
    }
    pivot.add(leaf);
    g.add(pivot);
    // a door is open at angle phi: leaf direction = cos(phi)*closed + sin(phi)*open
    // French doors stay closed (as in the photos); internal doors and the front door follow the toggle
    doors.push({ pivot, hinge: L.hinge, swing: o.swing, maxAngle: o.kind === 'double' ? 0 : THREE.MathUtils.degToRad(80) });
  }
  return g;
}

export function setDoorOpenness(doors, t) {
  for (const d of doors) {
    const phi = d.maxAngle * t;
    const dx = -d.hinge * Math.cos(phi), dz = d.swing * Math.sin(phi);
    d.pivot.rotation.y = Math.atan2(-dz, dx);
  }
}

function buildWindow(w, o, H, M) {
  const centre = [w.O[0] + w.u[0] * o.s, w.O[1] + w.u[1] * o.s];
  const g = frameGroup(centre, w.u, o.label);
  const y0 = o.y0, y1 = Math.min(o.y1, H);
  if (y1 - y0 < 0.03) return g;
  const L = o.w, bar = 0.055, dep = 0.08, h = y1 - y0, full = o.y1 <= H;
  const zIn = w.inside || 1; // +n side is indoors when inside = 1
  g.add(box(bar, h, dep, M.frame, -L / 2 + bar / 2, y0 + h / 2, 0));
  g.add(box(bar, h, dep, M.frame, L / 2 - bar / 2, y0 + h / 2, 0));
  g.add(box(L, bar, dep, M.frame, 0, y0 + bar / 2, 0));
  if (full) g.add(box(L, bar, dep, M.frame, 0, y1 - bar / 2, 0));
  if (L > 0.8) g.add(box(bar * 0.8, h, dep * 0.8, M.frame, 0, y0 + h / 2, 0));
  const gh = h - (full ? 2 : 1) * bar, gw = L - 2 * bar;
  const pane = box(gw, gh, 0.012, o.frosted ? M.frosted : M.glass, 0, y0 + bar + gh / 2, 0);
  pane.castShadow = false;
  g.add(pane);
  if (o.bars) {
    // Georgian glazing bars (seen in the kitchen photo): 2x2 panes on each half of the casement
    for (const sx of [-0.25, 0.25]) g.add(bit(0.018, gh, 0.024, M.frame, sx * gw, y0 + bar + gh / 2, 0));
    g.add(bit(gw, 0.018, 0.024, M.frame, 0, y0 + bar + gh * 0.5, 0));
  }
  if (o.blind && full) {
    // metallic silver venetian blind, raised near the top of the window reveal
    const z = zIn * (dep / 2 + 0.035), drop = gh * 0.24, top = y1 - bar;
    g.add(bit(gw, 0.03, 0.045, M.blind, 0, top - 0.015, z));
    for (let yy = top - 0.042; yy > top - drop; yy -= 0.018) g.add(bit(gw - 0.01, 0.004, 0.04, M.blind, 0, yy, z));
    g.add(bit(gw - 0.01, 0.01, 0.045, M.blind, 0, top - drop, z));
  }
  if (o.rollerBlind && full) {
    // Black fabric roller blind mounted at top of reveal, pulled halfway down with white side pull chain (photo 5/11)
    const mat = o.rollerBlind === 'black' ? M.rollerBlack : M.curtainGrey;
    const bw = L + 0.04, drop = h * 0.48, topY = y1 + 0.025, bz = zIn * (w.t / 2 + 0.016);
    g.add(cyl(0.018, 0.018, bw, mat, 0, topY, bz, 16).rotateZ(Math.PI / 2));
    for (const s of [-1, 1]) g.add(bit(0.012, 0.036, 0.045, M.plastic, s * (bw / 2 + 0.006), topY, zIn * (w.t / 2 + 0.012)));
    g.add(bit(bw - 0.01, drop, 0.006, mat, 0, topY - drop / 2, bz + zIn * 0.012));
    g.add(bit(bw - 0.01, 0.014, 0.012, mat, 0, topY - drop, bz + zIn * 0.012));
    // White side pull bead chain on the right edge
    g.add(cyl(0.003, 0.003, h * 0.92, M.plastic, bw / 2 - 0.005, topY - h * 0.46, bz + zIn * 0.014, 6));
  }
  if (o.curtains && full) {
    // Brushed steel curtain pole + gathered mid-grey eyelet curtains hanging either side of the window
    const poleY = Math.min(H - 0.06, y1 + 0.065);
    const poleZ = zIn * (w.t / 2 + 0.075);
    const poleW = L + 0.48;
    g.add(cyl(0.011, 0.011, poleW, M.steel, 0, poleY, poleZ, 12).rotateZ(Math.PI / 2));
    for (const s of [-1, 1]) {
      // Wall bracket + end finial
      g.add(bit(0.016, 0.022, 0.075, M.steel, s * (L / 2 + 0.14), poleY, zIn * (w.t / 2 + 0.038)));
      g.add(cyl(0.018, 0.018, 0.024, M.steel, s * (poleW / 2 + 0.012), poleY, poleZ, 12).rotateZ(Math.PI / 2));
      // Gathered pleated curtain panel (4 soft vertical folds) dropping just past the window sill
      const drop = Math.min(poleY - 0.25, (poleY - y0) + 0.22);
      const cw = 0.22;
      const cx = s * (L / 2 + 0.07);
      for (let f = 0; f < 4; f++) {
        const fx = cx - cw / 2 + (f + 0.5) * (cw / 4);
        const fz = poleZ + zIn * ((f % 2 === 0 ? 1 : -1) * 0.018);
        const fold = cyl(0.024, 0.032, drop, M.curtainGrey, fx, poleY - drop / 2 + 0.015, fz, 10);
        fold.scale.z = 1.4;
        g.add(fold);
      }
      // Subtle metal eyelets along top hem
      for (let f = 0; f < 4; f++) {
        const fx = cx - cw / 2 + (f + 0.5) * (cw / 4);
        g.add(cyl(0.014, 0.014, 0.008, M.chrome, fx, poleY, poleZ, 10).rotateX(Math.PI / 2));
      }
    }
  }
  // internal window board
  g.add(box(L + 0.08, 0.025, w.t / 2 + 0.04, M.frame, 0, y0 - 0.0125, zIn * (w.t / 4 + 0.02)));
  return g;
}

// -------------------------------------------------------------- fixtures
function placed(f, name) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(f.pos[0], f.y ?? 0, f.pos[1]);
  g.rotation.y = f.rot ?? 0; // local +z = front (into the room), local x = width
  return g;
}

/** Shaker cabinet door (slab + raised frame) whose back sits on plane z; optional D handle. */
function shakerDoor(g, M, w, h, x, y, z, handle) {
  const t = 0.018, pr = 0.005, fr = Math.min(0.065, w * 0.2, h * 0.2);
  g.add(box(w, h, t, M.cabinet, x, y, z + t / 2));
  g.add(bit(fr, h, pr, M.cabinet, x - w / 2 + fr / 2, y, z + t + pr / 2));
  g.add(bit(fr, h, pr, M.cabinet, x + w / 2 - fr / 2, y, z + t + pr / 2));
  g.add(bit(w - 2 * fr, fr, pr, M.cabinet, x, y + h / 2 - fr / 2, z + t + pr / 2));
  g.add(bit(w - 2 * fr, fr, pr, M.cabinet, x, y - h / 2 + fr / 2, z + t + pr / 2));
  if (handle) dHandle(g, M, x + handle[0], y + handle[1], z + t + pr, handle[2]);
}
function dHandle(g, M, x, y, z, vertical) {
  // Curved brushed-steel bow handle (matching kitchen photo)
  const L = 0.135;
  g.add(vertical ? bit(0.02, L * 0.72, 0.01, M.steel, x, y, z + 0.032) : bit(L * 0.72, 0.02, 0.01, M.steel, x, y, z + 0.032));
  for (const s of [-1, 1]) {
    g.add(vertical ? bit(0.016, 0.018, 0.032, M.steel, x, y + s * (L / 2 - 0.012), z + 0.016)
      : bit(0.018, 0.016, 0.032, M.steel, x + s * (L / 2 - 0.012), y, z + 0.016));
  }
}
function shelves(g, M, w, h, d, y0, n) {
  g.add(box(0.018, h, d, M.cabinet, -w / 2 + 0.009, y0 + h / 2, 0));
  g.add(box(0.018, h, d, M.cabinet, w / 2 - 0.009, y0 + h / 2, 0));
  g.add(box(w - 0.036, h, 0.01, M.cabinetDark, 0, y0 + h / 2, -d / 2 + 0.005));
  for (let i = 0; i <= n; i++) g.add(box(w - 0.036, 0.018, d - 0.01, M.cabinet, 0, y0 + 0.009 + (h - 0.018) * (i / n), 0.005));
}

function buildFixture(f, M) {
  const { w, d } = f;
  switch (f.type) {
    case 'worktop': {
      const m = prism(f.poly, f.h - 0.04, f.h, M.worktop);
      m.name = 'Worktop';
      return m;
    }
    case 'upstand': {
      // Matching black worktop upstand strip along the back wall
      const g = placed(f, 'Worktop upstand');
      g.add(bit(w, f.h, d, M.worktop, 0, f.h / 2, 0));
      return g;
    }
    case 'base': {
      // kitchen base unit: matching oak plinth 0-0.1, carcass to the worktop, front at z = d/2
      const g = placed(f, `Base unit (${f.variant})`);
      const H = f.h, front = d / 2 - 0.02, xs = f.xs || 1;
      if (f.variant === 'bay') { // open appliance space with white backing wall + oak end/divider panel
        g.add(box(0.02, H, d, M.cabinet, xs * (w / 2 - 0.01), H / 2, 0));
        g.add(bit(w - 0.02, H, 0.006, M.wall, -xs * 0.01, H / 2, -d / 2 + 0.004));
        if (f.pipe) g.add(cyl(0.02, 0.02, w - 0.02, M.plastic, -xs * 0.01, 0.14, -d / 2 + 0.04, 12).rotateZ(Math.PI / 2));
        return g;
      }
      g.add(box(w, 0.1, d - 0.05, M.cabinet, 0, 0.05, -0.025)); // light oak plinth
      if (f.variant === 'winerack') { shelves(g, M, w, H - 0.1, d, 0.1, 5); return g; }
      if (f.variant === 'oven') {
        g.add(box(w - 0.002, H - 0.1, d - 0.02, M.ovenGlass, 0, 0.1 + (H - 0.1) / 2, -0.01));
        shakerDoor(g, M, w - 0.006, 0.10, 0, 0.15, front); // oak filler panel under the oven
        g.add(bit(w - 0.02, 0.52, 0.02, M.ovenGlass, 0, 0.20 + 0.26, front + 0.01));
        g.add(bit(w - 0.008, 0.10, 0.024, M.steel, 0, H - 0.055, front + 0.012));
        // Two brushed steel oven control knobs (left & right)
        for (const sx of [-0.28, 0.28]) g.add(cyl(0.018, 0.018, 0.022, M.steel, sx * w, H - 0.055, front + 0.032, 16).rotateX(Math.PI / 2));
        g.add(bit(w * 0.72, 0.016, 0.016, M.steel, 0, 0.68, front + 0.048));
        return g;
      }
      g.add(box(w - 0.002, H - 0.1, d - 0.02, M.cabinet, 0, 0.1 + (H - 0.1) / 2, -0.01));
      const fh = H - 0.1 - 0.006;
      if (f.variant === 'drawerdoor') {
        const dh = 0.14;
        shakerDoor(g, M, w - 0.006, dh, 0, H - 0.003 - dh / 2, front, [0, 0, false]);
        shakerDoor(g, M, w - 0.006, fh - dh - 0.004, 0, 0.1 + (fh - dh - 0.004) / 2 + 0.003, front, [-xs * (w / 2 - 0.065), (fh - dh) / 2 - 0.11, true]);
      } else {
        shakerDoor(g, M, w - 0.006, fh, 0, 0.1 + fh / 2 + 0.003, front, [-xs * (w / 2 - 0.065), fh / 2 - 0.11, true]);
      }
      return g;
    }
    case 'wallunit': {
      const g = placed(f, `Wall unit (${f.variant})`);
      const h = f.h, xs = f.xs || 1, front = d / 2 - 0.02;
      if (f.variant === 'winerack') {
        shelves(g, M, w, h, d, 0, 5);
        g.add(bit(w + 0.02, 0.028, d + 0.02, M.cabinet, 0, h + 0.014, 0.01)); // cornice
        return g;
      }
      let y0 = 0, hh = h;
      if (f.variant === 'hood') { // integrated oak shaker canopy hood (raised 16 cm) + white ceiling duct boxing + twin LED hob spots
        y0 = 0.16; hh = h - 0.16;
        g.add(bit(w - 0.04, 0.015, d - 0.02, M.dark, 0, y0 + 0.008, 0));
        for (const sx of [-0.15, 0.15]) {
          g.add(cyl(0.028, 0.028, 0.006, M.chrome, sx, y0 - 0.002, 0.01, 14));
          g.add(cyl(0.020, 0.020, 0.004, M.kitchenLed, sx, y0 - 0.004, 0.01, 14));
        }
        // White painted extractor duct box rising to the ceiling
        const ductH = Math.max(0.1, 2.4 - (f.y + h));
        g.add(box(w - 0.06, ductH, d * 0.72, M.wall, 0, h + ductH / 2, -d * 0.14));
      }
      g.add(box(w - 0.002, hh, d - 0.02, M.cabinet, 0, y0 + hh / 2, -0.01));
      // Top cornice & bottom pelmet trim + slim warm under-cabinet LED task bar (under door/double/boiler units)
      g.add(bit(w + 0.02, 0.028, d + 0.02, M.cabinet, 0, h + 0.014, 0.01));
      if (f.variant !== 'hood') {
        g.add(bit(w + 0.01, 0.02, d + 0.01, M.cabinet, 0, y0 - 0.01, 0.005));
        g.add(bit(Math.max(0.18, w - 0.10), 0.008, 0.016, M.kitchenLed, 0, y0 - 0.005, -d / 2 + 0.06));
      }
      if (f.variant === 'boiler') {
        // Deeper, lower-hanging corner boiler housing with copper pipes peeking below
        shakerDoor(g, M, w - 0.006, hh - 0.006, 0, y0 + hh / 2, front, [-xs * (w / 2 - 0.065), -hh / 2 + 0.11, true]);
        for (const px of [-0.14, -0.09, -0.04]) g.add(cyl(0.008, 0.008, 0.12, M.copper, px, -0.06, -d / 2 + 0.08, 10));
      } else if (f.variant === 'double') {
        for (const s of [-1, 1]) shakerDoor(g, M, w / 2 - 0.004, hh - 0.006, s * w / 4, y0 + hh / 2, front, [-s * (w / 4 - 0.065), -hh / 2 + 0.11, true]);
      } else if (f.variant === 'hood') {
        shakerDoor(g, M, w - 0.006, hh - 0.006, 0, y0 + hh / 2, front); // integrated hood front, no handle
      } else {
        shakerDoor(g, M, w - 0.006, hh - 0.006, 0, y0 + hh / 2, front, [-xs * (w / 2 - 0.065), -hh / 2 + 0.11, true]);
      }
      return g;
    }
    case 'hob': {
      const g = placed(f, 'Hob');
      g.add(bit(w, 0.008, d, M.hob, 0, 0.004, 0));
      for (const [x, z, r] of [[-0.14, -0.12, 0.09], [0.14, -0.12, 0.075], [-0.14, 0.12, 0.075], [0.14, 0.12, 0.09]]) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.82, r, 40), M.hobRing);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.0085, z);
        g.add(ring);
      }
      return g;
    }
    case 'sink': {
      const g = placed(f, 'Sink');
      const bx = (f.xs || -1) * (w / 2 - 0.25); // bowl end
      g.add(bit(w, 0.012, d, M.steel, 0, 0.006, 0));
      g.add(bit(0.4, 0.004, 0.38, M.hobRing, bx, 0.013, 0.02));
      for (let i = 0; i < 7; i++) g.add(bit(0.36, 0.003, 0.008, M.steel, -bx, 0.014, -0.15 + i * 0.05));
      g.add(cyl(0.015, 0.015, 0.3, M.chrome, bx, 0.15, -d / 2 + 0.05));
      g.add(bit(0.02, 0.02, 0.2, M.chrome, bx, 0.3, -d / 2 + 0.14));
      return g;
    }
    case 'toilet': {
      // Close-coupled white WC matching listing photos 5/11 & 8/11
      const g = placed(f, 'Toilet');
      // Cistern + bevelled lid + chrome top dual-flush button
      g.add(box(0.36, 0.37, 0.165, M.ceramic, 0, 0.61, -d / 2 + 0.085));
      g.add(box(0.375, 0.022, 0.175, M.ceramic, 0, 0.805, -d / 2 + 0.085));
      g.add(cyl(0.018, 0.018, 0.008, M.chrome, 0, 0.818, -d / 2 + 0.085, 16));
      // Tapered ceramic pedestal base + deep oval pan + contoured seat & closed lid
      const base = cyl(0.115, 0.135, 0.24, M.ceramic, 0, 0.12, -d / 2 + 0.34, 24);
      base.scale.z = 1.25;
      g.add(base);
      const bowl = cyl(0.185, 0.12, 0.22, M.ceramic, 0, 0.30, -d / 2 + 0.38, 28);
      bowl.scale.z = 1.32;
      g.add(bowl);
      // Connecting neck from bowl back to wall
      g.add(box(0.22, 0.28, 0.24, M.ceramic, 0, 0.25, -d / 2 + 0.16));
      const seat = cyl(0.18, 0.18, 0.018, M.ceramic, 0, 0.418, -d / 2 + 0.39, 28);
      seat.scale.z = 1.30;
      g.add(seat);
      const lid = cyl(0.175, 0.178, 0.016, M.ceramic, 0, 0.436, -d / 2 + 0.385, 28);
      lid.scale.z = 1.28;
      g.add(lid);
      // Optional small white-and-teal air freshener on top of cistern (photo 5/11)
      if (f.airFresh) {
        g.add(bit(0.055, 0.055, 0.026, M.plastic, -0.01, 0.845, -d / 2 + 0.085));
        g.add(cyl(0.013, 0.013, 0.028, M.airFreshTeal, -0.01, 0.848, -d / 2 + 0.085, 12).rotateX(Math.PI / 2));
      }
      return g;
    }
    case 'basin': {
      // Classic curved UK pedestal washbasin matching photos 5/11 & 8/11
      const g = placed(f, 'Basin');
      const pedH = f.h - 0.15;
      g.add(cyl(0.068, 0.095, pedH, M.ceramic, 0, pedH / 2, -d / 2 + 0.16, 24));
      // Rounded D-shaped basin bowl + rolled front lip
      const top = cyl(w / 2, w / 2 - 0.045, 0.155, M.ceramic, 0, f.h - 0.078, 0.01, 32);
      top.scale.z = (d - 0.02) / w;
      g.add(top);
      g.add(box(w * 0.92, 0.145, d * 0.42, M.ceramic, 0, f.h - 0.075, -d / 2 + d * 0.21));
      const inner = cyl(w / 2 - 0.055, w / 2 - 0.055, 0.01, M.water, 0, f.h + 0.001, 0.03, 32);
      inner.scale.z = (d - 0.13) / (w - 0.11);
      g.add(inner);
      // Chrome mono mixer tap (spout + lever + chrome drain plug)
      g.add(cyl(0.016, 0.020, 0.105, M.chrome, 0, f.h + 0.052, -d / 2 + 0.055, 16));
      g.add(bit(0.016, 0.014, 0.095, M.chrome, 0, f.h + 0.085, -d / 2 + 0.10));
      g.add(bit(0.014, 0.010, 0.06, M.chrome, 0, f.h + 0.112, -d / 2 + 0.075));
      g.add(cyl(0.02, 0.02, 0.004, M.chrome, 0, f.h + 0.007, 0.015, 14));
      return g;
    }
    case 'bath': {
      // Panelled white acrylic bath with recessed kick plinth, chrome grab handle & twin pillar taps (photo 5/11)
      const g = placed(f, 'Bath');
      const rim = 0.06, h = f.h, kick = 0.065;
      // Bath side front panel + recessed bottom kick strip + top rim lip
      g.add(box(w, h - kick - 0.03, 0.024, M.ceramic, 0, kick + (h - kick - 0.03) / 2, d / 2 - 0.014));
      g.add(box(w, kick, 0.024, M.ceramic, 0, kick / 2, d / 2 - 0.032));
      g.add(box(w, 0.034, 0.055, M.ceramic, 0, h - 0.017, d / 2 - 0.022));
      // Inner tub shell & walls
      g.add(box(w - 0.02, 0.12, d - 0.04, M.ceramic, 0, 0.06, -0.01));
      g.add(box(w, h, rim, M.ceramic, 0, h / 2, -d / 2 + rim / 2));
      g.add(box(rim * 2, h, d - 0.02, M.ceramic, -w / 2 + rim, h / 2, -0.01));
      g.add(box(rim * 2, h, d - 0.02, M.ceramic, w / 2 - rim, h / 2, -0.01));
      g.add(box(w - rim * 4, 0.01, d - rim * 2.2, M.water, 0, 0.125, -0.01));
      // Chrome bath waste drain at tap end (+x)
      g.add(cyl(0.026, 0.026, 0.006, M.chrome, w / 2 - 0.22, 0.131, -0.01, 16));
      // Twin chrome bath mixer taps with crosshead handles at BL wall end (+x)
      for (const tz of [-0.09, 0.09]) {
        g.add(cyl(0.018, 0.022, 0.085, M.chrome, w / 2 - 0.075, h + 0.042, tz, 16));
        g.add(bit(0.052, 0.012, 0.012, M.chrome, w / 2 - 0.075, h + 0.09, tz));
        g.add(bit(0.012, 0.012, 0.052, M.chrome, w / 2 - 0.075, h + 0.09, tz));
      }
      g.add(cyl(0.015, 0.015, 0.18, M.chrome, w / 2 - 0.075, h + 0.048, 0, 14).rotateX(Math.PI / 2));
      g.add(bit(0.11, 0.018, 0.022, M.chrome, w / 2 - 0.13, h + 0.052, 0));
      // Chrome arched bath grab handle mounted on the front rim (clearly visible in photo 5/11)
      const hx = 0.05, hz = d / 2 - 0.042;
      for (const sx of [-0.09, 0.09]) g.add(cyl(0.011, 0.013, 0.042, M.chrome, hx + sx, h + 0.021, hz, 12));
      g.add(cyl(0.010, 0.010, 0.18, M.chrome, hx, h + 0.042, hz, 12).rotateZ(Math.PI / 2));
      return g;
    }
    case 'shower': {
      // Ensuite recessed shower cubicle matching photo 8/11:
      // raised white acrylic tray, floor-to-ceiling grey glass-mosaic walls, white aluminium framed glass door & chrome riser
      const g = placed(f, 'Shower');
      const trayH = 0.145, encTop = 2.04, ceilH = 2.40, fz = d / 2 - 0.018;
      // Raised white tray plinth + recessed tray floor + chrome drain
      g.add(box(w, trayH, d, M.ceramic, 0, trayH / 2, 0));
      g.add(box(w - 0.06, 0.012, d - 0.06, M.water, 0, trayH + 0.002, -0.005));
      g.add(cyl(0.036, 0.036, 0.006, M.chrome, -w * 0.25, trayH + 0.009, 0, 18));
      // Full-height grey square mosaic tile lining on all 3 alcove walls (HL back, BT right +x, ET left -x)
      const tileH = ceilH - trayH;
      const tileY = trayH + tileH / 2;
      g.add(tileRect(w - 0.004, tileH, 0.008, M.mosaicGrey, 0, tileY, -d / 2 + 0.005));
      g.add(tileRect(0.008, tileH, d + 0.03, M.mosaicGrey, w / 2 - 0.005, tileY, 0.015));  // slight 3 cm mosaic lip past frame on BT (photo 8/11)
      g.add(tileRect(0.008, tileH, d + 0.01, M.mosaicGrey, -w / 2 + 0.005, tileY, 0.005));
      // White aluminium-framed glass enclosure along the front (z = fz)
      const fr = 0.036, encH = encTop - trayH, encY = trayH + encH / 2;
      g.add(box(w, fr, 0.038, M.frame, 0, trayH + fr / 2, fz));          // bottom track
      g.add(box(w, fr, 0.038, M.frame, 0, encTop - fr / 2, fz));         // top header rail
      g.add(box(fr, encH, 0.038, M.frame, -w / 2 + fr / 2, encY, fz));   // left wall channel
      g.add(box(fr, encH, 0.038, M.frame, w / 2 - fr / 2, encY, fz));    // right wall channel
      // Bi-fold / sliding framed glass door leaf & fixed side panel
      const midX = -w * 0.04;
      g.add(box(0.038, encH, 0.040, M.frame, midX, encY, fz + 0.004));   // central white meeting stile
      g.add(box(0.024, encH - 2 * fr, 0.032, M.frame, midX - 0.032, encY, fz + 0.006)); // door stile
      const glassLeft = box((midX - (-w / 2 + fr)) - 0.03, encH - 2 * fr, 0.008, M.showerGlass, (-w / 2 + fr + midX - 0.03) / 2, encY, fz);
      const glassRight = box((w / 2 - fr) - midX - 0.015, encH - 2 * fr, 0.008, M.showerGlass, (w / 2 - fr + midX + 0.015) / 2, encY, fz);
      glassLeft.castShadow = glassRight.castShadow = false;
      g.add(glassLeft, glassRight);
      // White vertical door handle bar
      g.add(bit(0.014, 0.22, 0.028, M.frame, midX - 0.05, 1.12, fz + 0.022));
      // Chrome shower riser rail, bar mixer & shower head on back wall (HL)
      g.add(cyl(0.011, 0.011, 0.92, M.chrome, 0.06, 1.56, -d / 2 + 0.055, 14));
      g.add(cyl(0.022, 0.022, 0.24, M.chrome, 0.06, 1.12, -d / 2 + 0.065, 14).rotateZ(Math.PI / 2));
      g.add(cyl(0.075, 0.055, 0.022, M.chrome, 0.06, 1.98, -d / 2 + 0.14, 20).rotateX(0.35));
      return g;
    }
    case 'tilepanel': {
      // Wall tile splashback panel (bath surround / basin splashback) with slim white tile trim
      const g = placed(f, f.name ?? 'Tiled splashback');
      const mat = f.mat === 'mosaicGrey' ? M.mosaicGrey : M.tileMiniBrick;
      g.add(tileRect(w, f.h, d, mat, 0, f.h / 2, 0));
      if (f.trimTop !== false) g.add(bit(w + 0.004, 0.009, d + 0.004, M.frame, 0, f.h + 0.004, 0));
      return g;
    }
    case 'mirror': {
      // Frameless polished silver bathroom wall mirror (photos 5/11 & 8/11)
      const g = placed(f, 'Wall mirror');
      g.add(bit(w + 0.006, f.h + 0.006, 0.003, M.chrome, 0, f.h / 2, -d / 2 + 0.0015));
      g.add(bit(w, f.h, 0.006, M.mirrorGlass, 0, f.h / 2, -d / 2 + 0.006));
      return g;
    }
    case 'wallshelf': {
      // White painted bathroom shelf with scrolled filigree side brackets (photo 8/11)
      const g = placed(f, 'Wall shelf');
      g.add(box(w, 0.018, d, M.frame, 0, f.h - 0.009, 0));
      // Decorative scrolled metal/white apron & brackets under shelf
      g.add(bit(w - 0.04, 0.052, 0.008, M.satin, 0, f.h - 0.044, -d / 2 + 0.022));
      for (const sx of [-1, 1]) {
        g.add(bit(0.014, 0.065, d * 0.78, M.frame, sx * (w / 2 - 0.045), f.h - 0.05, -d * 0.11));
      }
      if (f.airFresh) {
        g.add(bit(0.052, 0.052, 0.024, M.plastic, 0, f.h + 0.026, -0.01));
        g.add(cyl(0.012, 0.012, 0.026, M.airFreshTeal, 0, f.h + 0.028, -0.01, 12).rotateX(Math.PI / 2));
      }
      return g;
    }
    case 'shaver': {
      // UK vertical white dual-voltage shaver socket plate (photos 5/11 & 8/11)
      const g = placed(f, 'Shaver socket');
      g.add(bit(w, f.h, d, M.plastic, 0, f.h / 2, 0));
      g.add(bit(0.036, 0.016, 0.003, M.dark, 0, f.h * 0.44, d / 2 + 0.001));
      g.add(bit(0.018, 0.010, 0.004, M.plastic, 0, f.h * 0.72, d / 2 + 0.002));
      return g;
    }
    case 'extractor': {
      // Square wall-mounted bathroom extractor fan with dark louvered core (photo 5/11)
      const g = placed(f, 'Extractor fan');
      g.add(box(w, f.h, d, M.plastic, 0, f.h / 2, 0));
      g.add(cyl(w * 0.34, w * 0.34, 0.008, M.dark, 0, f.h / 2, d / 2 + 0.001, 20).rotateX(Math.PI / 2));
      for (let i = -2; i <= 2; i++) g.add(bit(w * 0.76, 0.005, 0.006, M.plastic, 0, f.h / 2 + i * 0.022, d / 2 + 0.004));
      return g;
    }
    case 'towelrail': {
      // Chrome ladder heated towel radiator (visible on right wall in photo 5/11)
      const g = placed(f, 'Heated towel rail');
      const h = f.h, zOff = d / 2 - 0.02;
      for (const sx of [-1, 1]) {
        g.add(cyl(0.015, 0.015, h, M.chrome, sx * (w / 2 - 0.015), h / 2, zOff, 14));
        for (const by of [0.12, h - 0.12]) g.add(cyl(0.009, 0.009, d, M.chrome, sx * (w / 2 - 0.015), by, 0, 10).rotateX(Math.PI / 2));
      }
      const rungs = 12;
      for (let i = 0; i < rungs; i++) {
        const ry = 0.08 + (i / (rungs - 1)) * (h - 0.16);
        g.add(cyl(0.0095, 0.0095, w - 0.03, M.chrome, 0, ry, zOff, 12).rotateZ(Math.PI / 2));
      }
      return g;
    }
    case 'pipeledge': {
      // Low white boxed-in pipework plinth/ledge along BL behind bath basin & toilet (photo 5/11)
      const g = placed(f, 'Pipework ledge');
      g.add(box(w, f.h, d, M.wall, 0, f.h / 2, 0));
      g.add(bit(w + 0.006, 0.014, d + 0.008, M.skirting, 0, f.h + 0.007, 0.003));
      g.add(bit(w + 0.004, 0.095, 0.014, M.skirting, 0, 0.0475, d / 2 + 0.006));
      return g;
    }
    case 'toiletbrush': {
      // Stoneware toilet brush pot + matte black handle (photo 5/11 corner right of WC)
      const g = placed(f, 'Toilet brush');
      g.add(cyl(0.044, 0.040, 0.135, M.stoneware, 0, 0.0675, 0, 18));
      g.add(cyl(0.008, 0.008, 0.25, M.dark, 0, 0.24, 0, 10));
      return g;
    }
    case 'undercablight': {
      // Invisible light anchor marker (LED diffuser bar is built onto the wall cabinet above)
      return placed(f, 'Kitchen task light');
    }
    case 'domelight': {
      // Flush round enclosed IP44 bathroom/hall ceiling light (chrome trim + frosted opal dome)
      const g = placed(f, 'Ceiling dome light');
      const r = w / 2;
      g.add(cyl(r, r, 0.018, M.chrome, 0, -0.009, 0, 28));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.bathLight);
      dome.scale.y = 0.52;
      dome.position.y = -0.018;
      g.add(dome);
      return g;
    }
    case 'vanitylight': {
      // Sleek IP44 chrome & frosted-glass over-mirror bathroom vanity bar light
      const g = placed(f, 'Bathroom vanity light');
      g.add(bit(w * 0.42, 0.044, 0.022, M.chrome, 0, f.h / 2, -d / 2 + 0.011));
      g.add(bit(0.016, 0.018, d * 0.6, M.chrome, -w * 0.14, f.h / 2, -d / 2 + d * 0.32));
      g.add(bit(0.016, 0.018, d * 0.6, M.chrome, w * 0.14, f.h / 2, -d / 2 + d * 0.32));
      // Horizontal frosted glass light tube + chrome end caps
      g.add(cyl(0.018, 0.018, w - 0.024, M.bathLight, 0, f.h / 2, d / 2 - 0.02, 18).rotateZ(Math.PI / 2));
      for (const sx of [-1, 1]) {
        g.add(cyl(0.020, 0.020, 0.014, M.chrome, sx * (w / 2 - 0.007), f.h / 2, d / 2 - 0.02, 16).rotateZ(Math.PI / 2));
      }
      return g;
    }
    case 'radiator': {
      const g = placed(f, 'Radiator');
      const h = f.h;
      g.add(box(w, h, 0.05, M.radiator, 0, h / 2, -d / 2 + 0.045));
      g.add(bit(w - 0.03, 0.004, 0.035, M.dark, 0, h + 0.002, -d / 2 + 0.045));
      for (let x = -w / 2 + 0.05; x < w / 2 - 0.02; x += 0.05) g.add(bit(0.006, h - 0.04, 0.003, M.plastic, x, h / 2, -d / 2 + 0.071));
      g.add(cyl(0.018, 0.018, 0.08, M.plastic, -w / 2 - 0.03, 0.03, -d / 2 + 0.045));
      g.add(cyl(0.008, 0.008, 0.15, M.plastic, -w / 2 - 0.03, -0.075, -d / 2 + 0.045));
      g.add(cyl(0.008, 0.008, 0.15, M.plastic, w / 2 + 0.02, -0.075, -d / 2 + 0.045));
      return g;
    }
    case 'socket': case 'switch': case 'aerial': {
      const g = placed(f, f.type);
      g.add(bit(w, f.h, d, M.plastic, 0, f.h / 2, 0));
      if (f.type === 'socket') for (const s of [-1, 1]) g.add(bit(0.022, 0.012, 0.004, M.dark, s * w / 4, f.h / 2 + 0.018, d / 2));
      if (f.type === 'switch') g.add(bit(0.022, 0.035, 0.008, M.plastic, 0, f.h / 2, d / 2 + 0.004));
      if (f.type === 'aerial') g.add(cyl(0.012, 0.012, 0.012, M.dark, 0, f.h / 2, d / 2).rotateX(Math.PI / 2));
      return g;
    }
    case 'pendant': {
      // bare-bulb pendant on a white cord, as in the lounge photos
      const g = placed(f, 'Pendant light');
      const drop = f.h;
      g.add(bit(0.09, 0.025, 0.09, M.plastic, 0, -0.0125, 0));
      g.add(cyl(0.003, 0.003, drop, M.plastic, 0, -drop / 2, 0, 6));
      g.add(cyl(0.016, 0.016, 0.05, M.plastic, 0, -drop - 0.025, 0, 12));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), M.bulb);
      b.scale.y = 1.3;
      b.position.y = -drop - 0.09;
      g.add(b);
      return g;
    }
    case 'spotbar': {
      // Curved chrome 3-spotlight ceiling bar (matching kitchen photo)
      const g = placed(f, 'Spotlight bar');
      g.add(cyl(0.05, 0.05, 0.025, M.chrome, 0, -0.0125, 0, 20));
      for (let i = 0; i < 3; i++) {
        const t = (i - 1);
        const z = t * (w * 0.38);
        const x = Math.sin(t * 1.4) * 0.055;
        g.add(bit(0.012, 0.014, w * 0.36, M.chrome, x * 0.5, -0.04, z * 0.5));
        g.add(bit(0.01, 0.035, 0.01, M.chrome, x, -0.055, z));
        const head = new THREE.Group();
        head.position.set(x, -0.085, z);
        head.rotation.set(t * 0.25, 0, -x * 3);
        head.add(cyl(0.026, 0.02, 0.055, M.chrome, 0, 0, 0, 16));
        head.add(cyl(0.018, 0.018, 0.004, M.bathLight, 0, -0.028, 0, 16));
        g.add(head);
      }
      return g;
    }
    default: return new THREE.Group();
  }
}

// ------------------------------------------------------------------- build
/**
 * @param plan   parsed data/plan.json
 * @param opts   { wallHeight, materials, doorOpenness }
 * @returns { root, groups, floors, doors }
 */
export function buildFlat(plan, opts = {}) {
  const H = Math.max(0.05, Math.min(opts.wallHeight ?? plan.heights.ceiling, plan.heights.ceiling));
  const M = opts.materials ?? createMaterials();
  const root = new THREE.Group();
  root.name = '2 Bedroom Flat';
  const groups = {};
  for (const name of ['Base', 'Floors', 'Walls', 'Finishes', 'Doors', 'Windows', 'Fixtures']) {
    groups[name] = new THREE.Group();
    groups[name].name = name;
    root.add(groups[name]);
  }

  // slab under everything (its top shows as thresholds under doorways)
  const slab = prism(plan.outline.outer, -0.12, 0, [M.slabTop, M.slabSide]);
  slab.name = 'Slab';
  slab.castShadow = false;
  groups.Base.add(slab);

  // floors
  const floors = [];
  for (const r of plan.rooms) {
    const geo = new THREE.ShapeGeometry(new THREE.Shape(r.poly.map(xz)));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, M.floors[r.floor] ?? M.floors.plain);
    mesh.position.y = 0.004;
    mesh.receiveShadow = true;
    mesh.name = `Floor – ${r.name}`;
    mesh.userData.roomId = r.id;
    groups.Floors.add(mesh);
    floors.push(mesh);
  }

  // walls, doors and windows
  const doors = [];
  for (const w of plan.walls) {
    const wg = new THREE.Group();
    wg.name = `Wall ${w.id}`;
    for (const p of wallPieces(w, H)) {
      const top = p.y1 >= H - 1e-6 ? M.wallCap : M.wall;
      wg.add(prism(p.poly, p.y0, p.y1, [top, M.wall, M.wall]));
    }
    groups.Walls.add(wg);
    for (const o of w.openings) {
      if (o.kind === 'window') groups.Windows.add(buildWindow(w, o, H, M));
      else groups.Doors.add(buildDoorway(w, o, H, M, doors));
    }
  }
  setDoorOpenness(doors, opts.doorOpenness ?? 1);

  groups.Finishes.add(buildFinishes(plan, H, M));
  for (const f of plan.fixtures) groups.Fixtures.add(buildFixture(f, M));

  return { root, groups, floors, doors };
}

/** Free GPU memory of a previous build (materials are shared and kept). */
export function disposeFlat(root) {
  root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}
