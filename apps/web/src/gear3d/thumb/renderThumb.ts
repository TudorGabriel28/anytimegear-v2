/** One offscreen renderer draws every thumbnail, one model per idle slot, and keeps the result as a blob URL. */
import * as THREE from 'three'
import type { ModelShape } from '@anytimegear/core'
import { buildModel, disposeModel, viewOf } from '../model/index.ts'
import { direction, frame, vertices } from '../scene/framing.ts'
import { ENVIRONMENT_INTENSITY, configure, environment, lamps } from '../scene/lighting.ts'
import { contactShadow } from '../scene/shadow.ts'

const SIZE = 512

interface Job { shape: ModelShape; colors: [string, string]; resolve: (url: string) => void; reject: (e: unknown) => void }

const cache = new Map<string, Promise<string>>()
const done = new Map<string, string>()
const queue: Job[] = []
let busy = false
let rig: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null

const keyOf = (shape: ModelShape, colors: [string, string]) => `${shape}|${colors.join('|')}`

export const cachedThumb = (shape: ModelShape, colors: [string, string]): string | undefined => done.get(keyOf(shape, colors))

export function renderThumb(shape: ModelShape, colors: [string, string]): Promise<string> {
  const key = keyOf(shape, colors)
  let hit = cache.get(key)
  if (!hit) {
    hit = new Promise<string>((resolve, reject) => {
      queue.push({ shape, colors, resolve, reject })
      pump()
    })
    cache.set(key, hit)
    hit.then((url) => done.set(key, url), () => cache.delete(key))
  }
  return hit
}

function idle(fn: () => void): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 200 })
  else setTimeout(fn, 16)
}

function pump(): void {
  if (busy) return
  const job = queue.shift()
  if (!job) return
  busy = true
  idle(() => {
    draw(job.shape, job.colors)
      .then(job.resolve, job.reject)
      .finally(() => { busy = false; pump() })
  })
}

function setup() {
  if (rig) return rig
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setPixelRatio(1)
  renderer.setSize(SIZE, SIZE, false)
  renderer.setClearColor(0x000000, 0)
  configure(renderer)
  const scene = new THREE.Scene()
  scene.environment = environment(renderer).texture
  scene.environmentIntensity = ENVIRONMENT_INTENSITY
  scene.add(lamps().group)
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50)
  // A lost context is rebuilt from scratch on the next request.
  renderer.domElement.addEventListener('webglcontextlost', () => { rig = null })
  rig = { renderer, scene, camera }
  return rig
}

async function draw(shape: ModelShape, colors: [string, string]): Promise<string> {
  const { renderer, scene, camera } = setup()
  const model = buildModel(shape, colors)
  const shadow = contactShadow(model, 0.52)
  scene.add(model, shadow)
  try {
    const view = viewOf(model)
    const points = vertices(model)
    // Include the footprint so the shadow is not cut off.
    const bounds = new THREE.Box3().setFromPoints(points)
    for (const x of [bounds.min.x, bounds.max.x]) for (const z of [bounds.min.z, bounds.max.z]) points.push(new THREE.Vector3(x, 0, z))
    frame(camera, points, direction(view.azimuth, view.elevation), 1.08)
    renderer.render(scene, camera)
    // toBlob snapshots the canvas synchronously, before the drawing buffer can be cleared.
    const blob = await new Promise<Blob>((resolve, reject) =>
      renderer.domElement.toBlob((b) => (b ? resolve(b) : reject(new Error('Thumbnail export failed'))), 'image/png'))
    return URL.createObjectURL(blob)
  } finally {
    scene.remove(model, shadow)
    disposeModel(model)
    disposeModel(shadow)
  }
}
