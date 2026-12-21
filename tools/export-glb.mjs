#!/usr/bin/env node
/**
 * export-glb.mjs — writes the 3D flat as glTF binary files using the same
 * builder as the web viewer (js/flat.js):
 *   model/flat.glb            walls, doors, windows, kitchen, bathrooms, finishes
 *   model/flat-furnished.glb  the same plus your lounge furniture (default layout;
 *                             the viewer's download button saves your own arrangement)
 * Open them in Blender, Windows 3D Viewer, macOS Preview/Reality Composer, etc.
 *
 * Usage: node tools/export-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import * as THREE from 'three';
import { buildFlat } from '../js/flat.js';
import { buildFurniture, createFurnitureMaterials, poseItem } from '../js/furniture.js';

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
  const { root } = buildFlat(plan, { doorOpenness: 0 });
  if (furnished) {
    const F = createFurnitureMaterials(), furn = new THREE.Group();
    furn.name = 'Furniture';
    for (const def of plan.furniture ?? []) { const o = buildFurniture(def, F); poseItem(o, def.pos, def.rot); o.visible = !def.opts?.hidden; furn.add(o); }
    root.add(furn);
  }
  root.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true });
  const out = path.join(ROOT, 'model', file);
  fs.writeFileSync(out, Buffer.from(glb));
  console.log(`Wrote ${path.relative(ROOT, out)} (${(glb.byteLength / 1024).toFixed(0)} KB)`);
}
