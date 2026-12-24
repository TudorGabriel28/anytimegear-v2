import type { LineColor, ModelShape } from '@anytimegear/core'

export const FLOOR = '#0E5E5B'
export const FLOOR_DEEP = '#0A4644'
export const CHALK = '#F3F6F5'
export const LINE_HEX: Record<LineColor, string> = {
  yellow: '#FFC72E', sky: '#7CC8FF', blue: '#2C62F0', lime: '#B4DB3C', red: '#F0472E',
}

export const SHAPE_NAME: Record<ModelShape, string> = {
  basketball: 'basketball', 'soccer-ball': 'football', football: 'American football', 'tennis-racket': 'tennis racket',
  skis: 'skis and poles', snowboard: 'snowboard', helmet: 'snow helmet', kayak: 'kayak', paddleboard: 'paddleboard',
  surfboard: 'surfboard', tent: 'tent', backpack: 'backpack', bike: 'mountain bike', skateboard: 'skateboard',
}
