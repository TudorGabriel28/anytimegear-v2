/** Public surface of the 3D module. Everything heavy is lazy-loaded behind these components. */
import type { ModelShape, LineColor } from '@anytimegear/core'

export interface GearThumbProps { shape: ModelShape; colors: [string, string]; className?: string; alt?: string }
/** Still image of a model, transparent background, fills its container (object-fit: contain). */
export function GearThumb(_props: GearThumbProps) { return null }

export interface GearStageProps { shape: ModelShape; colors: [string, string]; line: LineColor; className?: string }
/** Draggable turntable on a hall-floor disc; fills its container. */
export function GearStage(_props: GearStageProps) { return null }

export interface HallSceneItem { slug: string; name: string; line: LineColor; shape: ModelShape; colors: [string, string] }
export interface HallSceneProps { items: HallSceneItem[]; onSelect: (slug: string) => void; className?: string }
/** Home hero background: hall floor with painted lines and gear standing on it. */
export function HallScene(_props: HallSceneProps) { return null }
