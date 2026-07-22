import { PauseIcon, PlayIcon, Volume2Icon, VolumeXIcon } from 'lucide-react'

import { formatTime } from '@/utils/format-time'
import { cn } from '@/lib/utils'

import { useAudioWaveform } from '@/hooks/use-audio-waveform'
import { useMediaElementState } from '@/hooks/use-media-element-state'

import { AudioWaveform } from './audio-waveform'
import { PlaybackRateMenu } from './playback-rate-menu'

const WAVEFORM_BAR_COUNT = 44

function AudioPlayer({ src, className }: { className?: string; src: string }) {
  const { mediaRef, state } = useMediaElementState<HTMLAudioElement>()
  const { peaks } = useAudioWaveform(src, WAVEFORM_BAR_COUNT)

  function togglePlay() {
    const el = mediaRef.current
    if (!el) return
    if (el.paused) void el.play()
    else el.pause()
  }

  function seekToRatio(ratio: number) {
    const el = mediaRef.current
    if (!el || !state.duration) return
    el.currentTime = ratio * state.duration
  }

  function toggleMute() {
    const el = mediaRef.current
    if (!el) return
    el.muted = !el.muted
  }

  function setPlaybackRate(rate: number) {
    const el = mediaRef.current
    if (!el) return
    el.playbackRate = rate
  }

  const progress = state.duration ? state.currentTime / state.duration : 0
  const displayTime = state.currentTime > 0 ? state.currentTime : state.duration

  return (
    <div
      className={cn(
        'inline-flex items-center gap-3 rounded-full bg-muted px-3 py-2.5',
        className,
      )}
    >
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={mediaRef} src={src} className="hidden" />

      <button
        type="button"
        aria-label={state.paused ? 'Reproduzir' : 'Pausar'}
        onClick={togglePlay}
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-150 ease-out hover:brightness-110 active:scale-95"
      >
        {state.paused ? (
          <PlayIcon className="size-4 translate-x-0.5 fill-current" />
        ) : (
          <PauseIcon className="size-4 fill-current" />
        )}
      </button>

      <AudioWaveform
        peaks={peaks}
        barCount={WAVEFORM_BAR_COUNT}
        progress={progress}
        onSeek={seekToRatio}
      />

      <span className="shrink-0 text-label-sm text-muted-foreground tabular-nums">
        {formatTime(displayTime)}
      </span>

      <PlaybackRateMenu rate={state.playbackRate} onChange={setPlaybackRate} />

      <button
        type="button"
        aria-label={state.muted ? 'Ativar som' : 'Silenciar'}
        onClick={toggleMute}
        className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-accent-foreground"
      >
        {state.muted ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
      </button>
    </div>
  )
}

export { AudioPlayer }
