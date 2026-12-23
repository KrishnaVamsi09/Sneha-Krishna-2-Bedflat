/**
 * furniture.js — your movable furniture (lounge), built procedurally.
 *
 * DOM-free (runs in the browser and in Node). Every item is a THREE.Group
 * whose origin is the centre of its footprint on the floor; local +z is the
 * item's front, local x its width. Sizes come from the item definition
 * (w, d, h in metres), so items can be resized and rebuilt.
 */
import * as THREE from 'three';
import { Batch, coatStandModel, decorMaterials, gymBenchModel, fillShelf, ornament, plant, pothos, rng, tableLamp, tv } from './decor.js';

export function createFurnitureMaterials(tex = {}) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o });
  const mapped = (key, fallback, name) => (tex[key] ? std({ map: tex[key], color: 0xffffff, roughness: 1, name }) : std({ color: fallback, roughness: 1, name }));
  return {
    white: std({ color: 0xf3f3f0, roughness: 0.5, name: 'FurnWhite' }),
    whiteMatt: std({ color: 0xe8e8e4, roughness: 0.85, name: 'FurnWhiteMatt' }),
    glass: new THREE.MeshStandardMaterial({ color: 0xd6e9ef, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide, name: 'FurnGlass' }),
    fabric: tex.skifteboGrey
      ? std({ map: tex.skifteboGrey, bumpMap: tex.skifteboBump, bumpScale: 0.005, color: 0xffffff, roughness: 0.94, name: 'SkifteboDarkGrey' })
      : std({ color: 0x65686c, roughness: 0.94, name: 'SkifteboDarkGrey' }),
    fabricDark: tex.skifteboGrey
      ? std({ map: tex.skifteboGrey, bumpMap: tex.skifteboBump, bumpScale: 0.005, color: 0xd0d2d5, roughness: 0.96, name: 'SkifteboDarkGreyShade' })
      : std({ color: 0x4f5256, roughness: 0.96, name: 'SkifteboDarkGreyShade' }),
    black: std({ color: 0x161618, roughness: 0.45, name: 'Black' }),
    graphite: std({ color: 0x4a484b, roughness: 0.32, metalness: 0.55, name: 'Graphite' }),
    graphiteDark: std({ color: 0x252427, roughness: 0.5, metalness: 0.3, name: 'GraphiteDark' }),
    wood: std({ color: 0xa8743f, roughness: 0.55, name: 'TableWood' }),
    metal: std({ color: 0xbfc2c6, roughness: 0.35, metalness: 0.7, name: 'Metal' }),
    rugStripe: mapped('rugStripe', 0xdbe5d8, 'RugStripe'),
    rugRound: mapped('rugRound', 0xcdb58a, 'RugRound'),
    rugShaggy: tex.rugShaggy
      ? std({ map: tex.rugShaggy, bumpMap: tex.rugShaggyBump, bumpScale: 0.024, color: 0xffffff, roughness: 0.96, name: 'RugShaggyDarkGrey' })
      : std({ color: 0x4f535b, roughness: 0.98, name: 'RugShaggyDarkGrey' }),
    rugShaggyBack: std({ color: 0x2a2c30, roughness: 1, name: 'RugAntiSlipBack' }),
    rugEdge: std({ color: 0xb2955f, roughness: 1, name: 'RugEdge' }),
    tassel: std({ color: 0xf1ede2, roughness: 1, name: 'Tassel' }),
    birch: std({ color: 0xdcc39b, roughness: 0.65, name: 'BirchSlat' }),
    bedBlack: std({ color: 0x1c1d20, roughness: 0.58, name: 'BedFrameBlack' }),
    bedInside: std({ color: 0xe3e0d8, roughness: 0.88, name: 'BedStorageInside' }),
    mattress: std({ color: 0xf6f5f1, roughness: 0.95, name: 'Mattress' }),
    duvet: std({ color: 0xd6d3cc, roughness: 0.98, name: 'Duvet' }),
    bedThrow: std({ color: 0x5c6873, roughness: 1, name: 'BedThrow' }),
    pillow: std({ color: 0xfaf9f6, roughness: 0.95, name: 'Pillow' }),
    walnut: tex.walnut
      ? std({ map: tex.walnut, color: 0xffffff, roughness: 0.58, name: 'WalnutEffect' })
      : std({ color: 0x6f4d32, roughness: 0.58, name: 'WalnutEffect' }),
    walnutDark: std({ color: 0x452d1a, roughness: 0.72, name: 'WalnutShadow' }),
    radmansoBlue: std({ color: 0x263c49, roughness: 0.9, name: 'RadmansoBackBlue' }),
    darkOak: tex.darkOak
      ? std({ map: tex.darkOak, color: 0xffffff, roughness: 0.62, name: 'DarkBrownOak' })
      : std({ color: 0x3d2e24, roughness: 0.62, name: 'DarkBrownOak' }),
    darkOakShadow: std({ color: 0x241a14, roughness: 0.78, name: 'DarkBrownOakShadow' }),
    espresso: tex.espresso
      ? std({ map: tex.espresso, color: 0xffffff, roughness: 0.56, name: 'EspressoWood' })
      : std({ color: 0x2d221c, roughness: 0.56, name: 'EspressoWood' }),
    espressoShadow: std({ color: 0x18120e, roughness: 0.8, name: 'EspressoShadow' }),
    barlastShade: new THREE.MeshStandardMaterial({
      color: 0xf7f7f4, emissive: 0xffe4b8, emissiveIntensity: 0.36,
      roughness: 0.85, side: THREE.DoubleSide, name: 'BarlastShade',
    }),
    lampBulb: new THREE.MeshStandardMaterial({
      color: 0xfff8e6, emissive: 0xffe2a8, emissiveIntensity: 2.0, roughness: 0.3, name: 'LampBulb',
    }),
    whiteboard: std({ color: 0xe6f0ed, roughness: 0.16, metalness: 0.08, name: 'Whiteboard' }),
    flintanBeige: tex.flintanCloth
      ? std({ map: tex.flintanCloth, color: 0xffffff, roughness: 0.92, name: 'FlintanBeige' })
      : std({ color: 0xddd2c8, roughness: 0.92, name: 'FlintanBeige' }),
    flintanMesh: tex.flintanMesh
      ? new THREE.MeshStandardMaterial({ map: tex.flintanMesh, color: 0xffffff, roughness: 0.85, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, name: 'FlintanMesh' })
      : new THREE.MeshStandardMaterial({ color: 0xc2b6ac, roughness: 0.88, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, name: 'FlintanMesh' }),
    flintanStrap: std({ color: 0x918780, roughness: 0.88, side: THREE.DoubleSide, name: 'FlintanLumbarStrap' }),
    flintanFrame: std({ color: 0xc8c1b7, roughness: 0.45, metalness: 0.08, name: 'FlintanFrame' }),
    flintanWheel: std({ color: 0x2d3544, roughness: 0.55, name: 'FlintanWheel' }),
    chairRed: tex.skifteboBump
      ? std({ bumpMap: tex.skifteboBump, bumpScale: 0.004, color: 0xa6232b, roughness: 0.93, name: 'ChairRed' })
      : std({ color: 0xa6232b, roughness: 0.93, name: 'ChairRed' }),
    chairBlack: tex.skifteboBump
      ? std({ bumpMap: tex.skifteboBump, bumpScale: 0.004, color: 0x24262a, roughness: 0.94, name: 'ChairBlack' })
      : std({ color: 0x24262a, roughness: 0.94, name: 'ChairBlack' }),
    chairGrey: tex.skifteboGrey
      ? std({ map: tex.skifteboGrey, bumpMap: tex.skifteboBump, bumpScale: 0.004, color: 0xc8ccd0, roughness: 0.94, name: 'ChairGrey' })
      : std({ color: 0x6b6f75, roughness: 0.94, name: 'ChairGrey' }),
    tanLeather: std({ color: 0xb78454, roughness: 0.65, name: 'TanLeather' }),
    shelfOak: std({ color: 0xc89a64, roughness: 0.58, name: 'StandOakShelf' }),
    deskOak: tex.cabinet
      ? std({ map: tex.cabinet, color: 0xffffff, roughness: 0.52, name: 'StandingDeskOak' })
      : std({ color: 0xd4b588, roughness: 0.52, name: 'StandingDeskOak' }),
    wardBox: std({ color: 0xd0d2d4, roughness: 0.95, name: 'StorageBoxGrey' }),
    garmentBlush: std({ color: 0xd2a89c, roughness: 0.95, name: 'GarmentBlush' }),
    garmentGrey: std({ color: 0xb2b5b8, roughness: 0.95, name: 'GarmentGrey' }),
    leatherBrown: std({ color: 0x5c3626, roughness: 0.62, name: 'LeatherBagBrown' }),
    kaiserLeather: tex.kaiserLeather
      ? std({ map: tex.kaiserLeather, bumpMap: tex.kaiserLeatherBump, bumpScale: 0.0035, color: 0xffffff, roughness: 0.48, metalness: 0.04, name: 'KaiserMaroonLeather' })
      : std({ color: 0x582029, roughness: 0.48, metalness: 0.04, name: 'KaiserMaroonLeather' }),
    kaiserLeatherDark: std({ color: 0x3f151c, roughness: 0.54, metalness: 0.04, name: 'KaiserMaroonShade' }),
    kaiserCarbon: tex.kaiserCarbon
      ? std({ map: tex.kaiserCarbon, bumpMap: tex.kaiserCarbonBump, bumpScale: 0.004, color: 0xffffff, roughness: 0.36, metalness: 0.22, name: 'KaiserCarbonBack' })
      : std({ color: 0x1b1c20, roughness: 0.36, metalness: 0.22, name: 'KaiserCarbonBack' }),
    kaiserGloss: std({ color: 0x101114, roughness: 0.16, metalness: 0.25, name: 'KaiserGlossBlack' }),
    kaiserFrontDecal: tex.kaiserFrontLogo
      ? new THREE.MeshBasicMaterial({ map: tex.kaiserFrontLogo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'KaiserFrontLogo' })
      : null,
    kaiserBackDecal: tex.kaiserBackLogo
      ? new THREE.MeshBasicMaterial({ map: tex.kaiserBackLogo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'KaiserBackLogo' })
      : null,
    tvChassis: std({ color: 0x17181c, roughness: 0.34, metalness: 0.28, name: 'TV43Chassis' }),
    tvFrameTrim: std({ color: 0x3a3e47, roughness: 0.24, metalness: 0.78, name: 'TV43MetalTrim' }),
    tvLedBlue: new THREE.MeshStandardMaterial({ color: 0x62beff, emissive: 0x3b9eff, emissiveIntensity: 2.2, roughness: 0.2, name: 'TVPowerLed' }),
    tvPs5Screen: tex.tvPs5Screen
      ? new THREE.MeshStandardMaterial({ map: tex.tvPs5Screen, emissiveMap: tex.tvPs5Screen, emissive: 0xffffff, emissiveIntensity: 0.78, color: 0xffffff, roughness: 0.08, metalness: 0.04, name: 'TVPs5Screen' })
      : new THREE.MeshStandardMaterial({ color: 0x0b2a78, emissive: 0x0a256b, emissiveIntensity: 0.5, roughness: 0.08, metalness: 0.04, name: 'TVPs5Screen' }),
    tvAppleScreen: tex.tvAppleScreen
      ? new THREE.MeshStandardMaterial({ map: tex.tvAppleScreen, emissiveMap: tex.tvAppleScreen, emissive: 0xffffff, emissiveIntensity: 0.72, color: 0xffffff, roughness: 0.08, metalness: 0.04, name: 'TVAppleScreen' })
      : new THREE.MeshStandardMaterial({ color: 0x162440, emissive: 0x122038, emissiveIntensity: 0.45, roughness: 0.08, metalness: 0.04, name: 'TVAppleScreen' }),
    ps5White: tex.ps5MicroBump
      ? std({ color: 0xf4f6f9, bumpMap: tex.ps5MicroBump, bumpScale: 0.0008, roughness: 0.34, metalness: 0.04, name: 'PS5MatteWhite' })
      : std({ color: 0xf4f6f9, roughness: 0.34, metalness: 0.04, name: 'PS5MatteWhite' }),
    ps5CoreBlack: std({ color: 0x090a0e, roughness: 0.07, metalness: 0.24, name: 'PS5GlossBlack' }),
    ps5TrimBlack: tex.ps5MicroBump
      ? std({ color: 0x181a20, bumpMap: tex.ps5MicroBump, bumpScale: 0.0012, roughness: 0.64, metalness: 0.06, name: 'PS5MatteBlack' })
      : std({ color: 0x181a20, roughness: 0.64, metalness: 0.06, name: 'PS5MatteBlack' }),
    ps5Rubber: std({ color: 0x202229, roughness: 0.86, metalness: 0.02, name: 'DualSenseRubber' }),
    ps5ButtonGlass: std({ color: 0xe6eaf2, roughness: 0.14, metalness: 0.10, name: 'DualSenseButtons' }),
    ps5LedBlue: new THREE.MeshStandardMaterial({ color: 0x8ad2ff, emissive: 0x2488ff, emissiveIntensity: 3.0, roughness: 0.15, name: 'PS5LedGlow' }),
    ps5LedWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 2.8, roughness: 0.15, name: 'PS5LedWhite' }),
    ps5BlueSpill: new THREE.MeshBasicMaterial({ color: 0x3b9eff, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, name: 'PS5BlueSpill' }),
    ps5PlateDecal: tex.ps5PlateLogo
      ? new THREE.MeshBasicMaterial({ map: tex.ps5PlateLogo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'PS5PlateLogo' })
      : null,
    dsBtnTri: tex.dsBtnTri ? std({ map: tex.dsBtnTri, color: 0xffffff, roughness: 0.16, metalness: 0.08, name: 'DSBtnTri' }) : std({ color: 0xe6eaf2, roughness: 0.16, name: 'DSBtnTri' }),
    dsBtnCir: tex.dsBtnCir ? std({ map: tex.dsBtnCir, color: 0xffffff, roughness: 0.16, metalness: 0.08, name: 'DSBtnCir' }) : std({ color: 0xe6eaf2, roughness: 0.16, name: 'DSBtnCir' }),
    dsBtnCro: tex.dsBtnCro ? std({ map: tex.dsBtnCro, color: 0xffffff, roughness: 0.16, metalness: 0.08, name: 'DSBtnCro' }) : std({ color: 0xe6eaf2, roughness: 0.16, name: 'DSBtnCro' }),
    dsBtnSqr: tex.dsBtnSqr ? std({ map: tex.dsBtnSqr, color: 0xffffff, roughness: 0.16, metalness: 0.08, name: 'DSBtnSqr' }) : std({ color: 0xe6eaf2, roughness: 0.16, name: 'DSBtnSqr' }),
    tanDeskMat: tex.tanDeskMat
      ? std({ map: tex.tanDeskMat, bumpMap: tex.tanDeskMatBump, bumpScale: 0.0022, color: 0xffffff, roughness: 0.66, metalness: 0.02, name: 'TanLeatherDeskMat' })
      : std({ color: 0xb67a44, roughness: 0.68, name: 'TanLeatherDeskMat' }),
    spaceGreyAlum: std({ color: 0x7c818a, roughness: 0.25, metalness: 0.80, name: 'SpaceGreyAluminum' }),
    silverAlum: std({ color: 0xd0d4dc, roughness: 0.22, metalness: 0.84, name: 'BrushedAluminum' }),
    armMatteBlack: std({ color: 0x1b1d22, roughness: 0.42, metalness: 0.35, name: 'MonitorArmBlack' }),
    mxGraphite: tex.ps5MicroBump
      ? std({ color: 0x202227, bumpMap: tex.ps5MicroBump, bumpScale: 0.0010, roughness: 0.72, metalness: 0.04, name: 'MXMasterGraphite' })
      : std({ color: 0x202227, roughness: 0.72, metalness: 0.04, name: 'MXMasterGraphite' }),
    mxPaddle: std({ color: 0x2c2f36, roughness: 0.48, metalness: 0.08, name: 'MXMasterPaddle' }),
    mxTitanium: std({ color: 0x565b64, roughness: 0.30, metalness: 0.62, name: 'MXMasterTitanium' }),
    mxSteel: std({ color: 0xd4d9e1, roughness: 0.16, metalness: 0.92, name: 'MXMagSpeedSteel' }),
    mxLedGreen: new THREE.MeshStandardMaterial({ color: 0xb8ff9a, emissive: 0x6dff5e, emissiveIntensity: 2.2, roughness: 0.2, name: 'MXLedGreen' }),
    mxLogiDecal: tex.mxLogiLogo
      ? new THREE.MeshBasicMaterial({ map: tex.mxLogiLogo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'MXLogiLogo' })
      : null,
    macScreenLeft: tex.macScreenLeft
      ? new THREE.MeshStandardMaterial({ map: tex.macScreenLeft, emissiveMap: tex.macScreenLeft, emissive: 0xffffff, emissiveIntensity: 0.72, color: 0xffffff, roughness: 0.07, metalness: 0.04, name: 'MacScreenLeft' })
      : new THREE.MeshStandardMaterial({ color: 0x2a4585, emissive: 0x1e3468, emissiveIntensity: 0.45, roughness: 0.08, name: 'MacScreenLeft' }),
    macScreenRight: tex.macScreenRight
      ? new THREE.MeshStandardMaterial({ map: tex.macScreenRight, emissiveMap: tex.macScreenRight, emissive: 0xffffff, emissiveIntensity: 0.72, color: 0xffffff, roughness: 0.07, metalness: 0.04, name: 'MacScreenRight' })
      : new THREE.MeshStandardMaterial({ color: 0x222c46, emissive: 0x182038, emissiveIntensity: 0.45, roughness: 0.08, name: 'MacScreenRight' }),
    macAppleDecal: tex.macAppleLogo
      ? new THREE.MeshBasicMaterial({ map: tex.macAppleLogo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'MacAppleLogo' })
      : null,
    ...decorMaterials(),
  };
}

// ----------------------------------------------------------------- helpers
function box(w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3)), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
const bit = (w, h, d, mat, x, y, z) => box(w, h, d, mat, x, y, z, false);
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Gently crowned upholstered box (soft edges + subtle seat/arm puff). */
function upholBox(w, h, d, mat, x = 0, y = 0, z = 0, crown = 0.012) {
  const geo = new THREE.BoxGeometry(Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3), 6, 3, 6);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const nx = (2 * vx) / w, ny = (2 * vy) / h, nz = (2 * vz) / d;
    const edge = Math.max(0, 1 - nx * nx) * Math.max(0, 1 - nz * nz);
    if (ny > 0) vy += crown * edge;
    // Slight soft bevel along outer corners
    const r = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
    if (r > 0.99) {
      const k = 1 - 0.015 * (nx * nx * ny * ny + nz * nz * ny * ny + nx * nx * nz * nz);
      vx *= k; vy *= k; vz *= k;
    }
    p.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Soft, plump loose back cushion (FRIHETEN pillow profile). */
function pillowCushion(w, h, d, mat, x = 0, y = 0, z = 0) {
  const geo = new THREE.BoxGeometry(Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3), 10, 8, 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const nx = (2 * vx) / w, ny = (2 * vy) / h, nz = (2 * vz) / d;
    // Plump belly in the middle, pinched seams along all 4 perimeter edges
    const pinchX = Math.cos(nx * Math.PI * 0.44);
    const pinchY = Math.cos(ny * Math.PI * 0.45);
    const fullness = 0.28 + 0.88 * Math.pow(Math.max(0, pinchX * pinchY), 0.7);
    vz *= fullness;
    // Slightly narrower and softer towards the top seam (like a filled cushion)
    if (ny > 0) vx *= 1 - 0.025 * ny * ny;
    // Gentle corner tuck
    const corner = Math.abs(nx) * Math.abs(ny);
    vy += ny * 0.008 * (1 - corner);
    p.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Frame-and-panel front (shaker style) lying in the plane z, centred at (x, y). */
function panelFront(g, mat, w, h, x, y, z, frame = 0.055) {
  g.add(box(w, h, 0.018, mat, x, y, z + 0.009));
  const f = Math.min(frame, w * 0.2, h * 0.2), zz = z + 0.018 + 0.003;
  g.add(bit(f, h, 0.006, mat, x - w / 2 + f / 2, y, zz));
  g.add(bit(f, h, 0.006, mat, x + w / 2 - f / 2, y, zz));
  g.add(bit(w - 2 * f, f, 0.006, mat, x, y + h / 2 - f / 2, zz));
  g.add(bit(w - 2 * f, f, 0.006, mat, x, y - h / 2 + f / 2, zz));
}
function knob(g, F, x, y, z) { g.add(cyl(0.011, 0.011, 0.022, F.metal, x, y, z + 0.011, 12).rotateX(Math.PI / 2)); }

// ------------------------------------------------------------------ items
function bookcaseGlass(g, F, w, d, h, o = {}, id = '') {
  const t = 0.018, split = Math.min(0.98, h * 0.48);
  g.add(box(t, h, d, F.white, -w / 2 + t / 2, h / 2, 0));
  g.add(box(t, h, d, F.white, w / 2 - t / 2, h / 2, 0));
  g.add(box(w, t, d, F.white, 0, h - t / 2, 0));
  g.add(box(w - 2 * t, 0.07, d - 0.03, F.white, 0, 0.035, -0.015));
  g.add(box(w - 2 * t, h - 0.09, 0.006, F.whiteMatt, 0, 0.07 + (h - 0.09) / 2, -d / 2 + 0.003));
  for (const y of [0.07 + t / 2, 0.52, split, split + (h - split) / 3, split + 2 * (h - split) / 3]) g.add(box(w - 2 * t, t, d - 0.03, F.white, 0, y, -0.012));
  const dw = w / 2 - 0.004, z = d / 2;
  for (const s of [-1, 1]) {
    const cx = s * w / 4;
    panelFront(g, F.white, dw, split - 0.085, cx, 0.08 + (split - 0.085) / 2, z);
    // glass door: frame + pane
    const gh = h - 0.022 - split, gy = split + 0.004 + gh / 2, st = 0.05;
    g.add(box(st, gh, 0.02, F.white, cx - dw / 2 + st / 2, gy, z + 0.01));
    g.add(box(st, gh, 0.02, F.white, cx + dw / 2 - st / 2, gy, z + 0.01));
    g.add(box(dw, 0.06, 0.02, F.white, cx, gy + gh / 2 - 0.03, z + 0.01));
    g.add(box(dw, 0.06, 0.02, F.white, cx, gy - gh / 2 + 0.03, z + 0.01));
    const pane = box(dw - 2 * st, gh - 0.12, 0.004, F.glass, cx, gy, z + 0.01, false);
    g.add(pane);
    knob(g, F, cx - s * (dw / 2 - 0.035), split + 0.07, z + 0.02);
    knob(g, F, cx - s * (dw / 2 - 0.035), split - 0.08, z + 0.018);
  }
  const B = new Batch(), rnd = rng(id);
  if (o.books) {
    // books and ornaments on the three glass-fronted shelves
    const step = (h - split) / 3, zBack = -d / 2 + 0.008;
    for (let i = 0; i < 3; i++) {
      const y0 = split + step * i + t / 2, y1 = i === 2 ? h - t : split + step * (i + 1) - t / 2;
      fillShelf(B, F, rnd, -w / 2 + t, w / 2 - t, y0, y1 - y0, zBack, d - 0.04);
    }
  }
  if (o.top === 'basket') {
    const r = Math.min(0.16, d / 2 + 0.02), bh = Math.min(0.22, 2.38 - h);
    B.add(F.rattan, xfBox(new THREE.CylinderGeometry(r, r * 0.88, bh, 28), -w / 2 + r + 0.06, h + bh / 2, 0));
    for (const yy of [0.04, 0.11, 0.18]) if (yy < bh) B.add(F.rattanDark, xfBox(new THREE.TorusGeometry(r * (1 - yy * 0.5), 0.005, 6, 28), -w / 2 + r + 0.06, h + yy, 0, Math.PI / 2));
  } else if (o.top === 'vase') {
    ornament(B, F, () => 0.02, w / 2 - 0.14, h, 0, Math.min(0.34, 2.38 - h)); // tall vase with stems
    ornament(B, F, () => 0.85, w / 2 - 0.3, h, 0.02, 0.1, 'small');
  }
  B.into(g);
}
function xfBox(geo, x, y, z, rx = 0) {
  geo.rotateX(rx);
  geo.translate(x, y, z);
  return geo.index ? geo.toNonIndexed() : geo;
}

function shoeCabinet(g, F, w, d, h, o = {}, id = '') {
  const leg = 0.1;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(box(0.035, leg, 0.035, F.white, sx * (w / 2 - 0.03), leg / 2, sz * (d / 2 - 0.03)));
  g.add(box(w, h - leg - 0.02, d - 0.02, F.white, 0, leg + (h - leg - 0.02) / 2, -0.01));
  g.add(box(w + 0.01, 0.02, d, F.white, 0, h - 0.01, 0));
  const fh = (h - leg - 0.03) / 3;
  for (let i = 0; i < 3; i++) {
    const y = leg + 0.005 + fh * i + fh / 2;
    g.add(box(w - 0.01, fh - 0.006, 0.016, F.white, 0, y, d / 2 - 0.004));
    g.add(bit(0.1, 0.012, 0.015, F.metal, 0, y + fh / 2 - 0.05, d / 2 + 0.012));
  }
  if (o.decor) { // trailing pothos and a key bowl on top
    const B = new Batch(), rnd = rng(id);
    pothos(B, F, rnd, -w / 2 + 0.12, h, -0.02, d / 2, 0.45);
    ornament(B, F, () => 0.4, w / 2 - 0.12, h, 0.0, 0.1, 'any'); // key bowl
    B.into(g, true);
  }
}

function gymBench(g, F, w, d, h, o = {}) {
  // foldable adjustable gym bench; o.open === false folds it upright at the backrest end (js/decor.js)
  gymBenchModel(g, F, w, d, h, o);
}

function coatStand(g, F, w, d, h, o = {}) {
  // black metal coat stand with a camel overcoat, a navy puffer and a denim jacket (js/decor.js)
  coatStandModel(g, F, w, d, h, o);
}

function sofaChaise(g, F, w, d, h, o = {}) {
  // IKEA FRIHETEN corner sofa-bed with storage (Skiftebo dark grey):
  //   230 x 151 x 86 cm (main depth 90 cm, seat height 44 cm, backrest & arms 66 cm,
  //   armrest width 13 cm each side -> 204 cm inner bed length, 140 cm bed width).
  const md = Math.min(o.mainDepth ?? 0.90, d);
  const cw = Math.min(o.chaiseW ?? 0.85, w * 0.55);
  const side = o.chaiseSide ?? 1;
  const mode = o.mode ?? 'sofa'; // 'sofa' | 'bed' | 'storage'

  const feet = 0.055;
  const seatH = 0.44;
  const armH = Math.min(0.66, h * 0.82);
  const armW = Math.min(0.13, w * 0.08);
  const backT = 0.12;
  const back = -d / 2;
  const seatThick = 0.135;
  const boxTop = seatH - seatThick; // ~0.305 m
  const innerW = Math.max(0.6, w - 2 * armW);
  const chaiseInW = Math.max(0.35, cw - armW);
  const mainInW = Math.max(0.4, innerW - chaiseInW);

  const mainArmX = -side * (w / 2 - armW / 2);
  const chaiseArmX = side * (w / 2 - armW / 2);
  const chaiseInX = side * (w / 2 - armW - chaiseInW / 2);
  const mainInX = -side * (w / 2 - armW - mainInW / 2);

  // Tapered black cylindrical feet at all corners
  const footPts = [
    [mainArmX, back + 0.06],
    [mainArmX, back + md - 0.06],
    [chaiseArmX, back + 0.06],
    [chaiseArmX, d / 2 - 0.06],
    [side * (w / 2 - cw + 0.07), d / 2 - 0.06],
  ];
  for (const [x, z] of footPts) g.add(cyl(0.030, 0.019, feet, F.black, x, feet / 2, z, 14));

  // Chaise side has a full-height slim armrest (66 cm tall, 151 cm deep);
  // the opposite end has a low side frame flush with the seat (44 cm tall, no raised arm).
  g.add(upholBox(armW, seatH - feet, md, F.fabric, mainArmX, feet + (seatH - feet) / 2, back + md / 2, 0.008));
  g.add(upholBox(armW, armH - feet, d, F.fabric, chaiseArmX, feet + (armH - feet) / 2, 0, 0.008));

  // Upholstered backrest (12 cm thick, 66 cm tall, spanning 204 cm between the armrests)
  g.add(upholBox(innerW, armH - feet, backT, F.fabric, 0, feet + (armH - feet) / 2, back + backT / 2, 0.006));

  // ---------------- Chaise section (under-seat storage box + hinged seat lid)
  const chaiseLen = Math.max(0.3, d - backT);
  const chaiseZMid = back + backT + chaiseLen / 2;
  const boxH = boxTop - feet;
  // Hollow storage compartment walls + white interior base (visible when storage is lifted)
  const wallT = 0.028;
  g.add(box(chaiseInW, 0.02, chaiseLen, F.whiteMatt, chaiseInX, feet + 0.01, chaiseZMid));
  g.add(box(chaiseInW, boxH, wallT, F.fabric, chaiseInX, feet + boxH / 2, d / 2 - wallT / 2));
  g.add(box(wallT, boxH, chaiseLen, F.fabric, side * (w / 2 - cw + wallT / 2), feet + boxH / 2, chaiseZMid));
  g.add(bit(chaiseInW - wallT, boxH - 0.02, 0.006, F.whiteMatt, chaiseInX, feet + 0.02 + (boxH - 0.02) / 2, d / 2 - wallT - 0.003));
  g.add(bit(0.006, boxH - 0.02, chaiseLen - wallT, F.whiteMatt, side * (w / 2 - armW - 0.004), feet + 0.02 + (boxH - 0.02) / 2, chaiseZMid));

  // Hinged chaise seat lid (lifts up in 'storage' mode)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(chaiseInX, boxTop, back + backT);
  lidGroup.rotation.x = mode === 'storage' ? -0.62 : 0;
  lidGroup.add(upholBox(chaiseInW - 0.006, seatThick, chaiseLen - 0.006, F.fabric, 0, seatThick / 2, chaiseLen / 2, 0.014));
  // Subtle underside lining when lifted
  if (mode === 'storage') {
    lidGroup.add(bit(chaiseInW - 0.06, 0.006, chaiseLen - 0.06, F.black, 0, 0.003, chaiseLen / 2));
    // Two metal lift-stay arms
    for (const sx of [-1, 1]) {
      const stay = box(0.01, 0.34, 0.014, F.metal, sx * (chaiseInW / 2 - 0.04), -0.1, 0.45);
      stay.rotation.x = 0.38;
      lidGroup.add(stay);
    }
  }
  g.add(lidGroup);

  // ---------------- Main section (fixed seat + pull-out sofa-bed trundle)
  const mainSeatD = Math.max(0.3, md - backT);
  const mainZMid = back + backT + mainSeatD / 2;
  // Main seat cushion deck (top at 44 cm)
  g.add(upholBox(mainInW - 0.006, seatThick, mainSeatD - 0.006, F.fabric, mainInX, boxTop + seatThick / 2, mainZMid, 0.014));
  // Subtle recessed dark strip under the main seat front (signature FRIHETEN detail)
  g.add(bit(mainInW - 0.01, 0.026, 0.04, F.black, mainInX, boxTop - 0.01, back + md - 0.03));

  // Pull-out trundle drawer & fold-up bed section
  const extDepth = Math.max(0.35, d - md); // ~61 cm extension to make 140 cm wide bed
  const trundle = new THREE.Group();
  trundle.position.set(mainInX, 0, mode === 'bed' ? extDepth : 0);
  g.add(trundle);

  const trunH = boxTop - feet - 0.018;
  const trunFrontZ = back + md - 0.024;
  // Trundle front panel + side/base frame
  trundle.add(upholBox(mainInW - 0.012, trunH, 0.045, F.fabricDark, 0, feet + trunH / 2, trunFrontZ - 0.022, 0.004));
  trundle.add(box(mainInW - 0.03, trunH - 0.02, extDepth - 0.04, F.fabricDark, 0, feet + (trunH - 0.02) / 2, trunFrontZ - extDepth / 2));
  // Two iconic black fabric pull loops tucked into the top shadow gap of the trundle
  for (const fx of [-0.26, 0.26]) {
    trundle.add(bit(0.036, 0.014, 0.028, F.black, fx * mainInW, feet + trunH - 0.002, trunFrontZ + 0.008));
  }
  // Tiny caster wheels peeking under the trundle drawer
  for (const fx of [-0.42, 0.42]) {
    const wx = fx * mainInW;
    trundle.add(cyl(0.016, 0.016, 0.014, F.black, wx, 0.018, trunFrontZ - 0.03, 12).rotateZ(Math.PI / 2));
    trundle.add(bit(0.018, 0.025, 0.022, F.metal, wx, 0.034, trunFrontZ - 0.03));
  }
  // When pulled out into 'bed' mode, the pop-up sleeping cushion rises flush to 44 cm!
  if (mode === 'bed') {
    trundle.add(upholBox(mainInW - 0.01, seatThick, extDepth - 0.008, F.fabric, 0, boxTop + seatThick / 2, back + md - extDepth / 2, 0.012));
  }

  // ---------------- Three plush loose back cushions (Skiftebo dark grey)
  if (mode !== 'bed') {
    const cwid = innerW / 3 - 0.012;
    const ch = Math.max(0.28, h - seatH - 0.015); // reaches exact 86 cm overall height
    const cdep = 0.19;
    for (let i = 0; i < 3; i++) {
      const cx = -innerW / 2 + innerW / 6 + i * (innerW / 3);
      const c = pillowCushion(cwid, ch, cdep, F.fabric, cx, seatH - 0.015 + ch / 2, back + backT + cdep * 0.56);
      c.rotation.x = -0.19;
      g.add(c);
    }
  }
}

function rugStripe(g, F, w, d) {
  g.add(box(w, 0.006, d, F.rugStripe, 0, 0.003, 0, false));
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) g.add(bit(0.04, 0.003, 0.004, F.tassel, s * (w / 2 + 0.02), 0.002, -d / 2 + 0.04 + (i * (d - 0.08)) / 9));
}

function rugRound(g, F, w, d) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.008, 72), [F.rugEdge, F.rugRound, F.rugEdge]);
  m.scale.z = d / w;
  m.position.y = 0.004;
  m.receiveShadow = true;
  g.add(m);
}

function rugShaggy(g, F, w, d, h) {
  // Homaxy fluffy dark grey shaggy pile rug (120 x 160 cm, ~3 cm plush pile):
  // Softly beveled & subtly ruffled top pile surface over a slim anti-slip backing.
  const pileH = Math.max(0.022, Math.min(0.045, h || 0.03));
  const backH = 0.004;
  // Thin dark anti-slip backing underneath
  g.add(box(w - 0.02, backH, d - 0.02, F.rugShaggyBack, 0, backH / 2, 0, false));
  // Subdivided plush pile mesh with soft rolled edges and organic shaggy tuft relief
  const segX = 36, segZ = 28;
  const geo = new THREE.BoxGeometry(w, pileH, d, segX, 2, segZ);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = (2 * x) / w, nz = (2 * z) / d;
    const edgeX = Math.max(0, 1 - Math.pow(Math.abs(nx), 10));
    const edgeZ = Math.max(0, 1 - Math.pow(Math.abs(nz), 10));
    const edge = edgeX * edgeZ;
    if (y > 0) {
      // Soft pillowed outer border + subtle organic shaggy pile waves
      const wave =
        Math.sin(x * 19 + z * 11) * 0.0028 +
        Math.cos(x * 31 - z * 27) * 0.0018 +
        Math.sin(x * 7 - z * 9) * 0.0022;
      y = -pileH / 2 + pileH * (0.35 + 0.65 * edge) + wave * edge;
    }
    // Slight organic fluffy overhang along outer perimeter
    if (Math.abs(nx) > 0.98 || Math.abs(nz) > 0.98) {
      const ruff = Math.sin(x * 37 + z * 41) * 0.005;
      x += Math.sign(nx) * ruff * (Math.abs(nx) > 0.98 ? 1 : 0);
      z += Math.sign(nz) * ruff * (Math.abs(nz) > 0.98 ? 1 : 0);
    }
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, F.rugShaggy);
  m.position.y = backH + pileH / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
}

function table(g, F, w, d, h, x, z, woodShelf) {
  const b = 0.022;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(box(b, h, b, F.white, x + sx * (w / 2 - b / 2), h / 2, z + sz * (d / 2 - b / 2)));
  for (const y of [h - b / 2, 0.06]) {
    g.add(box(w, b, b, F.white, x, y, z - d / 2 + b / 2));
    g.add(box(w, b, b, F.white, x, y, z + d / 2 - b / 2));
    g.add(box(b, b, d, F.white, x - w / 2 + b / 2, y, z));
    g.add(box(b, b, d, F.white, x + w / 2 - b / 2, y, z));
  }
  g.add(box(w - 2 * b, 0.006, d - 2 * b, F.glass, x, h - 0.004, z, false));
  g.add(box(w - 2 * b, 0.012, d - 2 * b, woodShelf ? F.wood : F.glass, x, 0.07, z, woodShelf));
}
function nestTables(g, F, w, d, h, o = {}) {
  const bw = Math.min(0.9, w * 0.82), sw = bw * 0.78;
  table(g, F, bw, d, h, -w / 2 + bw / 2, 0, true);
  table(g, F, sw, d * 0.88, h * 0.9, w / 2 - sw / 2, 0, false);
  if (o.decor) { // tray with a decorative bowl and a small vase; books on the lower shelf
    const B = new Batch(), cx = -w / 2 + bw / 2;
    g.add(box(0.34, 0.015, 0.2, F.wood, cx - 0.12, h + 0.0075, 0, false));
    ornament(B, F, () => 0.85, cx - 0.2, h + 0.015, 0, 0.12, 'small');
    ornament(B, F, () => 0.02, cx - 0.05, h + 0.015, 0, 0.25);
    B.into(g, true);
    g.add(box(0.3, 0.035, 0.22, F.books[0], cx + 0.15, 0.076 + 0.0175, 0, false));
    g.add(box(0.27, 0.03, 0.2, F.books[3], cx + 0.15, 0.076 + 0.05, 0.01, false));
  }
}

function tvBench(g, F, w, d, h, o = {}, id = '') {
  const t = 0.018, plinth = 0.05;
  g.add(box(w - 0.02, plinth, d - 0.04, F.white, 0, plinth / 2, -0.02));
  g.add(box(w, t, d, F.white, 0, h - t / 2, 0));
  g.add(box(w, t, d - 0.01, F.white, 0, plinth + t / 2, -0.005));
  g.add(box(w - 2 * t, h - plinth - 2 * t, 0.006, F.whiteMatt, 0, plinth + t + (h - plinth - 2 * t) / 2, -d / 2 + 0.003));
  const sec = w / 3, ih = h - plinth - 2 * t;
  for (const x of [-w / 2 + t / 2, -w / 2 + sec, w / 2 - sec, w / 2 - t / 2]) g.add(box(t, ih, d, F.white, x, plinth + t + ih / 2, 0));
  g.add(box(sec - t, t, d - 0.03, F.white, 0, plinth + t + ih / 2, -0.01)); // shelf in the open middle
  for (const s of [-1, 1]) {
    const cx = s * (w / 2 - sec / 2);
    g.add(box(sec - 0.006, ih + 2 * t - 0.006, 0.018, F.white, cx, plinth + (ih + 2 * t) / 2, d / 2 + 0.009));
    g.add(bit(0.012, 0.1, 0.015, F.metal, cx - s * (sec / 2 - 0.05), plinth + (ih + 2 * t) / 2, d / 2 + 0.025));
  }
  const top = new THREE.Group();
  top.position.y = h;
  g.add(top);
  const B = new Batch(), rnd = rng(id);
  if (o.tv) tv(B, F, o.tv, 0, -d / 2 + 0.16);
  if (o.decor) {
    const ends = (w - (o.tv ? o.tv * 0.0254 * 0.8716 + 0.02 : 0)) / 2;
    if (ends > 0.12) {
      ornament(B, F, () => 0.15, -w / 2 + ends / 2, 0, 0.02, 0.3);  // small potted plant
      ornament(B, F, () => 0.05, w / 2 - ends / 2, 0, 0.02, 0.3);   // vase
    }
    // a couple of books under the open shelf
    let yy = plinth + t - h;
    for (let i = 0; i < 3; i++) { const th = 0.03 + rnd() * 0.015; g.add(box(0.24 - i * 0.02, th, 0.17, F.books[(i * 5 + 2) % F.books.length], 0, h + yy + th / 2, -0.02, false)); yy += th; }
  }
  B.into(top, true);
}

function fridge(g, F, w, d, h) {
  const door = 0.05, freezer = Math.min(0.66, h * 0.36);
  g.add(box(w, h - 0.01, d - door, F.graphite, 0, (h - 0.01) / 2, -door / 2));
  g.add(box(w - 0.004, freezer - 0.01, door, F.graphite, 0, 0.01 + (freezer - 0.01) / 2, d / 2 - door / 2));
  g.add(box(w - 0.004, h - freezer - 0.02, door, F.graphite, 0, freezer + 0.005 + (h - freezer - 0.02) / 2, d / 2 - door / 2));
  g.add(bit(w - 0.004, 0.008, door * 0.6, F.graphiteDark, 0, freezer, d / 2 - door / 2));
  g.add(bit(0.018, 0.35, 0.02, F.graphiteDark, w / 2 - 0.04, freezer + 0.25, d / 2 + 0.006));
  g.add(bit(0.018, 0.3, 0.02, F.graphiteDark, w / 2 - 0.04, freezer - 0.2, d / 2 + 0.006));
}

function nightstand(g, F, w, d, h, o = {}, id = '') {
  const leg = 0.038;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(box(leg, h - 0.02, leg, F.white, sx * (w / 2 - leg / 2 - 0.01), (h - 0.02) / 2, sz * (d / 2 - leg / 2 - 0.01)));
  g.add(box(w, 0.022, d, F.white, 0, h - 0.011, 0));
  g.add(box(w - 0.04, 0.16, d - 0.04, F.white, 0, h - 0.11, 0));
  g.add(box(w - 0.07, 0.13, 0.016, F.white, 0, h - 0.11, d / 2 - 0.012));
  knob(g, F, 0, h - 0.11, d / 2 - 0.004);
  g.add(box(w - 0.04, 0.018, d - 0.04, F.white, 0, 0.16, 0));
  if (o.decor || o.lamp) {
    const B = new Batch();
    if (o.lamp) tableLamp(B, F, -w * 0.12, h, -0.03);
    if (o.decor) ornament(B, F, () => 0.85, o.lamp ? w * 0.28 : 0, h, 0.02, 0.1, 'small'); // decorative bowl
    B.into(g, true);
    if (o.decor) g.add(box(0.2, 0.03, 0.15, F.books[3], 0, 0.169 + 0.015, 0, false));
  }
}

function ottomanBed(g, F, w, d, h, o = {}) {
  // Exact spec dimensions (default 166 x 209 x 100 cm):
  //   headboard 100 cm, footboard/rails 38 cm, inside storage 151 x 201 x 27 cm,
  //   mattress 150 x 200 cm, lifted open height ~155 cm.
  const fh = Math.min(0.38, h * 0.55);
  const hbT = 0.05;
  const fbT = 0.03;
  const sideT = Math.max(0.035, Math.min(0.075, (w - 1.51) / 2)); // 7.5 cm rail+lip at 166 cm width -> 151 cm clear inside
  const outerRailT = Math.min(0.045, sideT);
  const inW = Math.max(0.4, w - 2 * sideT);
  const inD = Math.max(0.6, d - hbT - fbT); // 201 cm at 209 cm length
  const floorH = 0.02;
  const cavityTop = Math.min(fh - 0.06, floorH + 0.27); // 27 cm inside height
  const zHead = -d / 2;
  const zFoot = d / 2;
  const zMid = (zHead + hbT + zFoot - fbT) / 2;

  // Headboard (full height 100 cm) and footboard (38 cm) — sleek black finish
  g.add(box(w, h, hbT, F.bedBlack, 0, h / 2, zHead + hbT / 2));
  g.add(box(w, fh, fbT, F.bedBlack, 0, fh / 2, zFoot - fbT / 2));
  // Left & right side rails (38 cm tall) + inner support ledge
  for (const s of [-1, 1]) {
    g.add(box(outerRailT, fh, inD, F.bedBlack, s * (w / 2 - outerRailT / 2), fh / 2, zMid));
    if (sideT > outerRailT + 0.004) {
      const lipW = sideT - outerRailT;
      g.add(box(lipW, 0.03, inD, F.graphiteDark, s * (w / 2 - outerRailT - lipW / 2), cavityTop - 0.015, zMid));
    }
    // Metal corner brackets inside storage box
    g.add(bit(0.03, 0.08, 0.03, F.graphiteDark, s * (inW / 2 - 0.015), floorH + 0.04, zHead + hbT + 0.015));
    g.add(bit(0.03, 0.08, 0.03, F.graphiteDark, s * (inW / 2 - 0.015), floorH + 0.04, zFoot - fbT - 0.015));
  }
  // Hollow storage floor panel (inside cavity: 151 x 201 x 27 cm)
  g.add(box(w - 2 * outerRailT, floorH, inD, F.bedInside, 0, floorH / 2, zMid));
  // Subtle inner walls lining the storage cavity
  g.add(bit(w - 2 * outerRailT, fh - floorH - 0.01, 0.006, F.bedInside, 0, floorH + (fh - floorH - 0.01) / 2, zHead + hbT + 0.003));
  g.add(bit(w - 2 * outerRailT, fh - floorH - 0.01, 0.006, F.bedInside, 0, floorH + (fh - floorH - 0.01) / 2, zFoot - fbT - 0.003));

  // Lifting slatted frame + mattress + bedding, hinged near headboard
  const hingeZ = zHead + hbT + 0.02;
  const hingeY = cavityTop + 0.025;
  const liftAngle = o.open ? -0.53 : 0; // lifts foot end to ~155 cm height (with mattress)

  const frameLen = Math.max(0.5, inD - 0.03);
  const frameW = Math.max(0.4, inW + 0.01);
  const lift = new THREE.Group();
  lift.name = 'OttomanLiftFrame';
  lift.position.set(0, hingeY, hingeZ);
  lift.rotation.x = liftAngle;
  g.add(lift);

  // Metal slatted frame (steel perimeter + center spine + curved birch slats)
  const railH = 0.035, railT = 0.03;
  const fzMid = frameLen / 2;
  lift.add(box(railT, railH, frameLen, F.graphiteDark, -frameW / 2 + railT / 2, railH / 2, fzMid));
  lift.add(box(railT, railH, frameLen, F.graphiteDark, frameW / 2 - railT / 2, railH / 2, fzMid));
  lift.add(box(frameW, railH, railT, F.graphiteDark, 0, railH / 2, railT / 2));
  lift.add(box(frameW, railH, railT, F.graphiteDark, 0, railH / 2, frameLen - railT / 2));
  lift.add(box(0.035, railH, frameLen - 2 * railT, F.graphiteDark, 0, railH / 2, fzMid));
  // Curved wooden slats (2 columns x 16 slats)
  const nSlats = 16;
  const slatW = (frameW - 2 * railT - 0.045) / 2;
  for (let i = 0; i < nSlats; i++) {
    const sz = 0.08 + (i * (frameLen - 0.16)) / (nSlats - 1);
    lift.add(bit(slatW, 0.012, 0.055, F.birch, -(slatW / 2 + 0.02), railH - 0.008, sz));
    lift.add(bit(slatW, 0.012, 0.055, F.birch, slatW / 2 + 0.02, railH - 0.008, sz));
  }
  // Mattress retainer bar at headboard end + fabric lift strap at foot end
  lift.add(bit(frameW * 0.42, 0.09, 0.012, F.graphiteDark, 0, railH + 0.045, 0.02));
  lift.add(bit(0.04, 0.008, 0.07, F.fabricDark, 0, railH + 0.004, frameLen - 0.01));

  // Mattress (150 x 200 cm, 21 cm thick)
  const matW = Math.min(frameW - 0.01, Math.max(0.4, w - 0.16));
  const matL = Math.min(inD - 0.01, Math.max(0.5, d - 0.09));
  const matH = 0.21;
  const matY = railH + matH / 2;
  const matZ = matL / 2;
  lift.add(box(matW, matH, matL, F.mattress, 0, matY, matZ));

  // Neatly dressed bedding: duvet + folded foot throw + two pillows
  const duvL = matL * 0.72;
  const duvH = 0.045;
  const duvZ = matL - duvL / 2;
  lift.add(box(matW + 0.04, duvH, duvL, F.duvet, 0, railH + matH + duvH / 2 - 0.005, duvZ));
  for (const s of [-1, 1]) {
    lift.add(bit(0.025, matH * 0.72, duvL - 0.01, F.duvet, s * (matW / 2 + 0.015), railH + matH * 0.64, duvZ));
  }
  lift.add(bit(matW + 0.04, matH * 0.65, 0.02, F.duvet, 0, railH + matH * 0.67, matL + 0.004));
  // Folded throw across the foot of the bed
  const thrL = matL * 0.22;
  const thrZ = matL - thrL / 2 - 0.06;
  lift.add(box(matW + 0.055, 0.025, thrL, F.bedThrow, 0, railH + matH + duvH + 0.004, thrZ));
  for (const s of [-1, 1]) {
    lift.add(bit(0.018, matH * 0.78, thrL, F.bedThrow, s * (matW / 2 + 0.022), railH + matH * 0.62, thrZ));
  }
  // Two pillows at the headboard end
  const pilW = Math.min(0.68, matW * 0.43);
  for (const s of [-1, 1]) {
    const p = box(pilW, 0.14, 0.42, F.pillow, s * (matW * 0.24), railH + matH + 0.085, 0.24);
    p.rotation.x = 0.2;
    lift.add(p);
  }

  // Hydraulic gas-lift hinges & struts connecting inner rails to the lift frame
  const liftOffZ = 0.68; // attachment distance along the lift frame from hinge
  const baseZ = hingeZ + 0.42;
  const baseY = floorH + 0.11;
  const topZ = hingeZ + Math.cos(-liftAngle) * liftOffZ;
  const topY = hingeY + Math.sin(-liftAngle) * liftOffZ;
  const strutLen = Math.hypot(topZ - baseZ, topY - baseY);
  const strutPitch = Math.atan2(topZ - baseZ, topY - baseY);
  for (const s of [-1, 1]) {
    const sx = s * (w / 2 - outerRailT - 0.025);
    // Side mounting plate on inner rail
    g.add(bit(0.014, 0.08, 0.48, F.graphiteDark, sx, baseY + 0.02, hingeZ + 0.28));
    // Hydraulic cylinder + chrome piston rod
    const strut = new THREE.Group();
    strut.position.set(sx, (baseY + topY) / 2, (baseZ + topZ) / 2);
    strut.rotation.x = strutPitch;
    strut.add(cyl(0.012, 0.012, strutLen * 0.56, F.black, 0, -strutLen * 0.22, 0, 10));
    strut.add(cyl(0.006, 0.006, strutLen * 0.52, F.metal, 0, strutLen * 0.24, 0, 10));
    g.add(strut);
  }
}

function wardrobeRadmanso(g, F, w, d, h) {
  // IKEA RÅDMANSÖ wardrobe, brown walnut effect:
  //   118 x 64 x 190 cm, 13 cm black metal legs (95 cm span) with brass foot tips,
  //   two 56 cm bays: left flush walnut door with small brass knob; right top has
  //   two 43 cm open shelves with deep blue-grey back panel, right bottom has 4
  //   handleless drawers with recessed horizontal finger-pull grooves.
  const legH = Math.min(0.13, h * 0.15);
  const bodyH = Math.max(0.4, h - legH);
  const t = 0.02;
  const zFront = d / 2;
  const zBack = -d / 2;

  // Black metal underframe + 4 slim round legs with tiny brass foot caps
  const legSpanX = Math.max(0.2, w - 0.23); // 95 cm on 118 cm width
  const legSpanZ = Math.max(0.2, d - 0.15);
  const railH = 0.024, railT = 0.02;
  const capH = 0.012;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = sx * legSpanX / 2, lz = sz * legSpanZ / 2;
      g.add(cyl(0.011, 0.011, legH - capH, F.black, lx, capH + (legH - capH) / 2, lz, 12));
      g.add(cyl(0.0115, 0.0115, capH, F.brass, lx, capH / 2, lz, 12));
    }
    g.add(box(railT, railH, legSpanZ, F.black, sx * legSpanX / 2, legH - railH / 2, 0));
  }
  for (const sz of [-1, 1]) {
    g.add(box(legSpanX + 0.04, railH, railT, F.black, 0, legH - railH / 2, sz * legSpanZ / 2));
  }

  // Outer brown walnut carcass + central divider (two equal 56 cm internal bays)
  const bayW = (w - 3 * t) / 2;
  const leftX = -w / 2 + t + bayW / 2;
  const rightX = w / 2 - t - bayW / 2;
  const bodyMidY = legH + bodyH / 2;
  g.add(box(t, bodyH, d, F.walnut, -w / 2 + t / 2, bodyMidY, 0));
  g.add(box(t, bodyH, d, F.walnut, w / 2 - t / 2, bodyMidY, 0));
  g.add(box(w - 2 * t, t, d, F.walnut, 0, h - t / 2, 0));
  g.add(box(w - 2 * t, t, d, F.walnut, 0, legH + t / 2, 0));
  g.add(box(t, bodyH - 2 * t, d - 0.01, F.walnut, 0, bodyMidY, -0.005));

  // Back panels: walnut behind left bay & drawers; signature deep blue-grey behind open shelves
  const innerH = bodyH - 2 * t;
  const drawersH = Math.min(innerH * 0.50, 0.86);
  const openH = Math.max(0.2, innerH - drawersH);
  const openY0 = legH + t + drawersH;
  g.add(box(bayW, innerH, 0.01, F.walnutDark, leftX, bodyMidY, zBack + 0.006));
  g.add(box(bayW, drawersH, 0.01, F.walnutDark, rightX, legH + t + drawersH / 2, zBack + 0.006));
  g.add(box(bayW, openH, 0.01, F.radmansoBlue, rightX, openY0 + openH / 2, zBack + 0.012));

  // Left bay: flush full-height walnut door + tiny round brass knob
  const doorH = innerH - 0.004;
  const doorW = bayW - 0.004;
  g.add(box(doorW, doorH, 0.018, F.walnut, leftX, bodyMidY, zFront - 0.012));
  g.add(cyl(0.009, 0.009, 0.016, F.brass, leftX + doorW / 2 - 0.045, legH + bodyH * 0.49, zFront + 0.004, 14).rotateX(Math.PI / 2));

  // Right bay top: two equal 43 cm open walnut shelves
  g.add(box(bayW, t, d - 0.025, F.walnut, rightX, openY0 + t / 2, 0.002));
  g.add(box(bayW, t, d - 0.03, F.walnut, rightX, openY0 + openH / 2, 0));

  // Right bay bottom: 4 handleless walnut drawers with recessed dark finger-pull grooves
  const nDrawers = 4;
  const slotH = (drawersH - 0.004) / nDrawers;
  const grooveH = 0.022;
  for (let i = 0; i < nDrawers; i++) {
    const y0 = legH + t + 0.002 + i * slotH;
    const faceH = slotH - grooveH;
    // Recessed dark finger-pull channel at top of each drawer
    g.add(bit(bayW - 0.008, grooveH, 0.024, F.walnutDark, rightX, y0 + faceH + grooveH / 2, zFront - 0.026));
    // Flush walnut drawer front
    g.add(box(bayW - 0.004, faceH - 0.002, 0.018, F.walnut, rightX, y0 + faceH / 2, zFront - 0.012));
  }
}

function storklintaChest(g, F, w, d, h, o = {}) {
  // IKEA STORKLINTA chest of 2 drawers, dark brown oak effect:
  //   40 x 50 x 53 cm, low feet + bottom plinth, overhanging flush top,
  //   2 handleless drawers with integrated recessed top finger-pull channels.
  const footH = 0.012;
  const plinthH = 0.042;
  const topT = 0.02;
  const sideT = 0.018;
  const zFront = d / 2;

  // Low dark corner feet
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.add(bit(0.036, footH, 0.036, F.black, sx * (w / 2 - 0.035), footH / 2, sz * (d / 2 - 0.035)));
  }
  // Carcass body (sides, back, bottom plinth, flush top cap)
  const bodyY0 = footH;
  const bodyH = h - footH - topT;
  g.add(box(w, topT, d, F.darkOak, 0, h - topT / 2, 0));
  g.add(box(sideT, bodyH, d - 0.008, F.darkOak, -w / 2 + sideT / 2, bodyY0 + bodyH / 2, -0.004));
  g.add(box(sideT, bodyH, d - 0.008, F.darkOak, w / 2 - sideT / 2, bodyY0 + bodyH / 2, -0.004));
  g.add(box(w - 2 * sideT, bodyH, d - 0.035, F.darkOakShadow, 0, bodyY0 + bodyH / 2, -0.015));
  g.add(box(w - 0.006, plinthH, 0.02, F.darkOak, 0, bodyY0 + plinthH / 2, zFront - 0.012));

  // Two handleless drawers with recessed dark top finger-pull channels
  const drawAreaY0 = bodyY0 + plinthH + 0.006;
  const drawAreaH = h - topT - drawAreaY0;
  const slotH = drawAreaH / 2;
  const grooveH = 0.022;
  for (let i = 0; i < 2; i++) {
    const y0 = drawAreaY0 + i * slotH;
    const faceH = slotH - grooveH;
    g.add(bit(w - 0.012, grooveH, 0.024, F.darkOakShadow, 0, y0 + faceH + grooveH / 2, zFront - 0.022));
    g.add(box(w - 0.006, faceH - 0.002, 0.018, F.darkOak, 0, y0 + faceH / 2, zFront - 0.01));
  }
  if (o.lamp) {
    const B = new Batch();
    tableLamp(B, F, 0, h, -0.03);
    B.into(g, true);
  }
}

function barlastLamp(g, F, w, d, h) {
  // IKEA BARLAST floor lamp, black/white:
  //   150 cm tall, 34 cm flat black X-cross steel base, slender black pole,
  //   cord + inline switch along the stem, 30 cm matte white tapered shade.
  const baseSpan = Math.min(w, d);
  const baseT = 0.006;
  const baseW = 0.036;
  // Crossed flat black steel X-base
  g.add(box(baseSpan, baseT, baseW, F.black, 0, baseT / 2, 0));
  g.add(box(baseW, baseT, baseSpan, F.black, 0, baseT / 2, 0));

  // Slender black vertical steel stem
  const shadeH = Math.min(0.26, h * 0.22);
  const shadeBotY = h - shadeH;
  const stemH = shadeBotY + 0.08;
  g.add(cyl(0.0085, 0.0085, stemH, F.black, 0, baseT + stemH / 2, 0, 14));

  // Thin black cord along the stem + inline rocker switch
  g.add(cyl(0.003, 0.003, shadeBotY, F.black, 0.013, baseT + shadeBotY / 2, 0, 8));
  g.add(bit(0.018, 0.055, 0.014, F.black, 0.014, h * 0.56, 0)); // inline switch
  g.add(bit(0.024, 0.008, 0.016, F.black, 0.006, h * 0.74, 0)); // cord clip

  // Tapered matte white polypropylene shade (30 cm bottom, 25 cm top, 26 cm tall)
  const rBot = Math.min(0.15, baseSpan * 0.46);
  const rTop = rBot * 0.84;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, shadeH, 32, 1, true), F.barlastShade);
  shade.position.y = shadeBotY + shadeH / 2;
  shade.castShadow = true;
  shade.receiveShadow = true;
  g.add(shade);
  // Subtle black rivet dots near bottom edge of the white shade (signature BARLAST detail)
  for (const a of [0.4, Math.PI + 0.4]) {
    g.add(bit(0.005, 0.005, 0.005, F.black, Math.cos(a) * rBot, shadeBotY + 0.02, Math.sin(a) * rBot));
  }
  const glow = new THREE.Object3D();
  glow.position.set(0, shadeBotY + shadeH * 0.45, 0);
  glow.userData.glow = { power: 0.9, color: 0xffc07a, range: 3.4 };
  g.add(glow);
  // Warm LED bulb inside the shade
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), F.lampBulb);
  bulb.position.y = shadeBotY + 0.11;
  g.add(bulb);
}

function chestFiveDrawer(g, F, w, d, h) {
  // 5-drawer dark espresso chest (80 x 39 x 98 cm):
  //   dark espresso/black-brown wood grain, flush top & sides, subtle bottom plinth,
  //   5 equal full-width drawers with fine reveal seams and centered brushed-silver
  //   rectangular block handles; clean top with no items.
  const t = 0.018;
  const plinthH = 0.035;
  const zFront = d / 2;

  // Carcass: side panels, top cap, inner dark backing behind drawer seams, bottom plinth
  g.add(box(w, t, d, F.espresso, 0, h - t / 2, 0));
  g.add(box(t, h - t, d - 0.016, F.espresso, -w / 2 + t / 2, (h - t) / 2, -0.008));
  g.add(box(t, h - t, d - 0.016, F.espresso, w / 2 - t / 2, (h - t) / 2, -0.008));
  g.add(box(w - 2 * t, h - t, d - 0.032, F.espressoShadow, 0, (h - t) / 2, -0.016));
  g.add(box(w - 0.004, plinthH, 0.018, F.espresso, 0, plinthH / 2, zFront - 0.018));

  // 5 equal full-width espresso drawer fronts with centered rectangular silver handles
  const n = 5;
  const areaY0 = plinthH + 0.004;
  const areaH = h - t - 0.004 - areaY0;
  const slotH = areaH / n;
  const faceW = w - 0.004;
  const handleW = Math.min(0.095, w * 0.14);
  for (let i = 0; i < n; i++) {
    const cy = areaY0 + (i + 0.5) * slotH;
    g.add(box(faceW, slotH - 0.004, 0.018, F.espresso, 0, cy, zFront - 0.009));
    // Centered rectangular brushed-silver bar handle (matching photos)
    g.add(bit(handleW, 0.018, 0.022, F.metal, 0, cy + slotH * 0.06, zFront + 0.011));
  }
}

function mickeDeskTall(g, F, w, d, h) {
  // IKEA MICKE desk with high add-on unit (white, matching reference photo):
  //   105 x 50 x 140 cm (desk surface 75 cm; hutch side bookends to 140 cm, top shelf ~128 cm).
  //   Left: thick-framed drawer + open slot + tall cupboard door;
  //   Right: wide under-desk drawer, knee-hole, cheek panel + white tubular U-leg;
  //   Upper hutch: left vertical shelf column (2 adjustable shelves), right pale-mint
  //   magnetic whiteboard panel, full-width open top shelf framed by raised side walls.
  const deskH = Math.min(0.75, h * 0.65);
  const topT = 0.036;
  const sideT = 0.034; // signature chunky MICKE outer side panels
  const cabW = Math.min(0.35, w * 0.34);
  const legT = 0.028;
  const zBack = -d / 2;
  const zFront = d / 2;

  // Desktop (75 cm height) + centered-right round grey cable grommet over knee-hole
  g.add(box(w, topT, d, F.white, 0, deskH - topT / 2, 0));
  g.add(cyl(0.032, 0.032, 0.004, F.metal, 0.11, deskH + 0.001, zBack + 0.18, 20));

  // ---------------- Left storage pedestal (thick outer cheeks + top drawer + slot + cupboard door)
  const cabH = deskH - topT;
  const pedX0 = -w / 2;
  const pedX1 = pedX0 + cabW;
  const pedInW = cabW - 2 * sideT;
  const pedCX = (pedX0 + pedX1) / 2;
  // Left outer side, inner divider side, bottom panel, back panel
  g.add(box(sideT, cabH, d, F.white, pedX0 + sideT / 2, cabH / 2, 0));
  g.add(box(sideT, cabH, d, F.white, pedX1 - sideT / 2, cabH / 2, 0));
  g.add(box(pedInW, 0.026, d - 0.01, F.white, pedCX, 0.013, -0.005));
  g.add(box(pedInW, cabH - 0.026, 0.014, F.whiteMatt, pedCX, 0.026 + (cabH - 0.026) / 2, zBack + 0.007));
  // Recessed interior shadow cavity behind the open finger-pull slot
  g.add(box(pedInW - 0.004, 0.12, d - 0.05, F.whiteMatt, pedCX, cabH - 0.14, -0.02));
  // Top shallow drawer front + open ~3.5 cm horizontal slot + tall inset cupboard door
  const topDrH = 0.105;
  const slotGap = 0.036;
  const doorH = cabH - 0.026 - topDrH - slotGap - 0.01;
  g.add(box(pedInW - 0.006, topDrH, 0.018, F.white, pedCX, cabH - 0.004 - topDrH / 2, zFront - 0.012));
  g.add(box(pedInW - 0.006, doorH, 0.018, F.white, pedCX, 0.030 + doorH / 2, zFront - 0.012));

  // ---------------- Right knee-hole: wide under-desk drawer + cheek panel + tubular U-leg
  const kneeX0 = pedX1;
  const kneeX1 = w / 2 - sideT;
  const kneeW = Math.max(0.3, kneeX1 - kneeX0);
  const kneeCX = (kneeX0 + kneeX1) / 2;
  const kneeDrH = 0.105;
  // Wide under-desk drawer
  g.add(box(kneeW - 0.008, kneeDrH, d - 0.04, F.white, kneeCX, cabH - 0.004 - kneeDrH / 2, -0.015));
  g.add(box(kneeW - 0.008, kneeDrH, 0.018, F.white, kneeCX, cabH - 0.004 - kneeDrH / 2, zFront - 0.012));
  // Back cable tray panel behind knee-hole
  g.add(box(kneeW, 0.15, 0.018, F.white, kneeCX, cabH - 0.10, zBack + 0.02));
  // Right upper solid cheek apron extending down ~19 cm, then white steel U-leg to floor
  const cheekH = 0.19;
  const rightX = w / 2 - sideT / 2;
  g.add(box(sideT, cheekH, d, F.white, rightX, cabH - cheekH / 2, 0));
  const uLegH = cabH - cheekH;
  const uLegX = w / 2 - legT / 2 - 0.003;
  g.add(box(legT, uLegH, legT, F.white, uLegX, uLegH / 2, zBack + legT / 2 + 0.006));
  g.add(box(legT, uLegH, legT, F.white, uLegX, uLegH / 2, zFront - legT / 2 - 0.006));
  g.add(box(legT, legT * 0.75, d - 0.012, F.white, uLegX, legT * 0.375, 0));

  // ---------------- High add-on hutch (75 cm to 140 cm, ~17 cm deep at back of desk)
  const hutchH = h - deskH;
  if (hutchH > 0.15) {
    const hd = Math.min(0.17, d * 0.36);
    const hz = zBack + hd / 2;
    const bookendH = Math.min(0.115, hutchH * 0.19); // side walls rise ~11.5 cm above top shelf
    const topShelfY = h - bookendH;
    const topShelfT = 0.026;
    const colH = topShelfY - deskH - topShelfT / 2;

    // Left & right full-height side walls (rising to 140 cm as open-top bookends)
    g.add(box(sideT, hutchH, hd, F.white, -w / 2 + sideT / 2, deskH + hutchH / 2, hz));
    g.add(box(sideT, hutchH, hd, F.white, w / 2 - sideT / 2, deskH + hutchH / 2, hz));
    // Full-width horizontal top shelf (open above, framed by raised bookends)
    g.add(box(w - 2 * sideT, topShelfT, hd, F.white, 0, topShelfY, hz));

    // Left shelf column (aligned directly over left pedestal): vertical divider + 2 adjustable shelves
    const divX = pedX1 - sideT / 2;
    g.add(box(sideT, colH, hd, F.white, divX, deskH + colH / 2, hz));
    // Solid white back behind left shelf column
    g.add(box(pedInW, colH, 0.012, F.whiteMatt, pedCX, deskH + colH / 2, zBack + 0.008));
    // Low shelf (~10 cm above desktop) and high shelf (~10 cm below top shelf)
    g.add(box(pedInW, 0.018, hd - 0.014, F.white, pedCX, deskH + 0.105, hz + 0.004));
    g.add(box(pedInW, 0.018, hd - 0.014, F.white, pedCX, topShelfY - topShelfT / 2 - 0.105, hz + 0.004));

    // Right section: large pale-mint magnetic whiteboard panel behind open monitor space
    const wbW = kneeW;
    const wbH = colH;
    g.add(box(wbW, wbH, 0.012, F.whiteMatt, kneeCX, deskH + wbH / 2, zBack + 0.008));
    g.add(bit(wbW - 0.004, wbH - 0.004, 0.005, F.whiteboard, kneeCX, deskH + wbH / 2, zBack + 0.016));
  }
}

function flintanChair(g, F, w, d, h) {
  // High-detail IKEA FLINTAN office chair with armrests (beige):
  //   71 x 71 x 108 cm, 61 cm across armrests, 46 x 49 cm contoured waterfall seat,
  //   66 cm S-curved broad-arch oval mesh backrest (smooth swept frame, zero creases)
  //   with 3 horizontal lumbar straps, bent tubular steel armrests, and 5-star taupe
  //   base with properly oriented hooded dual-wheel casters.
  const baseR = Math.min(w, d) * 0.465; // ~33 cm radius -> 71 cm caster diameter
  const seatH = Math.min(0.50, h * 0.47);
  const wheelR = 0.025;
  const hubY = 0.092;

  // ---------------- 5-star taupe base with hooded dual-wheel casters
  g.add(cyl(0.035, 0.037, 0.064, F.flintanFrame, 0, hubY, 0, 24));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.32;
    const arm = new THREE.Group();
    arm.rotation.y = a;
    const armLen = baseR - 0.022;
    const shape = new THREE.Shape();
    shape.moveTo(-0.021, 0.02);
    shape.lineTo(0.021, 0.02);
    shape.lineTo(0.013, armLen);
    shape.lineTo(-0.013, armLen);
    shape.closePath();
    const legGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
    legGeo.rotateX(Math.PI / 2);
    const leg = new THREE.Mesh(legGeo, F.flintanFrame);
    leg.position.set(0, hubY + 0.013, 0);
    leg.rotation.x = 0.07;
    leg.castShadow = leg.receiveShadow = true;
    arm.add(leg);

    // Vertical caster pin + dual dark wheels with beige hubs + top curved hood
    const cz = armLen - 0.012;
    arm.add(cyl(0.011, 0.010, 0.032, F.flintanFrame, 0, 0.056, cz, 14));
    // Curved hood arching strictly over the top (+Y) of the wheels
    const hoodGeo = new THREE.CylinderGeometry(wheelR + 0.004, wheelR + 0.004, 0.044, 18, 1, false, -Math.PI * 0.55, Math.PI * 1.1);
    hoodGeo.rotateZ(Math.PI / 2);
    hoodGeo.rotateX(-Math.PI / 2);
    const hood = new THREE.Mesh(hoodGeo, F.flintanFrame);
    hood.position.set(0, wheelR + 0.004, cz - 0.005);
    hood.castShadow = true;
    arm.add(hood);
    for (const sx of [-0.014, 0.014]) {
      arm.add(cyl(wheelR, wheelR, 0.012, F.flintanWheel, sx, wheelR, cz - 0.005, 18).rotateZ(Math.PI / 2));
      arm.add(cyl(wheelR * 0.55, wheelR * 0.55, 0.014, F.flintanFrame, sx, wheelR, cz - 0.005, 14).rotateZ(Math.PI / 2));
    }
    g.add(arm);
  }

  // Telescoping central gas column (taupe outer sleeve + short black inner piston)
  const mechY = seatH - 0.105;
  const sleeveH = (mechY - hubY) * 0.78;
  g.add(cyl(0.023, 0.024, sleeveH, F.flintanFrame, 0, hubY + sleeveH / 2, 0, 22));
  g.add(cyl(0.013, 0.013, mechY - hubY - sleeveH + 0.02, F.black, 0, hubY + sleeveH + (mechY - hubY - sleeveH) / 2, 0, 16));

  // Molded taupe under-seat shell + height lever
  g.add(upholBox(0.24, 0.046, 0.28, F.flintanFrame, 0, mechY + 0.022, -0.01, 0.008));
  g.add(cyl(0.004, 0.004, 0.13, F.flintanFrame, -0.14, mechY + 0.012, 0.02, 8).rotateZ(Math.PI / 2));
  g.add(bit(0.036, 0.012, 0.022, F.flintanWheel, -0.20, mechY + 0.012, 0.02));

  // ---------------- Smooth contoured waterfall beige seat (46 x 49 cm)
  // Parametric superellipse-pillowed cushion (butter-smooth normals, zero extrusion creases)
  const seatW = Math.min(0.47, w * 0.67);
  const seatD = Math.min(0.49, d * 0.70);
  const seatThick = 0.072;
  const seatGeo = new THREE.SphereGeometry(1, 36, 20);
  const sp = seatGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const ux = sp.getX(i), uy = sp.getY(i), uz = sp.getZ(i);
    // Project unit sphere smoothly onto a rounded superellipse box (p=4.5 in XZ, p=2.6 in Y)
    const rXZ = Math.hypot(ux, uz);
    let sx = 0, sz = 0;
    if (rXZ > 1e-6) {
      const cx = ux / rXZ, cz = uz / rXZ;
      const se = Math.pow(Math.pow(Math.abs(cx), 4.5) + Math.pow(Math.abs(cz), 4.5), -1 / 4.5);
      const rad = Math.pow(rXZ, 0.85) * se;
      sx = cx * rad * (seatW / 2);
      sz = cz * rad * (seatD / 2);
    }
    const sySign = Math.sign(uy);
    let sy = sySign * Math.pow(Math.abs(uy), 0.62) * (seatThick / 2);
    // Gentle ergonomic waterfall dip at front edge (+z) and subtle central dish
    const nz = sz / (seatD / 2), nx = sx / (seatW / 2);
    if (nz > 0.5) sy -= 0.022 * Math.pow((nz - 0.5) / 0.5, 2);
    if (uy > 0) sy -= 0.007 * (1 - nx * nx) * Math.max(0, 1 - Math.abs(nz - 0.05) * 1.1);
    sp.setXYZ(i, sx, sy, sz);
  }
  seatGeo.computeVertexNormals();
  const sn = seatGeo.attributes.normal;
  for (let i = 0; i < sn.count; i++) if (Math.hypot(sn.getX(i), sn.getY(i), sn.getZ(i)) < 0.5) sn.setXYZ(i, 0, sp.getY(i) >= 0 ? 1 : -1, 0);
  const seatMesh = new THREE.Mesh(seatGeo, F.flintanBeige);
  seatMesh.position.set(0, seatH - seatThick / 2 + 0.008, 0.02);
  seatMesh.castShadow = true;
  seatMesh.receiveShadow = true;
  g.add(seatMesh);

  // ---------------- Curved tubular armrests (61 cm outer span, ~73 cm height)
  const armH = Math.min(0.73, seatH + 0.23);
  const armHalfSpan = Math.min(0.275, w * 0.39);
  const padGeo = new THREE.SphereGeometry(1, 24, 14);
  const pp = padGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const ux = pp.getX(i), uy = pp.getY(i), uz = pp.getZ(i);
    const rXZ = Math.hypot(ux, uz);
    let px = 0, pz = 0;
    if (rXZ > 1e-6) {
      const cx = ux / rXZ, cz = uz / rXZ;
      const se = Math.pow(Math.pow(Math.abs(cx), 3.6) + Math.pow(Math.abs(cz), 3.6), -1 / 3.6);
      const rad = Math.pow(rXZ, 0.85) * se;
      px = cx * rad * 0.032;
      pz = cz * rad * 0.118;
    }
    const py = Math.sign(uy) * Math.pow(Math.abs(uy), 0.65) * 0.013;
    pp.setXYZ(i, px, py, pz);
  }
  padGeo.computeVertexNormals();
  const pn = padGeo.attributes.normal;
  for (let i = 0; i < pn.count; i++) if (Math.hypot(pn.getX(i), pn.getY(i), pn.getZ(i)) < 0.5) pn.setXYZ(i, 0, pp.getY(i) >= 0 ? 1 : -1, 0);

  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.11, mechY + 0.024, 0.01),
      new THREE.Vector3(s * (armHalfSpan - 0.045), mechY + 0.026, 0.01),
      new THREE.Vector3(s * (armHalfSpan - 0.008), mechY + 0.056, 0.01),
      new THREE.Vector3(s * armHalfSpan, mechY + 0.125, 0.01),
      new THREE.Vector3(s * armHalfSpan, armH - 0.006, 0.01),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0115, 14, false), F.flintanFrame);
    tube.castShadow = tube.receiveShadow = true;
    g.add(tube);
    const pad = new THREE.Mesh(padGeo, F.flintanFrame);
    pad.position.set(s * armHalfSpan, armH + 0.004, 0.03);
    pad.castShadow = pad.receiveShadow = true;
    g.add(pad);
  }

  // ---------------- Iconic S-curved broad-arch FLINTAN mesh backrest (66 cm tall)
  // Built as a smooth closed swept oval-section frame (zero pointy corners, zero
  // extrusion creases) + smoothly curved translucent mesh + 3 lumbar support straps.
  const backY0 = seatH - 0.03;
  const backH = Math.max(0.56, h - backY0); // ~61 cm above seat base -> 108 cm total
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // Ergonomic side S-curve (matches Image 2 side profile: lumbar forward curve + top recline)
  const sBend = (x, y) => {
    const t = clamp01(y / backH);
    const lumbar = 0.038 * Math.sin(t * Math.PI * 1.15);
    const recline = -0.13 * Math.pow(t, 1.55);
    const cup = -0.024 * Math.pow(x / 0.22, 2);
    return lumbar + recline + cup;
  };

  // Exact broad-arch FLINTAN centerline contour (counter-clockwise in XY):
  //   broad gently-crowned top arch (42 cm across shoulders), smoothly tapering
  //   sides down to a broad flat-rounded U-bottom (~34 cm across waist).
  const W_TOP = 0.205, W_BOT = 0.168;
  const contour = new THREE.CurvePath();
  // Bottom edge (left to right)
  contour.add(new THREE.CubicBezierCurve(
    new THREE.Vector2(-W_BOT * 0.72, 0.015),
    new THREE.Vector2(-W_BOT * 0.25, 0.0),
    new THREE.Vector2(W_BOT * 0.25, 0.0),
    new THREE.Vector2(W_BOT * 0.72, 0.015),
  ));
  // Bottom-right corner up into right side
  contour.add(new THREE.CubicBezierCurve(
    new THREE.Vector2(W_BOT * 0.72, 0.015),
    new THREE.Vector2(W_BOT * 1.02, 0.035),
    new THREE.Vector2(W_BOT * 1.05, backH * 0.16),
    new THREE.Vector2(W_TOP * 0.96, backH * 0.42),
  ));
  // Right upper side into broad rounded top-right shoulder
  contour.add(new THREE.CubicBezierCurve(
    new THREE.Vector2(W_TOP * 0.96, backH * 0.42),
    new THREE.Vector2(W_TOP * 1.04, backH * 0.70),
    new THREE.Vector2(W_TOP * 0.98, backH * 0.93),
    new THREE.Vector2(W_TOP * 0.52, backH * 0.985),
  ));
  // Broad gently arched top (right to left)
  contour.add(new THREE.CubicBezierCurve(
    new THREE.Vector2(W_TOP * 0.52, backH * 0.985),
    new THREE.Vector2(W_TOP * 0.20, backH * 1.005),
    new THREE.Vector2(-W_TOP * 0.20, backH * 1.005),
    new THREE.Vector2(-W_TOP * 0.52, backH * 0.985),
  ));
  // Broad rounded top-left shoulder down left upper side
  contour.add(new THREE.CubicBezierCurve(
    new THREE.Vector2(-W_TOP * 0.52, backH * 0.985),
    new THREE.Vector2(-W_TOP * 0.98, backH * 0.93),
    new THREE.Vector2(-W_TOP * 1.04, backH * 0.70),
    new THREE.Vector2(-W_TOP * 0.96, backH * 0.42),
  ));
  // Left lower side into bottom-left corner
  contour.add(new THREE.CubicBezierCurve(
    new THREE.Vector2(-W_TOP * 0.96, backH * 0.42),
    new THREE.Vector2(-W_BOT * 1.05, backH * 0.16),
    new THREE.Vector2(-W_BOT * 1.02, 0.035),
    new THREE.Vector2(-W_BOT * 0.72, 0.015),
  ));

  const backGroup = new THREE.Group();
  backGroup.position.set(0, backY0, -seatD / 2 + 0.015);

  // Lower curved taupe spine bracket connecting under-seat to bottom of backrest
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, mechY + 0.022, -0.06),
    new THREE.Vector3(0, mechY + 0.015, -seatD / 2 - 0.018),
    new THREE.Vector3(0, backY0 + 0.015, -seatD / 2 + 0.008),
  ]);
  const spine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 14, 0.016, 12, false), F.flintanFrame);
  spine.scale.x = 2.4;
  spine.castShadow = true;
  g.add(spine);

  // 1) Smooth swept fabric-wrapped oval-section backrest perimeter frame
  const N = 84, M = 16;
  const pts2 = contour.getSpacedPoints(N);
  pts2.pop(); // closed loop
  const fPos = [], fUv = [], fIdx = [];
  for (let i = 0; i <= N; i++) {
    const p = pts2[i % N], pPrev = pts2[(i - 1 + N) % N], pNext = pts2[(i + 1) % N];
    let tx = pNext.x - pPrev.x, ty = pNext.y - pPrev.y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl; ty /= tl;
    // Outward in-plane normal for CCW loop: (ty, -tx)
    const nx = ty, ny = -tx;
    // Slightly wider rim at the bottom & sides (2.4 cm half-width), slimmer at top (2.0 cm)
    const tHeight = clamp01(p.y / backH);
    const rInPlane = 0.023 - 0.003 * tHeight;
    const rDepth = 0.016;
    for (let j = 0; j <= M; j++) {
      const phi = (j / M) * Math.PI * 2;
      const offN = Math.cos(phi) * rInPlane;
      const offZ = Math.sin(phi) * rDepth;
      const vx = p.x + nx * offN;
      const vy = p.y + ny * offN;
      const vz = sBend(vx, vy) + offZ;
      fPos.push(vx, vy, vz);
      fUv.push(i / N * 4, j / M);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d2 = c + 1;
      fIdx.push(a, c, b, b, c, d2);
    }
  }
  const frameGeo = new THREE.BufferGeometry();
  frameGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  frameGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
  frameGeo.setIndex(fIdx);
  frameGeo.computeVertexNormals();
  const frameMesh = new THREE.Mesh(frameGeo, F.flintanBeige);
  frameMesh.castShadow = frameMesh.receiveShadow = true;
  backGroup.add(frameMesh);

  // Helper: exact right-side x coordinate of the contour at height y (for mesh & lumbar straps)
  const rightPts = pts2.filter((p) => p.x >= -1e-4).sort((a, b) => a.y - b.y);
  const halfWidthAtY = (y) => {
    let best = 0.02;
    for (let i = 0; i < pts2.length; i++) {
      const a = pts2[i], b = pts2[(i + 1) % pts2.length];
      if ((a.y <= y && b.y >= y) || (b.y <= y && a.y >= y)) {
        const dy = b.y - a.y;
        const t = Math.abs(dy) > 1e-6 ? (y - a.y) / dy : 0.5;
        const x = Math.abs(a.x + (b.x - a.x) * t);
        if (x > best) best = x;
      }
    }
    return best;
  };
  void rightPts;

  // 2) Smooth curved translucent beige mesh panel spanning cleanly inside the swept frame
  const gx = 22, gy = 30;
  const mPos = [], mUv = [], mIdx = [];
  const yMin = 0.012, yMax = backH - 0.012;
  for (let iy = 0; iy <= gy; iy++) {
    const ty = iy / gy;
    const y = yMin + ty * (yMax - yMin);
    const hw = Math.max(0.01, halfWidthAtY(y) - 0.008);
    for (let ix = 0; ix <= gx; ix++) {
      const tx = ix / gx;
      const x = (tx * 2 - 1) * hw;
      mPos.push(x, y, sBend(x, y));
      mUv.push(tx, ty);
    }
  }
  for (let iy = 0; iy < gy; iy++) {
    for (let ix = 0; ix < gx; ix++) {
      const a = iy * (gx + 1) + ix, b = a + 1, c = a + gx + 1, d2 = c + 1;
      mIdx.push(a, b, d2, a, d2, c);
    }
  }
  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPos, 3));
  meshGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mUv, 2));
  meshGeo.setIndex(mIdx);
  meshGeo.computeVertexNormals();
  backGroup.add(new THREE.Mesh(meshGeo, F.flintanMesh));

  // 3) Signature 3 horizontal grey-taupe elastic lumbar support straps across lower third
  for (const tStrap of [0.24, 0.305, 0.37]) {
    const y = tStrap * backH;
    const hw = Math.max(0.05, halfWidthAtY(y) - 0.012);
    const strapGeo = new THREE.PlaneGeometry(hw * 2, 0.022, 18, 1);
    const pos = strapGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const sx = pos.getX(i), sy = pos.getY(i) + y;
      pos.setXYZ(i, sx, sy, sBend(sx, sy) + 0.003);
    }
    strapGeo.computeVertexNormals();
    backGroup.add(new THREE.Mesh(strapGeo, F.flintanStrap));
  }

  g.add(backGroup);
}

function rollingWhiteboard(g, F, w, d, h, o = {}) {
  // Rolling double-sided whiteboard on wheels with aluminum alloy frame:
  //   180 cm option: 186 x 54 x 188 cm overall (180 x 90 cm board, bottom 98 cm)
  //   120 cm option: 126 x 54 x 181 cm overall (120 x 89 cm board, bottom 92 cm)
  const wheelR = 0.026;
  const footY = wheelR * 2 + 0.022; // ~7.4 cm to center of base foot bar
  const tube = 0.028;
  const boardH = o.size === 120 ? Math.min(0.89, h * 0.50) : Math.min(0.90, h * 0.50);
  const boardW = Math.max(0.5, w - 0.06);
  const boardTop = h;
  const boardBot = boardTop - boardH;
  const boardMidY = (boardTop + boardBot) / 2;
  const postX = w / 2 - tube / 2;

  // Two 54 cm wheeled base feet + 4 swivel caster wheels + side uprights up to pivot axis
  for (const s of [-1, 1]) {
    const px = s * postX;
    // Horizontal white steel base bar (54 cm deep)
    g.add(box(tube, tube, d - 0.03, F.white, px, footY, 0));
    // Vertical side upright from base bar to pivot height
    const postH = boardMidY + 0.04 - footY;
    g.add(box(tube, postH, tube, F.white, px, footY + postH / 2, 0));
    // Small 45° diagonal gusset braces at foot junction
    for (const sz of [-1, 1]) {
      const brace = bit(tube * 0.7, 0.14, 0.016, F.white, px, footY + 0.06, sz * 0.06);
      brace.rotation.x = sz * 0.78;
      g.add(brace);
      // Swivel caster wheel at front & back of each foot
      const wz = sz * (d / 2 - 0.035);
      g.add(cyl(0.008, 0.008, 0.024, F.metal, px, footY - 0.022, wz, 10));
      g.add(bit(0.024, 0.022, 0.026, F.metal, px, wheelR + 0.014, wz));
      g.add(cyl(wheelR, wheelR, 0.016, F.black, px, wheelR, wz, 14).rotateZ(Math.PI / 2));
    }
    // Rotary tilt-lock pivot knob at board mid-height
    g.add(cyl(0.018, 0.018, 0.026, F.graphiteDark, px + s * 0.02, boardMidY, 0, 14).rotateZ(Math.PI / 2));
  }

  // Lower horizontal structural crossbar + upper marker-tray crossbar
  const innerSpan = w - 2 * tube;
  g.add(box(innerSpan, tube, tube, F.white, 0, Math.max(0.32, boardBot * 0.43), 0));
  const trayY = boardBot - 0.055;
  g.add(box(innerSpan, tube, tube, F.white, 0, trayY, 0));
  // Aluminum marker tray ledge + center flip-lock clip + dry-erase markers & eraser
  g.add(bit(boardW * 0.86, 0.008, 0.065, F.metal, 0, trayY + 0.016, 0.036));
  g.add(bit(boardW * 0.86, 0.018, 0.006, F.metal, 0, trayY + 0.023, 0.066));
  g.add(bit(0.055, 0.045, 0.036, F.graphiteDark, 0, boardBot - 0.02, 0.012)); // center lock latch
  // Eraser + 2 colorful dry-erase markers resting on the tray
  g.add(bit(0.11, 0.024, 0.042, F.graphiteDark, -0.32, trayY + 0.032, 0.038));
  g.add(cyl(0.007, 0.007, 0.13, F.books[0], 0.24, trayY + 0.026, 0.038, 10).rotateZ(Math.PI / 2));
  g.add(cyl(0.007, 0.007, 0.13, F.books[1], 0.40, trayY + 0.026, 0.038, 10).rotateZ(Math.PI / 2));

  // 180 x 90 cm double-sided glossy whiteboard with slim aluminum alloy perimeter frame
  const fr = 0.02;
  const bThick = 0.022;
  g.add(box(boardW - 2 * fr, boardH - 2 * fr, bThick - 0.006, F.whiteboard, 0, boardMidY, 0));
  g.add(box(boardW, fr, bThick, F.metal, 0, boardTop - fr / 2, 0));
  g.add(box(boardW, fr, bThick, F.metal, 0, boardBot + fr / 2, 0));
  g.add(box(fr, boardH - 2 * fr, bThick, F.metal, -boardW / 2 + fr / 2, boardMidY, 0));
  g.add(box(fr, boardH - 2 * fr, bThick, F.metal, boardW / 2 - fr / 2, boardMidY, 0));
  // Molded grey corner caps on all 4 corners of the aluminum frame
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.add(bit(fr + 0.004, fr + 0.004, bThick + 0.004, F.flintanFrame, sx * (boardW / 2 - fr / 2), boardMidY + sy * (boardH / 2 - fr / 2), 0));
  }
}

function tvStandAFrame(g, F, w, d, h, o = {}) {
  // Rolling A-frame black steel TV stand with 2-panel wood shelf, VESA mounting rails
  // and high-detail mounted 43" 4K OLED Smart TV displaying the PS5 boot screen:
  //   137 x 59.5 x 113 cm stand, 137 x 44 cm lower wood shelf, 65 x 13.5 cm rear tray, 4 casters.
  const wheelR = 0.026;
  const footY = wheelR * 2 + 0.015;
  const tube = 0.028;
  const sideX = w / 2 - tube / 2;
  const halfBotZ = d / 2 - 0.02;
  const topY = h - tube / 2;
  const legLen = Math.hypot(topY - footY, halfBotZ);
  const legTilt = Math.atan2(halfBotZ, topY - footY);

  // Left & right inverted-V black steel A-frames + 4 swivel caster wheels
  for (const s of [-1, 1]) {
    const px = s * sideX;
    for (const sz of [-1, 1]) {
      const leg = box(tube, legLen, tube, F.black, px, (footY + topY) / 2, sz * halfBotZ / 2);
      leg.rotation.x = -sz * legTilt;
      g.add(leg);
      // Swivel caster wheel at each of the 4 feet
      const wz = sz * halfBotZ;
      g.add(cyl(0.008, 0.008, 0.022, F.black, px, footY - 0.012, wz, 10));
      g.add(bit(0.022, 0.024, 0.024, F.black, px, wheelR + 0.014, wz));
      g.add(cyl(wheelR, wheelR, 0.016, F.black, px, wheelR, wz, 14).rotateZ(Math.PI / 2));
    }
    // Side tie-bars at shelf height (~36 cm) and mid-rail height (~72 cm)
    const shelfY = Math.min(0.36, h * 0.34);
    const midY = Math.min(0.73, h * 0.65);
    const zAt = (yy) => halfBotZ * (1 - (yy - footY) / (topY - footY));
    g.add(box(tube, tube, zAt(shelfY) * 2, F.black, px, shelfY, 0));
    g.add(box(tube, tube * 0.85, zAt(midY) * 2, F.black, px, midY, 0));
    // Side cable/accessory hooks on the left A-frame leg (seen in CAD diagram)
    if (s === -1) {
      for (const hy of [0.44, 0.63]) g.add(bit(0.06, 0.008, 0.008, F.black, px - 0.035, hy, -zAt(hy) * 0.85));
    }
  }

  // Top bar, mid bar & rear cable-management tray (65 x 13.5 cm)
  const shelfY = Math.min(0.36, h * 0.34);
  const midY = Math.min(0.73, h * 0.65);
  const zAt = (yy) => halfBotZ * (1 - (yy - footY) / (topY - footY));
  const innerW = w - 2 * tube;
  g.add(box(w, tube, tube, F.black, 0, topY, 0));
  g.add(box(innerW, tube * 0.85, tube * 0.85, F.black, 0, midY, 0));

  // Rear cable/media tray (65 x 13.5 cm) mounted along the mid bar
  const trayW = Math.min(0.65, innerW * 0.55);
  const trayD = 0.135;
  g.add(box(trayW, 0.01, trayD, F.black, 0, midY - 0.01, -trayD / 2 + 0.02));
  g.add(bit(trayW, 0.045, 0.008, F.black, 0, midY + 0.012, -trayD + 0.02));
  g.add(bit(trayW, 0.045, 0.008, F.black, 0, midY + 0.012, 0.02));

  // Two vertical perforated black steel TV VESA mounting rails hanging from top rail
  const vesaH = Math.min(0.52, h * 0.48);
  const vesaSpread = Math.min(0.42, innerW * 0.34);
  for (const sx of [-1, 1]) {
    const vx = sx * vesaSpread / 2;
    g.add(box(0.032, vesaH, 0.024, F.black, vx, topY - vesaH / 2 + 0.008, 0.02));
    // Little VESA mounting hole dots + bottom release cord loops
    for (let k = 0; k < 8; k++) {
      g.add(bit(0.007, 0.007, 0.004, F.metal, vx, topY - 0.04 - k * 0.048, 0.033));
    }
    g.add(bit(0.014, 0.032, 0.004, F.graphiteDark, vx, topY - vesaH - 0.012, 0.02));
  }

  // Lower 2-panel light-oak wood shelf (137 x 44 cm) framed in black steel with center bar
  const shelfD = Math.min(0.44, zAt(shelfY) * 2 - 0.01);
  g.add(box(innerW, tube, tube, F.black, 0, shelfY, shelfD / 2));
  g.add(box(innerW, tube, tube, F.black, 0, shelfY, -shelfD / 2));
  g.add(box(tube, tube, shelfD, F.black, 0, shelfY, 0)); // center steel divider
  const panelW = innerW / 2 - tube / 2 - 0.004;
  for (const s of [-1, 1]) {
    g.add(box(panelW, 0.018, shelfD - tube, F.shelfOak, s * (panelW / 2 + tube / 2), shelfY + 0.003, 0));
  }

  // Mounted 43" 4K OLED Smart TV with PS5 screen (95.2 x 53.6 cm active display)
  const inches = o.tvInches ?? 43;
  if (inches > 0) {
    const diag = inches * 0.0254;
    const scrW = diag * 0.8716;
    const scrH = diag * 0.4903;
    const bz = 0.0065;       // ultra-slim 6.5 mm hairline bezel
    const chin = 0.015;      // 15 mm bottom chin strip
    const tvW = scrW + bz * 2;
    const tvH = scrH + bz + chin;
    const tvCy = Math.max(shelfY + tvH / 2 + 0.24, Math.min(topY - 0.14, 0.97));
    const scrCy = tvCy + (chin - bz) / 2;
    const railFrontZ = 0.032;

    // Steel VESA 200x200 rear mounting bracket + 4 precision standoffs connecting flush to the A-frame rails
    const humpD = 0.028;
    const panelD = 0.011;
    const humpBackZ = railFrontZ + 0.012;
    const panelBackZ = humpBackZ + humpD;
    const panelFrontZ = panelBackZ + panelD;

    g.add(box(vesaSpread + 0.05, 0.24, 0.007, F.black, 0, tvCy - 0.02, railFrontZ + 0.004));
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        g.add(cyl(0.0085, 0.0085, 0.014, F.metal, sx * vesaSpread / 2, tvCy - 0.02 + sy * 0.09, railFrontZ + 0.007, 12).rotateX(Math.PI / 2));
      }
    }

    // Lower sculpted electronics / speaker / input housing on the back of the panel
    const humpW = scrW * 0.72;
    const humpH = scrH * 0.48;
    const humpY = tvCy - tvH * 0.17;
    g.add(box(humpW, humpH, humpD, F.tvChassis, 0, humpY, humpBackZ + humpD / 2));
    // Recessed cooling vent louver grooves along the top of the rear electronics housing
    for (let i = 0; i < 4; i++) {
      g.add(bit(humpW * 0.78, 0.003, 0.004, F.black, 0, humpY + humpH / 2 - 0.018 - i * 0.011, humpBackZ - 0.001));
    }
    // Side input port recess + neat power/HDMI cable routed down into the rear cable tray
    g.add(bit(0.016, 0.11, 0.012, F.black, humpW / 2 - 0.04, humpY - 0.01, humpBackZ + 0.006));
    const cablePts = [
      new THREE.Vector3(0.14, humpY - humpH * 0.35, humpBackZ + 0.006),
      new THREE.Vector3(0.12, midY + 0.06, -0.02),
      new THREE.Vector3(0.08, midY + 0.005, -0.05),
    ];
    const cableGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 14, 0.0045, 8, false);
    const cable = new THREE.Mesh(cableGeo, F.black);
    cable.castShadow = false;
    g.add(cable);

    // Ultra-slim anodized metallic outer frame rim + thin OLED display slab
    g.add(box(tvW + 0.003, tvH + 0.003, panelD - 0.002, F.tvFrameTrim, 0, tvCy, panelBackZ + panelD / 2));
    g.add(box(tvW, tvH, panelD, F.tvChassis, 0, tvCy, panelBackZ + panelD / 2 + 0.001));

    // Hairline matte black front bezel frame bordering the glass screen
    const bzZ = panelFrontZ + 0.0014;
    g.add(bit(tvW, bz, 0.002, F.black, 0, tvCy + tvH / 2 - bz / 2, bzZ));
    g.add(bit(tvW, chin, 0.0024, F.tvChassis, 0, tvCy - tvH / 2 + chin / 2, bzZ));
    g.add(bit(bz, scrH, 0.002, F.black, -tvW / 2 + bz / 2, scrCy, bzZ));
    g.add(bit(bz, scrH, 0.002, F.black, tvW / 2 - bz / 2, scrCy, bzZ));
    // Subtle brushed-steel bottom accent lip + tiny center IR badge & glowing blue power LED
    g.add(bit(tvW - 0.004, 0.0024, 0.0028, F.tvFrameTrim, 0, tvCy - tvH / 2 + 0.0012, bzZ + 0.0005));
    g.add(bit(0.036, 0.006, 0.003, F.tvFrameTrim, 0, tvCy - tvH / 2 + chin * 0.45, bzZ + 0.0012));
    g.add(bit(0.005, 0.0025, 0.002, F.tvLedBlue, 0, tvCy - tvH / 2 + 0.003, bzZ + 0.0022));

    // Luminous 4K OLED glass display plane with crisp PlayStation 5 logo screen
    const screenMat = o.screen === 'off' ? F.screen : F.tvPs5Screen;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), screenMat);
    screen.position.set(0, scrCy, panelFrontZ + 0.0022);
    g.add(screen);
  }

  // Horizontal PlayStation 5 console (left panel) & two DualSense controllers (right panel) on lower shelf
  const shelfTopY = shelfY + 0.012;
  if (innerW > 0.9 && shelfD > 0.30) {
    ps5Horizontal(g, F, -panelW * 0.52, shelfTopY, 0.01);
    dualSense(g, F, panelW * 0.33, shelfTopY, 0.045, 0.18, 1);
    dualSense(g, F, panelW * 0.71, shelfTopY, 0.035, -0.22, 2);
  }
}

/** Build a smooth closed doubly-curved solid shell from top(u,v) & bot(u,v) surfaces, (u,v) in [-1,1]. */
function curvedShell(uSeg, vSeg, topFn, botFn, mat) {
  const nu = uSeg + 1, nv = vSeg + 1;
  const pos = [], uvs = [], idx = [];
  const pushGrid = (fn) => {
    const base = pos.length / 3;
    for (let j = 0; j < nv; j++) {
      const v = -1 + (2 * j) / vSeg;
      for (let i = 0; i < nu; i++) {
        const u = -1 + (2 * i) / uSeg;
        const p = fn(u, v);
        pos.push(p[0], p[1], p[2]);
        uvs.push((u + 1) * 0.5, (v + 1) * 0.5);
      }
    }
    return base;
  };
  const topBase = pushGrid(topFn);
  const botBase = pushGrid(botFn);
  // Top face (+y normal: u goes +x, v goes +z, so (i,j)->(i,j+1)->(i+1,j+1) is +y)
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = topBase + j * nu + i, b = a + 1, c = a + nu, d = c + 1;
      idx.push(a, c, d, a, d, b);
    }
  }
  // Bottom face (-y normal)
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = botBase + j * nu + i, b = a + 1, c = a + nu, d = c + 1;
      idx.push(a, d, c, a, b, d);
    }
  }
  // Stitch all 4 perimeter rims cleanly with crisp bevel-like wall normals
  const stitchStrip = (edgePts) => {
    const base = pos.length / 3;
    const last = Math.max(1, edgePts.length - 1);
    edgePts.forEach(([tp, bp], k) => {
      pos.push(tp[0], tp[1], tp[2], bp[0], bp[1], bp[2]);
      uvs.push(k / last, 1, k / last, 0);
    });
    for (let k = 0; k < edgePts.length - 1; k++) {
      const a = base + k * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, d, a, d, c);
    }
  };
  const ptAt = (base, i, j) => { const o = (base + j * nu + i) * 3; return [pos[o], pos[o + 1], pos[o + 2]]; };
  // Front edge (j = vSeg, i: 0 -> uSeg)
  stitchStrip(Array.from({ length: nu }, (_, i) => [ptAt(topBase, i, vSeg), ptAt(botBase, i, vSeg)]));
  // Back edge (j = 0, i: uSeg -> 0)
  stitchStrip(Array.from({ length: nu }, (_, k) => { const i = uSeg - k; return [ptAt(topBase, i, 0), ptAt(botBase, i, 0)]; }));
  // Right edge (i = uSeg, j: vSeg -> 0)
  stitchStrip(Array.from({ length: nv }, (_, k) => { const j = vSeg - k; return [ptAt(topBase, uSeg, j), ptAt(botBase, uSeg, j)]; }));
  // Left edge (i = 0, j: 0 -> vSeg)
  stitchStrip(Array.from({ length: nv }, (_, j) => [ptAt(topBase, 0, j), ptAt(botBase, 0, j)]));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Studio-grade horizontal PlayStation 5 Disc Edition (39 x 26 x 10.6 cm) resting flush on baseY. */
function ps5Horizontal(parent, F, cx, baseY, cz) {
  const p = new THREE.Group();
  p.position.set(cx, baseY, cz);
  parent.add(p);

  const W = 0.390, D = 0.260;
  const standH = 0.008;
  const midY = standH + 0.048; // vertical center of the glossy core

  // 1) Low-profile circular matte-black horizontal base + rear cradle hook gripping the lower wing
  p.add(cyl(0.064, 0.068, standH, F.ps5TrimBlack, 0.008, standH / 2, -0.01, 28));
  p.add(bit(0.050, 0.020, 0.012, F.ps5TrimBlack, 0.008, standH + 0.010, -D * 0.455));

  // 2) Sculpted glossy piano-black curved inner chassis core (smooth double-curved shell receding behind the wings)
  const coreEval = (u, v, isTop) => {
    const front = (v + 1) * 0.5; // 0 = rear, 1 = front
    // Taper width slightly toward front & rear corners for rounded bullet-nose profile
    const edgeRound = Math.sqrt(Math.max(0.04, 1 - Math.pow(Math.abs(u), 10) * 0.16 - Math.pow(Math.abs(v), 10) * 0.16));
    const x = u * (W * 0.448) * (0.94 + 0.06 * edgeRound);
    // Gentle forward bow on the glossy nose, recessed ~1.4 cm behind the white wing tips
    const zBow = 0.007 * (1 - u * u) * front;
    const z = v * (D * 0.435) + zBow;
    // Sleek arched crown across X, slightly thicker at front nose than rear exhaust
    const halfH = (0.024 + 0.007 * (1 - u * u)) * (0.86 + 0.14 * front) * (0.72 + 0.28 * edgeRound);
    const y = midY + (isTop ? halfH : -halfH);
    return [x, y, z];
  };
  p.add(curvedShell(28, 18, (u, v) => coreEval(u, v, true), (u, v) => coreEval(u, v, false), F.ps5CoreBlack));

  // 3) 22 angled black cooling louver fins wrapping both upper & lower front air-intake gaps
  for (const sy of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const u = -0.86 + (i / 21) * 1.72;
      const [fx, fy, fz] = coreEval(u, 0.96, sy > 0);
      const fin = bit(0.0028, 0.009, 0.014, F.ps5TrimBlack, fx, fy + sy * 0.0035, fz - 0.002);
      fin.rotation.y = u * 0.38;
      p.add(fin);
    }
  }

  // 4) Iconic recessed glowing PlayStation blue LED strips + soft blue inner-wing light spill
  for (const sy of [-1, 1]) {
    const pts = [], spillPts = [];
    for (let i = 0; i <= 20; i++) {
      const u = -0.84 + (i / 20) * 1.68;
      const [lx, ly, lz] = coreEval(u, 0.985, sy > 0);
      pts.push(new THREE.Vector3(lx, ly + sy * 0.0025, lz + 0.001));
      spillPts.push(new THREE.Vector3(lx, ly + sy * 0.006, lz + 0.006));
    }
    p.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.0019, 8, false), F.ps5LedBlue));
    p.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spillPts), 24, 0.0052, 8, false), F.ps5BlueSpill));
  }

  // 5) Authentic front I/O cluster on the glossy piano-black spine (USB-A, USB-C, Power & Eject bars)
  const ioZ = D * 0.435 + 0.008;
  p.add(bit(0.014, 0.0055, 0.003, F.ps5TrimBlack, -0.026, midY - 0.001, ioZ));
  p.add(bit(0.011, 0.0018, 0.003, F.metal, -0.026, midY - 0.001, ioZ + 0.0008));
  p.add(bit(0.0095, 0.0042, 0.003, F.metal, -0.006, midY - 0.001, ioZ));
  p.add(bit(0.007, 0.0022, 0.003, F.ps5CoreBlack, -0.006, midY - 0.001, ioZ + 0.0008));
  p.add(bit(0.012, 0.0024, 0.0035, F.ps5TrimBlack, 0.020, midY - 0.002, ioZ + 0.0005));
  p.add(bit(0.010, 0.0024, 0.0035, F.ps5TrimBlack, 0.038, midY - 0.002, ioZ + 0.0005));

  // 6) Sculpted matte-white UPPER doubly-curved floating wing shell (flared upturned front collar corners!)
  const wingThick = 0.0048;
  const topWingEval = (u, v, outer) => {
    const front = (v + 1) * 0.5; // 0 = rear, 1 = front
    // Iconic wider swept front tips flaring subtly outward at the corners
    const tipFlare = u * u * Math.pow(front, 1.5);
    const x = u * (W / 2) * (0.955 + 0.055 * front + 0.02 * tipFlare);
    // Curved bow front edge + slight swept corner overhang
    const zBow = (0.010 * (1 - u * u) + 0.009 * tipFlare) * front;
    const z = v * (D / 2) * (0.97 + 0.03 * Math.abs(u)) + zBow * 0.55;
    // Signature PS5 double-S surface: smooth crown in center, sweeping UP at the front-left & front-right collar wings!
    const centerCrown = 0.006 * (1 - u * u * 0.85);
    const collarLift = 0.0145 * Math.pow(Math.abs(u), 2.1) * Math.pow(front, 1.7);
    const rearTaper = -0.005 * (1 - front);
    const baseY0 = midY + 0.031 + centerCrown + collarLift + rearTaper;
    return [x, baseY0 + (outer ? wingThick : 0), z];
  };
  p.add(curvedShell(36, 24, (u, v) => topWingEval(u, v, true), (u, v) => topWingEval(u, v, false), F.ps5White));

  // Subtle laser-etched PlayStation emblem on the top-left corner of the upper white wing
  if (F.ps5PlateDecal) {
    const [lx, ly, lz] = topWingEval(-0.74, 0.66, true);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 0.024), F.ps5PlateDecal);
    logo.rotation.x = -Math.PI / 2;
    logo.position.set(lx, ly + 0.0012, lz);
    p.add(logo);
  }

  // 7) Sculpted matte-white LOWER doubly-curved wing shell with authentic asymmetric Disc Edition bulge
  const botWingEval = (u, v, outer) => {
    const front = (v + 1) * 0.5;
    const tipFlare = u * u * Math.pow(front, 1.5);
    const x = u * (W / 2) * (0.955 + 0.055 * front + 0.018 * tipFlare);
    const zBow = (0.009 * (1 - u * u) + 0.008 * tipFlare) * front;
    const z = v * (D / 2) * (0.97 + 0.03 * Math.abs(u)) + zBow * 0.52;
    // Smooth optical disc-drive swell on the right half (u in [0.02, 0.94])
    const discSwell = u > -0.05 ? Math.sin(Math.min(1, (u + 0.05) / 1.02) * Math.PI) * 0.0135 * (0.45 + 0.55 * front) : 0;
    const collarDrop = 0.011 * Math.pow(Math.abs(u), 2.1) * Math.pow(front, 1.6);
    const baseY0 = midY - 0.030 - 0.004 * (1 - u * u) - collarDrop - discSwell;
    // Ensure lower shell never drops below stand clearance (baseY = 0)
    const yClamped = Math.max(0.004, baseY0 + (outer ? -wingThick : 0));
    return [x, yClamped, z];
  };
  p.add(curvedShell(36, 24, (u, v) => botWingEval(u, v, false), (u, v) => botWingEval(u, v, true), F.ps5White));

  // Precision-recessed optical Blu-ray disc slot bezel along the front face of the lower-right disc bulge
  const [, slotY, slotZ] = botWingEval(0.46, 0.99, true);
  p.add(bit(0.128, 0.0052, 0.006, F.ps5TrimBlack, 0.088, slotY + 0.009, slotZ - 0.001));
  p.add(bit(0.122, 0.0026, 0.007, F.ps5CoreBlack, 0.088, slotY + 0.009, slotZ + 0.0005));
}

/** Smooth lofted tube with explicit per-station radius/ellipse profile and closed rounded caps. */
function loftedGrip(curve, radiiFn, segT, segR, mat) {
  const frames = curve.computeFrenetFrames(segT, false);
  const pos = [], uvs = [], idx = [];
  const pts = curve.getSpacedPoints(segT);
  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    const [rx, ry] = radiiFn(t);
    const P = pts[i], N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j < segR; j++) {
      const a = (j / segR) * Math.PI * 2;
      const ca = Math.cos(a) * rx, sa = Math.sin(a) * ry;
      pos.push(P.x + N.x * ca + B.x * sa, P.y + N.y * ca + B.y * sa, P.z + N.z * ca + B.z * sa);
      uvs.push(j / segR, t);
    }
  }
  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * segR + j, b = i * segR + (j + 1) % segR;
      const c = a + segR, d = b + segR;
      idx.push(a, c, d, a, d, b);
    }
  }
  // Smooth end caps
  const capEnd = (ringIdx, tip, flip) => {
    const ci = pos.length / 3;
    pos.push(tip.x, tip.y, tip.z);
    uvs.push(0.5, ringIdx === 0 ? 0 : 1);
    for (let j = 0; j < segR; j++) {
      const a = ringIdx * segR + j, b = ringIdx * segR + (j + 1) % segR;
      if (flip) idx.push(ci, b, a); else idx.push(ci, a, b);
    }
  };
  capEnd(0, pts[0], true);
  capEnd(segT, pts[segT], false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, 0, 1);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Studio-grade PlayStation 5 DualSense wireless controller (16.0 x 10.6 x 6.6 cm) resting flush on baseY. */
function dualSense(parent, F, cx, baseY, cz, yaw = 0, player = 1) {
  const c = new THREE.Group();
  c.position.set(cx, baseY + 0.036, cz);
  c.rotation.set(0.15, yaw, 0);
  parent.add(c);

  // 1) Continuous sculpted white upper body bridge + smooth rounded face wings
  const bridge = superBox(0.118, 0.033, 0.060, F.ps5White, 3.0, 2.3, 28, 14);
  bridge.position.set(0, 0.002, -0.007);
  c.add(bridge);

  // Iconic glossy-black DualSense "V-tuxedo" central lower faceplate wrapping cleanly around both analog wells
  const vPlateShape = new THREE.Shape();
  vPlateShape.moveTo(-0.044, -0.012);
  vPlateShape.quadraticCurveTo(-0.047, 0.012, -0.034, 0.028);
  vPlateShape.quadraticCurveTo(0, 0.036, 0.034, 0.028);
  vPlateShape.quadraticCurveTo(0.047, 0.012, 0.044, -0.012);
  vPlateShape.lineTo(0.032, -0.026);
  vPlateShape.lineTo(-0.032, -0.026);
  vPlateShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vPlateShape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.0045, bevelSize: 0.004, bevelSegments: 4, curveSegments: 16 });
  vGeo.rotateX(Math.PI / 2);
  const vPlate = new THREE.Mesh(vGeo, F.ps5CoreBlack);
  vPlate.position.set(0, 0.012, 0.007);
  vPlate.castShadow = vPlate.receiveShadow = true;
  c.add(vPlate);

  // LatheGeometry concave rubberized thumbstick cap profile (shared for left & right sticks)
  const stickCapProf = [
    [0.0002, 0.000], [0.0048, 0.000], [0.0088, 0.0012], [0.0102, 0.0036],
    [0.0094, 0.0044], [0.0072, 0.0036], [0.0036, 0.0028], [0.0002, 0.0026],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const stickCapGeo = new THREE.LatheGeometry(stickCapProf, 24);
  stickCapGeo.computeVertexNormals();
  const sn = stickCapGeo.attributes.normal;
  for (let i = 0; i < sn.count; i++) if (Math.hypot(sn.getX(i), sn.getY(i), sn.getZ(i)) < 0.5) sn.setXYZ(i, 0, 1, 0);

  // 2) Left & right continuously lofted ergonomic curved handles, glossy stick wells, triggers & bumpers
  for (const s of [-1, 1]) {
    // Rounded upper palm shoulder hub blending seamlessly into the handle
    const hub = superBox(0.048, 0.036, 0.052, F.ps5White, 2.3, 2.2, 22, 12);
    hub.position.set(s * 0.050, 0.0015, -0.007);
    c.add(hub);

    // Smooth curved & subtly bulbous DualSense handle lofted along a 3D ergonomic spine
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.048, 0.002, -0.008),
      new THREE.Vector3(s * 0.055, -0.003, 0.014),
      new THREE.Vector3(s * 0.062, -0.010, 0.034),
      new THREE.Vector3(s * 0.065, -0.017, 0.049),
    ]);
    c.add(loftedGrip(handleCurve, (t) => {
      // Gently tapers through palm, bulbous rounded tip right before end cap
      const bulge = Math.sin(t * Math.PI) * 0.0022;
      const tip = t > 0.82 ? Math.sqrt(Math.max(0.06, 1 - Math.pow((t - 0.82) / 0.18, 2))) : 1;
      const r0 = (0.0175 - t * 0.0042 + bulge) * tip;
      return [r0 * 1.06, r0 * 0.94];
    }, 20, 18, F.ps5White));

    // Matte micro-textured black inner-handle palm collar (signature two-tone DualSense wrap!)
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.038, -0.004, 0.008),
      new THREE.Vector3(s * 0.048, -0.009, 0.025),
      new THREE.Vector3(s * 0.054, -0.014, 0.037),
    ]);
    c.add(loftedGrip(collarCurve, (t) => {
      const r0 = 0.0115 * (1 - t * 0.35);
      return [r0, r0 * 0.85];
    }, 10, 12, F.ps5TrimBlack));

    // Swept ergonomic L1 / R1 matte-black shoulder bumper
    const l1 = superBox(0.032, 0.010, 0.013, F.ps5TrimBlack, 2.8, 2.2, 16, 8);
    l1.position.set(s * 0.048, 0.009, -0.033);
    l1.rotation.y = -s * 0.18;
    c.add(l1);

    // Deep curved concave L2 / R2 adaptive trigger projecting rearward
    const l2 = superBox(0.025, 0.018, 0.015, F.ps5TrimBlack, 2.6, 2.2, 16, 8);
    l2.position.set(s * 0.048, -0.005, -0.037);
    l2.rotation.set(0.42, -s * 0.18, 0);
    c.add(l2);

    // Recessed glossy ring bezel + matte gimbal dome + stalk + LatheGeometry concave thumbstick cap
    const sx = s * 0.0255, sz = 0.017;
    const well = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0014, 8, 20), F.ps5TrimBlack);
    well.rotation.x = Math.PI / 2;
    well.position.set(sx, 0.0135, sz);
    c.add(well);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.0102, 16, 10), F.ps5TrimBlack);
    dome.position.set(sx, 0.0085, sz);
    c.add(dome);
    c.add(cyl(0.0042, 0.0052, 0.012, F.ps5CoreBlack, sx, 0.017, sz, 14));
    const cap = new THREE.Mesh(stickCapGeo, F.ps5Rubber);
    cap.position.set(sx, 0.0215, sz);
    cap.castShadow = true;
    c.add(cap);
  }

  // 3) Authentic rounded-trapezoid capacitive Touchpad (wider at top, narrower at bottom)
  const tpShape = new THREE.Shape();
  tpShape.moveTo(-0.0245, -0.0145);
  tpShape.lineTo(0.0245, -0.0145);
  tpShape.lineTo(0.0205, 0.0145);
  tpShape.lineTo(-0.0205, 0.0145);
  tpShape.closePath();
  const tpGeo = new THREE.ExtrudeGeometry(tpShape, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0016, bevelSegments: 3 });
  tpGeo.rotateX(Math.PI / 2);
  const tp = new THREE.Mesh(tpGeo, F.ps5White);
  tp.position.set(0, 0.0205, -0.0135);
  tp.castShadow = tp.receiveShadow = true;
  c.add(tp);

  // Recessed black touchpad moat + angled glowing cyan-blue DualSense lightbars along left & right edges
  const tpWell = new THREE.Mesh(tpGeo, F.ps5CoreBlack);
  tpWell.scale.set(1.09, 1.0, 1.07);
  tpWell.position.set(0, 0.0188, -0.0135);
  c.add(tpWell);

  for (const s of [-1, 1]) {
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.0260, 0.0185, -0.0280),
      new THREE.Vector3(s * 0.0242, 0.0188, -0.0135),
      new THREE.Vector3(s * 0.0222, 0.0185, 0.0010),
    ]);
    c.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 12, 0.0015, 8, false), F.ps5LedBlue));
    // Slanted translucent Create & Options micro-pill buttons
    const pill = superBox(0.0036, 0.0042, 0.0095, F.ps5ButtonGlass, 2.4, 2.0, 10, 6);
    pill.position.set(s * 0.0325, 0.0185, -0.0195);
    pill.rotation.y = s * 0.14;
    c.add(pill);
  }

  // Player indicator white LED dot(s) at bottom center of touchpad (1 dot = Player 1, 2 dots = Player 2)
  const pDots = player === 2 ? [-0.0036, 0.0036] : [0];
  for (const px of pDots) c.add(bit(0.0022, 0.0014, 0.0018, F.ps5LedWhite, px, 0.0216, -0.0015));

  // 4) Left D-pad: 4 contoured inward-tilted crystal-clear directional keys
  const dx = -0.050, dz = -0.0065;
  for (const [ox, oz, rx, rz] of [
    [0, -0.0090, 0.18, 0],
    [0, 0.0090, -0.18, 0],
    [-0.0090, 0, 0, -0.18],
    [0.0090, 0, 0, 0.18],
  ]) {
    const k = superBox(0.0072, 0.0052, 0.0072, F.ps5ButtonGlass, 3.0, 2.2, 10, 6);
    k.position.set(dx + ox, 0.0192, dz + oz);
    k.rotation.set(rx, 0, rz);
    c.add(k);
  }

  // 5) Right Action Cluster: 4 crystal-clear glossy domed caps with crisp △ ○ × □ icons
  const bx = 0.050, bz = -0.0065;
  for (const [ox, oz, mat] of [
    [0, -0.0100, F.dsBtnTri],
    [0.0100, 0, F.dsBtnCir],
    [0, 0.0100, F.dsBtnCro],
    [-0.0100, 0, F.dsBtnSqr],
  ]) {
    c.add(cyl(0.0044, 0.0047, 0.0048, F.ps5ButtonGlass, bx + ox, 0.0188, bz + oz, 16));
    const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.0043, 16), mat);
    capTop.rotation.x = -Math.PI / 2;
    capTop.position.set(bx + ox, 0.0214, bz + oz);
    c.add(capTop);
  }

  // 6) Center details: micro speaker grille dots, sculpted PS logo button, mute button & top USB-C port
  for (let i = -2; i <= 2; i++) c.add(bit(0.0012, 0.001, 0.0012, F.ps5TrimBlack, i * 0.0026, 0.0168, 0.0065));
  c.add(cyl(0.0048, 0.0048, 0.0026, F.ps5CoreBlack, 0, 0.0165, 0.0165, 16));
  c.add(bit(0.0075, 0.0018, 0.0024, F.ps5ButtonGlass, 0, 0.0162, 0.0245));
  c.add(bit(0.0095, 0.0038, 0.0025, F.metal, 0, 0.0075, -0.0375));
}

const chairColMat = (F, color) => ({ black: F.chairBlack, grey: F.chairGrey, red: F.chairRed }[color] ?? F.chairRed);

/** Smooth superellipse pillow/cushion mesh with clean pole normals. */
function superBox(w, h, d, mat, pXZ = 4.2, pY = 2.6, segR = 28, segH = 16) {
  const geo = new THREE.SphereGeometry(1, segR, segH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i), uy = pos.getY(i), uz = pos.getZ(i);
    const rXZ = Math.hypot(ux, uz);
    let sx = 0, sz = 0;
    if (rXZ > 1e-6) {
      const cx = ux / rXZ, cz = uz / rXZ;
      const se = Math.pow(Math.pow(Math.abs(cx), pXZ) + Math.pow(Math.abs(cz), pXZ), -1 / pXZ);
      const rad = Math.pow(rXZ, 0.86) * se;
      sx = cx * rad * (w / 2);
      sz = cz * rad * (d / 2);
    }
    const sy = Math.sign(uy) * Math.pow(Math.abs(uy), 1 / pY) * (h / 2);
    pos.setXYZ(i, sx, sy, sz);
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, pos.getY(i) >= 0 ? 1 : -1, 0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function wingChair(g, F, w, d, h, o = {}) {
  // IKEA OSKARSHAMN wing chair:
  //   82 x 86 x 99 cm, seat 54 x 54 cm at 44 cm height, armrests 64 cm,
  //   11 cm natural birch legs (splayed rear legs), curved wrap-around armrests,
  //   wide flared cupped wing-back headrest with horizontal center stitch line.
  const mat = chairColMat(F, o.color ?? 'red');
  const legH = 0.11;
  const seatH = 0.44;
  const armH = Math.min(0.64, h * 0.66);
  const seatW = Math.min(0.54, w * 0.68);
  const seatD = Math.min(0.54, d * 0.65);

  // 4 tapered natural birch wooden legs (front straight, rear splayed backward, flush on floor)
  const backLegLen = (legH + 0.06) / Math.cos(0.40);
  for (const s of [-1, 1]) {
    const fx = s * (w * 0.34);
    g.add(cyl(0.022, 0.016, legH + 0.04, F.birch, fx, (legH + 0.04) / 2, d * 0.34, 14));
    const backLeg = cyl(0.022, 0.015, backLegLen, F.birch, s * (w * 0.31), (backLegLen * Math.cos(0.40)) / 2, -d * 0.32, 14);
    backLeg.rotation.x = -0.40;
    g.add(backLeg);
  }

  // Deep upholstered seat cushion block (front roll down to leg height, top at 44 cm)
  const seatBlockH = seatH - legH;
  const seatMesh = superBox(seatW + 0.02, seatBlockH, seatD + 0.10, mat, 4.4, 3.0);
  seatMesh.position.set(0, legH + seatBlockH / 2, 0.06);
  g.add(seatMesh);

  // Upholstered lower lumbar backrest (between armrests, 44 -> 66 cm)
  const lowerBack = superBox(seatW + 0.06, armH - legH + 0.04, 0.18, mat, 3.8, 2.8);
  lowerBack.position.set(0, legH + (armH - legH) / 2 + 0.02, -d * 0.24);
  lowerBack.rotation.x = -0.18;
  g.add(lowerBack);

  // Curved wrap-around side armrests (64 cm tall, subtly splayed outward like OSKARSHAMN)
  const armThick = Math.max(0.11, (w - seatW) / 2);
  const armSpanH = armH - legH;
  for (const s of [-1, 1]) {
    const arm = superBox(armThick, armSpanH, d * 0.78, mat, 4.0, 2.8);
    arm.position.set(s * (seatW / 2 + armThick * 0.42), legH + armSpanH / 2 + 0.01, -0.02);
    arm.rotation.z = -s * 0.11;
    g.add(arm);
  }

  // Signature wide flared wing-back upper headrest cushion (82 cm wide across wings, up to 99 cm!)
  const wingH = Math.max(0.28, h - armH + 0.01);
  const wingGeo = new THREE.SphereGeometry(1, 36, 20);
  const wp = wingGeo.attributes.position;
  for (let i = 0; i < wp.count; i++) {
    const ux = wp.getX(i), uy = wp.getY(i), uz = wp.getZ(i);
    const rXY = Math.hypot(ux, uy);
    let vx = 0, vy = 0;
    if (rXY > 1e-6) {
      const cx = ux / rXY, cy = uy / rXY;
      const se = Math.pow(Math.pow(Math.abs(cx), 4.2) + Math.pow(Math.abs(cy), 4.2), -1 / 4.2);
      const rad = Math.pow(rXY, 0.86) * se;
      // Flare wider towards the top wings (narrower at waist, full 82 cm at upper corners!)
      const flare = 0.86 + 0.16 * (cy * rad);
      vx = cx * rad * (w / 2) * flare;
      vy = cy * rad * (wingH / 2);
    }
    let vz = Math.sign(uz) * Math.pow(Math.abs(uz), 0.42) * 0.085;
    // Signature horizontal stitch crease across center of upper headrest + gentle forward wing cupping
    const nx = vx / (w / 2);
    const ny = vy / (wingH / 2);
    if (uz > 0) {
      const stitch = Math.exp(-Math.pow((ny - 0.06) / 0.14, 2)) * Math.max(0, 1 - nx * nx * 1.6);
      vz -= 0.018 * stitch;
    }
    // Cup outer wings gently forward (+z) to hug the sitter
    vz += 0.075 * nx * nx;
    wp.setXYZ(i, vx, vy, vz);
  }
  wingGeo.computeVertexNormals();
  const wn = wingGeo.attributes.normal;
  for (let i = 0; i < wn.count; i++) if (Math.hypot(wn.getX(i), wn.getY(i), wn.getZ(i)) < 0.5) wn.setXYZ(i, 0, 0, wp.getZ(i) >= 0 ? 1 : -1);
  const wing = new THREE.Mesh(wingGeo, mat);
  wing.position.set(0, armH + wingH / 2 - 0.025, -d * 0.30);
  wing.rotation.x = -0.22;
  wing.castShadow = wing.receiveShadow = true;
  g.add(wing);
}

function footstoolStorage(g, F, w, d, h, o = {}) {
  // IKEA OSKARSHAMN footstool with storage:
  //   57 x 40 x 42 cm, 3 cm light birch bun feet, rounded upholstered storage body,
  //   domed pillowed lid, and tan leather pull strap on the side.
  const mat = chairColMat(F, o.color ?? 'red');
  const footH = 0.032;
  const lidH = 0.095;
  const bodyH = Math.max(0.15, h - footH - lidH * 0.65);

  // 4 short rounded light birch feet (3 cm)
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.add(cyl(0.026, 0.022, footH + 0.01, F.birch, sx * (w / 2 - 0.065), (footH + 0.01) / 2, sz * (d / 2 - 0.065), 14));
  }
  // Softly rounded upholstered storage body
  const body = superBox(w - 0.01, bodyH, d - 0.01, mat, 4.8, 3.8);
  body.position.y = footH + bodyH / 2;
  g.add(body);
  // Domed pillowed top lid (reaches exact 42 cm overall height)
  const lid = superBox(w, lidH, d, mat, 4.5, 2.4);
  lid.position.y = h - lidH / 2;
  g.add(lid);
  // Signature tan leather pull strap on the side
  g.add(bit(0.008, 0.14, 0.024, F.tanLeather, w / 2 - 0.002, footH + bodyH * 0.62, 0));
}

function wardrobeSliding(g, F, w, d, h, o = {}) {
  // White 2-door sliding wardrobe (117 x 55 x 176 cm):
  //   two equal 56 cm internal bays (49 cm inner depth behind dual sliding tracks),
  //   34 cm bottom compartments with grey fabric storage boxes, 130 cm upper hanging
  //   sections with white clothes rails, hanging clothes & brown bag, and two white
  //   sliding doors with small round white knobs (open: slides both doors to center
  //   matching the reference photo; closed: closes flush across the full width).
  const t = 0.016;
  const plinthH = 0.06;
  const topFascia = 0.05;
  const trackZone = 0.055; // front 5.5 cm reserved for dual sliding door tracks
  const innerD = Math.max(0.3, d - trackZone); // ~49 cm inner depth
  const zBack = -d / 2;
  const zFront = d / 2;
  const innerZ = zBack + innerD / 2;

  // Outer white carcass: sides, top, bottom, plinth, top fascia & back panel
  g.add(box(t, h, d, F.white, -w / 2 + t / 2, h / 2, 0));
  g.add(box(t, h, d, F.white, w / 2 - t / 2, h / 2, 0));
  g.add(box(w - 2 * t, t, d, F.white, 0, h - t / 2, 0));
  g.add(box(w - 2 * t, topFascia, 0.016, F.white, 0, h - t - topFascia / 2, zFront - 0.008));
  g.add(box(w - 2 * t, t, d - 0.006, F.white, 0, plinthH + t / 2, -0.003));
  g.add(box(w - 2 * t, plinthH, 0.018, F.white, 0, plinthH / 2, zFront - 0.012));
  g.add(box(w - 2 * t, h - plinthH - 2 * t, 0.01, F.whiteMatt, 0, plinthH + t + (h - plinthH - 2 * t) / 2, zBack + 0.005));

  // Center vertical divider splitting interior into two equal 56 cm bays
  const innerH = h - plinthH - 2 * t;
  const bayW = (w - 3 * t) / 2;
  const leftX = -w / 2 + t + bayW / 2;
  const rightX = w / 2 - t - bayW / 2;
  g.add(box(t, innerH, innerD, F.white, 0, plinthH + t + innerH / 2, innerZ));

  // Bottom 34 cm shelves + light-grey fabric storage cubes in both bays
  const shelfY = plinthH + t + Math.min(0.34, innerH * 0.24);
  for (const bx of [leftX, rightX]) {
    g.add(box(bayW, t, innerD - 0.01, F.white, bx, shelfY, innerZ));
    // Fabric storage box tucked neatly in each lower compartment
    const boxW = bayW - 0.06, boxH = shelfY - plinthH - t - 0.035, boxD = innerD - 0.06;
    if (boxH > 0.1) g.add(box(boxW, boxH, boxD, F.wardBox, bx, plinthH + t + boxH / 2, innerZ + 0.01));
    // Upper white clothes rail (~162 cm height) + end brackets
    const railY = h - t - topFascia - 0.065;
    g.add(cyl(0.01, 0.01, bayW - 0.01, F.white, bx, railY, innerZ + 0.02, 12).rotateZ(Math.PI / 2));
    for (const sx of [-1, 1]) g.add(bit(0.016, 0.045, 0.024, F.white, bx + sx * (bayW / 2 - 0.01), railY + 0.01, innerZ + 0.02));
  }

  // Hanging garments (blush & soft grey tops on white hangers) + brown leather bag on left shelf
  const railY = h - t - topFascia - 0.065;
  const hangItem = (x, len, mat) => {
    // Hanger hook + white shoulder bar + softly draped hanging garment
    g.add(bit(0.006, 0.06, 0.006, F.metal, x, railY - 0.02, innerZ + 0.02));
    g.add(bit(0.012, 0.025, 0.34, F.white, x, railY - 0.065, innerZ + 0.02));
    g.add(upholBox(0.065, len, 0.38, mat, x, railY - 0.08 - len / 2, innerZ + 0.02, 0.008));
  };
  hangItem(leftX - 0.16, 0.68, F.garmentBlush);
  hangItem(leftX - 0.04, 0.62, F.garmentGrey);
  hangItem(rightX + 0.04, 0.68, F.garmentBlush);
  hangItem(rightX + 0.16, 0.58, F.garmentGrey);
  // Brown leather tote bag resting on the left lower shelf (matching Image 1)
  g.add(upholBox(0.28, 0.24, 0.16, F.leatherBrown, leftX - 0.07, shelfY + t / 2 + 0.12, innerZ + 0.06, 0.015));

  // Two matte white sliding doors on offset front/back tracks with small round white knobs
  const doorW = bayW + t * 1.1; // subtle center overlap when closed
  const doorH = h - plinthH - 2 * t - 0.008;
  const doorY = plinthH + t + 0.004 + doorH / 2;
  const open = !!o.open;
  // Closed: left & right flush; Open: slid neatly to center exposing both bays (like Image 1)
  const leftDoorX = open ? 0.018 : -w / 2 + t + doorW / 2;
  const rightDoorX = open ? -0.018 : w / 2 - t - doorW / 2;
  const backTrackZ = zFront - 0.036;
  const frontTrackZ = zFront - 0.014;

  // Back-track sliding door (right side when closed; slides left-of-center when open)
  g.add(box(doorW, doorH, 0.016, F.white, rightDoorX, doorY, backTrackZ));
  g.add(cyl(0.008, 0.008, 0.014, F.white, rightDoorX + doorW / 2 - 0.032, doorY, backTrackZ + 0.014, 12).rotateX(Math.PI / 2));
  // Front-track sliding door (left side when closed; slides to center when open)
  g.add(box(doorW, doorH, 0.016, F.white, leftDoorX, doorY, frontTrackZ));
  g.add(cyl(0.008, 0.008, 0.014, F.white, leftDoorX - doorW / 2 + 0.032, doorY, frontTrackZ + 0.014, 12).rotateX(Math.PI / 2));
}

function kaiserChair(g, F, w, d, h) {
  // High-detail AndaSeat Kaiser 3 (Regular) in Elegant Maroon PVC Leather + Carbon-Fiber Back:
  //   Seat 52.5 cm wide (30.7 cm inner) x 46.5 cm deep, height 48 cm (range 44.5-51 cm),
  //   Backrest 80 cm tall (53 cm shoulders, 30.5 cm waist) -> ~128 cm total height,
  //   twin glossy-black open harness cutouts, maroon side bolsters, black carbon-fiber
  //   rear shell with white embroidered logos, twin lumbar dials, 4D chrome-post armrests,
  //   multi-tilt frog mechanism with twin paddles + tension knob, matte-black aluminum
  //   5-star wheelbase & 65 mm spoked racing casters.
  const baseR = Math.min(w, d) * 0.475; // ~33 cm radius -> 68-70 cm wheelbase
  const seatH = Math.min(0.48, h * 0.38);
  const wheelR = 0.0325; // 65 mm racing casters
  const hubY = 0.115;

  // ---------------- Matte-black cast aluminum 5-star wheelbase + 65 mm spoked casters
  g.add(cyl(0.044, 0.048, 0.068, F.black, 0, hubY, 0, 24));
  g.add(cyl(0.028, 0.028, 0.035, F.black, 0, hubY - 0.045, 0, 18)); // center piston bottom drop
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.32;
    const arm = new THREE.Group();
    arm.rotation.y = a;
    const armLen = baseR - 0.025;
    // Heavy flat-top cast-aluminum tapered spider leg with raised side ribs
    const s = new THREE.Shape();
    s.moveTo(-0.028, 0.02); s.lineTo(0.028, 0.02);
    s.lineTo(0.019, armLen); s.lineTo(-0.019, armLen); s.closePath();
    const legGeo = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    legGeo.rotateX(Math.PI / 2);
    const leg = new THREE.Mesh(legGeo, F.black);
    leg.position.set(0, hubY + 0.014, 0);
    leg.rotation.x = 0.05;
    leg.castShadow = leg.receiveShadow = true;
    arm.add(leg);
    // 65 mm dual spoked racing caster
    const cz = armLen - 0.014;
    arm.add(cyl(0.014, 0.013, 0.035, F.black, 0, 0.082, cz, 14));
    const hoodGeo = new THREE.CylinderGeometry(wheelR + 0.005, wheelR + 0.005, 0.056, 18, 1, false, -Math.PI * 0.55, Math.PI * 1.1);
    hoodGeo.rotateZ(Math.PI / 2); hoodGeo.rotateX(-Math.PI / 2);
    const hood = new THREE.Mesh(hoodGeo, F.black);
    hood.position.set(0, wheelR + 0.006, cz - 0.006);
    hood.castShadow = true;
    arm.add(hood);
    for (const sx of [-0.018, 0.018]) {
      arm.add(cyl(wheelR, wheelR, 0.015, F.black, sx, wheelR, cz - 0.006, 20).rotateZ(Math.PI / 2));
      arm.add(cyl(wheelR * 0.68, wheelR * 0.68, 0.017, F.graphiteDark, sx, wheelR, cz - 0.006, 16).rotateZ(Math.PI / 2));
      arm.add(cyl(wheelR * 0.24, wheelR * 0.24, 0.019, F.black, sx, wheelR, cz - 0.006, 12).rotateZ(Math.PI / 2));
    }
    g.add(arm);
  }

  // Class-4 hydraulic gas lift column + heavy multi-tilt frog mechanism
  const mechY = seatH - 0.145;
  g.add(cyl(0.028, 0.030, (mechY - hubY) * 0.65, F.black, 0, hubY + (mechY - hubY) * 0.32, 0, 20));
  g.add(cyl(0.018, 0.018, mechY - hubY, F.black, 0, hubY + (mechY - hubY) / 2, 0, 18));
  g.add(box(0.22, 0.068, 0.26, F.black, 0, mechY + 0.03, -0.01));
  // Angled cylindrical tilt-tension knob pointing forward-down
  const knobC = cyl(0.025, 0.021, 0.085, F.black, 0, mechY - 0.025, 0.095, 16);
  knobC.rotation.x = 0.35;
  g.add(knobC);
  // Twin left & right paddle levers under seat
  for (const s of [-1, 1]) {
    g.add(cyl(0.005, 0.005, 0.24, F.black, s * 0.15, mechY + 0.035, 0.04, 8).rotateZ(Math.PI / 2));
    g.add(bit(0.07, 0.016, 0.042, F.black, s * 0.26, mechY + 0.030, 0.04));
  }

  // ---------------- Sculpted maroon racing bucket seat (52.5 cm wide x 50 cm deep)
  const seatW = 0.525, seatD = 0.51, seatThick = 0.11;
  const seatMidY = seatH - seatThick / 2;
  // Flat-crowned 30.7 cm central cushion with generous waterfall front roll
  const centerSeat = superBox(0.35, seatThick, seatD, F.kaiserLeather, 4.4, 2.8, 32, 16);
  centerSeat.position.set(0, seatMidY, 0.03);
  g.add(centerSeat);
  // Two sculpted angled maroon thigh side bolsters (bringing total width to 52.5 cm)
  for (const s of [-1, 1]) {
    const bolster = superBox(0.135, seatThick + 0.032, seatD * 0.94, F.kaiserLeather, 3.6, 2.5, 24, 14);
    bolster.position.set(s * 0.205, seatMidY + 0.018, 0.02);
    bolster.rotation.z = -s * 0.28;
    g.add(bolster);
  }
  // Rear maroon seat apron + tiny black woven AD tag on back
  g.add(box(0.42, 0.075, 0.06, F.kaiserLeather, 0, seatMidY - 0.01, -seatD / 2 + 0.04));
  g.add(bit(0.022, 0.028, 0.004, F.black, 0.10, seatMidY - 0.015, -seatD / 2 + 0.008));

  // ---------------- Heavy-duty 4D armrests (chrome lower post + black stem + wide contoured pads)
  const armH = seatH + 0.185;
  const armX = 0.315;
  for (const s of [-1, 1]) {
    // Under-seat heavy steel mounting bar + elbow
    g.add(box(0.16, 0.020, 0.055, F.black, s * (armX - 0.08), seatMidY - 0.055, 0.0));
    g.add(box(0.038, 0.036, 0.055, F.black, s * armX, seatMidY - 0.048, 0.0));
    // Polished chrome lower telescoping inner post (visible silver band in Images 2 & 5!)
    g.add(box(0.028, 0.095, 0.040, F.metal, s * armX, seatMidY + 0.005, 0.0));
    // Matte-black upper telescoping outer stem + adjustment button
    const upperStemH = armH - (seatMidY + 0.045);
    g.add(box(0.040, upperStemH, 0.052, F.black, s * armX, seatMidY + 0.045 + upperStemH / 2, 0.0));
    g.add(bit(0.018, 0.028, 0.024, F.graphiteDark, s * (armX + 0.018), armH - 0.028, 0.01));
    // Wide contoured 4D PU armrest pad (26 x 9.6 cm)
    const pad = superBox(0.098, 0.036, 0.265, F.black, 4.6, 3.0, 22, 12);
    pad.position.set(s * (armX + 0.005), armH + 0.014, 0.035);
    g.add(pad);
  }

  // ---------------- Side recline hinge covers + recline lever
  for (const s of [-1, 1]) {
    const cover = box(0.042, 0.20, 0.11, F.black, s * 0.258, seatMidY + 0.08, -seatD / 2 + 0.04);
    cover.rotation.x = -0.32;
    g.add(cover);
  }
  g.add(bit(0.022, 0.025, 0.11, F.black, 0.28, seatMidY + 0.01, -0.06)); // recline lever

  // ---------------- Sculpted 80 cm Kaiser 3 Racing Backrest (Maroon Front + Carbon-Fiber Back + Open Harness Holes)
  const backH = Math.max(0.76, h - seatH); // 80 cm tall -> ~128 cm overall height
  const backGroup = new THREE.Group();
  backGroup.position.set(0, seatH - 0.01, -seatD / 2 + 0.04);
  backGroup.rotation.x = -0.10; // subtle natural upright gaming recline

  // Helper: exact Kaiser 3 silhouette shape (width scaled by scaleX, height by scaleY)
  const makeBackOutline = (inset = 0) => {
    const W = (v) => Math.max(0.02, v - inset);
    const H = (v) => Math.max(0.01, v * backH);
    const sh = new THREE.Shape();
    sh.moveTo(-W(0.225), H(0.015));
    // Bottom curve
    sh.quadraticCurveTo(0, H(-0.005) + inset, W(0.225), H(0.015));
    // Right hip bolster -> waist pinch -> flared 53 cm shoulder -> headrest crown
    sh.bezierCurveTo(W(0.252), H(0.10), W(0.245), H(0.24), W(0.224), H(0.38));
    sh.bezierCurveTo(W(0.215), H(0.47), W(0.268), H(0.58), W(0.266), H(0.69));
    sh.bezierCurveTo(W(0.264), H(0.77), W(0.175), H(0.80), W(0.136), H(0.845));
    sh.bezierCurveTo(W(0.116), H(0.91), W(0.105), H(0.985), W(0.068), H(0.996) - inset);
    // Top headrest flat-rounded crown
    sh.quadraticCurveTo(0, H(1.004) - inset, -W(0.068), H(0.996) - inset);
    // Left mirror down
    sh.bezierCurveTo(-W(0.105), H(0.985), -W(0.116), H(0.91), -W(0.136), H(0.845));
    sh.bezierCurveTo(-W(0.175), H(0.80), -W(0.264), H(0.77), -W(0.266), H(0.69));
    sh.bezierCurveTo(-W(0.268), H(0.58), -W(0.215), H(0.47), -W(0.224), H(0.38));
    sh.bezierCurveTo(-W(0.245), H(0.24), -W(0.252), H(0.10), -W(0.225), H(0.015));
    return sh;
  };

  // Helper: angled trapezoid harness cutout path (side = -1 left, +1 right)
  const makeHarnessPath = (side, pad = 0) => {
    const cx = side * 0.140, cy = backH * 0.705;
    const ang = side * 0.44; // angled inward & downward like Images 2-5
    const hwTop = 0.044 + pad, hwBot = 0.036 + pad, hh = 0.025 + pad;
    const local = [
      [-hwTop, hh], [hwTop, hh], [hwBot, -hh], [-hwBot, -hh],
    ];
    const rot = ([x, y]) => {
      const c = Math.cos(ang), sn = Math.sin(ang);
      return new THREE.Vector2(cx + x * c - y * sn, cy + x * sn + y * c);
    };
    const pts = local.map(rot);
    // Smooth rounded trapezoid path (clockwise for holes)
    const p = new THREE.Path();
    const r = 0.008;
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4], prev = pts[(i + 3) % 4];
      const v1 = a.clone().sub(prev).normalize().multiplyScalar(r);
      const v2 = b.clone().sub(a).normalize().multiplyScalar(r);
      const pStart = a.clone().sub(v1), pEnd = a.clone().add(v2);
      if (i === 0) p.moveTo(pStart.x, pStart.y); else p.lineTo(pStart.x, pStart.y);
      p.quadraticCurveTo(a.x, a.y, pEnd.x, pEnd.y);
    }
    p.closePath();
    return p;
  };

  // Subtle ergonomic S-curve bend applied identically to front maroon shell, carbon back, bezels & logos
  const kBend = (x, y) => {
    const t = Math.max(0, Math.min(1, y / backH));
    const lumbar = 0.026 * Math.sin(t * Math.PI * 1.15);
    const cup = 0.022 * Math.pow(x / 0.26, 2) * (1 - 0.5 * Math.max(0, t - 0.75) * 4);
    return lumbar + cup;
  };
  const applyBend = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + kBend(p.getX(i), p.getY(i)));
    geo.computeVertexNormals();
    return geo;
  };

  // 1) Main maroon leather sculpted backrest shell (with real open harness holes)
  const mainShape = makeBackOutline(0);
  mainShape.holes.push(makeHarnessPath(-1, 0), makeHarnessPath(1, 0));
  const mainGeo = applyBend(new THREE.ExtrudeGeometry(mainShape, {
    depth: 0.056, bevelEnabled: true, bevelThickness: 0.020, bevelSize: 0.016, bevelSegments: 4, curveSegments: 16,
  }));
  mainGeo.translate(0, 0, -0.044);
  const mainBack = new THREE.Mesh(mainGeo, F.kaiserLeather);
  mainBack.castShadow = mainBack.receiveShadow = true;
  backGroup.add(mainBack);

  // 2) Inset curved black carbon-fiber rear shell (wrapping back cleanly with maroon edge peeking around)
  const carbonShape = makeBackOutline(0.014);
  carbonShape.holes.push(makeHarnessPath(-1, 0), makeHarnessPath(1, 0));
  const carbonGeo = applyBend(new THREE.ExtrudeGeometry(carbonShape, {
    depth: 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16,
  }));
  // Normalize UVs cleanly onto 0..1 across backrest for crisp uniform carbon twill
  const cuv = carbonGeo.attributes.uv, cp = carbonGeo.attributes.position;
  for (let i = 0; i < cuv.count; i++) cuv.setXY(i, (cp.getX(i) + 0.27) / 0.54, cp.getY(i) / backH);
  carbonGeo.translate(0, 0, -0.068);
  const carbonBack = new THREE.Mesh(carbonGeo, F.kaiserCarbon);
  carbonBack.castShadow = carbonBack.receiveShadow = true;
  backGroup.add(carbonBack);

  // 3) Glossy-black molded harness grommet bezels framing BOTH open holes front-to-back
  for (const s of [-1, 1]) {
    const outerP = makeHarnessPath(s, 0.013);
    const bezelShape = new THREE.Shape(outerP.getPoints(24));
    bezelShape.holes.push(makeHarnessPath(s, -0.001));
    const bzGeo = applyBend(new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.104, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2, curveSegments: 12,
    }));
    bzGeo.translate(0, 0, -0.072);
    const bz = new THREE.Mesh(bzGeo, F.kaiserGloss);
    bz.castShadow = true;
    backGroup.add(bz);
  }

  // 4) Prominent sculpted maroon leather side bolsters hugging the waist & lower ribs
  for (const s of [-1, 1]) {
    const sideBol = superBox(0.095, backH * 0.52, 0.095, F.kaiserLeather, 3.2, 2.4, 20, 16);
    sideBol.position.set(s * 0.202, backH * 0.27, 0.028);
    sideBol.rotation.y = -s * 0.34;
    sideBol.rotation.z = s * 0.04;
    backGroup.add(sideBol);
    // Upper shoulder wing bolster cushion
    const shBol = superBox(0.088, backH * 0.20, 0.070, F.kaiserLeather, 3.0, 2.4, 18, 12);
    shBol.position.set(s * 0.222, backH * 0.68, 0.022);
    shBol.rotation.y = -s * 0.28;
    shBol.rotation.z = -s * 0.26;
    backGroup.add(shBol);
    // Twin circular black lumbar adjustment knobs on left & right lower back edges!
    const dial = cyl(0.024, 0.024, 0.028, F.black, s * 0.256, backH * 0.31, -0.015, 18);
    dial.rotation.z = Math.PI / 2;
    backGroup.add(dial);
  }
  // Tiny black side woven logo tag on right bolster
  backGroup.add(bit(0.005, 0.042, 0.018, F.black, 0.250, backH * 0.37, 0.02));

  // 5) Crisp embroidered white front & back logos contoured cleanly onto the curved surfaces
  if (F.kaiserFrontDecal) {
    const fLogoGeo = new THREE.PlaneGeometry(0.32, backH * 0.90, 14, 24);
    const fp = fLogoGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const lx = fp.getX(i), ly = fp.getY(i) + backH * 0.52;
      fp.setXYZ(i, lx, ly, kBend(lx, ly) + 0.035);
    }
    backGroup.add(new THREE.Mesh(fLogoGeo, F.kaiserFrontDecal));
  }
  if (F.kaiserBackDecal) {
    const bLogoGeo = new THREE.PlaneGeometry(0.34, backH * 0.90, 14, 24);
    bLogoGeo.rotateY(Math.PI);
    const bp = bLogoGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const lx = bp.getX(i), ly = bp.getY(i) + backH * 0.52;
      bp.setXYZ(i, lx, ly, kBend(lx, ly) - 0.079);
    }
    backGroup.add(new THREE.Mesh(bLogoGeo, F.kaiserBackDecal));
  }

  g.add(backGroup);
}

function standingDesk(g, F, w, d, h) {
  // Electric standing desk (120 x 60 x 75 cm):
  //   warm light-oak rounded-corner desktop (2.2 cm thick) with dual cable grommets,
  //   matte-white 2-stage telescoping steel T-legs with flat feet & black levelers,
  //   black LED height-memory control keypad (front-right) and white side hooks.
  const topT = 0.022;
  const zBack = -d / 2;
  const zFront = d / 2;

  // Rounded-corner light-oak desktop (120 x 60 cm, top at y = h = 75 cm)
  const r = 0.032;
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, -d / 2);
  sh.lineTo(w / 2 - r, -d / 2);
  sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  sh.lineTo(w / 2, d / 2 - r);
  sh.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  sh.lineTo(-w / 2 + r, d / 2);
  sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  sh.lineTo(-w / 2, -d / 2 + r);
  sh.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const topGeo = new THREE.ExtrudeGeometry(sh, { depth: topT, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 8 });
  topGeo.rotateX(Math.PI / 2);
  // Normalize desktop UVs so oak grain runs cleanly horizontally along the 120 cm length
  const tuv = topGeo.attributes.uv, tp = topGeo.attributes.position;
  for (let i = 0; i < tuv.count; i++) tuv.setXY(i, (tp.getZ(i) + d / 2) / d, (tp.getX(i) + w / 2) / w);
  const topMesh = new THREE.Mesh(topGeo, F.deskOak);
  topMesh.position.y = h;
  topMesh.castShadow = topMesh.receiveShadow = true;
  g.add(topMesh);

  // Two flush round light-grey cable grommets near rear corners
  for (const s of [-1, 1]) {
    g.add(cyl(0.026, 0.026, 0.004, F.flintanFrame, s * (w / 2 - 0.16), h + 0.002, zBack + 0.09, 18));
  }

  // White powder-coated steel T-legs (2-stage telescoping columns + flat feet + black leveling pads)
  const legX = w / 2 - 0.14;
  const footLen = Math.min(0.56, d - 0.04);
  const footH = 0.020;
  const padH = 0.008;
  const colTop = h - topT - 0.025;
  const colBot = padH + footH;
  const colH = colTop - colBot;
  for (const s of [-1, 1]) {
    const lx = s * legX;
    // Flat horizontal steel T-foot + 2 black rubber leveling pads
    g.add(box(0.068, footH, footLen, F.white, lx, padH + footH / 2, 0));
    for (const sz of [-1, 1]) {
      g.add(cyl(0.018, 0.018, padH, F.black, lx, padH / 2, sz * (footLen / 2 - 0.03), 12));
    }
    // Lower inner telescoping column + upper outer wider column
    const lowH = colH * 0.48;
    const upH = colH - lowH;
    g.add(box(0.056, lowH, 0.046, F.white, lx, colBot + lowH / 2, 0));
    g.add(box(0.068, upH, 0.056, F.white, lx, colBot + lowH + upH / 2, 0));
    // Under-desk white steel top mounting wing bracket
    g.add(box(0.048, 0.026, footLen * 0.86, F.white, lx, h - topT - 0.013, 0));
    // Side white steel headphone / bag hook beneath outer desk edges
    g.add(bit(0.055, 0.008, 0.016, F.white, s * (w / 2 - 0.015), h - topT - 0.028, 0.06));
    g.add(bit(0.008, 0.022, 0.016, F.white, s * (w / 2 + 0.01), h - topT - 0.020, 0.06));
  }
  // Under-desk white central structural crossbar
  g.add(box(legX * 2, 0.036, 0.055, F.white, 0, h - topT - 0.022, 0));

  // Black LED digital height-memory controller keypad mounted under front-right edge
  const ctrlX = w / 2 - 0.24;
  g.add(box(0.115, 0.032, 0.042, F.black, ctrlX, h - topT - 0.018, zFront - 0.018));
  // Subtle LED readout bar & memory button dots on keypad face
  g.add(bit(0.028, 0.010, 0.002, F.white, ctrlX - 0.032, h - topT - 0.018, zFront + 0.004));
  for (let b = 0; b < 4; b++) {
    g.add(bit(0.007, 0.007, 0.002, F.metal, ctrlX + 0.004 + b * 0.014, h - topT - 0.018, zFront + 0.004));
  }

  // ---- Bedroom 2 Realistic Workstation Setup ----
  const deskTopY = h + 0.002;
  if (w >= 1.0 && d >= 0.5) {
    // 1) Warm Saddle-Tan Leather Keyboard & Mouse Mat covering ~75% of the desktop (104 x 52 cm = 75.1%)
    const matW = w * 0.867, matD = d * 0.867, matT = 0.0034, mr = 0.018;
    const matZ = 0.02;
    const ms = new THREE.Shape();
    ms.moveTo(-matW / 2 + mr, -matD / 2);
    ms.lineTo(matW / 2 - mr, -matD / 2);
    ms.quadraticCurveTo(matW / 2, -matD / 2, matW / 2, -matD / 2 + mr);
    ms.lineTo(matW / 2, matD / 2 - mr);
    ms.quadraticCurveTo(matW / 2, matD / 2, matW / 2 - mr, matD / 2);
    ms.lineTo(-matW / 2 + mr, matD / 2);
    ms.quadraticCurveTo(-matW / 2, matD / 2, -matW / 2, matD / 2 - mr);
    ms.lineTo(-matW / 2, -matD / 2 + mr);
    ms.quadraticCurveTo(-matW / 2, -matD / 2, -matW / 2 + mr, -matD / 2);
    const matGeo = new THREE.ExtrudeGeometry(ms, { depth: matT, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 2, curveSegments: 8 });
    matGeo.rotateX(Math.PI / 2);
    const muv = matGeo.attributes.uv, mp = matGeo.attributes.position;
    for (let i = 0; i < muv.count; i++) muv.setXY(i, (mp.getX(i) + matW / 2) / matW, 1 - (mp.getZ(i) + matD / 2) / matD);
    const matMesh = new THREE.Mesh(matGeo, F.tanDeskMat);
    matMesh.position.set(0, deskTopY + matT + 0.0008, matZ);
    matMesh.receiveShadow = true;
    g.add(matMesh);
    const matTopY = deskTopY + matT + 0.0016;

    // 2) Dual Articulating Gas-Spring Monitor Arm + Two 27" 4K Displays with macOS Home Screens
    const hubPos = dualMonitorsWithArm(g, F, w, d, deskTopY, topT);

    // 3) MacBook Pro 16" (M1 Max, Space Grey) centered on the tan leather mat + single USB-C cable to monitors
    const usbPortWorld = macbookPro16(g, F, 0, matTopY, 0.075, 0);

    // Single braided Space-Grey/Black Thunderbolt 4 USB-C cable linking MacBook Pro -> dual monitor arm hub
    const cablePts = [
      usbPortWorld.clone(),
      usbPortWorld.clone().add(new THREE.Vector3(-0.042, -0.002, -0.012)),
      new THREE.Vector3(-0.26, matTopY + 0.0028, -0.065),
      new THREE.Vector3(-0.22, matTopY + 0.0028, -0.215),
      new THREE.Vector3(-0.10, deskTopY + 0.0035, -0.258),
      hubPos.clone(),
    ];
    const usbCable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 36, 0.0026, 8, false), F.ps5TrimBlack);
    usbCable.castShadow = true;
    g.add(usbCable);

    // 4) Studio-grade Logitech MX Master 3S Mouse (Graphite) to the right of the centered MacBook Pro
    mxMaster3S(g, F, 0.315, matTopY, 0.115, -0.08);
  }
}

/** Realistic dual gas-spring monitor arm clamped to desk rear + two 27" 4K monitors with macOS desktops. */
function dualMonitorsWithArm(parent, F, deskW, deskD, deskTopY, topT) {
  const grp = new THREE.Group();
  parent.add(grp);

  const zBack = -deskD / 2;
  const poleZ = zBack + 0.032;
  const monCy = deskTopY + 0.445; // bottom bezel at +27 cm above desk (clean gap above open 16" MacBook Pro)

  // Heavy-duty steel C-clamp bolted tightly around the rear edge of the oak desktop
  grp.add(box(0.11, 0.012, 0.095, F.armMatteBlack, 0, deskTopY + 0.006, poleZ + 0.005));
  grp.add(box(0.105, topT + 0.072, 0.014, F.armMatteBlack, 0, deskTopY - (topT + 0.056) / 2, zBack - 0.008));
  grp.add(box(0.095, 0.012, 0.085, F.armMatteBlack, 0, deskTopY - topT - 0.058, poleZ));
  grp.add(cyl(0.006, 0.006, 0.060, F.silverAlum, 0, deskTopY - topT - 0.032, poleZ + 0.01, 12));
  grp.add(cyl(0.022, 0.022, 0.010, F.armMatteBlack, 0, deskTopY - topT - 0.068, poleZ + 0.01, 14));

  // Central machined vertical mounting column + dual collar hubs + rear USB-C/DisplayPort dock hub
  const poleH = 0.27;
  grp.add(cyl(0.0185, 0.0185, poleH, F.armMatteBlack, 0, deskTopY + 0.012 + poleH / 2, poleZ, 22));
  grp.add(cyl(0.0205, 0.0205, 0.012, F.silverAlum, 0, deskTopY + 0.012 + poleH + 0.004, poleZ, 22));
  // Compact single-cable USB-C hub strapped cleanly behind the pole base
  const hubY = deskTopY + 0.045;
  grp.add(box(0.068, 0.022, 0.030, F.spaceGreyAlum, 0, hubY, poleZ + 0.026));

  // Two 27" 16:9 4K Monitors (59.77 x 33.62 cm active display, 60.8 x 35.0 cm outer aluminum chassis)
  const diag = 27 * 0.0254;
  const scrW = diag * 0.8716;
  const scrH = diag * 0.4903;
  const bz = 0.0055, chin = 0.010;
  const monW = scrW + bz * 2;
  const monH = scrH + bz + chin;
  const monAngle = 0.13; // subtle 7.5° cockpit wrap inward
  const monZ = -0.175;
  const monOffsetX = (monW / 2) * Math.cos(monAngle) + 0.003;

  for (const s of [-1, 1]) {
    const mx = s * monOffsetX;
    const yaw = -s * monAngle;

    // Collar ring on central pole
    const collarY = deskTopY + 0.145 + (s > 0 ? 0.044 : 0);
    grp.add(cyl(0.026, 0.026, 0.038, F.armMatteBlack, 0, collarY, poleZ, 20));
    grp.add(cyl(0.0275, 0.0275, 0.005, F.silverAlum, 0, collarY + 0.018, poleZ, 20));

    // Articulating lower aluminum arm: pole -> elbow joint behind monitor
    const pPole = new THREE.Vector3(s * 0.022, collarY, poleZ);
    const pElbow = new THREE.Vector3(s * 0.255, collarY + 0.065, zBack + 0.015);
    const pWrist = new THREE.Vector3(mx - Math.sin(yaw) * 0.042, monCy, monZ - Math.cos(yaw) * 0.042);

    const addArmLink = (a, b, r, mat) => {
      const dir = b.clone().sub(a);
      const len = dir.length();
      const mid = a.clone().addScaledVector(dir, 0.5);
      const link = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, len, 14), mat);
      link.position.copy(mid);
      link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      link.castShadow = link.receiveShadow = true;
      grp.add(link);
    };

    // Lower arm + brushed silver side accent + machined elbow joint
    addArmLink(pPole, pElbow, 0.015, F.armMatteBlack);
    grp.add(cyl(0.020, 0.020, 0.046, F.armMatteBlack, pElbow.x, pElbow.y, pElbow.z, 18));
    grp.add(cyl(0.015, 0.015, 0.050, F.silverAlum, pElbow.x, pElbow.y, pElbow.z, 18));
    // Upper gas-spring arm (slightly thicker contoured hydraulic cylinder) + VESA wrist swivel joint
    addArmLink(pElbow, pWrist, 0.0165, F.armMatteBlack);
    grp.add(cyl(0.017, 0.017, 0.038, F.silverAlum, pWrist.x, pWrist.y, pWrist.z, 16));

    // Sleek black display cable tucked cleanly along the monitor arm from hub -> monitor rear
    const armCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.018, hubY, poleZ + 0.022),
      new THREE.Vector3(s * 0.032, collarY - 0.016, poleZ + 0.010),
      pElbow.clone().add(new THREE.Vector3(0, -0.022, 0.012)),
      pWrist.clone().add(new THREE.Vector3(0, -0.045, 0.008)),
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(armCable, 24, 0.0026, 8, false), F.black));

    // 27" Monitor Assembly (local +z faces user)
    const m = new THREE.Group();
    m.position.set(mx, monCy, monZ);
    m.rotation.y = yaw;
    grp.add(m);

    // Steel VESA 100x100 bracket plate + 4 machined corner screws bolted to monitor rear
    m.add(box(0.115, 0.115, 0.007, F.armMatteBlack, 0, 0, -0.029));
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      m.add(cyl(0.004, 0.004, 0.006, F.silverAlum, sx * 0.048, sy * 0.048, -0.033, 10).rotateX(Math.PI / 2));
    }

    // Tapered anodized aluminum rear enclosure + slim dark chassis rim
    m.add(box(monW * 0.86, monH * 0.78, 0.016, F.spaceGreyAlum, 0, 0, -0.017));
    m.add(box(monW + 0.003, monH + 0.003, 0.011, F.silverAlum, 0, 0, -0.006));
    m.add(box(monW, monH, 0.012, F.tvChassis, 0, 0, -0.005));

    // Ultra-thin edge-to-edge black glass bezel + subtle brushed silver chin accent
    const scrCy = (chin - bz) / 2;
    m.add(bit(monW, bz, 0.002, F.black, 0, monH / 2 - bz / 2, 0.0018));
    m.add(bit(monW, chin, 0.0024, F.black, 0, -monH / 2 + chin / 2, 0.0018));
    m.add(bit(bz, scrH, 0.002, F.black, -monW / 2 + bz / 2, scrCy, 0.0018));
    m.add(bit(bz, scrH, 0.002, F.black, monW / 2 - bz / 2, scrCy, 0.0018));
    m.add(bit(monW, 0.0022, 0.003, F.silverAlum, 0, -monH / 2 + 0.001, 0.0022));

    // Crisp luminous macOS desktop screen plane (left primary / right extended)
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), s < 0 ? F.macScreenLeft : F.macScreenRight);
    screen.position.set(0, scrCy, 0.0025);
    m.add(screen);
  }

  return new THREE.Vector3(-0.032, hubY, poleZ + 0.028);
}

/** Realistic MacBook Pro 16" (M1 Max, Space Grey, 35.6 x 24.8 x 1.68 cm); returns world-local USB-C plug pos. */
function macbookPro16(parent, F, cx, baseY, cz, yaw = 0) {
  const mb = new THREE.Group();
  mb.position.set(cx, baseY, cz);
  mb.rotation.y = yaw;
  parent.add(mb);

  const W = 0.356, D = 0.248, footH = 0.0018, baseH = 0.0112, lidT = 0.0048;

  // 4 circular low-profile black rubber feet flush on the tan leather desk mat
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    mb.add(cyl(0.011, 0.011, footH, F.ps5TrimBlack, sx * (W / 2 - 0.026), footH / 2, sz * (D / 2 - 0.024), 14));
  }

  // Sculpted Space Grey CNC aluminum unibody lower chassis (rounded corners)
  const rr = 0.014;
  const bs = new THREE.Shape();
  bs.moveTo(-W / 2 + rr, -D / 2); bs.lineTo(W / 2 - rr, -D / 2);
  bs.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + rr);
  bs.lineTo(W / 2, D / 2 - rr); bs.quadraticCurveTo(W / 2, D / 2, W / 2 - rr, D / 2);
  bs.lineTo(-W / 2 + rr, D / 2); bs.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - rr);
  bs.lineTo(-W / 2, -D / 2 + rr); bs.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + rr, -D / 2);
  const baseGeo = new THREE.ExtrudeGeometry(bs, { depth: baseH - 0.002, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 8 });
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, F.spaceGreyAlum);
  baseMesh.position.y = footH + baseH - 0.001;
  baseMesh.castShadow = baseMesh.receiveShadow = true;
  mb.add(baseMesh);

  const deckY = footH + baseH + 0.0002;

  // Iconic all-black anodized keyboard well + scissor-switch key grid (6 rows)
  const kw = 0.278, kd = 0.112, kz = -0.044;
  mb.add(bit(kw, 0.0012, kd, F.ps5CoreBlack, 0, deckY + 0.0004, kz));
  const cols = 14, rows = 6;
  const cellW = (kw - 0.012) / cols, cellD = (kd - 0.010) / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      if (r === rows - 1 && k >= 4 && k <= 9) {
        if (k === 4) mb.add(bit(cellW * 5.85, 0.0018, cellD * 0.80, F.ps5TrimBlack, -kw / 2 + 0.006 + cellW * 6.95, deckY + 0.0012, kz - kd / 2 + 0.005 + (r + 0.5) * cellD));
        continue;
      }
      mb.add(bit(cellW * 0.86, 0.0018, cellD * 0.80, F.ps5TrimBlack, -kw / 2 + 0.006 + (k + 0.5) * cellW, deckY + 0.0012, kz - kd / 2 + 0.005 + (r + 0.5) * cellD));
    }
  }
  // Left & right perforated 6-speaker grille bands flanking the keyboard
  for (const s of [-1, 1]) {
    mb.add(bit(0.024, 0.0008, kd * 0.96, F.graphiteDark, s * (kw / 2 + 0.018), deckY + 0.0003, kz));
  }
  // Large precision Force Touch glass trackpad (16.0 x 10.0 cm) + front thumb scoop
  mb.add(bit(0.160, 0.0008, 0.098, F.graphite, 0, deckY + 0.0003, 0.068));
  mb.add(bit(0.072, 0.0028, 0.004, F.graphiteDark, 0, deckY - 0.0012, D / 2 - 0.001));

  // Side ports: MagSafe 3 + 2x Thunderbolt 4 USB-C on left; HDMI + USB-C + SDXC on right
  mb.add(bit(0.003, 0.0036, 0.015, F.ps5CoreBlack, -W / 2 - 0.0005, footH + baseH * 0.52, -0.088));
  mb.add(bit(0.003, 0.0032, 0.009, F.ps5CoreBlack, -W / 2 - 0.0005, footH + baseH * 0.52, -0.062));
  mb.add(bit(0.003, 0.0032, 0.009, F.ps5CoreBlack, -W / 2 - 0.0005, footH + baseH * 0.52, -0.044));
  mb.add(bit(0.003, 0.0040, 0.016, F.ps5CoreBlack, W / 2 + 0.0005, footH + baseH * 0.52, -0.078));
  mb.add(bit(0.003, 0.0032, 0.009, F.ps5CoreBlack, W / 2 + 0.0005, footH + baseH * 0.52, -0.054));
  mb.add(bit(0.003, 0.0026, 0.022, F.ps5CoreBlack, W / 2 + 0.0005, footH + baseH * 0.52, -0.028));

  // Machined aluminum Thunderbolt 4 USB-C connector plug inserted into rear-left USB-C port!
  const plugZ = -0.062, plugY = footH + baseH * 0.52;
  mb.add(bit(0.018, 0.0062, 0.011, F.silverAlum, -W / 2 - 0.009, plugY, plugZ));
  mb.add(bit(0.011, 0.0052, 0.007, F.ps5TrimBlack, -W / 2 - 0.022, plugY, plugZ));

  // Rear black hinge clutch + Open 16.2" Liquid Retina XDR Display Lid (108° ergonomic open angle)
  mb.add(box(W * 0.72, 0.0085, 0.011, F.ps5CoreBlack, 0, deckY + 0.0025, -D / 2 + 0.006));
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, deckY + 0.003, -D / 2 + 0.005);
  lidPivot.rotation.x = -0.28; // leans back 16° from vertical (106° open)
  mb.add(lidPivot);

  const lidH = D - 0.004;
  const lidMesh = box(W, lidH, lidT, F.spaceGreyAlum, 0, lidH / 2, 0);
  lidPivot.add(lidMesh);
  // Glossy black display glass border + iconic centered camera Notch + glowing macOS XDR screen
  lidPivot.add(bit(W - 0.004, lidH - 0.004, 0.0012, F.black, 0, lidH / 2, lidT / 2 + 0.0005));
  const scrW = W - 0.014, scrH = lidH - 0.022;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), F.macScreenLeft);
  scr.position.set(0, lidH / 2 + 0.003, lidT / 2 + 0.0015);
  lidPivot.add(scr);
  // Iconic MacBook Pro top camera notch
  lidPivot.add(bit(0.032, 0.0075, 0.0012, F.black, 0, lidH / 2 + 0.003 + scrH / 2 - 0.0035, lidT / 2 + 0.002));
  // Mirror-dark Apple emblem on the Space Grey aluminum lid back
  if (F.macAppleDecal) {
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.044), F.macAppleDecal);
    logo.rotation.y = Math.PI;
    logo.position.set(0, lidH / 2, -lidT / 2 - 0.0008);
    lidPivot.add(logo);
  }

  // Return local-to-desk position of the USB-C plug tail so the braided cable connects seamlessly
  const localTail = new THREE.Vector3(-W / 2 - 0.027, plugY, plugZ);
  localTail.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  localTail.add(new THREE.Vector3(cx, baseY, cz));
  return localTail;
}

/** Machined knurled stainless-steel wheel (for MX Master 3S MagSpeed & horizontal thumb wheels). */
function knurledWheel(r, width, teeth, matSteel, matDark) {
  const w = new THREE.Group();
  // Core brushed steel drum + dark machined center ring groove
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, width, 24), matSteel);
  core.rotation.z = Math.PI / 2;
  core.castShadow = true;
  w.add(core);
  const groove = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, width * 0.14, 24), matDark);
  groove.rotation.z = Math.PI / 2;
  w.add(groove);
  // Crisp radial machined knurl teeth around the circumference
  const toothGeo = new THREE.BoxGeometry(width * 0.92, r * 0.14, (2 * Math.PI * r) / (teeth * 2.1));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, matSteel);
    t.position.set(0, Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94);
    t.rotation.x = a;
    w.add(t);
  }
  return w;
}

/** Studio-grade sculpted Logitech MX Master 3S wireless mouse (Graphite, 12.5 x 8.4 x 5.1 cm, facing -z).
 *  Matches Krystian Porabik's MX Master 3S reference render:
 *   - two-tone satin titanium-gunmetal lower skirt/chin & sculpted thumb-wheel brow alcove
 *   - matte charcoal rubberized ergonomic palm hump + sculpted concave wavy-rippled thumb cradle
 *   - cantilevered split left/right click paddles with recessed scroll slot + subtle "logi" logo
 *   - machined knurled stainless-steel MagSpeed scroll wheel & horizontal thumb wheel + glowing green LED. */
function mxMaster3S(parent, F, cx, baseY, cz, yaw = 0) {
  const ms = new THREE.Group();
  ms.position.set(cx, baseY, cz);
  ms.rotation.y = yaw;
  parent.add(ms);

  const L = 0.125;

  // 1) Continuous matte-charcoal rubberized upper palm hump + concave wavy-rippled thumb saddle
  //    u in [-1, 1] (-1 = outer left thumb wing edge, +1 = right pinky edge)
  //    v in [-1, 1] (-1 = front nose at -z, +1 = rear palm heel at +z)
  const evalRubberShell = (u, v, isTop) => {
    const front = (1 - v) * 0.5; // 1 = front (-z), 0 = rear (+z)
    const rear = 1 - front;
    // Asymmetric MX Master 3S planform: wide flared thumb wing on the left (-u) around mid/rear,
    // tapered rounded nose at front (-z), smooth ergonomic heel at rear (+z)
    const thumbFlare = u < 0 ? Math.pow(Math.max(0, Math.sin(Math.pow(rear, 0.85) * Math.PI * 0.95)), 1.35) * 0.0175 : 0;
    const halfRight = 0.033 * Math.sin(Math.pow(front, 0.76) * Math.PI * 0.92 + 0.14);
    const halfLeft = 0.032 * Math.sin(Math.pow(front, 0.80) * Math.PI * 0.92 + 0.12) + thumbFlare;
    const x = u < 0 ? u * Math.max(0.012, halfLeft) : u * Math.max(0.012, halfRight);
    const z = v * (L / 2);
    if (!isTop) return [x * 0.94, 0.0022, z * 0.95];

    // Iconic tall spine peaking around u = -0.18, v = +0.08 (5.1 cm tall), sloping down right & rear
    const spineZ = Math.sin(Math.pow(front, 0.72) * Math.PI);
    const archH = 0.0495 * Math.pow(Math.max(0, spineZ), 0.78);
    // Cross-section across u: steeply carved concave thumb hollow on left (u < -0.25), smooth rounded right side
    let profX;
    if (u >= -0.22) {
      const tR = (u + 0.22) / 1.22; // 0 at ridge -> 1 at right pinky edge
      profX = Math.pow(Math.max(0.02, 1 - Math.pow(tR, 2.05)), 0.56);
    } else {
      const tL = (-0.22 - u) / 0.78; // 0 at ridge -> 1 at outer left thumb wing tip
      // Steep concave ergonomic scoop plunging down into flat-ish flared thumb platform!
      const scoop = Math.pow(Math.max(0, 1 - tL), 2.15);
      const wingLip = 0.095 * Math.sin(Math.pow(rear, 0.85) * Math.PI);
      profX = Math.max(wingLip, scoop);
    }
    let y = 0.0038 + archH * profX;

    // Sculpted flowing horizontal-diagonal wave ripples directly in the concave thumb rubber cradle!
    if (u < -0.28) {
      const maskU = Math.sin(Math.min(1, (-0.28 - u) / 0.68) * Math.PI);
      const maskV = Math.sin(Math.max(0, Math.min(1, (v + 0.45) / 1.25)) * Math.PI);
      const wave = Math.sin((z * 430) + (x * 260)) * 0.0011 * maskU * maskV;
      y += wave;
    }
    return [x, y, z];
  };
  ms.add(curvedShell(36, 36, (u, v) => evalRubberShell(u, v, true), (u, v) => evalRubberShell(u, v, false), F.mxGraphite));

  // 2) Two-Tone Satin Titanium-Gunmetal Lower Chassis Skirt, Front Chin & Thumb-Wheel Brow Alcove!
  //    (The unmistakable metallic chassis frame seen wrapping the front/side in Krystian's render)
  const evalSkirt = (u, v, isTop) => {
    const front = (1 - v) * 0.5;
    const rear = 1 - front;
    const thumbFlare = u < 0 ? Math.pow(Math.max(0, Math.sin(Math.pow(rear, 0.85) * Math.PI * 0.95)), 1.35) * 0.0185 : 0;
    const halfRight = 0.0338 * Math.sin(Math.pow(front, 0.76) * Math.PI * 0.92 + 0.14);
    const halfLeft = 0.0328 * Math.sin(Math.pow(front, 0.80) * Math.PI * 0.92 + 0.12) + thumbFlare;
    const x = u < 0 ? u * Math.max(0.012, halfLeft) : u * Math.max(0.012, halfRight);
    const z = v * (L / 2) * 1.008;
    // Lower skirt band rising higher along the front-left side up into the thumb-wheel brow!
    const browLift = (u < -0.15 && v < 0.25 && v > -0.65)
      ? Math.sin(((v + 0.65) / 0.90) * Math.PI) * Math.min(1, (-0.15 - u) / 0.45) * 0.024
      : 0;
    const hTop = 0.0075 + 0.0065 * front + browLift;
    return [x, isTop ? hTop : 0.0006, z];
  };
  ms.add(curvedShell(28, 28, (u, v) => evalSkirt(u, v, true), (u, v) => evalSkirt(u, v, false), F.mxTitanium));

  // Recessed satin-titanium thumb-wheel brow bay + overhanging dark brow hood + glowing green LED strip
  const alcove = superBox(0.014, 0.014, 0.036, F.mxTitanium, 3.0, 2.4, 14, 8);
  alcove.position.set(-0.023, 0.0355, -0.002);
  alcove.rotation.z = 0.25;
  ms.add(alcove);
  // Subtle overhanging matte dark brow lip curving smoothly over the titanium alcove
  const brow = superBox(0.013, 0.006, 0.038, F.mxGraphite, 3.2, 2.2, 14, 6);
  brow.position.set(-0.021, 0.0435, -0.002);
  brow.rotation.set(0.14, 0.06, 0.26);
  ms.add(brow);

  // 3) Cantilevered Split Left & Right Matte Click Paddles (clean crisp geometry sloping to front tip!)
  const makePaddle = (side) => {
    // side: -1 = left click (wider, sweeps back past wheel), +1 = right click
    const pEval = (u, v, isTop) => {
      const tX = (u + 1) * 0.5; // 0 = inner seam, 1 = outer edge
      const tZ = (v + 1) * 0.5; // 0 = front tip (-z = -0.062), 1 = rear join (z = -0.004)
      const xInner = side > 0 ? 0.0012 : -0.0012;
      // Carve clean straight rectangular notch around MagSpeed wheel (z in [-0.044, -0.014])
      const inSlot = tZ > 0.24 && tZ < 0.78 ? 0.0062 : 0;
      const x0 = xInner + side * inSlot;
      const maxW = side < 0 ? (0.021 + 0.007 * tZ) : (0.025 + 0.006 * tZ);
      const x = x0 + side * tX * (maxW - inSlot);
      const z = -0.0615 + tZ * 0.058;
      // Smooth ergonomic slope from low beveled nose (1.5 cm) up to tall mid-ridge (4.5 cm)
      const slopeY = 0.0145 + Math.pow(tZ, 0.86) * 0.0295 - (side > 0 ? tX * 0.0075 : tX * 0.0015);
      return [x, slopeY + (isTop ? 0.0028 : 0), z];
    };
    return curvedShell(12, 16, (u, v) => pEval(u, v, true), (u, v) => pEval(u, v, false), F.mxPaddle);
  };
  ms.add(makePaddle(-1));
  ms.add(makePaddle(1));

  // Crisp subtle "logi" emblem on the rear-left click paddle (matching reference render)
  if (F.mxLogiDecal) {
    const logi = new THREE.Mesh(new THREE.PlaneGeometry(0.013, 0.0065), F.mxLogiDecal);
    logi.rotation.set(-Math.PI / 2 + 0.34, 0, Math.PI);
    logi.position.set(-0.014, 0.0425, -0.013);
    ms.add(logi);
  }

  // Dark recessed center scroll well + angled Mode-Shift button directly behind the MagSpeed wheel
  ms.add(bit(0.0115, 0.009, 0.032, F.ps5CoreBlack, 0, 0.0265, -0.029));
  const modeBtn = bit(0.0052, 0.0038, 0.011, F.ps5CoreBlack, 0, 0.0432, -0.005);
  modeBtn.rotation.x = 0.25;
  ms.add(modeBtn);

  // 4) Machined Knurled Stainless-Steel MagSpeed Scroll Wheel (top center)
  const magWheel = knurledWheel(0.0115, 0.0078, 24, F.mxSteel, F.ps5CoreBlack);
  magWheel.position.set(0, 0.0325, -0.030);
  ms.add(magWheel);

  // 5) Machined Knurled Stainless-Steel Horizontal Thumb Wheel (inside left titanium brow alcove)
  const thumbWheel = knurledWheel(0.0064, 0.0175, 20, F.mxSteel, F.ps5CoreBlack);
  thumbWheel.rotation.set(0, Math.PI / 2, 0.18);
  thumbWheel.position.set(-0.0255, 0.0355, -0.006);
  ms.add(thumbWheel);

  // Elongated soft-green glowing battery status LED tucked right behind the thumb wheel inside the alcove
  const led = bit(0.0022, 0.0018, 0.0055, F.mxLedGreen, -0.0272, 0.0372, 0.008);
  led.rotation.x = -0.22;
  ms.add(led);

  // Two curved matte-black Forward / Back thumb buttons directly underneath the thumb wheel
  for (const bz of [-0.011, 0.004]) {
    const tb = superBox(0.0042, 0.0038, 0.0115, F.ps5CoreBlack, 2.8, 2.2, 10, 6);
    tb.position.set(-0.0285, 0.0268, bz);
    tb.rotation.z = 0.35;
    ms.add(tb);
  }

  // Subtle thumb gesture button dash on the outer flared thumb-rest platform
  ms.add(bit(0.0018, 0.0012, 0.0065, F.ps5CoreBlack, -0.039, 0.0085, 0.006));

  // Recessed front USB-C charging port under the nose split with bright silver oval rim
  ms.add(bit(0.0115, 0.0062, 0.005, F.ps5CoreBlack, 0, 0.0085, -L / 2 + 0.002));
  ms.add(bit(0.0088, 0.0036, 0.003, F.mxSteel, 0, 0.0085, -L / 2 + 0.0006));
  ms.add(bit(0.0065, 0.0018, 0.003, F.ps5CoreBlack, 0, 0.0085, -L / 2 + 0.0002));
}

function storklintaSixDrawer(g, F, w, d, h) {
  // IKEA STORKLINTA chest of 6 drawers, dark brown oak effect:
  //   140 x 50 x 75 cm, low recessed feet + split bottom plinth, overhanging flush top,
  //   2 columns x 3 rows = 6 handleless drawers with recessed horizontal finger-pull grooves.
  const footH = 0.010;
  const plinthH = 0.044;
  const topT = 0.020;
  const sideT = 0.018;
  const zFront = d / 2;

  // Low recessed dark feet
  for (const sx of [-1, 0, 1]) {
    for (const sz of [-1, 1]) {
      g.add(bit(0.036, footH, 0.036, F.black, sx * (w / 2 - 0.04), footH / 2, sz * (d / 2 - 0.04)));
    }
  }
  // Dark brown oak carcass: flush top cap, side panels, recessed backing behind finger grooves, split plinth
  const bodyY0 = footH;
  const bodyH = h - footH - topT;
  g.add(box(w, topT, d, F.darkOak, 0, h - topT / 2, 0));
  g.add(box(sideT, bodyH, d - 0.008, F.darkOak, -w / 2 + sideT / 2, bodyY0 + bodyH / 2, -0.004));
  g.add(box(sideT, bodyH, d - 0.008, F.darkOak, w / 2 - sideT / 2, bodyY0 + bodyH / 2, -0.004));
  g.add(box(w - 2 * sideT, bodyH, d - 0.036, F.darkOakShadow, 0, bodyY0 + bodyH / 2, -0.016));
  const halfW = w / 2 - 0.004;
  for (const s of [-1, 1]) {
    g.add(box(halfW - 0.002, plinthH, 0.018, F.darkOak, s * (halfW / 2 + 0.001), bodyY0 + plinthH / 2, zFront - 0.011));
  }

  // 2 columns x 3 rows of handleless dark brown oak drawers with recessed top finger-pull channels
  const drawAreaY0 = bodyY0 + plinthH + 0.005;
  const drawAreaH = h - topT - drawAreaY0;
  const slotH = drawAreaH / 3;
  const grooveH = 0.022;
  for (const s of [-1, 1]) {
    const cx = s * (halfW / 2 + 0.001);
    for (let row = 0; row < 3; row++) {
      const y0 = drawAreaY0 + row * slotH;
      const faceH = slotH - grooveH;
      // Recessed dark shadow finger-pull groove along top edge of each drawer
      g.add(bit(halfW - 0.006, grooveH, 0.022, F.darkOakShadow, cx, y0 + faceH + grooveH / 2, zFront - 0.022));
      // Flush dark brown oak drawer front
      g.add(box(halfW - 0.003, faceH - 0.002, 0.018, F.darkOak, cx, y0 + faceH / 2, zFront - 0.010));
    }
  }
}

const BUILDERS = {
  'bookcase-glass': bookcaseGlass,
  'shoe-cabinet': shoeCabinet,
  'coat-stand': coatStand,
  'gym-bench': gymBench,
  'sofa-chaise': sofaChaise,
  'rug-stripe': rugStripe,
  'rug-round': rugRound,
  'rug-shaggy': rugShaggy,
  'nest-tables': nestTables,
  'tv-bench': tvBench,
  fridge,
  nightstand,
  'ottoman-bed': ottomanBed,
  'wardrobe-radmanso': wardrobeRadmanso,
  'wardrobe-sliding': wardrobeSliding,
  'chest-storklinta': storklintaChest,
  'chest-storklinta-6': storklintaSixDrawer,
  'chest-5drawer': chestFiveDrawer,
  'floor-lamp-barlast': barlastLamp,
  'desk-micke-tall': mickeDeskTall,
  'desk-standing': standingDesk,
  'chair-flintan': flintanChair,
  'chair-kaiser3': kaiserChair,
  'whiteboard-rolling': rollingWhiteboard,
  'tv-stand-aframe': tvStandAFrame,
  'wing-chair': wingChair,
  'footstool-storage': footstoolStorage,
  plant: (g, F, w, d, h, o, id) => plant(g, F, w, d, h, { seed: id, ...o }),
};

/** Build one item (origin = footprint centre on the floor, +z = front). */
export function buildFurniture(def, F) {
  const g = new THREE.Group();
  g.name = def.name;
  (BUILDERS[def.type] ?? ((gg) => gg.add(box(def.w, def.h, def.d, F.white, 0, def.h / 2, 0))))(g, F, def.w, def.d, def.h, def.opts ?? {}, def.id ?? '');
  return g;
}

/** Rugs lie under other furniture, so they never count as collisions. */
export const isRug = (def) => def.type.startsWith('rug');

/** Footprint as local rectangles [x0, z0, x1, z1] (L-shape for the chaise sofa). */
export function footprintParts(def) {
  const { w, d } = def;
  if (def.type === 'sofa-chaise' && def.opts?.mode !== 'bed') {
    const md = Math.min(def.opts?.mainDepth ?? 0.9, d), cw = Math.min(def.opts?.chaiseW ?? 0.85, w * 0.6), side = def.opts?.chaiseSide ?? 1;
    const parts = [[-w / 2, -d / 2, w / 2, -d / 2 + md]];
    if (d > md + 0.01) parts.push(side > 0 ? [w / 2 - cw, -d / 2 + md, w / 2, d / 2] : [-w / 2, -d / 2 + md, -w / 2 + cw, d / 2]);
    return parts;
  }
  return [[-w / 2, -d / 2, w / 2, d / 2]];
}

/** Place a built item in the world. pos = [x, z] (plan coords), rot = radians about y. */
export function poseItem(obj, pos, rot) {
  obj.position.set(pos[0], 0.004, pos[1]);
  obj.rotation.y = rot;
}
