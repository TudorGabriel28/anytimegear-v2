/** Shared loft for anything board-shaped. Length runs along y, width along x, the deck faces +z. */
import * as THREE from 'three'
import { extrude, loft, superPoint, v } from './kit.ts'

export interface BoardSpec {
  length: number
  /** Full width at t (0 = tail, 1 = nose). */
  width: (t: number) => number
  thick: (t: number) => number
  /** Upward (+z) curve of the whole section at t. */
  lift: (t: number) => number
  /** Cross-board curl: z added at the edges. */
  concave?: number
  /** Superellipse exponent of the section; higher gives harder rails. */
  rail?: number
}

/** Cosine-spaced samples so rounded ends stay smooth. */
const at = (i: number, n: number) => (1 - Math.cos((i / n) * Math.PI)) / 2

export function boardSurface(spec: BoardSpec, t: number, x01: number, top = true): THREE.Vector3 {
  const hw = spec.width(t) / 2
  const k = Math.max(-1, Math.min(1, x01))
  const n = spec.rail ?? 3
  const z = (spec.thick(t) / 2) * Math.max(0, 1 - Math.abs(k) ** n) ** (1 / n)
  return v(k * hw, (t - 0.5) * spec.length, spec.lift(t) + (spec.concave ?? 0) * k * k + (top ? z : -z))
}

export function board(spec: BoardSpec, segments = 90, around = 20): { top: THREE.BufferGeometry; bottom: THREE.BufferGeometry } {
  let maxW = 0
  for (let i = 0; i <= 50; i++) maxW = Math.max(maxW, spec.width(i / 50))
  const half = (from: number) => {
    const rings: THREE.Vector3[][] = []
    for (let i = 0; i <= segments; i++) {
      const t = at(i, segments)
      const w = Math.max(spec.width(t) / 2, 0.0004), h = Math.max(spec.thick(t) / 2, 0.0004)
      const ring: THREE.Vector3[] = []
      for (let j = 0; j <= around; j++) {
        const [x, z] = superPoint(from + (j / around) * Math.PI, w, h, spec.rail ?? 3)
        ring.push(v(x, (t - 0.5) * spec.length, spec.lift(t) + (spec.concave ?? 0) * (x / w) ** 2 + z))
      }
      rings.push(ring)
    }
    const g = loft(rings, false, false, true)
    // Planar UVs so deck graphics are painted as seen from above.
    const pos = g.getAttribute('position')
    const uv = g.getAttribute('uv')
    for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / maxW, pos.getY(i) / spec.length + 0.5)
    return g
  }
  return { top: half(0), bottom: half(Math.PI) }
}

/** Width profile with elliptical ends. `tip`/`tail` are the fraction of length each rounding takes. */
export function ends(t: number, tail: number, nose: number, pTail = 2, pNose = 2): number {
  if (t < tail) return Math.max(0, 1 - (1 - t / tail) ** pTail) ** (1 / pTail)
  if (t > 1 - nose) return Math.max(0, 1 - (1 - (1 - t) / nose) ** pNose) ** (1 / pNose)
  return 1
}

/** Raked fin in the y/z plane: base on z = 0, pointing to -z and sweeping towards the tail (-y). */
export function fin(base: number, depth: number, thick: number): THREE.BufferGeometry {
  const s = new THREE.Shape()
  s.moveTo(base / 2, 0)
  s.bezierCurveTo(base * 0.35, depth * 0.55, -base * 0.15, depth * 0.92, -base * 0.72, depth)
  s.bezierCurveTo(-base * 0.45, depth * 0.62, -base * 0.38, depth * 0.3, -base / 2, 0)
  s.closePath()
  // Shape x -> model y, shape y -> model -z.
  return extrude(s, thick, thick * 0.4, 14).applyMatrix4(new THREE.Matrix4().makeBasis(v(0, 1, 0), v(0, 0, -1), v(-1, 0, 0)))
}
