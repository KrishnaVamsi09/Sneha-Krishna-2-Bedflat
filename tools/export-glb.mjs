#!/usr/bin/env node
/**
 * export-glb.mjs — writes the 3D flat as glTF binary files using the same
 * builder as the web viewer (js/flat.js):
 *   model/flat.glb            walls, doors, windows, kitchen, bathrooms, finishes
 *   model/flat-furnished.glb  the same plus your furniture (default layout), with Bedroom 1
 *                             and Bedroom 2 dressed in their default styles (the viewer's
 *                             download button saves your own arrangement and chosen styles)
 * Open them in Blender, Windows 3D Viewer, macOS Preview/Reality Composer, etc.
 *
 * Usage: node tools/export-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import * as THREE from 'three';
import { buildFlat, createMaterials } from '../js/flat.js';
import { buildFurniture, createFurnitureMaterials, poseItem } from '../js/furniture.js';
import { SET as LOUNGE } from '../js/lounge-styles.js';
import { SET as BED1 } from '../js/bedroom-styles.js';
import { SET as BED2 } from '../js/office-styles.js';

const SETS = [LOUNGE, BED1, BED2]; // room styles (see js/styler.js)

// GLTFExporter's binary mode reads Blobs through FileReader, which Node lacks.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => { this.result = buf; this.onload?.({ target: this }); this.onloadend?.({ target: this }); });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(buf).toString('base64')}`;
      this.onload?.({ target: this }); this.onloadend?.({ target: this });
    });
  }
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/plan.json'), 'utf8'));
fs.mkdirSync(path.join(ROOT, 'model'), { recursive: true });

for (const [file, furnished] of [['flat.glb', false], ['flat-furnished.glb', true]]) {
  // the furnished model shows the bedrooms in the viewer's default styles
  const M = createMaterials(), finishes = plan.rooms.map((r) => r.finish);
  if (furnished) {
    for (const set of SETS.filter((s) => s.paint)) {
      const room = plan.rooms.find((r) => r.id === set.room), mats = set.paint.materials();
      M[set.paint.finish.default] = mats.wall;
      M[set.paint.finish.TL] = mats.feature;
      if (room && !room.finish) room.finish = { ...set.paint.finish };
      set.paint.apply(set.defaultStyle, true);
    }
  }
  const { root } = buildFlat(plan, { doorOpenness: 0, materials: M });
  plan.rooms.forEach((r, i) => { r.finish = finishes[i]; });
  if (furnished) {
    const F = createFurnitureMaterials(), furn = new THREE.Group();
    furn.name = 'Furniture';
    const poseOf = (type) => { const d = plan.furniture.find((f) => f.type === type); return d ? { pos: d.pos, rot: d.rot, w: d.w, d: d.d, h: d.h, def: d } : null; };
    const styleOverrides = plan.styleOverrides ?? {};
    const items = SETS.flatMap((set) => set.styleItems(plan, poseOf).filter((d) => d.opts.style === set.defaultStyle)).map((f) => {
      const s = styleOverrides[f.id];
      if (!s) return f;
      const out = { ...f, opts: { ...f.opts } };
      if (Array.isArray(s.p)) out.pos = s.p.slice();
      if (typeof s.r === 'number') out.rot = s.r;
      if (s.w && s.d && s.h) { out.w = s.w; out.d = s.d; out.h = s.h; }
      if (typeof s.hidden === 'boolean') out.opts.hidden = s.hidden;
      return out;
    });
    const owner = (def) => (def.opts?.styleOf ? SETS.find((s) => s.room === def.opts.styleOf) : SETS.find((s) => s.dresses(def)));
    for (const def of [...(plan.furniture ?? []), ...items]) {
      const set = owner(def);
      const o = set ? set.build(def, F, set.defaultStyle, buildFurniture) : buildFurniture(def, F);
      poseItem(o, def.pos, def.rot);
      o.visible = !def.opts?.hidden;
      furn.add(o);
    }
    root.add(furn, ...SETS.map((set) => set.decor(plan, set.defaultStyle, { poseOf, F })));
  }
  root.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true });
  const out = path.join(ROOT, 'model', file);
  fs.writeFileSync(out, Buffer.from(glb));
  console.log(`Wrote ${path.relative(ROOT, out)} (${(glb.byteLength / 1024).toFixed(0)} KB)`);
}
