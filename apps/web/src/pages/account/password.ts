/** Mirrors the password rules in core's registerSchema (checked by a test). */
export const PASSWORD_RULES: { id: 'length' | 'upper' | 'lower' | 'number' | 'symbol'; met: (password: string) => boolean }[] = [
  { id: 'length', met: (p) => p.length >= 8 && p.length <= 200 },
  { id: 'upper', met: (p) => /[A-Z]/.test(p) },
  { id: 'lower', met: (p) => /[a-z]/.test(p) },
  { id: 'number', met: (p) => /\d/.test(p) },
  { id: 'symbol', met: (p) => /[^A-Za-z0-9]/.test(p) },
]
