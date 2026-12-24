/** Small procedural-modelling kit: materials, swept and lofted geometry, and a builder that merges by material. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type V3 = [number, number, number]
export const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)
export const DEG = Math.PI / 180

export function mat(color: THREE.ColorRepresentation, o: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0, ...o })
}

/** Fixed neutrals shared by all models (fresh instances, so each model disposes its own). */
export function neutrals() {
  return {
    rubber: mat('#1b1d1f', { roughness: 0.85 }),
    black: mat('#25282b', { roughness: 0.6 }),
    dark: mat('#3a3f43', { roughness: 0.5 }),
    strap: mat('#2b2f33', { roughness: 0.9 }),
    metal: mat('#c3c8cc', { roughness: 0.32, metalness: 0.85 }),
    white: mat('#eeeae0', { roughness: 0.6 }),
  }
}

export function shade(hex: string, amount: number): THREE.Color {
  const c = new THREE.Color(hex)
  return amount < 0 ? c.lerp(new THREE.Color('#000000'), -amount) : c.lerp(new THREE.Color('#ffffff'), amount)
}

export interface Place { p?: V3 | THREE.Vector3; r?: V3; s?: V3 | number; q?: THREE.Quaternion }

/** Collects geometry per material and emits one mesh per material. */
export class Builder {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>()

  add(material: THREE.Material, geometry: THREE.BufferGeometry, at: Place = {}): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    geometry.dispose()
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2))
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name)
    g.clearGroups()
    const p = at.p instanceof THREE.Vector3 ? at.p : v(...(at.p ?? [0, 0, 0]))
    const q = at.q ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...(at.r ?? [0, 0, 0])))
    const s = typeof at.s === 'number' ? v(at.s, at.s, at.s) : v(...(at.s ?? [1, 1, 1]))
    g.applyMatrix4(new THREE.Matrix4().compose(p, q, s))
    const list = this.parts.get(material)
    if (list) list.push(g)
    else this.parts.set(material, [g])
    return this
  }

  build(): THREE.Group {
    const group = new THREE.Group()
    for (const [material, list] of this.parts) {
      const merged = mergeGeometries(list, false)
      list.forEach((g) => g.dispose())
      const mesh = new THREE.Mesh(merged, material)
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
    }
    this.parts.clear()
    return group
  }
}

/** Cylinder from a to b. */
export function rod(a: THREE.Vector3, b: THREE.Vector3, r1: number, r2 = r1, seg = 14): THREE.BufferGeometry {
  const d = b.clone().sub(a)
  const g = new THREE.CylinderGeometry(r2, r1, d.length(), seg, 1)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}

export function ball(p: THREE.Vector3, r: number, seg = 12): THREE.BufferGeometry {
  return new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)).translate(p.x, p.y, p.z)
}

export function curveOf(points: THREE.Vector3[], closed = false): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(points, closed, 'centripetal')
}

export function tube(points: THREE.Vector3[], r: number, seg = 48, closed = false, radial = 8): THREE.BufferGeometry {
  return new THREE.TubeGeometry(curveOf(points, closed), seg, r, radial, closed)
}

/** Lofts equal-length rings into a surface. `closed` joins the last ring point to the first. */
export function loft(rings: THREE.Vector3[][], closed = true, caps = false, flip = false): THREE.BufferGeometry {
  const n = rings[0]!.length
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const cols = closed ? n + 1 : n
  rings.forEach((ring, i) => {
    for (let j = 0; j < cols; j++) {
      const p = ring[j % n]!
      pos.push(p.x, p.y, p.z)
      uv.push(j / (cols - 1), i / (rings.length - 1))
    }
  })
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1
      if (flip) idx.push(a, c, b, b, c, d)
      else idx.push(a, b, c, b, d, c)
    }
  }
  if (caps) {
    for (const end of [0, rings.length - 1]) {
      const ring = rings[end]!
      const mid = ring.reduce((m, p) => m.add(p), v(0, 0, 0)).divideScalar(n)
      const base = pos.length / 3
      pos.push(mid.x, mid.y, mid.z)
      uv.push(0.5, 0.5)
      for (const p of ring) { pos.push(p.x, p.y, p.z); uv.push(0.5, 0.5) }
      for (let j = 0; j < n; j++) {
        const a = base + 1 + j, b = base + 1 + ((j + 1) % n)
        if ((end === 0) !== flip) idx.push(base, b, a)
        else idx.push(base, a, b)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  if (closed) weldSeam(g, rings.length, cols)
  return g
}

/** The duplicated column of a closed loft gets averaged normals so there is no lighting seam. */
function weldSeam(g: THREE.BufferGeometry, rows: number, cols: number): void {
  const nr = g.getAttribute('normal')
  for (let i = 0; i < rows; i++) {
    const a = i * cols, b = a + cols - 1
    const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b)
    const l = Math.hypot(x, y, z) || 1
    nr.setXYZ(a, x / l, y / l, z / l)
    nr.setXYZ(b, x / l, y / l, z / l)
  }
}

export function superPoint(a: number, w: number, h: number, n: number): [number, number] {
  const c = Math.cos(a), s = Math.sin(a)
  return [w * Math.sign(c) * Math.abs(c) ** (2 / n), h * Math.sign(s) * Math.abs(s) ** (2 / n)]
}

/** Sweeps a flat rectangular-ish (rounded) section along a curve; `side` is the section's width direction. */
export function ribbon(points: THREE.Vector3[], width: number, thick: number, side: THREE.Vector3, seg = 40, closed = false): THREE.BufferGeometry {
  const curve = curveOf(points, closed)
  const rings: THREE.Vector3[][] = []
  for (let i = 0; i <= seg; i++) {
    const u = i / seg
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u)
    const s = side.clone().sub(t.clone().multiplyScalar(side.dot(t))).normalize()
    const nrm = t.clone().cross(s).normalize()
    const ring: THREE.Vector3[] = []
    for (let k = 0; k < 12; k++) {
      const [x, y] = superPoint((k / 12) * Math.PI * 2, width / 2, thick / 2, 5)
      ring.push(p.clone().addScaledVector(s, x).addScaledVector(nrm, y))
    }
    rings.push(ring)
  }
  return loft(rings, true, !closed)
}

export function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape()
  const x = -w / 2, y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y)
  return s
}

/** Bevelled extrusion centred on z. `depth` is the total thickness. */
export function extrude(shape: THREE.Shape, depth: number, bevel: number, curveSegments = 8): THREE.BufferGeometry {
  const inner = Math.max(depth - bevel * 2, 0.0005)
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: inner, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments,
  })
  return g.translate(0, 0, -inner / 2)
}

export function box(w: number, h: number, d: number, r = Math.min(w, h, d) * 0.3): THREE.BufferGeometry {
  return extrude(roundedRect(w, h, Math.min(r, w / 2.01, h / 2.01)), d, Math.min(r, d / 2.5, w / 3, h / 3), 4)
}
