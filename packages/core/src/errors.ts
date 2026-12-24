import type { MessageRef } from './i18n.ts'
import { translate } from './messages.ts'
import type { ErrorBody, ErrorCode } from './types.ts'

export class GearError extends Error {
  readonly code: ErrorCode
  /** Show this with `translate(ref, language)`; `message` is its English text, for logs. */
  readonly ref: MessageRef
  readonly fields?: Record<string, MessageRef>
  constructor(code: ErrorCode, ref: MessageRef, fields?: Record<string, MessageRef>) {
    super(translate(ref, 'en'))
    this.name = 'GearError'
    this.code = code
    this.ref = ref
    if (fields) this.fields = fields
  }
  static from(body: ErrorBody): GearError {
    return new GearError(body.code, body.message, body.fields)
  }
  toBody(): ErrorBody {
    return { code: this.code, message: this.ref, ...(this.fields ? { fields: this.fields } : {}) }
  }
}
