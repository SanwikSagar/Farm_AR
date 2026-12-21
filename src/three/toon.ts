import * as THREE from 'three';

/**
 * Shared, cached materials and geometries for all procedural models.
 * Everything here lives for the whole app session and is reused across pets, foods and
 * thumbnails, so it must NOT be disposed by individual models.
 */

let gradient: THREE.DataTexture | null = null;
function toonGradient() {
  if (!gradient) {
    const data = new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
    gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
    gradient.needsUpdate = true;
  }
  return gradient;
}

const materials = new Map<string, THREE.Material>();
export function toon(color: string, opts: { emissive?: string; transparent?: boolean; opacity?: number } = {}) {
  const key = `${color}|${opts.emissive ?? ''}|${opts.opacity ?? 1}`;
  let m = materials.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color,
      gradientMap: toonGradient(),
      emissive: opts.emissive ?? '#000000',
      transparent: opts.transparent ?? (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
    });
    m.userData.shared = true;
    materials.set(key, m);
  }
  return m;
}

const geometries = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = geometries.get(key);
  if (!g) {
    g = make();
    g.userData.shared = true;
    geometries.set(key, g);
  }
  return g;
}

export const geo = {
  sphere: (seg = 20) => cached(`sphere${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7))),
  cylinder: (top = 1, seg = 16) => cached(`cyl${top}-${seg}`, () => new THREE.CylinderGeometry(top, 1, 1, seg)),
  cone: (seg = 16) => cached(`cone${seg}`, () => new THREE.ConeGeometry(1, 1, seg)),
  capsule: () => cached('capsule', () => new THREE.CapsuleGeometry(0.5, 1, 6, 12)),
  box: () => cached('box', () => new THREE.BoxGeometry(1, 1, 1)),
  roundBox: () => cached('roundbox', () => roundedBox(1, 1, 1, 0.18)),
  torus: (arc = Math.PI * 2) => cached(`torus${arc.toFixed(2)}`, () => new THREE.TorusGeometry(1, 0.32, 10, 24, arc)),
  circle: () => cached('circle', () => new THREE.CircleGeometry(1, 32)),
};

export function mesh(
  g: THREE.BufferGeometry,
  color: string,
  pos: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] | number = 1,
  rot: [number, number, number] = [0, 0, 0],
) {
  const m = new THREE.Mesh(g, toon(color));
  m.position.set(...pos);
  if (typeof scale === 'number') m.scale.setScalar(scale);
  else m.scale.set(...scale);
  m.rotation.set(...rot);
  return m;
}

/** An empty group used as an animation pivot. */
export function pivot(pos: [number, number, number] = [0, 0, 0], ...children: THREE.Object3D[]) {
  const g = new THREE.Group();
  g.position.set(...pos);
  if (children.length) g.add(...children);
  return g;
}

function roundedBox(w: number, h: number, d: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - r, bevelEnabled: true, bevelSize: r / 2, bevelThickness: r / 2, bevelSegments: 2, curveSegments: 4 });
  g.center();
  return g;
}

/** Soft round shadow texture used instead of real-time shadows (much cheaper on phones). */
let blobTex: THREE.Texture | null = null;
export function blobShadow(size = 1, opacity = 0.28) {
  if (!blobTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const grd = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grd.addColorStop(0, 'rgba(60,45,30,1)');
    grd.addColorStop(1, 'rgba(60,45,30,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
    blobTex.userData.shared = true;
  }
  const m = new THREE.Mesh(
    geo.circle(),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.002;
  m.scale.setScalar(size / 2);
  m.renderOrder = -1;
  return m;
}

/** Dispose an object tree, skipping shared cached resources. */
export function disposeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) o.dispose();
    const m = o as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      if (mat.userData.shared) continue;
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture && !v.userData.shared) v.dispose();
      mat.dispose();
    }
  });
}
