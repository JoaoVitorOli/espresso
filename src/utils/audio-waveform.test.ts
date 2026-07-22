import { describe, expect, it } from 'vitest'

import { computePeaks } from './audio-waveform'

describe('computePeaks', () => {
  it('returns an empty array when barCount is 0 or negative', () => {
    expect(computePeaks(new Float32Array([1, 2, 3]), 0)).toEqual([])
    expect(computePeaks(new Float32Array([1, 2, 3]), -1)).toEqual([])
  })

  it('returns zeros when there is no sample data', () => {
    expect(computePeaks(new Float32Array([]), 4)).toEqual([0, 0, 0, 0])
  })

  it('returns zeros for silent audio without dividing by zero', () => {
    expect(computePeaks(new Float32Array(100), 5)).toEqual([0, 0, 0, 0, 0])
  })

  it('normalizes so the loudest bar reaches 1', () => {
    const data = new Float32Array([0.1, 0.1, 0.5, 0.5, 0.2, 0.2])
    const peaks = computePeaks(data, 3)
    expect(peaks).toHaveLength(3)
    expect(Math.max(...peaks)).toBe(1)
  })

  it('produces the requested number of bars regardless of sample count', () => {
    expect(computePeaks(new Float32Array(1000), 40)).toHaveLength(40)
    expect(computePeaks(new Float32Array(3), 10)).toHaveLength(10)
  })

  it('uses absolute amplitude, treating negative peaks the same as positive', () => {
    const data = new Float32Array([-0.9, 0.1, 0.2, 0.3])
    const peaks = computePeaks(data, 2)
    expect(peaks[0]).toBe(1)
  })
})
