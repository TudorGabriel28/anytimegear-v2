/** Soft contact shadow painted from the model's own footprint, so it follows the shape that touches the floor. */
import * as THREE from 'three'

const SIZE = 128

export function contactShadow(model: THREE.Object3D, strength = 0.55): THREE.Mesh {
  model.updateMatrixWorld(true)
  const inverse = model.matrixWorld.clone().invert()
  const bounds = new THREE.Box3()
  const meshes: THREE.Mesh[] = []
  model.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o) })
  const points: Float32Array[] = meshes.map((mesh) => {
    const pos = mesh.geometry.getAttribute('position')
    const m = inverse.clone().multiply(mesh.matrixWorld)
    const out = new Float32Array(pos.count * 3)
    const p = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(m)
      bounds.expandByPoint(p)
      out.set([p.x, p.y, p.z], i * 3)
    }
    return out
  })
  const size = bounds.getSize(new THREE.Vector3())
  const centre = bounds.getCenter(new THREE.Vector3())
  const span = Math.max(size.x, size.z) + 0.35

  // Splat vertices: the lower they are, the darker. A wide faint layer gives the ambient pool.
  const layer = (reach: number, blur: number) => {
    const c = document.createElement('canvas')
    c.width = c.height = SIZE
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#000'
    for (const arr of points) {
      for (let i = 0; i < arr.length; i += 3) {
        const h = arr[i + 1]! - bounds.min.y
        if (h > reach) continue
        ctx.globalAlpha = (1 - h / reach) ** 2 * 0.22
        const x = ((arr[i]! - centre.x) / span + 0.5) * SIZE
        const y = ((arr[i + 2]! - centre.z) / span + 0.5) * SIZE
        ctx.fillRect(x - 2, y - 2, 4, 4)
      }
    }
    // Blur by scaling down and up again; works without canvas filters.
    let current: HTMLCanvasElement = c
    for (const s of [SIZE / blur, SIZE / blur / 1.6]) {
      const small = document.createElement('canvas')
      small.width = small.height = Math.max(6, Math.round(s))
      const sctx = small.getContext('2d')!
      sctx.imageSmoothingQuality = 'high'
      sctx.drawImage(current, 0, 0, small.width, small.height)
      current = small
    }
    return current
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const pool = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2)
  pool.addColorStop(0, 'rgba(0,0,0,0.2)')
  pool.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.translate(SIZE / 2, SIZE / 2)
  ctx.scale(Math.min(1, (size.x * 1.25 + 0.12) / span), Math.min(1, (size.z * 1.25 + 0.12) / span))
  ctx.translate(-SIZE / 2, -SIZE / 2)
  ctx.fillStyle = pool
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.restore()
  ctx.drawImage(layer(0.18, 8), 0, 0, SIZE, SIZE)
  ctx.drawImage(layer(0.06, 3), 0, 0, SIZE, SIZE)

  const texture = new THREE.CanvasTexture(canvas)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(span, span).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: texture, color: '#000000', transparent: true, opacity: strength, depthWrite: false, toneMapped: false }),
  )
  mesh.position.set(centre.x, bounds.min.y + 0.001, centre.z)
  mesh.renderOrder = 8
  return mesh
}
