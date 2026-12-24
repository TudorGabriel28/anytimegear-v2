import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'
import type { Hasher } from '@anytimegear/core'

const N = 2 ** 15
const R = 8
const P = 1
const KEY_LENGTH = 32

const derive = (password: string, salt: Buffer, length: number, options: ScryptOptions): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scrypt(password, salt, length, { ...options, maxmem: 128 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    )
  })

/** Stored as `scrypt$N$r$p$salt$key`, so the cost can be raised later without breaking old hashes. */
export const scryptHasher: Hasher = {
  async hash(password) {
    const salt = randomBytes(16)
    const key = await derive(password, salt, KEY_LENGTH, { N, r: R, p: P })
    return ['scrypt', N, R, P, salt.toString('base64url'), key.toString('base64url')].join('$')
  },
  async verify(password, hash) {
    const [scheme, n, r, p, salt, key] = hash.split('$')
    if (scheme !== 'scrypt' || !salt || !key) return false
    const expected = Buffer.from(key, 'base64url')
    const actual = await derive(password, Buffer.from(salt, 'base64url'), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    })
    return timingSafeEqual(actual, expected)
  },
}
