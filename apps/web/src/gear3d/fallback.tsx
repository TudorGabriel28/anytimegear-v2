/** Flat SVG stand-ins for browsers without WebGL, and while nothing 3D can be shown. */
import type { LineColor, ModelShape } from '@anytimegear/core'
import { useI18n } from '../i18n/index.tsx'
import { FLOOR, LINE_HEX } from './theme.ts'

const ART: Record<ModelShape, string> = {
  basketball: 'M50 12a38 38 0 1 0 0 76a38 38 0 0 0 0-76zM50 12v76M12 50h76M23 23c17 14 17 40 0 54M77 23c-17 14-17 40 0 54',
  'soccer-ball': 'M50 12a38 38 0 1 0 0 76a38 38 0 0 0 0-76zM50 36l13 10-5 15H42l-5-15zM50 36V13M63 46l23-8M58 61l13 19M42 61L29 80M37 46l-23-8',
  football: 'M14 70C14 36 48 14 86 30C86 64 52 86 14 70zM36 60l28-20M42 50l8 10M50 44l8 10',
  'tennis-racket': 'M62 10c22-4 34 18 22 34S50 62 44 48S44 14 62 10zM47 52L18 86M24 79l7 6M52 22l24 26M70 16l-20 34',
  skis: 'M20 88L74 18q4-6 10-6M80 88L26 18q-4-6-10-6M40 56l8 8M60 56l-8 8',
  snowboard: 'M70 10c10 2 14 10 10 18L36 86c-6 8-20 2-18-8L62 16c2-4 4-6 8-6zM52 36l14 10M34 60l14 10',
  helmet: 'M14 58C14 28 32 16 52 16s36 16 36 42v10H64l-6-10H34zM20 44h62M34 68c6 16 24 18 32 4',
  kayak: 'M8 78C30 48 58 24 92 16C78 48 52 72 8 78zM42 52a12 6-40 1 0 16-13a12 6-40 1 0-16 13M26 30l48 46',
  paddleboard: 'M64 8c16 14 4 50-22 76c-6 6-18-2-16-10C32 46 46 20 64 8zM78 24L58 92M72 22h12',
  surfboard: 'M72 8c6 24-6 52-34 80l-12-4C26 52 44 22 72 8zM70 14L34 82M30 88l-8 6',
  tent: 'M8 80C16 40 32 22 50 22s34 18 42 58zM38 80c2-20 6-32 12-38c6 6 10 18 12 38M50 42v38M4 84h92',
  backpack: 'M28 34c0-30 44-30 44 0v46q0 8-8 8H36q-8 0-8-8zM28 40h44M38 56h24v18H38zM42 16q8-10 16 0',
  bike: 'M24 46a18 18 0 1 0 0 36a18 18 0 0 0 0-36zM76 46a18 18 0 1 0 0 36a18 18 0 0 0 0-36zM24 64l14-28h28L48 64H24M38 36l10 28M66 36l10 28M32 30h12M62 28h10l-6 8',
  skateboard: 'M10 56q6 10 18 8h46q12 2 18-8M32 70a6 6 0 1 0 0.1 0M68 70a6 6 0 1 0 .1 0',
}

/** Pale gear colours would vanish on the chalk page, so they are drawn in soft ink instead. */
function visible(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const luma = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)
  return luma > 205 ? '#4C605E' : hex
}

export function ThumbFallback({ shape, colors, alt }: { shape: ModelShape; colors: [string, string]; alt: string }) {
  return (
    <svg viewBox="0 0 100 100" style={{ display: 'block', width: '100%', height: '100%' }} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <path d={ART[shape]} fill="none" stroke={visible(colors[0])} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 95h56" stroke={visible(colors[1])} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function CourtFallback({ line, shape }: { line?: LineColor; shape?: ModelShape }) {
  const { t } = useI18n()
  return (
    <div style={{ width: '100%', height: '100%', background: FLOOR, position: 'relative', overflow: 'hidden' }} aria-hidden={!shape}>
      <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} fill="none" strokeWidth="6" aria-hidden="true">
        {line ? (
          <>
            <ellipse cx="400" cy="380" rx="250" ry="70" stroke={LINE_HEX[line]} />
            <path d="M0 340L800 430M80 500L620 300" stroke="#F3F6F5" opacity=".7" />
          </>
        ) : (
          <>
            <ellipse cx="520" cy="360" rx="160" ry="62" stroke={LINE_HEX.yellow} />
            <path d="M300 500C320 300 760 250 840 420" stroke={LINE_HEX.red} />
            <path d="M330 270h420l120 170H250z" stroke={LINE_HEX.blue} />
            <path d="M-20 420L520 240M440 500L640 250" stroke={LINE_HEX.lime} />
            <path d="M180 500C240 380 420 350 520 500" stroke={LINE_HEX.sky} strokeDasharray="26 20" />
            <path d="M0 300h800" stroke="#F3F6F5" />
          </>
        )}
      </svg>
      {shape && (
        <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: '12%', width: '76%', height: '76%' }} role="img" aria-label={t.common.shapes[shape]}>
          <path d={ART[shape]} fill="none" stroke="#F3F6F5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  )
}
