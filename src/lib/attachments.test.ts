import { describe, expect, it } from 'vitest'

import { attachmentSizeError, MAX_ATTACHMENT_BYTES } from './attachments'

describe('attachmentSizeError', () => {
  it('accepts files within the limit for the kind', () => {
    expect(attachmentSizeError('image', 1024)).toBeNull()
    expect(attachmentSizeError('image', MAX_ATTACHMENT_BYTES.image)).toBeNull()
    expect(attachmentSizeError('video', MAX_ATTACHMENT_BYTES.video)).toBeNull()
  })

  it('rejects empty files', () => {
    expect(attachmentSizeError('file', 0)).toMatch(/vazio/)
  })

  it('rejects files above the limit with the limit in MB in the message', () => {
    expect(attachmentSizeError('image', MAX_ATTACHMENT_BYTES.image + 1)).toMatch(
      /10 MB/,
    )
    expect(attachmentSizeError('video', MAX_ATTACHMENT_BYTES.video + 1)).toMatch(
      /50 MB/,
    )
  })

  it('applies per-kind limits independently', () => {
    const size = 15 * 1024 * 1024
    expect(attachmentSizeError('image', size)).not.toBeNull()
    expect(attachmentSizeError('file', size)).toBeNull()
  })
})
