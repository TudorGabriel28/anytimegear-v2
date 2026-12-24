/** Public surface of the 3D module. Everything heavy is lazy-loaded behind these components. */
import { Component, Suspense, lazy, type ReactNode } from 'react'
import type { ModelShape, LineColor } from '@anytimegear/core'
import { CourtFallback, ThumbFallback } from './fallback.tsx'
import { useI18n } from '../i18n/index.tsx'
import { importWithRetry } from '../lazy.ts'
import { FLOOR } from './theme.ts'

const LazyThumb = lazy(() => importWithRetry(() => import('./thumb/GearThumb.tsx')))
const LazyStage = lazy(() => importWithRetry(() => import('./stage/GearStage.tsx')))
const LazyHall = lazy(() => importWithRetry(() => import('./hall/HallScene.tsx')))

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() { return this.state.failed ? this.props.fallback : this.props.children }
}

const fill = { width: '100%', height: '100%' } as const

export interface GearThumbProps { shape: ModelShape; colors: [string, string]; className?: string; alt?: string }
/** Still image of a model, transparent background, fills its container (object-fit: contain). */
export function GearThumb(props: GearThumbProps) {
  const { shape, colors, className, alt = '' } = props
  return (
    <Boundary fallback={<div className={className} style={fill}><ThumbFallback shape={shape} colors={colors} alt={alt} /></div>}>
      <Suspense fallback={<span className={className} style={{ display: 'block', ...fill }} />}>
        <LazyThumb {...props} />
      </Suspense>
    </Boundary>
  )
}

export interface GearStageProps { shape: ModelShape; colors: [string, string]; line: LineColor; className?: string }
/** Draggable turntable on a hall-floor disc; fills its container. */
export function GearStage(props: GearStageProps) {
  const { t } = useI18n()
  return (
    <Boundary fallback={<div className={props.className} style={fill}><CourtFallback line={props.line} shape={props.shape} /></div>}>
      <Suspense fallback={<div className={props.className} style={{ ...fill, background: FLOOR }} aria-label={t.common.shapes[props.shape]} />}>
        <LazyStage {...props} />
      </Suspense>
    </Boundary>
  )
}

export interface HallSceneItem { slug: string; name: string; line: LineColor; shape: ModelShape; colors: [string, string] }
/** A rectangle in CSS pixels, relative to the scene's own box. */
export interface HallArea { left: number; top: number; right: number; bottom: number }
export interface HallSceneProps {
  items: HallSceneItem[]
  onSelect: (slug: string) => void
  className?: string
  /** Where the gear should stand, clear of anything laid over the scene. The floor still fills the whole box. */
  area?: HallArea
}
/** Home hero background: hall floor with painted lines and gear standing on it. */
export function HallScene(props: HallSceneProps) {
  return (
    <Boundary fallback={<div className={props.className} style={fill}><CourtFallback /></div>}>
      <Suspense fallback={<div className={props.className} style={{ ...fill, background: FLOOR }} />}>
        <LazyHall {...props} />
      </Suspense>
    </Boundary>
  )
}
