import type { LineColor } from '@anytimegear/core'
import { cx } from './cx.ts'
import { lineVar } from './format.ts'
import s from './LineTag.module.css'

export function LineTag({ line, name, className }: { line: LineColor; name: string; className?: string }) {
  return (
    <span className={cx(s.tag, className)}>
      <span className={s.line} style={{ background: lineVar(line) }} aria-hidden="true" />
      {name}
    </span>
  )
}
