/** Lazy-loaded chunks that survive a failed download. */

/** A chunk that still did not load after the retries. */
export class ChunkError extends Error {
  constructor(cause: unknown) {
    super('A part of the app did not load', { cause })
    this.name = 'ChunkError'
  }
}

const DELAYS = [400, 1500]

/**
 * The built chunk a loader asks for. Read from the loader's own source, because not every browser puts the address
 * in the error (Safari does not). Chunks all sit in one folder, so it resolves against this module.
 */
export function chunkUrl(load: () => unknown, base: string = import.meta.url): string | null {
  const path = /\bimport\(\s*["'`](\.[^"'`?]+\.js)["'`]/.exec(load.toString())?.[1]
  return path ? new URL(path, base).href : null
}

/**
 * `load` must be a bare `() => import('...')`.
 *
 * Browsers may remember a failed module by its address and fail again without asking the server, so a retry adds a
 * query to it. Only the chunk itself gets the query: what it imports keeps its address and is never loaded twice.
 */
export async function importWithRetry<T>(load: () => Promise<T>, delays: readonly number[] = DELAYS): Promise<T> {
  let failure: unknown
  try {
    return await load()
  } catch (error) {
    failure = error
  }
  const url = chunkUrl(load)
  for (const [attempt, delay] of delays.entries()) {
    // Vite does not ask for a stylesheet twice: a retry would "succeed" without it. Only a reload helps.
    if (String(failure).includes('preload CSS')) break
    await new Promise((resolve) => setTimeout(resolve, delay))
    try {
      return await (url ? (import(/* @vite-ignore */ `${url}?retry=${attempt + 1}`) as Promise<T>) : load())
    } catch (error) {
      failure = error
    }
  }
  throw new ChunkError(failure)
}

const RELOADED = 'anytimegear.reloaded'

/** True unless the page was already reloaded for a failed chunk in the last minute, or that cannot be remembered. */
export function mayReload(): boolean {
  try {
    return Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) > 60_000
  } catch {
    return false
  }
}

/** Fetches the app again, for example after a new deployment has replaced the hashed files. */
export function reloadForChunk(): void {
  try { sessionStorage.setItem(RELOADED, String(Date.now())) } catch { return }
  window.location.reload()
}
