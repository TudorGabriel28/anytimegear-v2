/** Small browser helpers shared by the lazy wrappers and the 3D views (no three.js in here). */
import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react'

let supported: boolean | undefined

export function hasWebGL(): boolean {
  if (supported === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      supported = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      supported = false
    }
  }
  return supported
}

const query = '(prefers-reduced-motion: reduce)'
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (change) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', change)
      return () => m.removeEventListener('change', change)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** True while the element is near the viewport and the tab is visible. */
export function useOnScreen(ref: RefObject<Element | null>, margin = '100px'): boolean {
  const [near, setNear] = useState(false)
  const [shown, setShown] = useState(() => !document.hidden)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((entries) => setNear(entries[entries.length - 1]!.isIntersecting), { rootMargin: margin })
    io.observe(el)
    const vis = () => setShown(!document.hidden)
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [ref, margin])
  return near && shown
}
