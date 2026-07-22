import { useEffect, useState } from 'react'

import { decodeAudioPeaks } from '@/utils/audio-waveform'

const peaksCache = new Map<string, Promise<number[]>>()

function useAudioWaveform(url: string, barCount: number) {
  const [peaks, setPeaks] = useState<number[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setPeaks(null)
    setFailed(false)

    const cacheKey = `${url}:${barCount}`
    let promise = peaksCache.get(cacheKey)
    if (!promise) {
      promise = decodeAudioPeaks(url, barCount)
      peaksCache.set(cacheKey, promise)
    }

    promise
      .then((result) => {
        if (!cancelled) setPeaks(result)
      })
      .catch(() => {
        peaksCache.delete(cacheKey)
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [url, barCount])

  return { peaks, failed }
}

export { useAudioWaveform }
