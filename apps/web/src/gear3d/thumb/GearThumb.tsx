import { useEffect, useRef, useState } from 'react'
import type { GearThumbProps } from '../index.tsx'
import { hasWebGL, useOnScreen } from '../env.ts'
import { ThumbFallback } from '../fallback.tsx'
import { cachedThumb, renderThumb } from './renderThumb.ts'

export default function GearThumb({ shape, colors, className, alt = '' }: GearThumbProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const near = useOnScreen(ref, '200px')
  const [main, accent] = colors
  const key = `${shape}|${main}|${accent}`
  const [result, setResult] = useState<{ key: string; url: string | null }>(() => ({ key, url: cachedThumb(shape, colors) ?? null }))
  const [failed, setFailed] = useState(() => !hasWebGL())
  const url = result.key === key ? result.url : (cachedThumb(shape, colors) ?? null)

  useEffect(() => {
    if (!near || url || failed) return
    let live = true
    renderThumb(shape, [main, accent]).then(
      (next) => { if (live) setResult({ key, url: next }) },
      () => { if (live) setFailed(true) },
    )
    return () => { live = false }
  }, [near, url, failed, shape, main, accent, key])

  return (
    <span ref={ref} className={className} style={{ display: 'block', width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}>
      {failed ? <ThumbFallback shape={shape} colors={colors} alt={alt} /> : (
        <img
          src={url ?? BLANK}
          alt={alt}
          width={512}
          height={512}
          draggable={false}
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', opacity: url ? 1 : 0, transition: 'opacity .3s ease-out' }}
        />
      )}
    </span>
  )
}

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
