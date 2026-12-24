import { describe, expect, it } from 'vitest'
import { ChunkError, chunkUrl, importWithRetry } from './lazy.ts'

describe('lazy chunks', () => {
  it('reads the chunk address from a built loader', () => {
    const built = { toString: () => '()=>p(()=>import(`./HallScene-a1.js`),m([0]),import.meta.url)' } as () => unknown
    expect(chunkUrl(built, 'https://x.test/app/assets/index-b2.js')).toBe('https://x.test/app/assets/HallScene-a1.js')
  })

  it('tries again after a failure', async () => {
    let calls = 0
    const load = async () => { if (++calls < 3) throw new TypeError('503'); return 'module' }
    await expect(importWithRetry(load, [0, 0])).resolves.toBe('module')
    expect(calls).toBe(3)
  })

  it('gives up with a ChunkError', async () => {
    await expect(importWithRetry(async () => { throw new TypeError('gone') }, [0])).rejects.toBeInstanceOf(ChunkError)
  })
})
