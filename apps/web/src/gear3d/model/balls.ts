import * as THREE from 'three'
import { Builder, mat, neutrals, tube, v, loft } from './kit.ts'
import { pebbles } from './textures.ts'

export function basketball(main: string, accent: string): THREE.Group {
  const b = new Builder()
  const R = 0.5
  const skin = mat(main, { roughness: 0.62, bumpMap: pebbles(512, 5200, 2.6), bumpScale: 2.2 })
  const seam = mat(accent, { roughness: 0.7 })
  b.add(skin, new THREE.SphereGeometry(R, 80, 56))
  const line = (pts: THREE.Vector3[]) => b.add(seam, tube(pts, 0.0085, 160, true, 8))
  const ring = (f: (a: number) => THREE.Vector3) => Array.from({ length: 72 }, (_, i) => f((i / 72) * Math.PI * 2).setLength(R * 0.999))
  line(ring((a) => v(0, Math.cos(a), Math.sin(a))))
  line(ring((a) => v(Math.cos(a), 0, Math.sin(a))))
  for (const side of [1, -1]) {
    line(ring((a) => {
      // a = 0 points to +z; the seam bows towards the middle there and flares at the top and bottom.
      const alpha = (54 + 9 * Math.cos(2 * a)) * (Math.PI / 180)
      return v(side * Math.cos(alpha), Math.sin(alpha) * Math.sin(a), Math.sin(alpha) * Math.cos(a))
    }))
  }
  const g = b.build()
  g.rotation.set(0.32, -0.42, 0.2)
  return g
}

export function soccerBall(main: string, accent: string): THREE.Group {
  const b = new Builder()
  const R = 0.5
  const white = mat(main, { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 })
  const patch = mat(accent, { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 })
  b.add(mat('#3b4043', { roughness: 0.8 }), new THREE.SphereGeometry(R * 0.978, 48, 32))

  const phi = (1 + Math.sqrt(5)) / 2
  const ico = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]]
    .map(([x, y, z]) => v(x!, y!, z!))
  const near = (i: number, j: number) => Math.abs(ico[i]!.distanceTo(ico[j]!) - 2) < 0.01
  const third = (i: number, j: number) => ico[i]!.clone().lerp(ico[j]!, 1 / 3)

  const panel = (corners: THREE.Vector3[], material: THREE.Material) => {
    const centre = corners.reduce((m, p) => m.add(p), v(0, 0)).divideScalar(corners.length)
    const axis = centre.clone().normalize()
    const ref = corners[0]!.clone().sub(centre).normalize()
    const side = axis.clone().cross(ref)
    const angle = (p: THREE.Vector3) => Math.atan2(p.clone().sub(centre).dot(side), p.clone().sub(centre).dot(ref))
    corners.sort((p, q) => angle(p) - angle(q))
    const STEPS = 7
    const outline: THREE.Vector3[] = []
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % corners.length]!
      for (let s = 0; s < STEPS; s++) outline.push(p.clone().lerp(q, s / STEPS))
    })
    // Concentric rings from the outline inwards; the outer ones drop to form a padded seam.
    const levels: [number, number][] = [[0.965, 0.978], [0.952, 0.992], [0.91, 1], [0.7, 1.004], [0.45, 1.006], [0.2, 1.007], [0.001, 1.007]]
    const rings = levels.map(([inset, lift]) => outline.map((p) => centre.clone().lerp(p, inset).setLength(R * lift)))
    b.add(material, loft(rings, true))
  }
  for (let i = 0; i < 12; i++) {
    const around = ico.map((_, j) => j).filter((j) => near(i, j))
    panel(around.map((j) => third(i, j)), patch)
  }
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if (near(i, j) && near(j, k) && near(i, k)) {
      panel([third(i, j), third(j, i), third(j, k), third(k, j), third(k, i), third(i, k)], white)
    }
  }
  const g = b.build()
  g.rotation.set(0.5, 0.25, 0.1)
  return g
}

export function football(main: string, accent: string): THREE.Group {
  const b = new Builder()
  const n = neutrals()
  const L = 0.5, R = 0.29
  const leather = mat(main, { roughness: 0.68, bumpMap: pebbles(512, 9000, 1.8, 11), bumpScale: 1.6 })
  const stripe = mat(accent, { roughness: 0.6 })
  const radius = (x: number) => R * Math.max(0, 1 - (x / L) ** 2) ** 0.82
  // Lathed around y, then laid along x.
  const lathe = (from: number, to: number, material: THREE.Material, grow = 1) => {
    const pts = Array.from({ length: 25 }, (_, i) => {
      const x = from + (to - from) * (i / 24)
      return new THREE.Vector2(radius(x) * grow, x)
    })
    b.add(material, new THREE.LatheGeometry(pts, 64), { r: [0, 0, -Math.PI / 2] })
  }
  lathe(-L, -0.34, leather)
  lathe(-0.34, -0.285, stripe)
  lathe(-0.285, 0.285, leather)
  lathe(0.285, 0.34, stripe)
  lathe(0.34, L, leather)

  const on = (x: number, a: number, lift = 1) => v(x, Math.cos(a) * radius(x) * lift, Math.sin(a) * radius(x) * lift)
  const seam = mat('#3a1f14', { roughness: 0.8 })
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2
    b.add(seam, tube(Array.from({ length: 21 }, (_, i) => on(-0.485 + i * 0.0485, a, 1.001)), 0.004, 80, false, 6))
  }
  const top = 0
  for (const da of [-0.075, 0.075]) b.add(n.white, tube([-0.19, -0.1, 0, 0.1, 0.19].map((x) => on(x, top + da, 1.01)), 0.008, 32, false, 8))
  for (let i = 0; i < 8; i++) {
    const x = -0.155 + i * 0.0443
    b.add(n.white, tube([on(x, -0.19, 1.008), on(x, -0.08, 1.055), on(x, 0.08, 1.055), on(x, 0.19, 1.008)], 0.0105, 20, false, 8))
  }
  const g = b.build()
  g.rotation.set(0.72, -0.35, 0.24, 'YZX')
  return g
}

export function tennisBall(radius: number, at: THREE.Vector3): THREE.Group {
  const b = new Builder()
  b.add(mat('#d5ea3f', { roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#f4ffc0') }), new THREE.SphereGeometry(radius, 32, 24))
  const pts = Array.from({ length: 96 }, (_, i) => {
    const t = (i / 96) * Math.PI * 2
    const a = 0.72, c = 1 - a
    return v(a * Math.cos(t) + c * Math.cos(3 * t), 2 * Math.sqrt(a * c) * Math.sin(2 * t), a * Math.sin(t) - c * Math.sin(3 * t)).setLength(radius * 0.997)
  })
  b.add(mat('#f7f7f0'), tube(pts, radius * 0.045, 128, true, 6))
  const g = b.build()
  g.position.copy(at)
  g.rotation.set(0.6, 0.4, 0.3)
  return g
}

