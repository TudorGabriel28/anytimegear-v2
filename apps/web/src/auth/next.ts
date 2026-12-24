/** Only same-site relative paths are followed after sign-in; anything else falls back. */
export function safeNext(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback
  const base = 'http://same.invalid'
  const url = new URL(next, base)
  return url.origin === base && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : fallback
}

export const signInPath = (next: string) => `/sign-in?next=${encodeURIComponent(next)}`
