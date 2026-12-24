import * as THREE from 'three'
import { Builder, box, extrude, mat, neutrals, ribbon, rod, shade, tube, v } from './kit.ts'
import { tennisBall } from './balls.ts'

export function tennisRacket(main: string, accent: string): THREE.Group {
  const b = new Builder()
  const n = neutrals()
  const frame = mat(main, { roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 })
  const trim = mat(accent, { roughness: 0.35, clearcoat: 0.4 })
  const grip = mat(shade(accent, -0.15), { roughness: 0.85 })
  const string = mat('#d3cdb6', { roughness: 0.5 })

  // Units: overall length ~1; butt at y = 0.
  const cy = 0.735, rx = 0.19, ry = 0.25
  const oval = (a: number, k = 1) => v(Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k)
  const arc = (from: number, to: number, count = 24) => Array.from({ length: count + 1 }, (_, i) => oval(from + (to - from) * (i / count)))
  const z = v(0, 0, 1)
  b.add(frame, ribbon(Array.from({ length: 64 }, (_, i) => oval((i / 64) * Math.PI * 2)), 0.036, 0.03, z, 140, true))
  // Bumper guard over the crown and two accent flashes on the shoulders.
  b.add(n.black, ribbon(arc(0.22 * Math.PI, 0.78 * Math.PI).map((p) => p.clone().sub(v(0, cy)).multiplyScalar(1.05).add(v(0, cy))), 0.034, 0.012, z, 40))
  for (const s of [0, Math.PI]) b.add(trim, ribbon(arc(s - 0.55, s + 0.12, 12), 0.04, 0.035, z, 30))

  for (let i = -6; i <= 6; i++) {
    const x = i * 0.0262
    const h = ry * 0.95 * Math.sqrt(1 - (x / (rx * 0.95)) ** 2)
    b.add(string, rod(v(x, cy - h), v(x, cy + h), 0.0021, 0.0021, 5))
  }
  for (let i = -8; i <= 8; i++) {
    const y = i * 0.0265
    const w = rx * 0.95 * Math.sqrt(1 - (y / (ry * 0.95)) ** 2)
    b.add(string, rod(v(-w, cy + y), v(w, cy + y), 0.0021, 0.0021, 5))
  }
  // Dampener.
  b.add(trim, box(0.05, 0.022, 0.026), { p: [0, cy - ry * 0.8, 0] })

  // Open throat: two arms from the head down into the shaft.
  for (const s of [-1, 1]) {
    const a = -Math.PI / 2 + s * 0.72
    const from = oval(a)
    b.add(frame, ribbon([from, v(s * 0.072, 0.41), v(s * 0.022, 0.34), v(s * 0.014, 0.29)], 0.028, 0.028, v(1, 0, 0), 30))
  }
  b.add(frame, ribbon([v(0, 0.335), v(0, 0.3), v(0, 0.255)], 0.05, 0.034, v(1, 0, 0), 10))
  b.add(trim, box(0.056, 0.028, 0.042), { p: [0, 0.262, 0] })
  b.add(grip, new THREE.CylinderGeometry(0.029, 0.031, 0.235, 8), { p: [0, 0.14, 0], s: [1.08, 1, 0.92] })
  const wrap = Array.from({ length: 141 }, (_, i) => {
    const t = i / 140, a = t * Math.PI * 2 * 7
    return v(Math.cos(a) * 0.0325, 0.028 + t * 0.215, Math.sin(a) * 0.0278)
  })
  b.add(mat(shade(accent, -0.45), { roughness: 0.9 }), tube(wrap, 0.0034, 280, false, 5))
  const cap = new THREE.Shape().absellipse(0, 0, 0.041, 0.035, 0, Math.PI * 2, false, 0)
  b.add(n.black, extrude(cap, 0.028, 0.008), { p: [0, 0.008, 0], r: [Math.PI / 2, 0, 0] })

  const racket = b.build()
  racket.rotation.z = -36 * (Math.PI / 180)
  const g = new THREE.Group()
  g.add(racket, tennisBall(0.082, v(0.43, 0.082 - 0.02, 0.09)))
  return g
}
