/** One model factory shared by thumbnails, the turntable and the hero. */
import * as THREE from 'three'
import type { ModelShape } from '@anytimegear/core'
import { basketball, football, soccerBall } from './balls.ts'
import { backpack, tent } from './camp.ts'
import { tennisRacket } from './racket.ts'
import { helmet, skis, snowboard } from './snow.ts'
import { kayak, paddleboard, surfboard } from './water.ts'
import { bike, skateboard } from './wheels.ts'

/** Camera direction in degrees used for still shots and as the turntable's starting pose. */
export interface ModelView { azimuth: number; elevation: number }

const SHAPES: Record<ModelShape, { make: (main: string, accent: string) => THREE.Group; view: ModelView }> = {
  basketball: { make: basketball, view: { azimuth: 0, elevation: 14 } },
  'soccer-ball': { make: soccerBall, view: { azimuth: 0, elevation: 14 } },
  football: { make: football, view: { azimuth: 0, elevation: 16 } },
  'tennis-racket': { make: tennisRacket, view: { azimuth: 14, elevation: 10 } },
  skis: { make: skis, view: { azimuth: 14, elevation: 10 } },
  snowboard: { make: snowboard, view: { azimuth: 18, elevation: 12 } },
  helmet: { make: helmet, view: { azimuth: 36, elevation: 14 } },
  kayak: { make: kayak, view: { azimuth: 0, elevation: 40 } },
  paddleboard: { make: paddleboard, view: { azimuth: 4, elevation: 10 } },
  surfboard: { make: surfboard, view: { azimuth: 0, elevation: 10 } },
  tent: { make: tent, view: { azimuth: 30, elevation: 20 } },
  backpack: { make: backpack, view: { azimuth: 32, elevation: 14 } },
  bike: { make: bike, view: { azimuth: 24, elevation: 12 } },
  skateboard: { make: skateboard, view: { azimuth: 6, elevation: 10 } },
}

/**
 * Builds a model whose largest dimension is 1, centred in x/z and resting on y = 0.
 * `userData.view` holds the preferred camera direction. Release with `disposeModel`.
 */
export function buildModel(shape: ModelShape, colors: [string, string]): THREE.Group {
  const spec = SHAPES[shape]
  const inner = spec.make(colors[0], colors[1])
  const fit = new THREE.Group()
  fit.add(inner)
  const bounds = new THREE.Box3().setFromObject(fit, true)
  const size = bounds.getSize(new THREE.Vector3())
  const centre = bounds.getCenter(new THREE.Vector3())
  const scale = 1 / Math.max(size.x, size.y, size.z)
  fit.scale.setScalar(scale)
  fit.position.set(-centre.x * scale, -bounds.min.y * scale, -centre.z * scale)
  const root = new THREE.Group()
  root.add(fit)
  root.userData.view = spec.view
  root.updateMatrixWorld(true)
  return root
}

export function viewOf(model: THREE.Group): ModelView {
  return model.userData.view as ModelView
}

export function disposeModel(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    for (const m of [o.material].flat() as THREE.Material[]) {
      for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose()
      m.dispose()
    }
  })
}
