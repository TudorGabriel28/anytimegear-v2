import * as THREE from 'three'

export function direction(azimuth: number, elevation: number): THREE.Vector3 {
  const a = THREE.MathUtils.degToRad(azimuth), e = THREE.MathUtils.degToRad(elevation)
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))
}

/** Places the camera along `dir` so every point is inside the frame, centred, with `margin` >= 1 of slack. */
export function frame(camera: THREE.PerspectiveCamera, points: THREE.Vector3[], dir: THREE.Vector3, margin: number): THREE.Vector3 {
  const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize()
  const up = dir.clone().cross(right).normalize()
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const tanH = tanV * camera.aspect
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity
  for (const p of points) {
    const x = p.dot(right), y = p.dot(up), z = p.dot(dir)
    minX = Math.min(minX, x); maxX = Math.max(maxX, x)
    minY = Math.min(minY, y); maxY = Math.max(maxY, y)
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z)
  }
  const target = new THREE.Vector3()
    .addScaledVector(right, (minX + maxX) / 2)
    .addScaledVector(up, (minY + maxY) / 2)
    .addScaledVector(dir, (minZ + maxZ) / 2)
  let distance = 0.1
  const q = new THREE.Vector3()
  for (const p of points) {
    q.copy(p).sub(target)
    const need = q.dot(dir) + margin * Math.max(Math.abs(q.dot(right)) / tanH, Math.abs(q.dot(up)) / tanV)
    distance = Math.max(distance, need)
  }
  camera.position.copy(target).addScaledVector(dir, distance)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  return target
}

/** World-space vertices of every mesh, thinned for speed. */
export function vertices(root: THREE.Object3D, stride = 3): THREE.Vector3[] {
  root.updateMatrixWorld(true)
  const out: THREE.Vector3[] = []
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const pos = o.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i += stride) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld))
  })
  return out
}
