import { describe, expect, it } from 'vitest'

import { clampBannerPositionY, positionYFromDrag } from './banner-position'

describe('clampBannerPositionY', () => {
  it('keeps values already within range', () => {
    expect(clampBannerPositionY(50)).toBe(50)
    expect(clampBannerPositionY(0)).toBe(0)
    expect(clampBannerPositionY(100)).toBe(100)
  })

  it('clamps values below 0 up to 0', () => {
    expect(clampBannerPositionY(-10)).toBe(0)
  })

  it('clamps values above 100 down to 100', () => {
    expect(clampBannerPositionY(150)).toBe(100)
  })
})

describe('positionYFromDrag', () => {
  it('returns the start position when there is no movement', () => {
    expect(positionYFromDrag(50, 0, 200)).toBe(50)
  })

  it('decreases position when dragging down (revealing the top)', () => {
    expect(positionYFromDrag(50, 100, 200)).toBe(0)
  })

  it('increases position when dragging up (revealing the bottom)', () => {
    expect(positionYFromDrag(50, -100, 200)).toBe(100)
  })

  it('clamps the result to the 0-100 range on large drags', () => {
    expect(positionYFromDrag(50, 1000, 200)).toBe(0)
    expect(positionYFromDrag(50, -1000, 200)).toBe(100)
  })

  it('does not divide by zero when containerHeight is 0', () => {
    expect(positionYFromDrag(50, 40, 0)).toBe(50)
  })
})
