/**
 * walk.js — first-person walkthrough mode inside the 3D flat.
 *
 * Moves the camera at eye level (standing 1.65 m or seated 1.12 m) with
 * smoothed acceleration, subtle natural head-bobbing while walking,
 * wall/counter collision sliding, click-on-floor walking, drag-to-look,
 * optional pointer lock, and an interior ceiling that appears in walk mode.
 */
import * as THREE from 'three';
import { pointInPoly, wallFootprints } from './flat.js';

const ORBIT_FOV = 42;
const WALK_FOV = 68;
const EYE_STAND = 1.65;
const EYE_SIT = 1.12;
const WALK_SPEED = 1.6;
const FAST_SPEED = 2.8;
const TURN_SPEED = 1.9;
const WALL_RADIUS = 0.20;
const COUNTER_RADIUS = 0.18;

// Clear standing spots & look-at targets inside each room
const ROOM_SPOTS = {
  lounge:  { pos: [2.15, 4.05],  look: [3.15, 2.35] },
  kitchen: { pos: [3.25, 0.05],  look: [3.55, -0.95] },
  hall:    { pos: [0.67, 4.40],  look: [0.67, 0.50] },
  bed1:    { pos: [-0.85, 0.95], look: [-2.70, -0.14] },
  bed2:    { pos: [0.66, -1.05], look: [0.30, -3.10] },
  bath:    { pos: [-0.45, 3.85], look: [-1.40, 4.25] },
  ensuite: { pos: [-1.08, 2.38], look: [-1.18, 3.15] },
  storage: { pos: [1.65, -0.10], look: [1.75, 0.30] },
};

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Push a 2D circle [x, z] of radius r out of polygon `poly`. */
function pushOutOfPoly(pos, r, poly) {
  let bestDistSq = Infinity, bestX = pos[0], bestZ = pos[1];
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = l2 > 1e-12 ? clamp(((pos[0] - ax) * dx + (pos[1] - az) * dz) / l2, 0, 1) : 0;
    const cx = ax + t * dx, cz = az + t * dz;
    const d2 = (pos[0] - cx) ** 2 + (pos[1] - cz) ** 2;
    if (d2 < bestDistSq) { bestDistSq = d2; bestX = cx; bestZ = cz; }
  }
  const inside = pointInPoly(pos, poly);
  const dist = Math.sqrt(bestDistSq);
  if (inside) {
    // Push outward past the nearest edge
    const nx = dist > 1e-6 ? (bestX - pos[0]) / dist : 0;
    const nz = dist > 1e-6 ? (bestZ - pos[1]) / dist : 1;
    pos[0] = bestX + nx * r;
    pos[1] = bestZ + nz * r;
    return true;
  }
  if (dist < r && dist > 1e-8) {
    const push = (r - dist) / dist;
    pos[0] += (pos[0] - bestX) * push;
    pos[1] += (pos[1] - bestZ) * push;
    return true;
  }
  return false;
}

/** Build a thin blocker polygon across the front door opening so the player stays indoors. */
function entranceBlocker(plan) {
  for (const w of plan.walls) {
    const o = w.openings.find((q) => q.id === 'entrance');
    if (!o) continue;
    const { O, u, n, t } = w;
    const a = o.s - o.w / 2 - 0.05, b = o.s + o.w / 2 + 0.05;
    const at = (s, side) => [O[0] + u[0] * s + n[0] * side * t / 2, O[1] + u[1] * s + n[1] * side * t / 2];
    return [at(a, -1), at(b, -1), at(b, 1), at(a, 1)];
  }
  return null;
}

export function createWalker({ scene, camera, renderer, controls, host, plan, getFloors, onEnter, onExit, onRoomChange }) {
  const $ = (s) => document.querySelector(s);
  const bar = $('#walkBar');
  const roomBadge = $('#wkRoom');
  const lockBtn = $('#wkLock');

  // ------------------------------------------------------------- ceiling
  const ceilingGeo = new THREE.ShapeGeometry(new THREE.Shape(plan.outline.inner.map(([x, z]) => new THREE.Vector2(x, -z))));
  ceilingGeo.rotateX(-Math.PI / 2);
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xf7f6f2, roughness: 0.95, metalness: 0,
    emissive: 0xffffff, emissiveIntensity: 0.09, side: THREE.DoubleSide,
  });
  const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
  ceiling.position.y = plan.heights.ceiling - 0.002;
  ceiling.castShadow = false;
  ceiling.receiveShadow = false;
  ceiling.visible = false;
  ceiling.name = 'WalkCeiling';
  scene.add(ceiling);

  // Subtle floor ring shown when click-walking to a destination
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.16, 32),
    new THREE.MeshBasicMaterial({ color: 0x2f8fbf, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.015;
  targetRing.visible = false;
  targetRing.renderOrder = 12;
  scene.add(targetRing);

  // 3D life-size translucent person preview shown while dragging the man icon
  const dropPreview = new THREE.Group();
  const prevMat = new THREE.MeshStandardMaterial({
    color: 0x2f8fbf, emissive: 0x1a5b7a, emissiveIntensity: 0.45,
    transparent: true, opacity: 0.78, roughness: 0.4,
  });
  const prevRing = new THREE.Mesh(
    new THREE.RingGeometry(0.20, 0.27, 36),
    new THREE.MeshBasicMaterial({ color: 0x2f8fbf, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  );
  prevRing.rotation.x = -Math.PI / 2;
  prevRing.position.y = 0.02;
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), prevMat);
  pHead.position.y = 1.60;
  const pBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.48, 8, 16), prevMat);
  pBody.position.y = 1.12;
  const pLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.80, 16), prevMat);
  pLegs.position.y = 0.42;
  dropPreview.add(prevRing, pHead, pBody, pLegs);
  dropPreview.visible = false;
  scene.add(dropPreview);

  // ----------------------------------------------------------- obstacles
  const wallObstacles = wallFootprints(plan).map((w) => ({ poly: w.poly, r: WALL_RADIUS }));
  const entPoly = entranceBlocker(plan);
  if (entPoly) wallObstacles.push({ poly: entPoly, r: WALL_RADIUS });
  const counterObstacles = plan.fixtures
    .filter((f) => f.type === 'worktop')
    .map((f) => ({ poly: f.poly, r: COUNTER_RADIUS }));
  const obstacles = [...wallObstacles, ...counterObstacles];

  function resolvePosition(next, prev) {
    const p = [next[0], next[1]];
    for (let iter = 0; iter < 4; iter++) {
      let hit = false;
      for (const o of obstacles) if (pushOutOfPoly(p, o.r, o.poly)) hit = true;
      if (!hit) break;
    }
    if (!pointInPoly(p, plan.outline.inner)) return [prev[0], prev[1]];
    return p;
  }

  function stepMove(dx, dz) {
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-6) return;
    const steps = Math.max(1, Math.ceil(dist / 0.07));
    for (let i = 0; i < steps; i++) {
      const prev = [pos[0], pos[1]];
      pos = resolvePosition([pos[0] + dx / steps, pos[1] + dz / steps], prev);
    }
  }

  function roomAt(p) {
    return plan.rooms.find((r) => pointInPoly(p, r.poly)) ?? null;
  }

  // --------------------------------------------------------------- state
  let active = false;
  let pos = ROOM_SPOTS.lounge.pos.slice();
  let yaw = yawTo(pos, ROOM_SPOTS.lounge.look);
  let pitch = -0.04;
  let vel = [0, 0];
  let eyeTarget = EYE_STAND;
  let eyeY = EYE_STAND;
  let walkPhase = 0;
  let bobAmp = 0;
  let walkTarget = null;
  let transition = null;
  let currentRoomId = null;
  const keys = new Set();

  function yawTo(from, to) {
    return Math.atan2(-(to[0] - from[0]), -(to[1] - from[1]));
  }

  function updateRoomBadge() {
    const r = roomAt(pos);
    const id = r?.id ?? null;
    if (id !== currentRoomId) {
      currentRoomId = id;
      roomBadge.textContent = r ? r.name : 'Inside flat';
      onRoomChange?.(id);
    }
  }

  function applyCamera() {
    const bobY = Math.sin(walkPhase * 2) * 0.022 * bobAmp;
    const sway = Math.cos(walkPhase) * 0.008 * bobAmp;
    const rx = Math.cos(yaw), rz = -Math.sin(yaw); // camera right vector
    camera.position.set(pos[0] + rx * sway, eyeY + bobY, pos[1] + rz * sway);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitch, yaw, 0);
  }

  function setPosture(mode) {
    eyeTarget = mode === 'sit' ? EYE_SIT : EYE_STAND;
    document.querySelectorAll('[data-posture]').forEach((b) => b.classList.toggle('active', b.dataset.posture === mode));
  }

  // ------------------------------------------------------- enter / exit
  function startTransition(targetPos, targetYaw, targetPitch = -0.03, ms = 600) {
    const curEuler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    transition = {
      p0: camera.position.clone(),
      p1: new THREE.Vector3(targetPos[0], eyeTarget, targetPos[1]),
      y0: curEuler.y,
      y1: curEuler.y + wrapAngle(targetYaw - curEuler.y),
      x0: clamp(curEuler.x, -1.4, 1.4),
      x1: targetPitch,
      f0: camera.fov,
      f1: WALK_FOV,
      start: performance.now(),
      ms,
    };
    pos = targetPos.slice();
    yaw = targetYaw;
    pitch = targetPitch;
    vel = [0, 0];
    walkTarget = null;
    targetRing.visible = false;
  }

  function enter(roomId = null) {
    if (active) {
      if (roomId) goToRoom(roomId);
      return;
    }
    active = true;
    keys.clear();
    onEnter?.();
    ceiling.visible = true;
    bar.hidden = false;
    document.body.classList.add('walk-mode');
    setPosture('stand');
    eyeY = EYE_STAND;

    const spot = ROOM_SPOTS[roomId] ?? ROOM_SPOTS.lounge;
    const targetYaw = yawTo(spot.pos, spot.look);
    startTransition(spot.pos, targetYaw, -0.04, 650);
    currentRoomId = null;
    updateRoomBadge();
  }

  /** Drop directly into first-person walk mode at any [x, z] inside the flat. */
  function enterAt(dropPos, lookTarget = null) {
    const safe = resolvePosition(dropPos, ROOM_SPOTS.lounge.pos);
    const r = roomAt(safe);
    let look = lookTarget;
    if (!look) {
      // Face toward the room's focal look point (or room centre if away from it)
      const spot = r ? ROOM_SPOTS[r.id] : null;
      if (spot && Math.hypot(spot.look[0] - safe[0], spot.look[1] - safe[1]) > 0.35) look = spot.look;
      else if (r && Math.hypot(r.label[0] - safe[0], r.label[1] - safe[1]) > 0.25) look = r.label;
      else look = [safe[0], safe[1] - 1];
    }
    const targetYaw = yawTo(safe, look);
    if (!active) {
      active = true;
      keys.clear();
      onEnter?.();
      ceiling.visible = true;
      bar.hidden = false;
      document.body.classList.add('walk-mode');
      setPosture('stand');
      eyeY = EYE_STAND;
    }
    startTransition(safe, targetYaw, -0.04, 620);
    currentRoomId = null;
    updateRoomBadge();
  }

  function exit({ flyHome = true } = {}) {
    if (!active) return;
    active = false;
    keys.clear();
    transition = null;
    walkTarget = null;
    targetRing.visible = false;
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
    ceiling.visible = false;
    bar.hidden = true;
    document.body.classList.remove('walk-mode');
    host.classList.remove('walk-looking');

    camera.rotation.order = 'XYZ';
    camera.fov = ORBIT_FOV;
    camera.updateProjectionMatrix();
    // Place OrbitControls target ahead of camera so transitions are clean
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    controls.target.copy(camera.position).addScaledVector(fwd, 2.5);
    controls.target.y = 0.3;
    onExit?.({ flyHome });
  }

  function goToRoom(roomId) {
    const r = plan.rooms.find((x) => x.id === roomId);
    if (!r) return;
    const spot = ROOM_SPOTS[roomId] ?? { pos: r.label, look: [r.label[0], r.label[1] - 1] };
    if (!active) { enter(roomId); return; }
    startTransition(spot.pos, yawTo(spot.pos, spot.look), -0.04, 520);
    updateRoomBadge();
  }

  // --------------------------------------------------------- UI wiring
  document.querySelectorAll('[data-posture]').forEach((b) => b.addEventListener('click', () => setPosture(b.dataset.posture)));
  $('#wkExit')?.addEventListener('click', () => exit({ flyHome: true }));
  lockBtn?.addEventListener('click', () => {
    if (!active) return;
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
    else renderer.domElement.requestPointerLock?.();
  });
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === renderer.domElement;
    lockBtn?.classList.toggle('active', locked);
    if (lockBtn) lockBtn.textContent = locked ? 'Unlock mouse' : 'Mouse look';
  });

  // ----------------------------------------- draggable Pegman (man icon)
  const pegBtn = $('#pegman'), pegGhost = $('#pegmanGhost'), pegHint = $('#pegmanHint');
  let pegDrag = null;
  pegBtn?.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || active) return;
    e.preventDefault();
    e.stopPropagation();
    pegDrag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lastX: e.clientX, moved: false, drop: null };
    controls.enabled = false;
    document.body.classList.add('pegman-dragging');
  });
  window.addEventListener('pointermove', (e) => {
    if (!pegDrag || e.pointerId !== pegDrag.id) return;
    if (!pegDrag.moved && Math.hypot(e.clientX - pegDrag.x0, e.clientY - pegDrag.y0) > 6) {
      pegDrag.moved = true;
      pegGhost.hidden = false;
    }
    if (!pegDrag.moved) return;
    const tilt = clamp((e.clientX - pegDrag.lastX) * 1.4, -22, 22);
    pegDrag.lastX = e.clientX;
    pegGhost.style.left = `${e.clientX}px`;
    pegGhost.style.top = `${e.clientY}px`;
    pegGhost.style.transform = `translate(-50%, -82%) rotate(${tilt.toFixed(1)}deg)`;

    const hit = pickFloor(e);
    if (hit && pointInPoly([hit.x, hit.z], plan.outline.inner)) {
      const safe = resolvePosition([hit.x, hit.z], [hit.x, hit.z]);
      const r = roomAt(safe);
      pegDrag.drop = safe;
      dropPreview.position.set(safe[0], 0.004, safe[1]);
      dropPreview.visible = true;
      pegGhost.classList.add('valid');
      pegGhost.classList.remove('invalid');
      pegHint.textContent = r ? `Drop in ${r.name}` : 'Drop here';
    } else {
      pegDrag.drop = null;
      dropPreview.visible = false;
      pegGhost.classList.remove('valid');
      pegGhost.classList.add('invalid');
      pegHint.textContent = 'Drag over a room';
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (!pegDrag || e.pointerId !== pegDrag.id) return;
    const { moved, drop } = pegDrag;
    pegDrag = null;
    pegGhost.hidden = true;
    dropPreview.visible = false;
    document.body.classList.remove('pegman-dragging');
    if (!moved) {
      enter(); // simple click enters walk mode
    } else if (drop) {
      enterAt(drop); // dropped on a room -> enter walk mode right there
    } else {
      controls.enabled = true;
    }
  });

  // ------------------------------------------------------------- input
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickFloor(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(getFloors(), false);
    return hits[0]?.point ?? null;
  }

  let drag = null;
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!active || e.button !== 0 || document.pointerLockElement === renderer.domElement) return;
    transition = null;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
    host.classList.add('walk-looking');
  });

  window.addEventListener('pointermove', (e) => {
    if (!active) return;
    if (document.pointerLockElement === renderer.domElement) {
      transition = null;
      yaw -= e.movementX * 0.0024;
      pitch = clamp(pitch - e.movementY * 0.0024, -1.25, 1.25);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 5) drag.moved = true;
    // Street-View-style drag: dragging right pulls the scene right
    yaw += dx * 0.0042;
    pitch = clamp(pitch + dy * 0.0036, -1.25, 1.25);
  });

  window.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasClick = !drag.moved;
    drag = null;
    host.classList.remove('walk-looking');
    if (active && wasClick && e.target === renderer.domElement) {
      const hit = pickFloor(e);
      if (hit && pointInPoly([hit.x, hit.z], plan.outline.inner)) {
        const clamped = resolvePosition([hit.x, hit.z], pos);
        walkTarget = clamped;
        targetRing.position.set(clamped[0], 0.015, clamped[1]);
        targetRing.visible = true;
      }
    }
  });

  // Scroll wheel steps smoothly forward/backward along facing direction
  renderer.domElement.addEventListener('wheel', (e) => {
    if (!active) return;
    e.preventDefault();
    transition = null;
    walkTarget = null;
    targetRing.visible = false;
    const step = clamp(-e.deltaY * 0.0028, -0.35, 0.35);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    vel[0] += fx * step * 6;
    vel[1] += fz * step * 6;
  }, { passive: false });

  const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']);
  window.addEventListener('keydown', (e) => {
    if (!active || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input:not([type="checkbox"]), textarea, select')) return;
    const k = e.key.toLowerCase();
    if (MOVE_KEYS.has(k)) {
      keys.add(k);
      if (k !== 'shift') {
        transition = null;
        walkTarget = null;
        targetRing.visible = false;
      }
      e.preventDefault();
      e.stopPropagation();
    } else if (k === 'c') {
      setPosture(eyeTarget === EYE_STAND ? 'sit' : 'stand');
      e.preventDefault();
      e.stopPropagation();
    } else if (k === 'escape') {
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      else exit({ flyHome: true });
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
  });
  const cancelPegDrag = () => {
    if (!pegDrag) return;
    pegDrag = null;
    pegGhost.hidden = true;
    dropPreview.visible = false;
    document.body.classList.remove('pegman-dragging');
    if (!active) controls.enabled = true;
  };
  window.addEventListener('pointercancel', cancelPegDrag);
  window.addEventListener('blur', () => { keys.clear(); drag = null; host.classList.remove('walk-looking'); cancelPegDrag(); });

  // -------------------------------------------------------------- update
  function update(dt) {
    if (!active) return;

    // Smooth entry / room-jump transition
    if (transition) {
      const k = Math.min(1, (performance.now() - transition.start) / transition.ms);
      const e = ease(k);
      camera.position.lerpVectors(transition.p0, transition.p1, e);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(
        THREE.MathUtils.lerp(transition.x0, transition.x1, e),
        THREE.MathUtils.lerp(transition.y0, transition.y1, e),
        0,
      );
      camera.fov = THREE.MathUtils.lerp(transition.f0, transition.f1, e);
      camera.updateProjectionMatrix();
      if (k === 1) {
        transition = null;
        camera.fov = WALK_FOV;
        camera.updateProjectionMatrix();
      }
      return;
    }

    // Keyboard turning (Q / E)
    const turn = (keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0);
    if (turn) yaw += turn * TURN_SPEED * dt;

    // Desired walking velocity
    const fwdIn = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const rightIn = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let tx = 0, tz = 0;

    if (fwdIn || rightIn) {
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      let mx = fx * fwdIn + rx * rightIn;
      let mz = fz * fwdIn + rz * rightIn;
      const mlen = Math.hypot(mx, mz);
      if (mlen > 1e-6) {
        const spd = keys.has('shift') ? FAST_SPEED : WALK_SPEED;
        tx = (mx / mlen) * spd;
        tz = (mz / mlen) * spd;
      }
    } else if (walkTarget) {
      const dx = walkTarget[0] - pos[0], dz = walkTarget[1] - pos[1];
      const dist = Math.hypot(dx, dz);
      if (dist < 0.14) {
        walkTarget = null;
        targetRing.visible = false;
      } else {
        const spd = Math.min(WALK_SPEED, dist * 3.5);
        tx = (dx / dist) * spd;
        tz = (dz / dist) * spd;
        // Subtle pulse on the floor ring
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
        targetRing.scale.set(pulse, pulse, 1);
      }
    }

    // Smooth velocity damping
    const blend = 1 - Math.exp(-12 * dt);
    vel[0] += (tx - vel[0]) * blend;
    vel[1] += (tz - vel[1]) * blend;

    const prevX = pos[0], prevZ = pos[1];
    stepMove(vel[0] * dt, vel[1] * dt);
    const moved = Math.hypot(pos[0] - prevX, pos[1] - prevZ);
    const actualSpeed = dt > 1e-4 ? moved / dt : 0;

    // Cancel click-to-walk if blocked by a wall
    if (walkTarget && actualSpeed < 0.08 && Math.hypot(tx, tz) > 0.3) {
      walkTarget = null;
      targetRing.visible = false;
    }

    // Smooth standing / seated eye height
    eyeY += (eyeTarget - eyeY) * (1 - Math.exp(-10 * dt));

    // Gentle natural footsteps head-bobbing (only while moving and standing)
    const bobGoal = eyeTarget > 1.3 ? clamp(actualSpeed / WALK_SPEED, 0, 1.2) : 0;
    bobAmp += (bobGoal - bobAmp) * (1 - Math.exp(-10 * dt));
    if (actualSpeed > 0.03) walkPhase += actualSpeed * dt * 3.8;

    applyCamera();
    updateRoomBadge();
  }

  return {
    enter,
    enterAt,
    exit,
    goToRoom,
    update,
    setPosture,
    syncCeiling: (fullHeight) => { ceiling.visible = active && fullHeight; },
    isActive: () => active,
    getPosition: () => pos.slice(),
  };
}
