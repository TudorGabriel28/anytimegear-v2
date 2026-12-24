import * as THREE from 'three'
import { Builder, DEG, box, extrude, loft, mat, neutrals, ribbon, rod, shade, tube, v } from './kit.ts'
import { board, boardSurface, ends, fin, type BoardSpec } from './boards.ts'
import { canvasTexture, random } from './textures.ts'

/** Paddle along +y from the origin; blades lie in the x/y plane. `double` gives a kayak paddle. */
function paddle(length: number, blade: THREE.Material, shaft: THREE.Material, grip: THREE.Material, double: boolean): THREE.Group {
  const b = new Builder()
  const bl = double ? length * 0.21 : length * 0.23
  const bw = bl * (double ? 0.42 : 0.5)
  const shape = new THREE.Shape()
  shape.moveTo(-bw * 0.12, 0)
  shape.bezierCurveTo(-bw * 0.2, bl * 0.25, -bw * 0.58, bl * 0.5, -bw * 0.5, bl * 0.84)
  shape.bezierCurveTo(-bw * 0.45, bl * 1.04, bw * 0.45, bl * 1.04, bw * 0.5, bl * 0.84)
  shape.bezierCurveTo(bw * 0.58, bl * 0.5, bw * 0.2, bl * 0.25, bw * 0.12, 0)
  const low = double ? bl : 0
  b.add(shaft, rod(v(0, low * 0.9), v(0, length - bl * 0.9), 0.0105))
  b.add(blade, extrude(shape, 0.012, 0.004, 16), { p: [0, length - bl, 0] })
  b.add(blade, rod(v(0, length - bl * 1.12), v(0, length - bl * 0.25), 0.014, 0.004))
  if (double) {
    b.add(blade, extrude(shape, 0.012, 0.004, 16), { p: [0, bl, 0], r: [0, 0, Math.PI] })
    b.add(blade, rod(v(0, bl * 1.12), v(0, bl * 0.25), 0.014, 0.004))
    for (const y of [0.37, 0.63]) b.add(grip, rod(v(0, length * (y - 0.06)), v(0, length * (y + 0.06)), 0.014))
  } else {
    b.add(grip, rod(v(-0.035, 0.006), v(0.035, 0.006), 0.016))
    b.add(grip, rod(v(0, 0), v(0, 0.08), 0.015, 0.012))
  }
  return b.build()
}

export function kayak(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const L = 1.5
  const hullMat = mat(main, { roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.3 })
  const trim = mat(accent, { roughness: 0.42, clearcoat: 0.3 })
  // x = length, y = up, z = beam.
  const half = (u: number) => 0.155 * Math.max(0, 1 - Math.abs(u) ** 2.3) ** 0.85 + 0.002
  const sheer = (u: number) => 0.115 + 0.07 * Math.abs(u) ** 2.6
  const keel = (u: number) => 0.09 * Math.abs(u) ** 3.2
  const deck = (u: number, s: number) => sheer(u) + 0.042 * (1 - Math.abs(u) ** 2) * Math.max(0, 1 - s * s) ** 0.6
  const section = (u: number, from: number, to: number) => Array.from({ length: 17 }, (_, j) => {
    const a = from + (to - from) * (j / 16)
    const c = Math.cos(a), s = Math.sin(a)
    const x = Math.sign(c) * Math.abs(c) ** 0.8
    const y = s >= 0 ? deck(u, x) : sheer(u) - (sheer(u) - keel(u)) * Math.abs(s) ** 0.75
    return v((u * L) / 2, y, x * half(u))
  })
  const us = Array.from({ length: 81 }, (_, i) => -Math.cos((i / 80) * Math.PI))
  b.add(hullMat, loft(us.map((u) => section(u, 0, Math.PI)), false))
  b.add(hullMat, loft(us.map((u) => section(u, Math.PI, Math.PI * 2)), false))
  for (const s of [-1, 1]) b.add(trim, tube(us.map((u) => v((u * L) / 2, sheer(u), s * half(u))), 0.012, 140, false, 8))

  // Cockpit: dark well, raised coaming, seat and backrest.
  const cx = -0.06, rx = 0.245, rz = 0.103
  const top = (x: number, z: number) => deck((x * 2) / L, z / half((x * 2) / L))
  const rimPts = (k: number, lift: number) => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2
    const x = cx + Math.cos(a) * rx * k, z = Math.sin(a) * rz * k
    return v(x, top(x, z) + lift, z)
  })
  b.add(n.rubber, loft([1, 0.85, 0.65, 0.45, 0.25, 0.01].map((k) => rimPts(k, 0.008)), true, false, true))
  b.add(n.black, tube(rimPts(1.03, 0.02), 0.015, 120, true, 10))
  const y0 = top(cx, 0)
  b.add(n.dark, box(0.12, 0.13, 0.03, 0.02), { p: [cx - 0.02, y0 + 0.018, 0], r: [Math.PI / 2, 0, 0] })
  // Backrest: a padded band hugging the rear of the cockpit.
  const back = (lift: number) => Array.from({ length: 15 }, (_, i) => {
    const a = Math.PI + (i / 14 - 0.5) * 1.9
    const x = cx + Math.cos(a) * rx * 0.78, z = Math.sin(a) * rz * 0.95
    return v(x - lift * 0.3, top(x, z) + lift + 0.012, z)
  })
  b.add(n.dark, ribbon(back(0.05), 0.07, 0.022, v(0, 1, 0), 30))
  b.add(trim, tube(back(0.088), 0.007, 30))
  b.add(trim, tube(rimPts(1.22, 0.004), 0.006, 100, true, 6))

  // Hatches, bungee lacing and end handles.
  for (const [x, r] of [[-0.46, 0.07], [0.33, 0.056]] as const) {
    const ring = (k: number, lift: number) => Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2
      const px = x + Math.cos(a) * r * k, z = Math.sin(a) * r * 0.85 * k
      return v(px, top(px, z) + lift, z)
    })
    b.add(n.black, loft([1, 0.75, 0.5, 0.25, 0.01].map((k) => ring(k, 0.008)), true, false, true))
    b.add(trim, tube(ring(1.06, 0.007), 0.0065, 64, true, 6))
  }
  const lace = (x: number, z: number) => v(x, top(x, z) + 0.009, z)
  for (const [x0, x1, w] of [[0.42, 0.56, 0.05], [0.2, 0.26, 0.085]] as const) {
    for (const s of [-1, 1]) b.add(n.black, tube([lace(x0, s * w), lace((x0 + x1) / 2, 0), lace(x1, -s * w * 0.7)], 0.0045, 24))
    for (const x of [x0, x1]) for (const s of [-1, 1]) b.add(n.black, rod(lace(x, s * w * (x === x0 ? 1 : 0.7)).add(v(0, -0.012, 0)), lace(x, s * w * (x === x0 ? 1 : 0.7)).add(v(0, 0.006, 0)), 0.009))
  }
  for (const s of [-1, 1]) {
    const tip = v((s * L) / 2, sheer(s) + 0.004, 0)
    b.add(n.black, tube([tip.clone().add(v(-s * 0.075, 0.004, 0.02)), tip.clone().add(v(-s * 0.025, 0.035, 0)), tip.clone().add(v(-s * 0.075, 0.004, -0.02))], 0.007, 24))
  }
  const g = b.build()

  const pad = paddle(1.22, trim, mat('#2c3034', { roughness: 0.3, metalness: 0.3 }), n.rubber, true)
  // Resting across the cockpit, blades flat-ish.
  const holder = new THREE.Group()
  pad.position.y = -0.61
  holder.add(pad)
  holder.rotation.set(90 * DEG, -58 * DEG, 0)
  holder.position.set(0.1, 0.207, 0)
  g.add(holder)
  const out = new THREE.Group()
  g.rotation.y = -52 * DEG
  out.add(g)
  return out
}

export function paddleboard(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const spec: BoardSpec = {
    length: 1.35,
    width: (t) => 0.32 * (0.9 + 0.1 * Math.sin(Math.PI * t)) * ends(t, 0.12, 0.34, 2.6, 1.8),
    thick: (t) => 0.06 * (0.7 + 0.3 * Math.sin(Math.PI * t)),
    lift: (t) => (t > 0.8 ? ((t - 0.8) / 0.2) ** 2 * 0.07 : 0),
    rail: 2.6,
  }
  const art = canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = '#f4f1e8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = main
    c.beginPath()
    c.moveTo(0, h * 0.3); c.quadraticCurveTo(w / 2, h * 0.2, w, h * 0.3); c.lineTo(w, 0); c.lineTo(0, 0)
    c.fill()
    c.fillRect(0, 0, w * 0.1, h)
    c.fillRect(w * 0.9, 0, w * 0.1, h)
    c.fillStyle = accent
    c.beginPath()
    c.moveTo(0, h * 0.33); c.quadraticCurveTo(w / 2, h * 0.23, w, h * 0.33); c.lineTo(w, h * 0.36); c.quadraticCurveTo(w / 2, h * 0.26, 0, h * 0.36)
    c.fill()
    // Traction pad with cut grooves.
    c.fillStyle = '#3d4448'
    c.beginPath(); c.roundRect(w * 0.14, h * 0.45, w * 0.72, h * 0.45, 44); c.fill()
    c.strokeStyle = '#6a7378'
    c.lineWidth = 5
    for (let x = w * 0.22; x < w * 0.84; x += w * 0.094) { c.beginPath(); c.moveTo(x, h * 0.47); c.lineTo(x, h * 0.88); c.stroke() }
    c.fillStyle = accent
    c.fillRect(w * 0.14, h * 0.87, w * 0.72, h * 0.012)
  })
  const { top, bottom } = board(spec, 100, 24)
  const skin = mat('#ffffff', { map: art, roughness: 0.55 })
  b.add(skin, top)
  b.add(mat(main, { roughness: 0.45, clearcoat: 0.3 }), bottom)
  // Rail band, carry handle, bungees on the nose, fin.
  const rail = (s: number) => Array.from({ length: 60 }, (_, i) => boardSurface(spec, 0.01 + (i / 59) * 0.98, s))
  for (const s of [-1, 1]) b.add(mat(accent, { roughness: 0.5 }), tube(rail(s), 0.008, 120))
  const on = (t: number, x: number, lift = 0.008) => boardSurface(spec, t, x).add(v(0, 0, lift))
  b.add(n.black, ribbon([on(0.46, 0, 0.002), on(0.49, 0, 0.028), on(0.53, 0, 0.028), on(0.56, 0, 0.002)], 0.045, 0.012, v(1, 0, 0), 30))
  for (const [a, c] of [[-0.55, 0.45], [0.55, -0.45]] as const) b.add(n.black, tube([on(0.69, a), on(0.745, 0, 0.012), on(0.8, c)], 0.006, 24))
  for (const t of [0.69, 0.8]) for (const x of [-0.55, 0.55]) b.add(n.metal, new THREE.TorusGeometry(0.012, 0.004, 8, 16), { p: on(t, t === 0.8 ? x * 0.82 : x, 0.002) })
  b.add(mat(shade(accent, -0.15), { roughness: 0.4 }), fin(0.13, 0.11, 0.014), { p: [0, -0.53, -0.015] })
  const boardGroup = b.build()
  boardGroup.rotation.set(0, -24 * DEG, -24 * DEG, 'ZYX')

  const pad = paddle(1.22, mat(accent, { roughness: 0.35, clearcoat: 0.4 }), mat('#2c3034', { roughness: 0.3, metalness: 0.3 }), n.black, false)
  // Blade down, T-grip up, crossing behind the board.
  const holder = new THREE.Group()
  pad.rotation.z = Math.PI
  pad.position.y = 0.61
  holder.add(pad)
  holder.rotation.z = 30 * DEG
  holder.position.set(0.03, -0.03, -0.14)
  const g = new THREE.Group()
  g.add(boardGroup, holder)
  return g
}

export function surfboard(main: string, accent: string): THREE.Group {
  const b = new Builder()
  const spec: BoardSpec = {
    length: 1.3,
    width: (t) => {
      // Widest just below the middle, drawn to a point at the nose, narrow squash tail.
      const w = t > 0.46 ? (1 - ((t - 0.46) / 0.54) ** 2.1) ** 0.95 : 1 - 0.56 * ((0.46 - t) / 0.46) ** 2.2
      return 0.36 * Math.max(0, w) * ends(t, 0.012, 0.004)
    },
    thick: (t) => 0.008 + 0.036 * Math.sin(Math.PI * Math.min(0.97, t * 0.94 + 0.03)) ** 0.7,
    lift: (t) => (t > 0.62 ? ((t - 0.62) / 0.38) ** 2 * 0.12 : 0) + (t < 0.2 ? ((0.2 - t) / 0.2) ** 2 * 0.035 : 0),
    rail: 2.3,
  }
  const art = canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = main
    c.fillRect(0, 0, w, h)
    const rnd = random(3)
    c.fillStyle = accent
    for (const [y, t] of [[0.56, 0.1], [0.685, 0.035], [0.735, 0.016]] as const) {
      c.beginPath()
      c.moveTo(0, h * y); c.lineTo(w / 2, h * (y - 0.09)); c.lineTo(w, h * y)
      c.lineTo(w, h * (y + t)); c.lineTo(w / 2, h * (y + t - 0.09)); c.lineTo(0, h * (y + t))
      c.fill()
    }
    // Stringer.
    c.fillStyle = '#8a5a34'
    c.fillRect(w / 2 - 3, 0, 6, h)
    // Wax on the deck.
    c.fillStyle = 'rgba(255,255,255,0.22)'
    for (let i = 0; i < 500; i++) { c.beginPath(); c.arc(w * (0.2 + 0.6 * rnd()), h * (0.74 + 0.18 * rnd()), 2 + rnd() * 2, 0, 7); c.fill() }
  })
  const { top, bottom } = board(spec, 110, 24)
  // The glassed graphic wraps both faces; the underside is the one on show, fins and all.
  const glass = mat('#ffffff', { map: art, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.15 })
  b.add(glass, top)
  b.add(glass, bottom)
  for (const s of [-1, 1]) b.add(mat(accent, { roughness: 0.3, clearcoat: 0.6 }), tube(Array.from({ length: 70 }, (_, i) => boardSurface(spec, 0.01 + (i / 69) * 0.985, s)), 0.0055, 140))
  const finMat = mat(shade(accent, -0.25), { roughness: 0.3, clearcoat: 0.6 })
  b.add(finMat, fin(0.13, 0.15, 0.012), { p: [0, -0.545, 0.012] })
  for (const s of [-1, 1]) b.add(finMat, fin(0.12, 0.13, 0.01), { p: [s * 0.082, -0.43, 0.008], r: [0, -s * 9 * DEG, -s * 3 * DEG] })
  // Leash plug and pad.
  b.add(mat('#2b2f33', { roughness: 0.9 }), box(0.14, 0.12, 0.012, 0.004), { p: [0, -0.56, 0.042] })
  const g = b.build()
  g.rotation.set(0, 142 * DEG, -32 * DEG, 'ZYX')
  return g
}
