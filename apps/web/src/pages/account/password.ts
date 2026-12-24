/** Mirrors the password rules in core's registerSchema (checked by a test). */
export const PASSWORD_RULES: { label: string; met: (password: string) => boolean }[] = [
  { label: 'At least 8 characters', met: (p) => p.length >= 8 && p.length <= 200 },
  { label: 'An uppercase letter', met: (p) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', met: (p) => /[a-z]/.test(p) },
  { label: 'A number', met: (p) => /\d/.test(p) },
  { label: 'A symbol', met: (p) => /[^A-Za-z0-9]/.test(p) },
]
