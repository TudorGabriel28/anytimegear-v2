/** Studio lighting generated locally: a PMREM of three's RoomEnvironment plus three lamps. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export function environment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const target = pmrem.fromScene(room, 0.04)
  room.dispose()
  pmrem.dispose()
  return target
}

export function lamps(): { group: THREE.Group; key: THREE.DirectionalLight } {
  const group = new THREE.Group()
  const fill = new THREE.HemisphereLight('#ffffff', '#6f8583', 0.55)
  const key = new THREE.DirectionalLight('#fff4e2', 1.9)
  key.position.set(-2.2, 4, 2.6)
  const rim = new THREE.DirectionalLight('#cfe8ff', 1.1)
  rim.position.set(3, 1.8, -2.5)
  group.add(fill, key, rim)
  return { group, key }
}

export const ENVIRONMENT_INTENSITY = 0.55

export function configure(renderer: THREE.WebGLRenderer): void {
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1
}
