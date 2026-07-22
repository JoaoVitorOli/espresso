import { describe, expect, it } from 'vitest'

import { shouldAutoSync } from './sync'

describe('shouldAutoSync', () => {
  it('is true when there is a session and the app is online', () => {
    expect(shouldAutoSync({ user: { id: 'u1' } } as never, true)).toBe(true)
  })

  it('is false when there is no session', () => {
    expect(shouldAutoSync(null, true)).toBe(false)
  })

  it('is false when offline, even with a session', () => {
    expect(shouldAutoSync({ user: { id: 'u1' } } as never, false)).toBe(false)
  })

  it('is false when there is no session and offline', () => {
    expect(shouldAutoSync(null, false)).toBe(false)
  })
})
