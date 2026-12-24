import * as THREE from 'three'
import { Builder, DEG, ball, box, extrude, loft, mat, neutrals, ribbon, rod, shade, superPoint, tube, v } from './kit.ts'
import { board, boardSurface, ends, type BoardSpec } from './boards.ts'
import { canvasTexture, pebbles } from './textures.ts'

export function bike(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const paint = mat(main, { roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 })
  const trim = mat(accent, { roughness: 0.35, clearcoat: 0.4 })
  const gum = mat('#9a7650', { roughness: 0.8 })
  // Millimetres, scaled down at the end. Rear axle at the origin, drive side +z.
  const R = 355
  const rear = v(0, 0), front = v(1150, 0)
  const bb = v(430, -45)
  const seatDir = v(-Math.cos(74 * DEG), Math.sin(74 * DEG))
  const seatTop = bb.clone().addScaledVector(seatDir, 450)
  const headTop = v(875, 560)
  const headBottom = v(922, 440)

  for (const axle of [rear, front]) {
    const t = (r: number, tubeR: number, seg = 96, radial = 14) => new THREE.TorusGeometry(r, tubeR, radial, seg)
    b.add(n.rubber, t(R - 30, 27), { p: axle })
    // Knobbly tread: a centre row and two shoulder rows.
    for (let i = 0; i < 52; i++) {
      for (const [row, off] of [[0, 0], [-1, 0.5], [1, 0.5]] as const) {
        const a = ((i + off) / 52) * Math.PI * 2
        const rad = R - (row === 0 ? 2 : 9)
        b.add(n.rubber, new THREE.BoxGeometry(row === 0 ? 17 : 20, 11, row === 0 ? 17 : 13), {
          p: [axle.x + Math.cos(a) * rad, axle.y + Math.sin(a) * rad, row * 20], r: [0, 0, a - Math.PI / 2],
        })
      }
    }
    for (const s of [-1, 1]) b.add(gum, t(R - 46, 7, 96, 8), { p: [axle.x, axle.y, s * 17] })
    b.add(n.black, t(R - 62, 12, 96, 10), { p: axle, s: [1, 1, 1.5] })
    for (const s of [-1, 1]) b.add(trim, t(R - 62, 2.5, 96, 6), { p: [axle.x, axle.y, s * 18] })
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2, s = i % 2 ? 1 : -1
      const lead = a + s * ((i % 4) < 2 ? 0.34 : -0.34)
      b.add(n.metal, rod(axle.clone().add(v(Math.cos(a) * 26, Math.sin(a) * 26, s * 30)), axle.clone().add(v(Math.cos(lead) * (R - 68), Math.sin(lead) * (R - 68), 0)), 2.2, 2.2, 5))
    }
    b.add(n.dark, rod(v(axle.x, axle.y, -55), v(axle.x, axle.y, 55), 16, 16, 20))
    for (const s of [-1, 1]) b.add(n.dark, rod(v(axle.x, axle.y, s * 26), v(axle.x, axle.y, s * 34), 32, 32, 24))
    // Brake rotor, non-drive side.
    b.add(n.metal, t(78, 5, 48, 6), { p: [axle.x, axle.y, -45] })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      b.add(n.metal, rod(v(axle.x, axle.y, -45), v(axle.x + Math.cos(a + 0.5) * 76, axle.y + Math.sin(a + 0.5) * 76, -45), 4, 4, 5))
    }
  }

  // Frame.
  const tubeAB = (a: THREE.Vector3, c: THREE.Vector3, r1: number, r2 = r1) => {
    b.add(paint, rod(a, c, r1, r2, 20))
    b.add(paint, ball(a, r1, 16))
    b.add(paint, ball(c, r2, 16))
  }
  const seatJoint = bb.clone().addScaledVector(seatDir, 385)
  const headDir = headBottom.clone().sub(headTop).normalize()
  tubeAB(headBottom.clone().addScaledVector(headDir, 4), headTop.clone().addScaledVector(headDir, -8), 30)
  tubeAB(bb, seatTop, 22, 19)
  b.add(paint, tube([headBottom.clone().add(v(-8, 24)), v(720, 260), bb.clone().add(v(22, 14))], 29, 40, false, 18))
  b.add(paint, tube([headTop.clone().addScaledVector(headDir, 22), v(660, 455), seatJoint], 21, 40, false, 18))
  b.add(n.black, rod(headTop.clone().addScaledVector(headDir, -8), headTop.clone().addScaledVector(headDir, -20), 34, 30, 24))
  // Down-tube flash.
  b.add(trim, rod(v(605, 147), v(775, 296), 30.5, 30.5, 20))
  b.add(paint, rod(v(bb.x, bb.y, -44), v(bb.x, bb.y, 44), 34, 34, 24))
  for (const s of [-1, 1]) {
    const dropout = v(0, 0, s * 52)
    tubeAB(v(bb.x - 15, bb.y, s * 30), dropout, 15, 12)
    tubeAB(seatJoint.clone().add(v(-4, -20, s * 18)), dropout, 11, 11)
  }
  b.add(paint, rod(v(170, 140, -35), v(170, 140, 35), 9))

  // Suspension fork.
  const crown = headBottom.clone().addScaledVector(headDir, 34)
  const forkDir = front.clone().sub(crown).normalize()
  b.add(n.black, rod(headBottom, crown, 22, 22))
  b.add(n.black, box(62, 40, 140, 16), { p: crown, r: [0, 0, 26 * DEG] })
  for (const s of [-1, 1]) {
    const off = v(0, 0, s * 55)
    const mid = crown.clone().lerp(front, 0.45)
    b.add(n.metal, rod(crown.clone().add(off), mid.clone().add(off), 17, 17, 18))
    b.add(n.black, rod(mid.clone().add(off), front.clone().add(off).addScaledVector(forkDir, 8), 24, 21, 18))
    b.add(n.black, ball(front.clone().add(off).addScaledVector(forkDir, 8), 22))
    b.add(trim, rod(mid.clone().add(off), mid.clone().add(off).addScaledVector(forkDir, 18), 26.5, 26.5, 18))
  }
  const arch = crown.clone().lerp(front, 0.45).add(v(22, 20))
  b.add(n.black, tube([v(arch.x - 18, arch.y - 35, -55), v(arch.x + 6, arch.y + 14, 0), v(arch.x - 18, arch.y - 35, 55)], 11, 30))

  // Stem, bar, grips, levers.
  const steerTop = headTop.clone().addScaledVector(headDir, -48)
  b.add(n.black, rod(headTop, steerTop, 17, 17))
  const bar = steerTop.clone().add(v(58, 16))
  b.add(n.black, rod(steerTop, bar, 20, 19))
  const barPts = [v(-58, 42, -320), v(-34, 36, -200), v(0, 4, -55), v(0, 0, 0), v(0, 4, 55), v(-34, 36, 200), v(-58, 42, 320)].map((p) => p.add(bar))
  b.add(n.black, tube(barPts, 12.5, 70, false, 12))
  for (const s of [-1, 1]) {
    const end = barPts[s < 0 ? 0 : 6]!
    const inner = end.clone().lerp(barPts[s < 0 ? 1 : 5]!, 0.85)
    b.add(n.rubber, rod(end, inner, 19, 19, 18))
    b.add(trim, rod(end, end.clone().lerp(inner, -0.08), 21, 21, 18))
    const clamp = barPts[s < 0 ? 1 : 5]!
    b.add(n.dark, box(34, 26, 30, 8), { p: clamp.clone().add(v(12, -6, 0)) })
    b.add(n.metal, tube([clamp.clone().add(v(20, -6, 0)), clamp.clone().add(v(52, -18, s * 14)), clamp.clone().add(v(38, -28, s * 72))], 5.5, 20))
    // Brake and gear hoses.
    b.add(n.black, tube([clamp.clone().add(v(16, -6, 0)), v(1000, 560, s * 60), v(950, 430, s * 30), v(880, 380, s * 30), v(600, 130, s * 24), bb.clone().add(v(30, 30, s * 26))], 3.5, 50, false, 6))
  }

  // Seatpost and saddle.
  const postTop = seatTop.clone().addScaledVector(seatDir, 150)
  b.add(n.black, rod(seatTop, postTop, 15, 15))
  b.add(trim, rod(seatTop.clone().addScaledVector(seatDir, -6), seatTop.clone().addScaledVector(seatDir, 16), 25, 25))
  const saddle = Array.from({ length: 29 }, (_, i) => {
    const t = i / 28
    const x = postTop.x - 120 + 270 * t
    const half = 12 + 58 * Math.max(0, 1 - t) ** 1.7 * Math.min(1, t * 6 + 0.45)
    const y = postTop.y + 26 + 10 * (1 - t) ** 3 - 3 * t
    const h = 15 * Math.sin(Math.PI * (0.04 + 0.92 * t)) ** 0.4
    return Array.from({ length: 20 }, (_, j) => {
      const [z, dy] = superPoint((j / 20) * Math.PI * 2, half, h, 2.6)
      return v(x, y + dy, z)
    })
  })
  b.add(n.black, loft(saddle, true, true))
  b.add(n.metal, tube([v(postTop.x - 70, postTop.y + 14, 22), v(postTop.x, postTop.y, 18), v(postTop.x + 110, postTop.y + 14, 8)], 4.5, 24))

  // Drivetrain.
  const cog = (at: THREE.Vector3, r: number, teeth: number, thick: number, material: THREE.Material, holes: number) => {
    const s = new THREE.Shape()
    for (let i = 0; i <= teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2
      const rr = r + (i % 4 < 2 ? 6 : 0)
      if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
      else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    for (let k = 0; k < holes; k++) {
      const a = (k / holes) * Math.PI * 2
      s.holes.push(new THREE.Path().absarc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.24, 0, Math.PI * 2, true))
    }
    b.add(material, extrude(s, thick, thick * 0.25, 6), { p: at })
  }
  const ringZ = 52
  cog(v(bb.x, bb.y, ringZ), 92, 32, 8, n.dark, 5)
  for (const [i, r] of [66, 52, 40, 28].entries()) cog(v(0, 0, 34 + i * 8), r, Math.round(r / 3.2), 5, i % 2 ? n.metal : n.dark, 0)
  // Chain: top run, round the ring, back under, through the derailleur and over the cassette.
  const arcPts = (c: THREE.Vector3, r: number, from: number, to: number, z: number, k = 8) => Array.from({ length: k + 1 }, (_, i) => {
    const a = (from + (to - from) * (i / k)) * DEG
    return v(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, z)
  })
  const chain = [...arcPts(bb, 96, 100, -85, ringZ, 12), v(230, -138, 52), v(70, -128, 52), ...arcPts(v(38, -112), 24, -100, -250, 52, 5), ...arcPts(v(0, 0), 44, 215, 95, 52, 8), v(200, 50, 52)]
  b.add(n.black, tube(chain, 5, 200, true, 6))
  const links = new THREE.CatmullRomCurve3(chain, true, 'centripetal')
  for (let i = 0; i < 90; i++) b.add(n.metal, ball(links.getPointAt(i / 90), 6.2, 6), { })
  b.add(n.dark, ribbon([v(0, 0, 60), v(18, -55, 62), v(38, -112, 60)], 22, 12, v(1, 0, 0), 12))
  cog(v(38, -112, 52), 20, 10, 7, n.black, 0)
  // Cranks and pedals.
  for (const [s, a] of [[1, -38], [-1, 142]] as const) {
    const end = v(bb.x + Math.cos(a * DEG) * 172, bb.y + Math.sin(a * DEG) * 172, s * 72)
    b.add(n.black, rod(v(bb.x, bb.y, s * 68), end, 17, 12))
    b.add(n.black, ball(v(bb.x, bb.y, s * 68), 24))
    b.add(n.metal, rod(end, end.clone().add(v(0, 0, s * 28)), 7))
    const pz = end.z + s * 58
    for (const dx of [-36, 36]) b.add(trim, box(10, 20, 82, 4), { p: [end.x + dx, end.y, pz] })
    for (const dz of [-36, 0, 36]) b.add(trim, box(70, 14, 9, 4), { p: [end.x, end.y, pz + dz] })
  }
  // Bottle and cage on the down tube.
  b.add(trim, rod(v(578, 160), v(673, 247), 34, 34, 24))
  b.add(n.black, rod(v(673, 247), v(696, 268), 22, 16, 20))

  const g = b.build()
  g.scale.setScalar(1 / 1000)
  const out = new THREE.Group()
  out.add(g)
  return out
}

export function skateboard(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const spec: BoardSpec = {
    length: 1.1,
    width: (t) => 0.285 * ends(t, 0.15, 0.15, 2.1, 2.1),
    thick: () => 0.022,
    lift: (t) => {
      // Kicks bend away from the wheels (towards the grip side, +z).
      const k = Math.abs(t - 0.5) - 0.31
      return k > 0 ? (k / 0.19) ** 1.6 * 0.085 : 0
    },
    concave: 0.016,
    rail: 5,
  }
  const art = canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = main
    c.fillRect(0, 0, w, h)
    c.fillStyle = accent
    c.beginPath(); c.arc(w / 2, h * 0.5, w * 0.36, 0, Math.PI * 2); c.fill()
    for (const y of [0.3, 0.335, 0.66, 0.695]) c.fillRect(0, h * y, w, h * 0.018)
    c.fillStyle = main
    c.beginPath(); c.moveTo(w * 0.22, h * 0.53); c.lineTo(w * 0.42, h * 0.46); c.lineTo(w * 0.55, h * 0.5); c.lineTo(w * 0.68, h * 0.475); c.lineTo(w * 0.82, h * 0.53); c.closePath(); c.fill()
    c.fillStyle = accent
    for (const y of [0.08, 0.92]) { c.beginPath(); c.arc(w / 2, h * y, w * 0.16, 0, Math.PI * 2); c.fill() }
  })
  const { top, bottom } = board(spec, 100, 24)
  b.add(mat('#202326', { roughness: 0.96, bumpMap: pebbles(256, 9000, 1, 5), bumpScale: 1 }), top)
  b.add(mat('#ffffff', { map: art, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 }), bottom)
  // Maple ply edge.
  for (const s of [-1, 1]) b.add(mat('#c99b66', { roughness: 0.6 }), tube(Array.from({ length: 80 }, (_, i) => boardSurface(spec, 0.001 + (i / 79) * 0.998, s)), 0.0095, 160))

  const wheel = mat(shade(accent, 0.55), { roughness: 0.35, clearcoat: 0.4 })
  for (const t of [0.24, 0.76]) {
    const y = (t - 0.5) * spec.length
    const inward = t < 0.5 ? 1 : -1
    const deckZ = -0.011
    b.add(n.black, box(0.11, 0.13, 0.014), { p: [0, y, deckZ - 0.005] })
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      b.add(n.metal, ball(v(sx * 0.034, y + sy * 0.044, deckZ - 0.012), 0.008, 10))
      b.add(n.metal, ball(boardSurface(spec, t + (sy * 0.044) / spec.length, (sx * 0.034) / 0.1425), 0.007, 8))
    }
    // Truck: kingpin, bushings and a tapered hanger.
    b.add(n.metal, rod(v(0, y + inward * 0.025, deckZ), v(0, y - inward * 0.005, deckZ - 0.06), 0.034, 0.024))
    b.add(wheel, rod(v(0, y + inward * 0.043, deckZ - 0.022), v(0, y + inward * 0.02, deckZ - 0.068), 0.022, 0.022))
    b.add(n.metal, rod(v(0, y + inward * 0.048, deckZ - 0.012), v(0, y + inward * 0.012, deckZ - 0.085), 0.008))
    const axleZ = deckZ - 0.088
    for (const s of [-1, 1]) b.add(n.metal, rod(v(0, y - inward * 0.006, axleZ + 0.012), v(s * 0.1, y - inward * 0.006, axleZ), 0.028, 0.015))
    b.add(n.metal, rod(v(-0.175, y - inward * 0.006, axleZ), v(0.175, y - inward * 0.006, axleZ), 0.01))
    for (const s of [-1, 1]) {
      const profile = [[0.022, -0.033], [0.046, -0.033], [0.057, -0.022], [0.06, 0], [0.057, 0.022], [0.046, 0.033], [0.022, 0.033]].map(([r, h]) => new THREE.Vector2(r, h))
      const at = v(s * 0.138, y - inward * 0.006, axleZ)
      b.add(wheel, new THREE.LatheGeometry(profile, 36), { p: at, r: [0, 0, 90 * DEG] })
      b.add(n.metal, rod(at.clone().add(v(-0.026, 0, 0)), at.clone().add(v(0.026, 0, 0)), 0.024, 0.024, 20))
      b.add(n.dark, rod(at.clone().add(v(s * 0.02, 0, 0)), at.clone().add(v(s * 0.042, 0, 0)), 0.011, 0.011, 6))
    }
  }
  const deck = b.build()
  // Displayed like a shop wall board: underside to the viewer, set on the diagonal.
  deck.rotation.y = Math.PI
  const tilt = new THREE.Group()
  tilt.add(deck)
  tilt.rotation.set(0, 30 * DEG, -40 * DEG, 'ZYX')
  const out = new THREE.Group()
  out.add(tilt)
  return out
}
