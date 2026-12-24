import * as THREE from 'three'
import { Builder, DEG, ball, box, extrude, loft, mat, neutrals, ribbon, rod, roundedRect, shade, tube, v } from './kit.ts'
import { board, ends, type BoardSpec } from './boards.ts'
import { canvasTexture } from './textures.ts'

const hex = (c: THREE.Color) => `#${c.getHexString()}`

export function skis(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const L = 1.2
  const spec: BoardSpec = {
    length: L,
    width: (t) => {
      // Sidecut: wide shovel, narrow waist, medium tail.
      const w = t < 0.45 ? 0.072 + (0.085 - 0.072) * ((0.45 - t) / 0.45) ** 2 : 0.072 + (0.102 - 0.072) * Math.min(1, (t - 0.45) / 0.43) ** 2
      return w * ends(t, 0.025, 0.09, 3, 1.7)
    },
    thick: (t) => 0.009 + 0.011 * Math.sin(Math.PI * t) ** 2,
    lift: (t) => (t > 0.85 ? ((t - 0.85) / 0.15) ** 2 * 0.085 : 0) + (t < 0.05 ? ((0.05 - t) / 0.05) ** 2 * 0.012 : 0),
    rail: 6,
  }
  const art = () => canvasTexture(128, 1024, (c, w, h) => {
    c.fillStyle = main
    c.fillRect(0, 0, w, h)
    c.fillStyle = accent
    c.beginPath()
    c.moveTo(0, h * 0.2); c.lineTo(w, h * 0.08); c.lineTo(w, h * 0.2); c.lineTo(0, h * 0.32)
    c.fill()
    c.fillRect(0, h * 0.34, w, h * 0.018)
    c.fillRect(0, h * 0.86, w, h * 0.14)
    c.fillStyle = hex(shade(main, -0.35))
    c.fillRect(w * 0.44, h * 0.56, w * 0.12, h * 0.3)
  })
  const g = new THREE.Group()
  for (const side of [-1, 1]) {
    const b = new Builder()
    const deck = mat('#ffffff', { map: art(), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 })
    const { top, bottom } = board(spec, 110, 14)
    b.add(deck, top)
    b.add(n.black, bottom)
    // Binding: plate, toe with wings, heel with lever and brake arms.
    const y = -0.17, z = 0.012
    b.add(n.dark, box(0.05, 0.25, 0.016), { p: [0, y, z] })
    b.add(n.black, box(0.084, 0.06, 0.05), { p: [0, y + 0.098, z + 0.026] })
    b.add(mat(accent, { roughness: 0.4 }), box(0.05, 0.036, 0.018), { p: [0, y + 0.106, z + 0.055] })
    b.add(n.black, box(0.072, 0.082, 0.052), { p: [0, y - 0.085, z + 0.027] })
    b.add(mat(accent, { roughness: 0.4 }), box(0.042, 0.07, 0.022), { p: [0, y - 0.118, z + 0.058], r: [-18 * DEG, 0, 0] })
    b.add(n.metal, box(0.06, 0.018, 0.012), { p: [0, y + 0.048, z + 0.012] })
    for (const s of [-1, 1]) b.add(n.metal, tube([v(s * 0.03, y - 0.05, z + 0.012), v(s * 0.056, y - 0.085, z + 0.006), v(s * 0.056, y - 0.16, z - 0.012)], 0.005, 16))
    const ski = b.build()
    // Crossed into an X, one just in front of the other.
    ski.rotation.z = side * 27 * DEG
    ski.position.z = side * 0.042
    g.add(ski)
  }
  const poles = new Builder()
  const shaft = mat(shade(accent, 0.05), { roughness: 0.35, metalness: 0.4 })
  for (const s of [-1, 1]) {
    const foot = v(s * 0.36, -0.5, -0.11), head = v(s * 0.43, 0.36, -0.11)
    const along = head.clone().sub(foot).normalize()
    const p = (d: number) => foot.clone().addScaledVector(along, d)
    const len = foot.distanceTo(head)
    poles.add(n.metal, rod(foot, p(0.05), 0.0025, 0.007))
    poles.add(shaft, rod(p(0.05), p(len - 0.12), 0.008, 0.01))
    poles.add(n.black, rod(p(len - 0.13), p(len), 0.015, 0.018))
    poles.add(n.black, ball(head, 0.019))
    poles.add(n.strap, tube([p(len - 0.01), p(len - 0.03).add(v(s * 0.05, 0, 0)), p(len - 0.11).add(v(s * 0.05, 0, 0)), p(len - 0.12).add(v(s * 0.012, 0, 0))], 0.0055, 24))
    const q = new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), along)
    poles.add(n.black, new THREE.TorusGeometry(0.038, 0.0065, 8, 28), { p: p(0.075), q })
    for (let k = 0; k < 3; k++) {
      const spoke = v(0.038, 0, 0).applyAxisAngle(v(0, 0, 1), (k * Math.PI * 2) / 3).applyQuaternion(q)
      poles.add(n.black, rod(p(0.075), p(0.075).add(spoke), 0.0035))
    }
  }
  g.add(poles.build())
  return g
}

export function snowboard(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const L = 1.1
  const spec: BoardSpec = {
    length: L,
    width: (t) => (0.235 + 0.05 * (2 * t - 1) ** 2) * ends(t, 0.13, 0.13, 2.3, 2.3),
    thick: (t) => 0.01 + 0.008 * Math.sin(Math.PI * t),
    lift: (t) => (t > 0.84 ? ((t - 0.84) / 0.16) ** 2 * 0.05 : 0) + (t < 0.16 ? ((0.16 - t) / 0.16) ** 2 * 0.042 : 0),
    rail: 6,
  }
  const art = canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = main
    c.fillRect(0, 0, w, h)
    // Layered mountain ridges at the nose, echoed at the tail.
    const ridge = (base: number, peaks: number[], color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(0, base)
      peaks.forEach((p, i) => c.lineTo((w * (i + 0.5)) / peaks.length, base - p))
      c.lineTo(w, base); c.lineTo(w, h); c.lineTo(0, h)
      c.fill()
    }
    ridge(h * 0.8, [110, 250, 130, 190], accent)
    ridge(h * 0.86, [80, 130, 190, 90], hex(shade(accent, -0.35)))
    ridge(h * 0.97, [30, 55, 25, 45], hex(shade(accent, 0.45)))
    c.fillStyle = accent
    c.beginPath(); c.arc(w * 0.5, h * 0.18, w * 0.2, 0, Math.PI * 2); c.fill()
    c.fillRect(0, h * 0.3, w, 10)
    c.fillRect(0, h * 0.32, w, 4)
    // Speed stripes between the bindings.
    for (const [y, t] of [[0.46, 0.035], [0.52, 0.016], [0.55, 0.007]] as const) {
      c.beginPath()
      c.moveTo(0, h * (y + 0.05)); c.lineTo(w, h * (y - 0.03)); c.lineTo(w, h * (y - 0.03 + t)); c.lineTo(0, h * (y + 0.05 + t))
      c.fill()
    }
  })
  const { top, bottom } = board(spec, 100, 18)
  b.add(mat('#ffffff', { map: art, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.35 }), top)
  b.add(n.black, bottom)

  const plate = mat('#2a2e32', { roughness: 0.5 })
  const trim = mat(accent, { roughness: 0.4 })
  for (const [y, angle] of [[0.19, 15], [-0.19, -6]] as const) {
    const q = new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), angle * DEG)
    const place = (x: number, dy: number, z: number) => v(x, dy, z).applyQuaternion(q).add(v(0, y, 0.008))
    // Boot lies across the board (along x); heel at -x, toe at +x.
    b.add(plate, extrude(roundedRect(0.215, 0.12, 0.035), 0.024, 0.007), { p: place(0, 0, 0.01), q })
    b.add(trim, new THREE.CylinderGeometry(0.033, 0.033, 0.01, 24), { p: place(0, 0, 0.027), q: q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), 90 * DEG)) })
    // Highback: a curved cupped shell at the heel.
    const rings: THREE.Vector3[][] = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      const half = 0.064 * (1 - 0.45 * u ** 2)
      const ring: THREE.Vector3[] = []
      for (let j = 0; j <= 14; j++) {
        const s = (j / 14) * 2 - 1
        ring.push(place(-0.105 - 0.035 * u + 0.035 * s * s, s * half, 0.022 + u * 0.155 - (i === 12 ? 0.012 * s * s : 0)))
      }
      rings.push(ring)
    }
    b.add(plate, loft(rings, false))
    b.add(plate, loft(rings.map((r) => r.map((p) => p.clone().add(v(-0.012, 0, 0).applyQuaternion(q)))), false, false, true))
    b.add(plate, tube(rings.map((r) => r[0]!), 0.0075, 24))
    b.add(plate, tube(rings.map((r) => r[14]!), 0.0075, 24))
    b.add(plate, tube(rings[12]!, 0.0085, 24))
    for (const [x, lift] of [[-0.045, 0.1], [0.068, 0.072]] as const) {
      const strap = [place(x, -0.064, 0.02), place(x, -0.05, lift * 0.85), place(x, 0, lift), place(x, 0.05, lift * 0.85), place(x, 0.064, 0.02)]
      b.add(n.strap, ribbon(strap, 0.036, 0.011, v(1, 0, 0).applyQuaternion(q), 24))
      b.add(trim, ribbon(strap.slice(1, 4), 0.022, 0.015, v(1, 0, 0).applyQuaternion(q), 16))
      b.add(n.metal, box(0.026, 0.018, 0.016), { p: place(x, -0.055, lift * 0.82), q })
    }
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      const p = place(sx * 0.02, sy * 0.014, 0.033)
      b.add(n.metal, ball(p, 0.005, 8))
    }
  }
  const g = b.build()
  g.rotation.z = -34 * DEG
  return g
}

export function helmet(main: string, accent: string): THREE.Group {
  const n = neutrals()
  const b = new Builder()
  const shell = mat(main, { roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.18 })
  const A = 0.38, H = 0.4, C = 0.45

  // Lower edge (polar angle from the crown) as a function of azimuth; 0 = front.
  const key: [number, number][] = [[0, 66], [35, 70], [62, 94], [92, 118], [125, 112], [180, 102]]
  const edge = (az: number) => {
    const d = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))) / DEG
    for (let i = 1; i < key.length; i++) {
      const [x1, y1] = key[i - 1]!, [x2, y2] = key[i]!
      if (d <= x2) {
        const t = (d - x1) / (x2 - x1)
        return (y1 + (y2 - y1) * (t * t * (3 - 2 * t))) * DEG
      }
    }
    return 102 * DEG
  }
  const point = (az: number, polar: number, k = 1) => {
    const s = Math.sin(polar)
    // Below the equator the shell drops nearly straight rather than closing under.
    const flare = polar > Math.PI / 2 ? 1 - 0.35 * (polar - Math.PI / 2) ** 2 : s
    return v(Math.sin(az) * A * flare * k, Math.cos(polar) * H * k, Math.cos(az) * C * flare * k)
  }
  const surface = (k: number, flip: boolean) => loft(Array.from({ length: 29 }, (_, i) =>
    Array.from({ length: 72 }, (_, j) => {
      const az = (j / 72) * Math.PI * 2
      return point(az, 0.001 + (edge(az) - 0.001) * (i / 28), k)
    })), true, false, flip)
  b.add(shell, surface(1, true))
  b.add(n.black, surface(0.93, false))
  b.add(n.black, tube(Array.from({ length: 90 }, (_, j) => {
    const az = (j / 90) * Math.PI * 2
    return point(az, edge(az), 0.975)
  }), 0.019, 160, true, 10))

  // Vents: dark slots following the surface, with a raised lip.
  const patch = (az: number, p0: number, p1: number, w: number, material: THREE.Material, k: number) => {
    const rows: THREE.Vector3[][] = []
    for (let i = 0; i <= 10; i++) {
      const u = i / 10
      const half = w * Math.sqrt(Math.max(0.02, 1 - (2 * u - 1) ** 4))
      const polar = (p0 + (p1 - p0) * u) * DEG
      rows.push(Array.from({ length: 7 }, (_, j) => {
        const off = ((j / 6) * 2 - 1) * half
        // Offset sideways in world units so slots keep their width near the crown.
        return point(az * DEG + off / (A * Math.max(0.25, Math.sin(polar))), polar, k)
      }))
    }
    b.add(material, loft(rows, false, false, true))
    b.add(material, tube([...rows.map((r) => r[0]!), ...rows.map((r) => r[6]!).reverse()], 0.007, 60, true, 6))
  }
  for (const az of [-28, 28]) patch(az, 16, 46, 0.02, n.black, 1.004)
  for (const az of [-68, 68]) patch(az, 34, 62, 0.018, n.black, 1.004)
  for (const az of [152, 208]) patch(az, 30, 64, 0.02, n.black, 1.004)
  // Accent centre stripe.
  const stripe = mat(accent, { roughness: 0.3, clearcoat: 0.6 })
  for (const az of [0, 180]) {
    const rows = Array.from({ length: 21 }, (_, i) => {
      const polar = 0.002 + (i / 20) * ((az === 0 ? 58 : 96) * DEG)
      return [-1, -0.33, 0.33, 1].map((s) => point(az * DEG + (s * 0.035) / (A * Math.max(0.2, Math.sin(polar))) * (az === 0 ? 1 : -1), polar, 1.006))
    })
    b.add(stripe, loft(rows, false, false, az === 0))
  }

  // Goggles: curved mirrored lens, frame and strap round the back.
  const lensAt = (s: number, t: number, k: number) => {
    // s in [-1,1] across, t in [0,1] top to bottom.
    const az = s * 62 * DEG
    const top = 68 + 3 * s * s
    const bottom = 104 - 4 * s * s - 9 * Math.exp(-((s / 0.17) ** 2))
    return point(az, (top + (bottom - top) * t) * DEG, k)
  }
  const lens = mat(shade(accent, -0.25), { roughness: 0.08, metalness: 0.75, clearcoat: 1, iridescence: 0.6, side: THREE.DoubleSide })
  b.add(lens, loft(Array.from({ length: 13 }, (_, i) => Array.from({ length: 37 }, (_, j) => lensAt((j / 36) * 2 - 1, i / 12, 1.075 + 0.03 * Math.sin((i / 12) * Math.PI)))), false, false, true))
  const rim: THREE.Vector3[] = []
  for (let j = 0; j <= 36; j++) rim.push(lensAt((j / 36) * 2 - 1, 0, 1.078))
  for (let i = 1; i < 8; i++) rim.push(lensAt(1, i / 8, 1.08))
  for (let j = 36; j >= 0; j--) rim.push(lensAt((j / 36) * 2 - 1, 1, 1.078))
  for (let i = 7; i > 0; i--) rim.push(lensAt(-1, i / 8, 1.08))
  b.add(n.white, tube(rim, 0.022, 180, true, 10))
  const strap = Array.from({ length: 33 }, (_, i) => point((58 + (244 * i) / 32) * DEG, (84 - 7 * Math.sin((i / 32) * Math.PI)) * DEG, 1.035))
  b.add(mat(accent, { roughness: 0.8 }), ribbon(strap, 0.075, 0.014, v(0, 1, 0), 96))

  // Padded ear covers and chin strap with buckle.
  for (const s of [-1, 1]) {
    b.add(n.strap, new THREE.SphereGeometry(1, 24, 18), { p: point(s * 100 * DEG, 116 * DEG, 0.96), s: [0.038, 0.12, 0.13] })
    b.add(n.black, ribbon([point(s * 88 * DEG, 118 * DEG, 0.94), v(s * 0.25, -0.255, 0.12), v(s * 0.11, -0.29, 0.21), v(0, -0.298, 0.235)], 0.036, 0.011, v(0, 0, 1), 30))
  }
  b.add(n.dark, box(0.072, 0.048, 0.03), { p: [0.02, -0.296, 0.235] })

  const g = b.build()
  g.rotation.x = 0.04
  return g
}

