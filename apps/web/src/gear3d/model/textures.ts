/** Textures painted in code, never downloaded. */
import * as THREE from 'three'

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, color = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(canvas)
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Deterministic pseudo-random, so every render of a model is identical. */
export function random(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** Dots on a plain field, used as a bump map for leather and grip tape. */
export function pebbles(size: number, count: number, radius: number, seed = 7): THREE.CanvasTexture {
  return canvasTexture(size * 2, size, (c, w, h) => {
    c.fillStyle = '#404040'
    c.fillRect(0, 0, w, h)
    const rnd = random(seed)
    const cols = Math.round(Math.sqrt(count * 2))
    const rows = Math.round(count / cols)
    for (let j = 0; j < rows; j++) {
      // Fewer, stretched dots towards the poles keep pebbles round on a sphere.
      const lat = Math.sin(((j + 0.5) / rows) * Math.PI)
      const n = Math.max(4, Math.round(cols * lat))
      for (let i = 0; i < n; i++) {
        c.fillStyle = '#d0d0d0'
        c.beginPath()
        c.ellipse(((i + (j % 2) * 0.5 + rnd() * 0.3) / n) * w, ((j + rnd() * 0.3) / rows) * h, radius / Math.max(lat, 0.2), radius, 0, 0, Math.PI * 2)
        c.fill()
      }
    }
  }, false)
}
