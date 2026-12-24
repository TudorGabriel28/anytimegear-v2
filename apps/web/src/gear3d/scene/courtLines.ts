/** Painted floor: a flat hall-floor shader and crisp line ribbons that can paint themselves along their length. */
import * as THREE from 'three'
import { FLOOR, FLOOR_DEEP } from '../theme.ts'

/** Points are [x, z] on the floor. */
export type Path = [number, number][]

export const segment = (a: [number, number], b: [number, number]): Path => [a, b]

export function rect(cx: number, cz: number, w: number, d: number): Path {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]
}

/** Angles in degrees; 90 points towards the viewer (+z). */
export function arc(cx: number, cz: number, r: number, from: number, to: number, rz = r): Path {
  const n = Math.max(8, Math.ceil(Math.abs(to - from) / 3))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = THREE.MathUtils.degToRad(from + ((to - from) * i) / n)
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * rz]
  })
}

/** Cuts a path into dashes. */
export function dashes(path: Path, dash: number, gap: number): Path[] {
  const out: Path[] = []
  let current: Path = [path[0]!]
  let on = true
  let left = dash
  for (let i = 1; i < path.length; i++) {
    let [ax, az] = path[i - 1]!
    const [bx, bz] = path[i]!
    let len = Math.hypot(bx - ax, bz - az)
    while (len > left) {
      const t = left / len
      ax += (bx - ax) * t
      az += (bz - az) * t
      len -= left
      if (on) { current.push([ax, az]); out.push(current) }
      current = [[ax, az]]
      on = !on
      left = on ? dash : gap
    }
    left -= len
    if (on) current.push([bx, bz])
  }
  if (on && current.length > 1) out.push(current)
  return out
}

interface Fade { centre: [number, number]; near: number; far: number }

const fadeGLSL = /* glsl */ `
  uniform vec2 uCentre; uniform float uNear; uniform float uFar; uniform vec3 uBase;
  float horizon(vec2 p) { return smoothstep(uNear, uFar, length(p - uCentre)); }
`

const vertex = /* glsl */ `
  attribute float aT; varying float vT; varying vec2 vP;
  void main() {
    vT = aT;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vP = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const uniforms = (fade: Fade) => ({
  uCentre: { value: new THREE.Vector2(...fade.centre) },
  uNear: { value: fade.near },
  uFar: { value: fade.far },
  uBase: { value: new THREE.Color(FLOOR) },
})

/** The floor keeps exactly #0E5E5B at its edges; inside it has faint boards of tone and a soft sheen. */
export function floorMesh(size: number, fade: Fade, sheenAt: [number, number], sheen = 1): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms(fade),
      uDeep: { value: new THREE.Color(FLOOR_DEEP) },
      uSheen: { value: new THREE.Vector2(...sheenAt) },
      uAmount: { value: sheen },
    },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      ${fadeGLSL}
      uniform vec3 uDeep; uniform vec2 uSheen; uniform float uAmount; varying vec2 vP;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float tone = noise(vP * 0.55) * 0.65 + noise(vP * vec2(5.0, 0.45)) * 0.35 - 0.5;
        vec3 c = mix(uBase, uDeep, max(-tone, 0.0) * 0.55);
        c *= 1.0 + max(tone, 0.0) * 0.16;
        vec2 d = (vP - uSheen) * vec2(0.55, 0.3);
        c += vec3(0.010, 0.026, 0.025) * uAmount * exp(-dot(d, d));
        gl_FragColor = vec4(mix(c, uBase, horizon(vP)), 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), material)
  mesh.position.z = fade.centre[1]
  mesh.renderOrder = 0
  return mesh
}

export interface Line { mesh: THREE.Mesh; setProgress: (p: number) => void }

/** One painted line (or a set of dashes) as a flat ribbon with mitred joints. */
export function paintLine(paths: Path | Path[], color: string, width: number, fade: Fade, order: number): Line {
  const list = (typeof paths[0]![0] === 'number' ? [paths] : paths) as Path[]
  const lengths = list.map((p) => p.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1]) : 0), 0))
  const total = lengths.reduce((a, b) => a + b, 0)
  const pos: number[] = [], t: number[] = [], idx: number[] = []
  let run = 0
  for (const path of list) {
    const closed = path.length > 2 && Math.hypot(path[0]![0] - path.at(-1)![0], path[0]![1] - path.at(-1)![1]) < 1e-4
    const base = pos.length / 3
    path.forEach((p, i) => {
      const prev = path[i - 1] ?? (closed ? path.at(-2)! : undefined)
      const next = path[i + 1] ?? (closed ? path[1]! : undefined)
      if (i) run += Math.hypot(p[0] - path[i - 1]![0], p[1] - path[i - 1]![1])
      const dir = (a: [number, number], b: [number, number]) => new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize()
      const d1 = prev ? dir(prev, p) : dir(p, next!)
      const d2 = next ? dir(p, next) : d1
      const n1 = new THREE.Vector2(-d1.y, d1.x)
      const mitre = n1.clone().add(new THREE.Vector2(-d2.y, d2.x)).normalize()
      const half = width / 2 / Math.max(0.4, mitre.dot(n1))
      pos.push(p[0] + mitre.x * half, 0, p[1] + mitre.y * half, p[0] - mitre.x * half, 0, p[1] - mitre.y * half)
      t.push(run / total, run / total)
      if (i) {
        const a = base + (i - 1) * 2
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    })
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1))
  geometry.setIndex(idx)
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms(fade), uColor: { value: new THREE.Color(color) }, uProgress: { value: 1 } },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      ${fadeGLSL}
      uniform vec3 uColor; uniform float uProgress; varying float vT; varying vec2 vP;
      void main() {
        if (vT > uProgress || uProgress <= 0.0) discard;
        gl_FragColor = vec4(mix(uColor, uBase, horizon(vP)), 1.0);
        #include <colorspace_fragment>
      }
    `,
    // Paint never writes depth: draw order alone decides which line is on top, so there is no z-fighting.
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.y = 0.0005
  mesh.renderOrder = 1 + order * 0.01
  return { mesh, setProgress: (p) => { material.uniforms.uProgress!.value = p } }
}
