/**
 * Gear is laid out in screen space, inside whatever rectangle the page leaves free: each item gets a cell, then its
 * footing and size on the floor are solved so that its projected outline fits that cell.
 */
import * as THREE from 'three'
import type { ModelShape } from '@anytimegear/core'
import type { HallArea } from '../index.tsx'

export const CAMERA = { fov: 32, height: 2.5, pitch: 18 }

const BULK: Record<ModelShape, number> = {
  bike: 14, tent: 13, kayak: 12, skis: 11, surfboard: 10, paddleboard: 9, snowboard: 8, backpack: 7,
  'tennis-racket': 6, skateboard: 5, helmet: 4, basketball: 3, 'soccer-ball': 2, football: 1,
}
/** Share of its cell an item fills: small things stay smaller than big ones. */
const FILL: Partial<Record<ModelShape, number>> = { basketball: 0.8, 'soccer-ball': 0.8, football: 0.82, helmet: 0.86, 'tennis-racket': 0.95, skateboard: 0.95 }

export interface Placement { position: THREE.Vector3; scale: number; index: number }
export interface LayoutItem { shape: ModelShape; outline: THREE.Vector3[] }

export function baseCamera(aspect: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, aspect, 0.1, 100)
  camera.position.set(0, CAMERA.height, 0)
  camera.rotation.x = -THREE.MathUtils.degToRad(CAMERA.pitch)
  camera.updateMatrixWorld()
  return camera
}

/** Used when the page does not say where it is free: the right half, or the lower half on portrait screens. */
export function defaultArea(width: number, height: number): HallArea {
  return width >= height
    ? { left: width * 0.45, top: height * 0.1, right: width * 0.98, bottom: height * 0.92 }
    : { left: width * 0.02, top: height * 0.5, right: width * 0.98, bottom: height * 0.92 }
}

/** Cells in fractions of the free rectangle, back row first. `b` is where the item's lowest point lands. */
interface Cell { x: number; w: number; b: number; h: number }

function cells(count: number, aspect: number): Cell[] {
  const rows = aspect >= 1.15
    ? count > 5 ? [3, 3] : [Math.floor(count / 2), Math.ceil(count / 2)]
    : count > 4 ? [1, 2, count - 3] : [Math.floor(count / 2), Math.ceil(count / 2)]
  // Row bottoms and heights; neighbouring rows overlap a little for depth.
  const bands = rows.length === 2 ? [{ b: 0.6, h: 0.6 }, { b: 1, h: 0.46 }] : [{ b: 0.42, h: 0.42 }, { b: 0.72, h: 0.34 }, { b: 1, h: 0.3 }]
  return rows.flatMap((n, row) => {
    const band = bands[row]!
    const inset = rows.length === 2 && row === 0 ? 0.03 : 0
    return Array.from({ length: n }, (_, i) => {
      const w = (1 - inset * 2) / n
      return { x: inset + w * (i + 0.5), w: w * 0.94, b: band.b, h: band.h }
    })
  })
}

export function layout(items: LayoutItem[], width: number, height: number, area: HallArea): Placement[] {
  const camera = baseCamera(width / height)
  const areaW = Math.max(40, area.right - area.left)
  const areaH = Math.max(40, area.bottom - area.top)
  const order = items.map((item, index) => ({ ...item, index })).sort((a, b) => BULK[b.shape] - BULK[a.shape]).slice(0, 6)
  const slots = cells(order.length, areaW / areaH)
  const p = new THREE.Vector3()
  const ray = new THREE.Vector3()

  // Screen pixel to floor point; kept well below the horizon so nothing runs off into the distance.
  const toFloor = (x: number, y: number, out: THREE.Vector3) => {
    const ndcY = Math.min(0.55, 1 - (y / height) * 2)
    ray.set((x / width) * 2 - 1, ndcY, 0.5).unproject(camera).sub(camera.position).normalize()
    return out.copy(camera.position).addScaledVector(ray, -camera.position.y / ray.y)
  }

  return order.map(({ shape, outline, index }, i) => {
    const cell = slots[i]!
    const fill = FILL[shape] ?? 1
    const maxW = cell.w * areaW * fill, maxH = cell.h * areaH * fill
    const wantX = area.left + cell.x * areaW, wantBottom = area.top + cell.b * areaH
    let footX = wantX, footY = wantBottom, scale = 0.5
    const position = new THREE.Vector3()
    // Perspective makes this mildly non-linear; a few rounds settle it to within a pixel.
    for (let round = 0; round < 8; round++) {
      toFloor(footX, footY, position)
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
      for (const q of outline) {
        p.copy(q).multiplyScalar(scale).add(position).project(camera)
        const x = (p.x * 0.5 + 0.5) * width, y = (0.5 - p.y * 0.5) * height
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y)
      }
      if (round === 7) break
      scale *= Math.min(maxW / (maxX - minX), maxH / (maxY - minY))
      footX += wantX - (minX + maxX) / 2
      footY += wantBottom - maxY
    }
    return { position, scale, index }
  })
}
