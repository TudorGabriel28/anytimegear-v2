import * as THREE from 'three'
import { Builder, DEG, box, loft, mat, neutrals, ribbon, rod, shade, superPoint, tube, v } from './kit.ts'

export function tent(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const fly = mat(main, { roughness: 0.72, sheen: 0.4, side: THREE.DoubleSide })
  const skirt = mat(shade(main, -0.28), { roughness: 0.8 })
  const trim = mat(accent, { roughness: 0.7, side: THREE.DoubleSide })
  const H = 0.55
  // u: azimuth (0 = front, +z); w: 0 at the ground, 1 at the apex.
  const P = (u: number, w: number, k = 1) => {
    const [x, z] = superPoint(u + Math.PI / 2, 0.6, 0.55, 2.6)
    // Poles run over the diagonals; fabric sags between them.
    const between = Math.cos(2 * u) ** 2
    const sag = 1 - 0.13 * between * Math.sin(Math.PI * w) ** 0.8 - 0.015 * between
    const r = Math.max(0, Math.cos((w * Math.PI) / 2)) ** 0.85 * sag * k
    return v(-x * r, H * Math.sin((w * Math.PI) / 2) ** 0.95 * (k > 1 ? k : 1), z * r)
  }
  const surface = (w0: number, w1: number, rows: number, k = 1) => loft(Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: 96 }, (_, j) => P((j / 96) * Math.PI * 2, w0 + (w1 - w0) * (i / rows), k))), true)
  b.add(skirt, surface(0, 0.13, 3))
  b.add(fly, surface(0.13, 0.999, 22))
  b.add(trim, tube(Array.from({ length: 96 }, (_, j) => P((j / 96) * Math.PI * 2, 0.13, 1.004)), 0.007, 192, true, 6))

  // Pole sleeves and the poles themselves, ground to ground over the apex.
  const pole = mat('#d7dade', { roughness: 0.3, metalness: 0.8 })
  for (const u of [45, 135]) {
    const pts = [
      ...Array.from({ length: 13 }, (_, i) => P(u * DEG, i / 13, 1.022)),
      v(0, H * 1.026, 0),
      ...Array.from({ length: 13 }, (_, i) => P((u + 180) * DEG, (12 - i) / 13, 1.022)),
    ]
    b.add(pole, tube(pts, 0.0095, 80, false, 8))
  }
  b.add(n.black, new THREE.SphereGeometry(0.028, 16, 10), { p: [0, H * 1.02, 0], s: [1, 0.55, 1] })

  // Door: an arch with a dark interior, one flap rolled back.
  const door = (s: number, t: number, k: number) => {
    const half = 0.56 * Math.sqrt(Math.max(0, 1 - t ** 2.4))
    return P(s * half, 0.015 + t * 0.66, k)
  }
  const arch = (from: number, to: number, k: number) => loft(Array.from({ length: 17 }, (_, i) =>
    Array.from({ length: 13 }, (_, j) => door(from + (to - from) * (j / 12), i / 16, k))), false)
  b.add(mat('#16211f', { roughness: 0.95, side: THREE.DoubleSide }), arch(-1, 1, 1.012))
  // Mat glimpsed inside.
  b.add(mat(shade(accent, -0.45), { roughness: 0.9 }), loft([0.012, 0.11].map((t) => Array.from({ length: 9 }, (_, j) => door(-0.95 + j * 0.14, t, 1.016))), false))
  b.add(trim, arch(0.05, 1, 1.022))
  const rimOf = (s: number) => Array.from({ length: 17 }, (_, i) => door(s, i / 16, 1.026))
  b.add(trim, tube([...rimOf(-1), ...rimOf(1).reverse().slice(1)], 0.008, 90))
  // The rolled flap.
  const roll = Array.from({ length: 13 }, (_, i) => door(0.05, (i / 12) * 0.93, 1.04))
  b.add(trim, tube(roll, 0.024, 40, false, 12))
  for (const i of [4, 8]) b.add(n.black, new THREE.TorusGeometry(0.026, 0.006, 8, 18), { p: roll[i]!, r: [90 * DEG, 0, 0] })
  b.add(n.metal, tube([door(0.05, 0.02, 1.03), door(0.5, 0.012, 1.04), door(1, 0.02, 1.03)], 0.004, 20))

  // Window on each side.
  for (const u of [-95, 95]) {
    const win = (s: number, t: number) => P((u + s * 17 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))) * DEG, 0.27 + 0.27 * t, 1.01)
    b.add(mat('#22302e', { roughness: 0.6, side: THREE.DoubleSide }), loft(Array.from({ length: 11 }, (_, i) => Array.from({ length: 9 }, (_, j) => win((j / 4) - 1, i / 10))), false))
    b.add(trim, tube([...Array.from({ length: 11 }, (_, i) => win(1, i / 10)), ...Array.from({ length: 9 }, (_, i) => win(-1, 0.9 - i / 10))], 0.0065, 60, true, 6))
  }

  // Groundsheet, guy lines and pegs.
  b.add(n.black, loft([0, 0.006].map((y) => Array.from({ length: 96 }, (_, j) => P((j / 96) * Math.PI * 2, 0, 1.012).setY(y))), true, true))
  const rope = mat(shade(accent, 0.2), { roughness: 0.9 })
  for (const u of [45, 135, 225, 315]) {
    const from = P(u * DEG, 0.45, 1.02)
    const peg = P(u * DEG, 0, 1).multiplyScalar(1.34).setY(0.008)
    b.add(rope, rod(from, peg, 0.0045, 0.0045, 6))
    const out = v(peg.x, 0, peg.z).normalize()
    b.add(n.metal, rod(peg.clone().addScaledVector(out, -0.015).setY(0), peg.clone().addScaledVector(out, 0.015).setY(0.052), 0.008))
    b.add(n.black, box(0.04, 0.028, 0.008), { p: from.clone().lerp(peg, 0.72), r: [0, u * DEG, 45 * DEG] })
  }
  const g = b.build()
  g.rotation.y = 6 * DEG
  return g
}

export function backpack(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const cloth = mat(main, { roughness: 0.78, sheen: 0.35 })
  const deep = mat(shade(main, -0.3), { roughness: 0.82 })
  const trim = mat(accent, { roughness: 0.65 })

  /** A soft cushion lofted through [y, halfWidth, halfDepth, zCentre] keys. */
  type Key = [number, number, number, number]
  const cushion = (keys: Key[], exp: number) => {
    const curve = new THREE.CatmullRomCurve3(keys.map(([y, w]) => v(y, w, 0)), false, 'centripetal')
    const curve2 = new THREE.CatmullRomCurve3(keys.map(([y, , d, z]) => v(y, d, z)), false, 'centripetal')
    return loft(Array.from({ length: 33 }, (_, i) => {
      const t = i / 32
      const a = curve.getPoint(t), c = curve2.getPoint(t)
      return Array.from({ length: 48 }, (_, j) => {
        const [x, z] = superPoint((j / 48) * Math.PI * 2, Math.max(a.y, 0.004), Math.max(c.y, 0.004), exp)
        return v(x, a.x, z + c.z)
      })
    }), true, true, true)
  }
  b.add(cloth, cushion([[0.02, 0.17, 0.09, 0], [0.06, 0.25, 0.15, 0], [0.28, 0.265, 0.165, 0], [0.55, 0.24, 0.15, -0.005], [0.76, 0.2, 0.125, -0.015], [0.84, 0.14, 0.08, -0.02]], 3.2))
  // Reinforced base.
  b.add(deep, cushion([[0, 0.15, 0.08, 0], [0.04, 0.245, 0.148, 0], [0.11, 0.264, 0.166, 0]], 3.2))
  // Lid.
  b.add(trim, cushion([[0.69, 0.228, 0.15, 0.002], [0.74, 0.236, 0.164, 0.004], [0.82, 0.215, 0.158, -0.004], [0.89, 0.15, 0.11, -0.015], [0.915, 0.05, 0.04, -0.02]], 2.8))
  const zip = (y: number, w: number, d: number, z: number, exp: number, from = 0.08, to = 0.92) => Array.from({ length: 30 }, (_, i) => {
    const [x, zz] = superPoint((from + (to - from) * (i / 29)) * Math.PI, w, d, exp)
    return v(x, y, zz + z)
  })
  b.add(n.black, tube(zip(0.775, 0.232, 0.168, 0, 2.8), 0.0055, 60))
  // Front pocket with zip.
  b.add(deep, cushion([[0.13, 0.1, 0.02, 0.15], [0.17, 0.17, 0.062, 0.155], [0.34, 0.175, 0.072, 0.158], [0.46, 0.15, 0.05, 0.148], [0.5, 0.08, 0.015, 0.14]], 3.4))
  b.add(n.black, tube(zip(0.425, 0.166, 0.066, 0.152, 3.4, 0.14, 0.86), 0.006, 60))
  b.add(trim, ribbon([v(0.09, 0.428, 0.215), v(0.1, 0.385, 0.232), v(0.105, 0.36, 0.234)], 0.018, 0.006, v(1, 0, 0), 12))
  b.add(trim, box(0.09, 0.05, 0.012), { p: [0, 0.27, 0.229] })
  // Lid compression straps with side-release buckles.
  for (const s of [-1, 1]) {
    const x = s * 0.12
    b.add(n.strap, ribbon([v(x, 0.905, -0.03), v(x, 0.87, 0.105), v(x, 0.78, 0.172), v(x, 0.69, 0.162), v(x, 0.58, 0.162), v(x, 0.47, 0.17)], 0.036, 0.01, v(1, 0, 0), 48))
    b.add(n.black, box(0.056, 0.062, 0.026), { p: [x, 0.62, 0.17] })
    b.add(n.dark, box(0.04, 0.012, 0.03), { p: [x, 0.62, 0.171] })
  }
  // Side pockets with bottle.
  for (const s of [-1, 1]) {
    const pocket = cushion([[0.08, 0.02, 0.05, 0], [0.11, 0.055, 0.095, 0], [0.27, 0.062, 0.102, 0], [0.36, 0.05, 0.095, 0]], 2.6)
    b.add(deep, pocket, { p: [s * 0.255, 0, 0] })
    b.add(n.black, tube(Array.from({ length: 32 }, (_, i) => {
      const [x, z] = superPoint((i / 32) * Math.PI * 2, 0.053, 0.098, 2.6)
      return v(s * 0.255 + x, 0.36, z)
    }), 0.008, 48, true))
    b.add(n.strap, ribbon([v(s * 0.2, 0.52, 0.13), v(s * 0.262, 0.54, 0.02), v(s * 0.23, 0.52, -0.11)], 0.028, 0.008, v(0, 1, 0), 24))
  }
  b.add(n.metal, rod(v(0.27, 0.3, 0.01), v(0.29, 0.53, 0.01), 0.042, 0.042, 24))
  b.add(n.black, rod(v(0.29, 0.53, 0.01), v(0.294, 0.57, 0.01), 0.028, 0.028, 20))
  // Haul loop, shoulder straps and hip belt on the back.
  b.add(n.strap, ribbon([v(-0.055, 0.88, -0.08), v(-0.035, 0.955, -0.085), v(0.035, 0.955, -0.085), v(0.055, 0.88, -0.08)], 0.028, 0.012, v(0, 0, 1), 24))
  for (const s of [-1, 1]) {
    b.add(n.strap, ribbon([v(s * 0.08, 0.84, -0.11), v(s * 0.11, 0.8, -0.22), v(s * 0.15, 0.55, -0.24), v(s * 0.19, 0.25, -0.21), v(s * 0.2, 0.12, -0.12)], 0.07, 0.028, v(1, 0, 0), 48))
    b.add(n.strap, ribbon([v(s * 0.2, 0.09, -0.11), v(s * 0.29, 0.1, -0.02), v(s * 0.27, 0.09, 0.1)], 0.075, 0.03, v(0, 1, 0), 24))
  }
  // Rolled sleeping mat strapped underneath the front.
  const matColor = mat(shade(accent, 0.12), { roughness: 0.9 })
  const roll = new THREE.LatheGeometry([[0, -0.285], [0.06, -0.285], [0.08, -0.27], [0.083, 0], [0.08, 0.27], [0.06, 0.285], [0, 0.285]].map(([r, y]) => new THREE.Vector2(r, y)), 36)
  b.add(matColor, roll, { p: [0, 0.015, 0.165], r: [0, 0, 90 * DEG] })
  for (const s of [-1, 1]) {
    const spiral = Array.from({ length: 60 }, (_, i) => {
      const t = i / 59, a = t * Math.PI * 5
      return v(s * 0.287, 0.015 + Math.sin(a) * 0.07 * t, 0.165 + Math.cos(a) * 0.07 * t)
    })
    b.add(deep, tube(spiral, 0.006, 90, false, 5))
    b.add(n.strap, new THREE.TorusGeometry(0.087, 0.011, 8, 36), { p: [s * 0.15, 0.015, 0.165], r: [0, 90 * DEG, 0] })
    b.add(n.strap, ribbon([v(s * 0.15, 0.09, 0.2), v(s * 0.15, 0.14, 0.18), v(s * 0.15, 0.2, 0.155)], 0.026, 0.01, v(1, 0, 0), 12))
  }
  const g = b.build()
  g.rotation.y = -4 * DEG
  return g
}

