import { useEffect, useRef, useState } from 'react'

type MediaElementState = {
  currentTime: number
  duration: number
  ended: boolean
  error: MediaError | null
  muted: boolean
  paused: boolean
  playbackRate: number
  volume: number
  waiting: boolean
}

const TRACKED_EVENTS = [
  'play',
  'pause',
  'timeupdate',
  'durationchange',
  'volumechange',
  'ratechange',
  'waiting',
  'playing',
  'canplay',
  'ended',
  'error',
  'loadedmetadata',
] as const

function useMediaElementState<T extends HTMLMediaElement>() {
  const mediaRef = useRef<T>(null)
  const [state, setState] = useState<MediaElementState>({
    currentTime: 0,
    duration: 0,
    ended: false,
    error: null,
    muted: false,
    paused: true,
    playbackRate: 1,
    volume: 1,
    waiting: false,
  })

  useEffect(() => {
    const el = mediaRef.current
    if (!el) return

    const update = () => {
      setState({
        currentTime: el.currentTime,
        duration: Number.isFinite(el.duration) ? el.duration : 0,
        ended: el.ended,
        error: el.error,
        muted: el.muted,
        paused: el.paused,
        playbackRate: el.playbackRate,
        volume: el.volume,
        waiting: el.readyState < el.HAVE_FUTURE_DATA && !el.paused,
      })
    }

    for (const event of TRACKED_EVENTS) el.addEventListener(event, update)
    update()

    return () => {
      for (const event of TRACKED_EVENTS) el.removeEventListener(event, update)
    }
  }, [])

  return { mediaRef, state }
}

export { useMediaElementState }
export type { MediaElementState }
