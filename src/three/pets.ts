import * as THREE from 'three';
import type { PetMood } from '../game/types';
import { geo, mesh, pivot, toon } from './toon';

/** Seconds per bite while eating. The feeding director uses the same value to sync crumbs and sounds. */
export const BITE_PERIOD = 0.46;

type Kind = 'rabbit' | 'cow' | 'chick';

interface Fidget {
  name: string;
  t: number;
  dur: number;
}

interface AnimState {
  t: number;
  mt: number;
  mood: PetMood;
  blink: number;
  blinkT: number;
  look: THREE.Vector3 | null;
  lookYaw: number;
  lookPitch: number;
  fidget: Fidget | null;
  nextFidget: number;
}

/** Named animation pivots of a procedural pet. The pet faces +Z and stands on y = 0. */
export interface PetRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Object3D[];
  ears: THREE.Group[];
  legs: THREE.Group[];
  wings: THREE.Group[];
  tail?: THREE.Group;
  /** Scaled on Y to open (rabbit). */
  mouth?: THREE.Object3D;
  /** Rotated on X to open (cow lower lip, chick lower beak). */
  jaw?: THREE.Group;
  nose?: THREE.Object3D;
  kind: Kind;
  height: number;
  /** How far in front of the root the mouth is (used to stop at the bowl). */
  mouthForward: number;
  anim: AnimState;
  onEvent?: (event: string) => void;
}

const S = geo.sphere;

function eye(pos: [number, number, number], r: number) {
  return pivot(pos, mesh(S(), '#2E2520', [0, 0, 0], r), mesh(S(10), '#FFFFFF', [r * 0.35, r * 0.4, r * 0.75], r * 0.32));
}

function blush(pos: [number, number, number], r: number) {
  const m = new THREE.Mesh(S(12), toon('#F7A1A1', { opacity: 0.75 }));
  m.position.set(...pos);
  m.scale.set(r, r * 0.6, r * 0.3);
  return m;
}

function newRig(kind: Kind, height: number, mouthForward: number): PetRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  return {
    root,
    body,
    head: new THREE.Group(),
    eyes: [],
    ears: [],
    legs: [],
    wings: [],
    kind,
    height,
    mouthForward,
    anim: { t: Math.random() * 10, mt: 0, mood: 'idle', blink: 2, blinkT: 0, look: null, lookYaw: 0, lookPitch: 0, fidget: null, nextFidget: 2 + Math.random() * 2 },
  };
}

export function buildRabbit(): PetRig {
  const r = newRig('rabbit', 0.9, 0.42);
  const W = '#FFFBF5', B = '#B98058', P = '#F6B5B5';
  r.body.add(
    mesh(S(), W, [0, 0.32, -0.05], [0.34, 0.31, 0.4]),
    mesh(S(), B, [0.06, 0.45, -0.14], [0.27, 0.2, 0.27]),
    mesh(S(), W, [0, 0.27, 0.16], [0.24, 0.22, 0.2]),
    mesh(S(), W, [0.18, 0.07, -0.06], [0.11, 0.07, 0.2]),
    mesh(S(), W, [-0.18, 0.07, -0.06], [0.11, 0.07, 0.2]),
  );
  for (const side of [-1, 1]) {
    const paw = pivot([side * 0.11, 0.16, 0.2], mesh(S(), W, [0, -0.1, 0.06], [0.07, 0.06, 0.09]));
    r.legs.push(paw);
    r.body.add(paw);
  }
  r.tail = pivot([0, 0.32, -0.44], mesh(S(), W, [0, 0, 0], 0.1));
  r.body.add(r.tail);

  const h = pivot([0, 0.52, 0.2]);
  h.add(
    mesh(S(), W, [0, 0.13, 0.05], [0.27, 0.25, 0.25]),
    mesh(S(), W, [0.1, 0.05, 0.2], [0.11, 0.09, 0.1]),
    mesh(S(), W, [-0.1, 0.05, 0.2], [0.11, 0.09, 0.1]),
    blush([0.17, 0.06, 0.22], 0.05),
    blush([-0.17, 0.06, 0.22], 0.05),
  );
  r.nose = pivot([0, 0.1, 0.3], mesh(S(), P, [0, 0, 0], [0.04, 0.03, 0.03]));
  r.mouth = pivot([0, 0.005, 0.275], mesh(S(10), '#7A4E4E', [0, 0, 0], [0.028, 0.03, 0.014]), mesh(geo.box(), '#FFFFFF', [0, 0.014, 0.008], [0.022, 0.014, 0.006]));
  h.add(r.nose, r.mouth);
  const eL = eye([-0.11, 0.17, 0.25], 0.045), eR = eye([0.11, 0.17, 0.25], 0.045);
  h.add(eL, eR);
  r.eyes.push(eL, eR);
  for (const side of [-1, 1]) {
    const outer = side > 0 ? B : W;
    const ear = pivot([side * 0.09, 0.33, 0], mesh(geo.capsule(), outer, [0, 0.2, 0], [0.13, 0.28, 0.07]), mesh(geo.capsule(), P, [0, 0.2, 0.03], [0.07, 0.2, 0.03]));
    h.add(ear);
    r.ears.push(ear);
  }
  r.head = h;
  r.body.add(h);
  return r;
}

export function buildCow(): PetRig {
  const r = newRig('cow', 1.2, 0.72);
  const C = '#F6E7CC', B = '#8B5A3C', P = '#F4B7A6', HOOF = '#5A4636';
  r.body.add(
    mesh(S(), C, [0, 0.62, 0], [0.36, 0.3, 0.5]),
    mesh(S(), B, [0.24, 0.68, 0.08], [0.14, 0.13, 0.17]),
    mesh(S(), B, [-0.2, 0.72, -0.2], [0.17, 0.13, 0.19]),
    mesh(S(), B, [0.05, 0.86, -0.24], [0.16, 0.07, 0.15]),
  );
  for (const [x, z] of [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.28], [0.18, -0.28]]) {
    const leg = pivot([x, 0.46, z], mesh(geo.cylinder(), C, [0, -0.2, 0], [0.08, 0.4, 0.08]), mesh(geo.cylinder(), HOOF, [0, -0.42, 0], [0.09, 0.08, 0.09]));
    r.legs.push(leg);
    r.body.add(leg);
  }
  r.tail = pivot([0, 0.76, -0.47], mesh(geo.cylinder(), C, [0, -0.17, 0], [0.025, 0.35, 0.025]), mesh(S(), B, [0, -0.36, 0], [0.05, 0.08, 0.05]));
  r.body.add(r.tail);

  const h = pivot([0, 0.84, 0.4]);
  h.add(
    mesh(S(), C, [0, 0.1, 0.08], [0.26, 0.24, 0.25]),
    mesh(S(), B, [0.11, 0.18, 0.27], [0.12, 0.12, 0.06]),
    mesh(geo.cone(), '#F3E3B5', [0.11, 0.33, 0.05], [0.035, 0.08, 0.035]),
    mesh(geo.cone(), '#F3E3B5', [-0.11, 0.33, 0.05], [0.035, 0.08, 0.035]),
  );
  r.nose = pivot([0, 0.01, 0.27], mesh(S(), P, [0, 0, 0], [0.2, 0.13, 0.13]), mesh(S(10), '#7A4E3E', [0.06, 0.03, 0.12], 0.022), mesh(S(10), '#7A4E3E', [-0.06, 0.03, 0.12], 0.022));
  r.jaw = pivot([0, -0.06, 0.24], mesh(S(), '#E9A694', [0, -0.03, 0.08], [0.15, 0.06, 0.1]), mesh(S(10), '#6B3A33', [0, 0.005, 0.13], [0.09, 0.015, 0.03]));
  h.add(r.nose, r.jaw);
  const eL = eye([-0.11, 0.18, 0.3], 0.045), eR = eye([0.11, 0.18, 0.31], 0.045);
  h.add(eL, eR);
  r.eyes.push(eL, eR);
  for (const side of [-1, 1]) {
    const ear = pivot([side * 0.23, 0.17, 0.05], mesh(S(), C, [side * 0.08, 0, 0], [0.12, 0.055, 0.07]), mesh(S(), P, [side * 0.09, 0, 0.03], [0.07, 0.03, 0.03]));
    h.add(ear);
    r.ears.push(ear);
  }
  r.head = h;
  r.body.add(h);
  return r;
}

export function buildChick(): PetRig {
  const r = newRig('chick', 1.0, 0.36);
  const Y = '#FFD84D', Y2 = '#F7C531', O = '#F59E42';
  r.body.add(mesh(S(), Y, [0, 0.38, 0], [0.33, 0.31, 0.33]));
  r.tail = pivot([0, 0.42, -0.3], mesh(geo.cone(), Y2, [0, 0, -0.03], [0.08, 0.14, 0.08], [-1.2, 0, 0]));
  r.body.add(r.tail);
  for (const side of [-1, 1]) {
    const wing = pivot([side * 0.3, 0.43, 0], mesh(S(), Y2, [side * 0.02, -0.06, 0], [0.06, 0.15, 0.19]));
    r.wings.push(wing);
    r.body.add(wing);
    const leg = pivot([side * 0.1, 0.12, 0.02], mesh(geo.cylinder(), O, [0, -0.05, 0], [0.022, 0.12, 0.022]), mesh(S(), O, [0, -0.1, 0.035], [0.06, 0.02, 0.07]));
    r.legs.push(leg);
    r.body.add(leg);
  }
  const h = pivot([0, 0.6, 0.04]);
  h.add(
    mesh(S(), Y, [0, 0.15, 0.02], 0.25),
    mesh(geo.cone(), Y, [0, 0.41, 0], [0.04, 0.12, 0.04], [0, 0, 0.1]),
    mesh(geo.cone(), Y, [0.05, 0.39, -0.02], [0.035, 0.1, 0.035], [0, 0, -0.5]),
    mesh(geo.cone(), Y, [-0.05, 0.39, -0.02], [0.035, 0.1, 0.035], [0, 0, 0.6]),
    mesh(geo.cone(), O, [0, 0.14, 0.29], [0.055, 0.09, 0.045], [Math.PI / 2, 0, 0]),
    blush([0.16, 0.09, 0.18], 0.045),
    blush([-0.16, 0.09, 0.18], 0.045),
  );
  r.jaw = pivot([0, 0.115, 0.25], mesh(geo.cone(), '#E8873A', [0, 0, 0.035], [0.045, 0.07, 0.03], [Math.PI / 2, 0, 0]));
  h.add(r.jaw);
  const eL = eye([-0.1, 0.19, 0.22], 0.04), eR = eye([0.1, 0.19, 0.22], 0.04);
  h.add(eL, eR);
  r.eyes.push(eL, eR);
  r.head = h;
  r.body.add(h);
  return r;
}

export const PET_BUILDERS: Record<string, () => PetRig> = { rabbit: buildRabbit, cow: buildCow, chick: buildChick };

// ---------------------------------------------------------------------------------------
// Animation – cheap transform updates only (no skinning), so it runs well on old phones.
// ---------------------------------------------------------------------------------------

const FIDGETS: Record<Kind, string[]> = {
  rabbit: ['sniffAir', 'hop', 'groom', 'earFlick'],
  cow: ['graze', 'headShake', 'tailSwish', 'moo'],
  chick: ['peck', 'flap', 'hop', 'lookAround'],
};
const FIDGET_DUR: Record<string, number> = { sniffAir: 1, hop: 0.8, groom: 1.4, earFlick: 0.6, graze: 2, headShake: 0.8, tailSwish: 1, moo: 1.2, peck: 1.2, flap: 0.8, lookAround: 1.5 };
const LOOKING_MOODS: PetMood[] = ['idle', 'walk', 'excited'];

const clamp = THREE.MathUtils.clamp;
const damp = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export function animatePet(r: PetRig, mood: PetMood, dt: number) {
  const a = r.anim;
  a.t += dt;
  if (a.mood !== mood) {
    a.mood = mood;
    a.mt = 0;
  } else a.mt += dt;
  const { t, mt } = a;
  const { body, head, kind } = r;
  const side = (i: number) => (i === 0 ? -1 : 1);

  // ---- reset to rest pose ----
  body.position.set(0, 0, 0);
  body.rotation.set(0, 0, 0);
  body.scale.set(1, 1, 1);
  head.rotation.set(0, 0, 0);
  r.legs.forEach((l) => l.rotation.set(0, 0, 0));
  r.wings.forEach((w) => w.rotation.set(0, 0, 0));
  r.ears.forEach((e, i) => e.rotation.set(0, 0, kind === 'rabbit' ? -side(i) * 0.15 : 0));
  r.tail?.rotation.set(kind === 'cow' ? 0.25 : 0, 0, 0);
  r.jaw?.rotation.set(0, 0, 0);
  r.nose?.scale.set(1, 1, 1);
  let open = 0.05;
  let eyeY = 1;
  let eyeSize = 1;

  // ---- blinking ----
  a.blink -= dt;
  if (a.blink < 0) {
    a.blink = 2 + Math.random() * 3;
    a.blinkT = 0.14;
  }
  a.blinkT -= dt;
  if (a.blinkT > 0) eyeY = 0.1;

  const breathe = Math.sin(t * 2.2) * 0.02;
  const wiggleNose = (amt: number, speed = 28) => r.nose?.scale.set(1 + Math.abs(Math.sin(t * speed)) * amt, 1 - Math.abs(Math.sin(t * speed)) * amt * 0.5, 1);
  const wagTail = (speed: number, amt: number) => {
    if (!r.tail) return;
    if (kind === 'cow') r.tail.rotation.z = Math.sin(t * speed) * amt;
    else r.tail.rotation.y = Math.sin(t * speed) * amt;
  };

  switch (mood) {
    case 'idle': {
      body.scale.set(1 - breathe * 0.5, 1 + breathe, 1 - breathe * 0.5);
      head.rotation.y = Math.sin(t * 0.6) * 0.18;
      head.rotation.x = Math.sin(t * 1.1) * 0.04;
      r.ears.forEach((e, i) => (e.rotation.x += Math.sin(t * 2 + i) * 0.05));
      wagTail(kind === 'cow' ? 1.5 : 4, kind === 'cow' ? 0.15 : 0.2);
      if (kind === 'rabbit') wiggleNose(0.12, 18);
      // Random little "life" moments when nothing else is happening.
      if (!a.look) {
        if (!a.fidget) {
          a.nextFidget -= dt;
          if (a.nextFidget <= 0) {
            const list = FIDGETS[kind];
            const name = list[Math.floor(Math.random() * list.length)];
            a.fidget = { name, t: 0, dur: FIDGET_DUR[name] };
            a.nextFidget = 2.5 + Math.random() * 3.5;
            r.onEvent?.(name);
          }
        }
        if (a.fidget) {
          const f = a.fidget;
          f.t += dt;
          const k = f.t / f.dur;
          const env = Math.sin(Math.PI * clamp(k, 0, 1));
          switch (f.name) {
            case 'sniffAir':
              head.rotation.x -= 0.28 * env;
              wiggleNose(0.3 * env, 32);
              r.ears.forEach((e) => (e.rotation.x += 0.2 * env));
              break;
            case 'hop':
              body.position.y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.12;
              body.scale.y *= 1 + Math.sin(k * Math.PI * 2) * 0.05;
              r.wings.forEach((w, i) => (w.rotation.z = -side(i) * 0.6 * env));
              break;
            case 'groom':
              head.rotation.x += 0.45 * env;
              head.rotation.z = Math.sin(t * 14) * 0.15 * env;
              r.legs.forEach((l) => (l.rotation.x = -0.9 * env));
              eyeY = Math.min(eyeY, 1 - 0.85 * env);
              break;
            case 'earFlick':
              r.ears[k < 0.5 ? 0 : 1].rotation.x += Math.sin(k * Math.PI * 4) * 0.6;
              break;
            case 'graze':
              head.rotation.x += 0.95 * env;
              open = 0.5 * env * Math.abs(Math.sin(t * 9));
              wagTail(3, 0.3);
              break;
            case 'headShake':
              head.rotation.z = Math.sin(k * Math.PI * 6) * 0.3 * env;
              r.ears.forEach((e, i) => (e.rotation.z = side(i) * Math.sin(k * Math.PI * 8) * 0.5 * env));
              break;
            case 'tailSwish':
              if (r.tail) r.tail.rotation.z = Math.sin(k * Math.PI * 4) * 0.8 * env;
              break;
            case 'moo':
              head.rotation.x -= 0.35 * env;
              open = 0.9 * env;
              break;
            case 'peck':
              head.rotation.x += Math.max(0, Math.sin(k * Math.PI * 6)) * 0.9;
              body.rotation.x += 0.2 * env;
              break;
            case 'flap':
              r.wings.forEach((w, i) => (w.rotation.z = -side(i) * Math.abs(Math.sin(t * 25)) * 1.1 * env));
              body.position.y += 0.05 * env;
              open = 0.6 * env;
              break;
            case 'lookAround':
              head.rotation.y = (k < 0.33 ? 0.6 : k < 0.66 ? -0.6 : 0) * env;
              break;
          }
          if (f.t >= f.dur) a.fidget = null;
        }
      }
      break;
    }
    case 'select': {
      const k = clamp(1 - mt / 1.6, 0, 1);
      body.position.y = Math.abs(Math.sin(mt * 7)) * 0.18 * k;
      body.rotation.y = mt < 0.9 ? (mt / 0.9) * Math.PI * 2 : 0;
      head.rotation.x = -0.15;
      open = 0.5 * k;
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * Math.abs(Math.sin(mt * 18)) * 0.8 * k));
      r.ears.forEach((e, i) => (e.rotation.x = Math.sin(mt * 9 + i) * 0.3 * k));
      break;
    }
    case 'walk': {
      const f = kind === 'rabbit' ? 8 : 10;
      body.position.y = Math.abs(Math.sin(t * f)) * (kind === 'rabbit' ? 0.08 : 0.025);
      if (kind === 'rabbit') body.rotation.x = Math.sin(t * f) * 0.08;
      r.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * f + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.45));
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * (0.2 + Math.sin(t * 14) * 0.15)));
      wagTail(6, 0.3);
      head.rotation.x = Math.sin(t * f) * 0.05;
      break;
    }
    case 'excited': {
      // Food is coming! Little bounces, perked ears, wagging tail.
      body.position.y = Math.abs(Math.sin(mt * 9)) * 0.06;
      body.rotation.z = Math.sin(mt * 9) * 0.05;
      r.ears.forEach((e, i) => (e.rotation.x = 0.25 + Math.sin(mt * 12 + i) * 0.1));
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * Math.abs(Math.sin(mt * 16)) * 0.6));
      r.legs.forEach((l, i) => (l.rotation.x = Math.sin(mt * 9 + i) * 0.15));
      wagTail(14, 0.5);
      open = 0.35;
      eyeSize = 1.15;
      if (kind === 'rabbit') wiggleNose(0.25, 30);
      break;
    }
    case 'sniff': {
      head.rotation.x = (kind === 'chick' ? 0.45 : 0.5) + Math.sin(mt * 3) * 0.05;
      head.rotation.y = Math.sin(mt * 5) * 0.15;
      body.rotation.x = 0.06;
      r.ears.forEach((e) => (e.rotation.x += 0.15));
      wiggleNose(0.3, 32);
      wagTail(5, 0.2);
      eyeSize = 1.1;
      break;
    }
    case 'eat': {
      const p = (mt % BITE_PERIOD) / BITE_PERIOD;
      let curve = 0.5 - 0.5 * Math.cos(2 * Math.PI * p); // 0 → 1 (bite at p = 0.5) → 0
      if (kind === 'chick') curve = curve ** 3; // quick peck
      head.rotation.x = (kind === 'chick' ? 0.35 : kind === 'cow' ? 0.5 : 0.45) + (kind === 'chick' ? 0.75 : 0.25) * curve;
      head.rotation.y = Math.sin(mt * 2) * 0.05;
      open = p < 0.42 ? p / 0.42 : p < 0.52 ? (0.52 - p) / 0.1 : 0.15 * Math.abs(Math.sin(mt * 20));
      const snap = Math.exp(-((p - 0.5) ** 2) / 0.004);
      body.scale.set(1 + 0.03 * snap, 1 - 0.05 * snap, 1 + 0.03 * snap);
      body.rotation.x = kind === 'cow' ? 0.04 : 0.08;
      r.ears.forEach((e) => (e.rotation.x += 0.1 + 0.15 * snap));
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * 0.25 * snap));
      if (r.jaw && kind === 'cow' && p > 0.55) r.jaw.rotation.y = Math.sin(mt * 12) * 0.08;
      wagTail(10, 0.4);
      wiggleNose(0.2, 26);
      break;
    }
    case 'chew': {
      head.rotation.x = kind === 'cow' ? 0 : 0.05;
      body.rotation.z = Math.sin(mt * 3) * 0.03;
      if (kind === 'cow') {
        open = 0.25 + 0.2 * Math.sin(mt * 7);
        if (r.jaw) {
          r.jaw.rotation.y = Math.sin(mt * 7) * 0.15;
          r.jaw.rotation.z = Math.sin(mt * 7) * 0.08;
        }
      } else open = 0.2 + 0.2 * Math.abs(Math.sin(mt * (kind === 'rabbit' ? 16 : 10)));
      eyeY = Math.min(eyeY, 0.5);
      wiggleNose(0.25, 30);
      wagTail(8, 0.3);
      break;
    }
    case 'yum': {
      eyeY = 0.12;
      head.rotation.x = -0.15;
      head.rotation.z = Math.sin(mt * 2.5) * 0.15;
      open = 0.3 + 0.2 * Math.sin(mt * 8);
      body.scale.set(1 + 0.03 * Math.sin(mt * 3), 1 + 0.04 * Math.sin(mt * 3), 1);
      r.ears.forEach((e) => (e.rotation.x -= 0.1));
      wagTail(10, 0.5);
      break;
    }
    case 'happy': {
      const hop = Math.abs(Math.sin(mt * 6));
      body.position.y = hop * (kind === 'cow' ? 0.08 : 0.18);
      body.scale.set(1 + (1 - hop) * 0.06, 1 - (1 - hop) * 0.06, 1 + (1 - hop) * 0.06);
      head.rotation.x = -0.2;
      head.rotation.z = Math.sin(mt * 6) * 0.12;
      eyeY = 0.15;
      open = 0.6;
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * Math.abs(Math.sin(mt * 20)) * 0.9));
      r.ears.forEach((e, i) => (e.rotation.x = Math.sin(mt * 12 + i) * 0.25));
      r.legs.forEach((l, i) => (l.rotation.x = (1 - hop) * 0.3 * (i % 2 ? 1 : -1)));
      wagTail(14, 0.6);
      break;
    }
    case 'refuse': {
      // A polite "no, thank you": lean back, turn away, shake the head.
      const env = clamp(mt / 0.25, 0, 1);
      body.rotation.x = -0.12 * env;
      body.position.z = -0.06 * env;
      head.rotation.y = 0.55 * env + Math.sin(mt * 14) * 0.25 * Math.max(0, 1 - mt / 1);
      head.rotation.x = -0.2 * env;
      r.ears.forEach((e, i) => {
        if (kind === 'cow') e.rotation.z = side(i) * -0.4 * env;
        else e.rotation.x -= 0.45 * env;
      });
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * 0.5 * env));
      eyeY = Math.min(eyeY, 0.55);
      open = 0;
      break;
    }
    case 'confused': {
      const shake = mt < 1.4 ? Math.sin(mt * 12) * 0.35 * (1 - mt / 1.4) : 0;
      head.rotation.y = shake;
      head.rotation.z = Math.sin(mt * 1.8) * 0.28;
      body.rotation.x = -0.06;
      body.position.z = -0.03;
      r.ears.forEach((e, i) => (e.rotation.x = -0.15 + i * 0.3));
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * 0.35));
      break;
    }
    case 'tickle': {
      // Giggles when tapped.
      const k = clamp(1 - mt / 1.2, 0, 1);
      body.rotation.z = Math.sin(mt * 22) * 0.12 * k;
      body.position.y = Math.abs(Math.sin(mt * 11)) * 0.05 * k;
      eyeY = 0.12;
      open = 0.5 + 0.3 * Math.sin(mt * 22);
      r.ears.forEach((e, i) => (e.rotation.x = Math.sin(mt * 18 + i) * 0.4 * k));
      r.wings.forEach((w, i) => (w.rotation.z = -side(i) * Math.abs(Math.sin(mt * 24)) * 0.9 * k));
      wagTail(18, 0.6);
      break;
    }
  }

  if (mood !== 'idle') a.fidget = null;

  // ---- look at a target (e.g. the food being dragged) ----
  let tYaw = 0, tPitch = 0;
  if (a.look && LOOKING_MOODS.includes(mood)) {
    const hp = head.position;
    const dx = a.look.x - hp.x, dy = a.look.y - hp.y, dz = a.look.z - hp.z;
    tYaw = clamp(Math.atan2(dx, dz), -0.9, 0.9);
    tPitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.4, 0.7);
  }
  a.lookYaw = damp(a.lookYaw, tYaw, 8, dt);
  a.lookPitch = damp(a.lookPitch, tPitch, 8, dt);
  if (LOOKING_MOODS.includes(mood)) {
    head.rotation.y = head.rotation.y * 0.3 + a.lookYaw;
    head.rotation.x += a.lookPitch;
  }

  // ---- face ----
  r.eyes.forEach((e) => {
    e.scale.set(eyeSize, eyeY * eyeSize, eyeSize);
    e.rotation.y = a.lookYaw * 0.4;
  });
  if (r.mouth) r.mouth.scale.y = 0.25 + clamp(open, 0, 1) * 0.9;
  if (r.jaw) r.jaw.rotation.x = clamp(open, 0, 1) * (kind === 'chick' ? 0.55 : 0.4);
}
