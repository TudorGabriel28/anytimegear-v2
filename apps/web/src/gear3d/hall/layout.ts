/** Gear is placed in screen space (where it stands and how tall it looks), then projected back onto the floor. */
import * as THREE from 'three'
import type { ModelShape } from '@anytimegear/core'

export const CAMERA = { fov: 32, height: 2.5, pitch: 18 }

/** Screen position of the model's footing in NDC, and its size as a fraction of the reference length. */
interface Slot { x: number; y: number; size: number }

// Back row first: big items go there.
const WIDE: Slot[] = [
  { x: 0.53, y: -0.05, size: 0.52 },
  { x: 0.09, y: -0.25, size: 0.41 },
  { x: 0.71, y: -0.47, size: 0.35 },
  { x: 0.2, y: -0.73, size: 0.38 },
  { x: 0.53, y: -0.8, size: 0.33 },
  { x: 0.87, y: -0.8, size: 0.22 },
]
const TALL: Slot[] = [
  { x: -0.04, y: -0.34, size: 0.48 },
  { x: -0.62, y: -0.46, size: 0.36 },
  { x: 0.6, y: -0.44, size: 0.38 },
  { x: -0.4, y: -0.79, size: 0.37 },
  { x: 0.4, y: -0.8, size: 0.37 },
  { x: 0, y: -0.94, size: 0.2 },
]

const BULK: Record<ModelShape, number> = {
  bike: 14, tent: 13, kayak: 12, skis: 11, surfboard: 10, paddleboard: 9, snowboard: 8, backpack: 7,
  'tennis-racket': 6, skateboard: 5, helmet: 4, basketball: 3, 'soccer-ball': 2, football: 1,
}
/** Balls and helmets are small objects; do not blow them up to tent size. */
const TRUE_SIZE: Partial<Record<ModelShape, number>> = { basketball: 0.66, 'soccer-ball': 0.64, football: 0.68, helmet: 0.72, bike: 1.12, tent: 1.1, skis: 0.86, surfboard: 0.95, paddleboard: 0.95, kayak: 1.08 }

export interface Placement { position: THREE.Vector3; scale: number; index: number }

export function baseCamera(aspect: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, aspect, 0.1, 100)
  camera.position.set(0, CAMERA.height, 0)
  camera.rotation.x = -THREE.MathUtils.degToRad(CAMERA.pitch)
  camera.updateMatrixWorld()
  return camera
}

export function layout(shapes: ModelShape[], aspect: number): Placement[] {
  const camera = baseCamera(aspect)
  const slots = aspect >= 1 ? WIDE : TALL
  const tan = Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2))
  const order = shapes.map((shape, index) => ({ shape, index })).sort((a, b) => BULK[b.shape] - BULK[a.shape]).slice(0, slots.length)
  // Prefer the three back and two front slots; the sixth is only used for six items.
  return order.map(({ shape, index }, i) => {
    const slot = slots[i]!
    const ray = new THREE.Vector3(slot.x, slot.y, 0.5).unproject(camera).sub(camera.position).normalize()
    const position = camera.position.clone().addScaledVector(ray, -camera.position.y / ray.y)
    const depth = -position.clone().applyMatrix4(camera.matrixWorldInverse).z
    // Reference length in NDC-height units: follows the height on wide screens, the width on narrow ones.
    const reference = aspect >= 1 ? Math.min(1, aspect / 1.5) : Math.min(1, aspect * 1.25)
    const scale = slot.size * reference * 2 * tan * depth * (TRUE_SIZE[shape] ?? 1)
    return { position, scale, index }
  })
}
