import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import type { HallSceneItem, HallSceneProps } from '../index.tsx'
import { hasWebGL, useOnScreen, useReducedMotion } from '../env.ts'
import { CourtFallback } from '../fallback.tsx'
import { buildModel, disposeModel, viewOf } from '../model/index.ts'
import { arc, paintLine } from '../scene/courtLines.ts'
import { vertices } from '../scene/framing.ts'
import { ENVIRONMENT_INTENSITY, configure, environment, lamps } from '../scene/lighting.ts'
import { contactShadow } from '../scene/shadow.ts'
import { FLOOR, LINE_HEX } from '../theme.ts'
import { buildCourt } from './court.ts'
import { CAMERA, defaultArea, layout, type Placement } from './layout.ts'

const PAINT = 1.6
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
/** Ease out with a small overshoot. */
const settle = (x: number) => { const t = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t }

/** Turns each item most of the way towards the angle it was posed for. */
const yawOf = (azimuth: number) => -THREE.MathUtils.degToRad(azimuth) * 0.7

function Hall({ items, onSelect, area, label, animate, pointer }: {
  items: HallSceneItem[]; onSelect: (slug: string) => void; area: HallSceneProps['area']; label: RefObject<HTMLDivElement | null>
  animate: boolean; pointer: RefObject<{ x: number; y: number; wake: () => void }>
}) {
  const { gl, scene, camera, size, invalidate } = useThree()
  // With frameloop="demand", coming back from "never" does not draw by itself.
  const frameloop = useThree((s) => s.frameloop)
  useEffect(() => { if (frameloop !== 'never') invalidate() }, [frameloop, invalidate])
  const [hovered, setHovered] = useState<number | null>(null)
  const clock = useRef(0)
  const lift = useRef<number[]>([])
  const drift = useRef(new THREE.Vector2())

  const key = items.map((i) => `${i.slug}|${i.shape}|${i.colors.join()}|${i.line}`).join(';')
  const court = useMemo(buildCourt, [])
  const gear = useMemo(() => items.map((item, index) => {
    const model = buildModel(item.shape, item.colors)
    const shadow = contactShadow(model, 0.55)
    const view = viewOf(model)
    const spin = new THREE.Group()
    spin.add(model)
    const bounds = new THREE.Box3().setFromObject(model, true)
    const extent = bounds.getSize(new THREE.Vector3())
    const root = new THREE.Group()
    root.add(spin, shadow)
    const radius = Math.max(0.3, Math.min(0.58, Math.max(extent.x, extent.z) * 0.54))
    const mark = paintLine(arc(0, 0, radius, -90, 270), LINE_HEX[item.line], 0.04, { centre: [0, 0], near: 50, far: 60 }, 20 + index)
    // The painted mark goes where the item actually touches the floor (boards lean on one end).
    const feet = vertices(model).filter((p) => p.y < 0.06)
    const foot = new THREE.Box3().setFromPoints(feet).getCenter(new THREE.Vector3())
    foot.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(view.azimuth))
    mark.mesh.position.set(foot.x, mark.mesh.position.y, foot.z)
    root.add(mark.mesh)
    const yaw = yawOf(view.azimuth)
    // A thinned copy of the posed model, for fitting it into its place on screen.
    const up = new THREE.Vector3(0, 1, 0)
    const outline = vertices(model, 17).map((p) => p.applyAxisAngle(up, yaw))
    return { item, root, spin, model, outline, extent, mark, yaw, centre: bounds.getCenter(new THREE.Vector3()) }
    // Items are compared by content so a new array with the same gear does not rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [key])

  useEffect(() => () => gear.forEach((g) => disposeModel(g.root)), [gear])
  useEffect(() => () => { disposeModel(court.floor); court.lines.forEach((l) => disposeModel(l.mesh)) }, [court])

  const free = area ?? defaultArea(size.width, size.height)
  const { left, top, right, bottom } = free
  const places = useMemo(() => {
    const map: (Placement | undefined)[] = []
    const list = gear.map((g) => ({ shape: g.item.shape, outline: g.outline }))
    for (const p of layout(list, size.width, size.height, { left, top, right, bottom })) map[p.index] = p
    return map
  }, [gear, size.width, size.height, left, top, right, bottom])

  // Lights, environment and the shadow-catching plane.
  const catcher = useMemo(() => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ color: '#02201f', opacity: 0.42, depthWrite: false }),
    )
    mesh.position.set(0, 0.001, -9)
    mesh.receiveShadow = true
    mesh.renderOrder = 5
    return mesh
  }, [])
  useEffect(() => () => disposeModel(catcher), [catcher])

  useEffect(() => {
    const env = environment(gl)
    scene.environment = env.texture
    scene.environmentIntensity = ENVIRONMENT_INTENSITY
    scene.background = new THREE.Color(FLOOR)
    const { group, key: sun } = lamps()
    sun.position.set(-4, 9, -1)
    sun.target.position.set(0.8, 0, -6.5)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.radius = 7
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.02
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 26 })
    sun.shadow.camera.updateProjectionMatrix()
    scene.add(group, sun.target)
    invalidate()
    return () => { scene.remove(group, sun.target); sun.shadow.dispose(); scene.environment = null; env.dispose() }
  }, [gl, scene, invalidate])

  useEffect(() => { pointer.current.wake = invalidate; invalidate() }, [pointer, invalidate, places, hovered, animate, items])

  useEffect(() => {
    gl.domElement.style.cursor = hovered === null ? '' : 'pointer'
    return () => { gl.domElement.style.cursor = '' }
  }, [gl, hovered])

  useFrame((_, delta) => {
    // Generous cap: on a slow device the intro should keep real time rather than crawl.
    const dt = Math.min(delta, 0.1)
    clock.current = animate ? clock.current + dt : 100
    const t = clock.current
    let moving = t < PAINT + 1.6

    for (const line of court.lines) line.setProgress(smooth((t - line.delay) / (PAINT - 0.6)))

    gear.forEach((g, i) => {
      const place = places[i]
      g.root.visible = !!place
      if (!place) return
      const arrive = (t - 1.05 - i * 0.11) / 0.65
      const k = settle(arrive)
      g.mark.setProgress(smooth((t - 0.75 - i * 0.1) / 0.6))
      const want = hovered === i ? 1 : 0
      const now = THREE.MathUtils.damp(lift.current[i] ?? 0, want, 9, dt)
      lift.current[i] = Math.abs(now - want) < 0.001 ? want : now
      if (lift.current[i] !== want) moving = true
      g.root.position.copy(place.position)
      g.root.scale.setScalar(place.scale)
      g.spin.visible = arrive > 0
      g.spin.position.y = (1 - k) * 0.35 + lift.current[i]! * 0.09
      g.spin.scale.setScalar(Math.max(0.001, 0.85 + 0.15 * k))
      g.spin.rotation.y = g.yaw + lift.current[i]! * 0.38
      const shadow = g.root.children[1] as THREE.Mesh
      ;(shadow.material as THREE.MeshBasicMaterial).opacity = 0.55 * smooth(arrive) * (1 - lift.current[i]! * 0.35)
    })

    // Parallax: the camera drifts a little and keeps looking at the same spot.
    const goal = animate ? pointer.current : { x: 0, y: 0 }
    drift.current.x = THREE.MathUtils.damp(drift.current.x, goal.x, 3, dt)
    drift.current.y = THREE.MathUtils.damp(drift.current.y, goal.y, 3, dt)
    if (Math.abs(drift.current.x - goal.x) + Math.abs(drift.current.y - goal.y) > 0.002) moving = true
    const focus = CAMERA.height / Math.tan(THREE.MathUtils.degToRad(CAMERA.pitch))
    camera.position.set(drift.current.x * 0.28, CAMERA.height + drift.current.y * 0.12, 0)
    camera.lookAt(0, 0, -focus)

    const el = label.current
    if (el) {
      const g = hovered === null ? undefined : gear[hovered]
      const place = hovered === null ? undefined : places[hovered]
      if (g && place) {
        camera.updateMatrixWorld()
        const top = new THREE.Vector3(g.centre.x, g.extent.y + 0.14, g.centre.z).multiplyScalar(place.scale).add(place.position).project(camera)
        const x = THREE.MathUtils.clamp((top.x * 0.5 + 0.5) * size.width, el.offsetWidth / 2 + 8, size.width - el.offsetWidth / 2 - 8)
        const y = Math.max((-top.y * 0.5 + 0.5) * size.height, el.offsetHeight + 8)
        // From the current items: the built gear is kept when only the names change language.
        el.textContent = items[hovered!]?.name ?? ''
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
        el.style.opacity = '1'
      } else el.style.opacity = '0'
    }
    if (moving) invalidate()
  })

  return (
    <>
      <primitive object={court.floor} dispose={null} />
      {court.lines.map((l) => <primitive key={l.mesh.uuid} object={l.mesh} dispose={null} />)}
      <primitive object={catcher} dispose={null} />
      {gear.map((g, i) => (
        <primitive
          key={g.root.uuid}
          object={g.root}
          dispose={null}
          onPointerOver={(e: { stopPropagation: () => void }) => { e.stopPropagation(); setHovered(i) }}
          onPointerOut={() => setHovered((h) => (h === i ? null : h))}
          onClick={(e: { stopPropagation: () => void; delta: number }) => { e.stopPropagation(); if (e.delta < 8) onSelect(g.item.slug) }}
        />
      ))}
    </>
  )
}

export default function HallScene({ items, onSelect, className, area }: HallSceneProps) {
  const host = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host, '0px')
  const reduced = useReducedMotion()
  const [lost, setLost] = useState(() => !hasWebGL())
  const pointer = useRef({ x: 0, y: 0, wake: () => {} })

  // Listen on the window: the title and search bar sit on top of the canvas.
  useEffect(() => {
    if (reduced) return
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = 1 - (e.clientY / window.innerHeight) * 2
      pointer.current.wake()
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [reduced])

  if (lost) return <div className={className} style={{ width: '100%', height: '100%' }}><CourtFallback /></div>
  return (
    <div ref={host} className={className} style={{ width: '100%', height: '100%', background: FLOOR, position: 'relative', overflow: 'hidden' }}>
      <Canvas
        aria-hidden="true"
        frameloop={visible ? 'demand' : 'never'}
        dpr={[1, 2]}
        shadows={{ type: THREE.PCFShadowMap }}
        camera={{ fov: CAMERA.fov, near: 0.1, far: 80, position: [0, CAMERA.height, 0], rotation: [-THREE.MathUtils.degToRad(CAMERA.pitch), 0, 0] }}
        gl={{ antialias: true }}
        style={{ position: 'absolute', inset: 0, touchAction: 'pan-y' }}
        onCreated={({ gl }) => {
          configure(gl)
          gl.domElement.addEventListener('webglcontextlost', () => { if (gl.domElement.isConnected) setLost(true) })
        }}
      >
        <Hall items={items} onSelect={onSelect} area={area} label={label} animate={!reduced} pointer={pointer} />
      </Canvas>
      <div
        ref={label}
        aria-hidden="true"
        style={{
          position: 'absolute', left: 0, top: 0, opacity: 0, pointerEvents: 'none', whiteSpace: 'nowrap',
          background: '#FFFFFF', color: '#0F1F1E', padding: '6px 10px', borderRadius: 4,
          font: "600 14px 'Instrument Sans Variable', system-ui, sans-serif", transition: 'opacity .15s',
        }}
      />
    </div>
  )
}

