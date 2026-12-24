import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import * as THREE from 'three'
import { useI18n } from '../../i18n/index.tsx'
import type { GearStageProps } from '../index.tsx'
import { hasWebGL, useOnScreen, useReducedMotion } from '../env.ts'
import { CourtFallback } from '../fallback.tsx'
import { buildModel, disposeModel, viewOf } from '../model/index.ts'
import { arc, floorMesh, paintLine, segment } from '../scene/courtLines.ts'
import { frame, direction, vertices } from '../scene/framing.ts'
import { ENVIRONMENT_INTENSITY, configure, environment, lamps } from '../scene/lighting.ts'
import { contactShadow } from '../scene/shadow.ts'
import { FLOOR, LINE_HEX } from '../theme.ts'

interface Motion { yaw: number; target: number; tilt: number; idle: boolean; invalidate: () => void }

function Turntable({ shape, main, accent, line, motion, spin }: {
  shape: GearStageProps['shape']; main: string; accent: string; line: GearStageProps['line']
  motion: RefObject<Motion>; spin: boolean
}) {
  const { gl, scene, camera, size, invalidate } = useThree()
  // With frameloop="demand", coming back from "never" does not draw by itself.
  const frameloop = useThree((s) => s.frameloop)
  useEffect(() => { if (frameloop !== 'never') invalidate() }, [frameloop, invalidate])

  const set = useMemo(() => {
    const model = buildModel(shape, [main, accent])
    const view = viewOf(model)
    const shadow = contactShadow(model, 0.6)
    const pivot = new THREE.Group()
    pivot.add(model, shadow)
    // The circle of the model's sweep, so no angle of the turntable can leave the frame.
    let radius = 0, height = 0
    for (const p of vertices(model)) {
      radius = Math.max(radius, Math.hypot(p.x, p.z))
      height = Math.max(height, p.y)
    }
    const fade = { centre: [0, 0] as [number, number], near: 1.6, far: 5 }
    const R = radius * 1.12
    // The floor's tone stays under the model so the panel's edges are exactly the floor colour.
    const floor = floorMesh(30, { centre: [0, 0], near: R * 0.7, far: R * 1.9 }, [-0.2, -0.2], 0.6)
    const lines = [
      paintLine(arc(0, 0, R, 0, 360), LINE_HEX[line], 0.032, fade, 3),
      paintLine(segment([-6, R * 0.55 + 1.1], [6, -1.7 + R * 0.55]), '#F3F6F5', 0.018, fade, 1),
      paintLine(arc(R * 1.5, -R * 0.4, R * 1.35, 0, 360), line === 'sky' ? LINE_HEX.yellow : LINE_HEX.sky, 0.016, fade, 2),
      paintLine(segment([-R * 1.45, -5], [-R * 0.75, 5]), line === 'red' ? LINE_HEX.lime : LINE_HEX.red, 0.02, fade, 0),
    ]
    return { model, shadow, pivot, floor, lines, view, radius, height, R }
  }, [shape, main, accent, line])

  useEffect(() => () => {
    disposeModel(set.pivot)
    disposeModel(set.floor)
    set.lines.forEach((l) => disposeModel(l.mesh))
  }, [set])

  useEffect(() => {
    const env = environment(gl)
    scene.environment = env.texture
    scene.environmentIntensity = ENVIRONMENT_INTENSITY
    scene.background = new THREE.Color(FLOOR)
    const light = lamps().group
    scene.add(light)
    invalidate()
    return () => { scene.remove(light); scene.environment = null; env.dispose() }
  }, [gl, scene, invalidate])

  useEffect(() => {
    motion.current.invalidate = invalidate
    motion.current.yaw = motion.current.target = THREE.MathUtils.degToRad(-set.view.azimuth)
    invalidate()
  }, [set, motion, invalidate])

  const frameFor = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      // Models are rarely as wide at the top as their sweep circle, so the upper ring is tightened.
      pts.push(new THREE.Vector3(Math.cos(a) * set.radius, 0, Math.sin(a) * set.radius))
      pts.push(new THREE.Vector3(Math.cos(a) * set.radius * 0.8, set.height, Math.sin(a) * set.radius * 0.8))
    }
    // Keep the painted circle in view too.
    for (let i = 0; i < 24; i++) pts.push(new THREE.Vector3(Math.cos((i / 24) * Math.PI * 2) * set.R, 0, Math.sin((i / 24) * Math.PI * 2) * set.R))
    return pts
  }, [set])

  const lastTilt = useRef(NaN)
  useEffect(() => { lastTilt.current = NaN; invalidate() }, [size, frameFor, invalidate])

  useFrame((_, delta) => {
    const m = motion.current
    const dt = Math.min(delta, 0.05)
    if (spin && m.idle) m.target += dt * 0.35
    m.yaw = THREE.MathUtils.damp(m.yaw, m.target, 12, dt)
    set.pivot.rotation.y = m.yaw
    const elevation = Math.max(8, Math.min(48, set.view.elevation + 4 + m.tilt))
    if (elevation !== lastTilt.current) {
      lastTilt.current = elevation
      const cam = camera as THREE.PerspectiveCamera
      cam.aspect = size.width / size.height
      frame(cam, frameFor, direction(0, elevation), 1.05)
    }
    if ((spin && m.idle) || Math.abs(m.target - m.yaw) > 0.0005) invalidate()
  })

  return (
    <>
      <primitive object={set.floor} dispose={null} />
      {set.lines.map((l) => <primitive key={l.mesh.uuid} object={l.mesh} dispose={null} />)}
      <primitive object={set.pivot} dispose={null} />
    </>
  )
}

export default function GearStage({ shape, colors, line, className }: GearStageProps) {
  const { t } = useI18n()
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  const reduced = useReducedMotion()
  const [lost, setLost] = useState(() => !hasWebGL())
  const motion = useRef<Motion>({ yaw: 0, target: 0, tilt: 0, idle: true, invalidate: () => {} })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)

  const touch = () => { motion.current.idle = false; motion.current.invalidate() }
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
    touch()
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    motion.current.target += (e.clientX - d.x) * 0.011
    // Vertical drag tilts only with a mouse or pen; on touch it scrolls the page.
    if (e.pointerType !== 'touch') motion.current.tilt = Math.max(-12, Math.min(28, motion.current.tilt + (e.clientY - d.y) * 0.2))
    drag.current = { id: d.id, x: e.clientX, y: e.clientY }
    motion.current.invalidate()
  }
  const up = () => { drag.current = null }
  const key = (e: KeyboardEvent) => {
    const m = motion.current
    if (e.key === 'ArrowLeft') m.target -= Math.PI / 12
    else if (e.key === 'ArrowRight') m.target += Math.PI / 12
    else if (e.key === 'ArrowUp') m.tilt = Math.min(28, m.tilt + 6)
    else if (e.key === 'ArrowDown') m.tilt = Math.max(-12, m.tilt - 6)
    else return
    e.preventDefault()
    touch()
  }

  if (lost) return <div className={className} style={{ width: '100%', height: '100%' }}><CourtFallback line={line} shape={shape} /></div>
  return (
    <div
      ref={host}
      className={className}
      style={{ width: '100%', height: '100%', background: FLOOR, touchAction: 'pan-y', cursor: 'grab', userSelect: 'none', overflow: 'hidden' }}
      tabIndex={0}
      role="application"
      aria-label={t.shop.stage.label(t.common.shapes[shape])}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <Canvas
        aria-hidden="true"
        frameloop={visible ? 'demand' : 'never'}
        dpr={[1, 2]}
        camera={{ fov: 26, near: 0.1, far: 60 }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          configure(gl)
          gl.domElement.addEventListener('webglcontextlost', () => { if (gl.domElement.isConnected) setLost(true) })
        }}
      >
        <Turntable shape={shape} main={colors[0]} accent={colors[1]} line={line} motion={motion} spin={!reduced} />
      </Canvas>
    </div>
  )
}
