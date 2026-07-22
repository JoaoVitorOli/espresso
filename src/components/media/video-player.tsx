import {
  Loader2Icon,
  Maximize2Icon,
  Minimize2Icon,
  PauseIcon,
  PlayIcon,
  Volume1Icon,
  Volume2Icon,
  VolumeXIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useMediaElementState } from '@/hooks/use-media-element-state'
import { formatTime } from '@/utils/format-time'
import { cn } from '@/lib/utils'

import { MediaRangeSlider } from './media-range-slider'
import { PlaybackRateMenu } from './playback-rate-menu'

const CONTROLS_IDLE_DELAY = 2200

function VideoPlayer({ src, className }: { className?: string; src: string }) {
  const { mediaRef, state } = useMediaElementState<HTMLVideoElement>()
  const containerRef = useRef<HTMLDivElement>(null)
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === container)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => {
    if (state.paused) {
      clearTimeout(idleTimerRef.current)
      setControlsVisible(true)
    }
  }, [state.paused])

  function showControlsTemporarily() {
    setControlsVisible(true)
    clearTimeout(idleTimerRef.current)
    if (!state.paused) {
      idleTimerRef.current = setTimeout(() => setControlsVisible(false), CONTROLS_IDLE_DELAY)
    }
  }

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

  function setVolumeRatio(ratio: number) {
    const el = mediaRef.current
    if (!el) return
    el.volume = ratio
    el.muted = ratio === 0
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

  function toggleFullscreen() {
    const container = containerRef.current
    if (!container) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void container.requestFullscreen()
  }

  const isSilent = state.muted || state.volume === 0
  const VolumeIcon = isSilent ? VolumeXIcon : state.volume < 0.5 ? Volume1Icon : Volume2Icon

  return (
    <div
      ref={containerRef}
      className={cn('group/player relative bg-black', className)}
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => !state.paused && setControlsVisible(false)}
    >
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={mediaRef}
        src={src}
        playsInline
        onClick={togglePlay}
        className="block w-full cursor-pointer"
      />

      {state.error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
          <span className="text-label-md text-white/90">Não foi possível carregar o vídeo</span>
          <span className="text-label-sm text-white/50">{state.error.message}</span>
        </div>
      )}

      {state.waiting && !state.error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2Icon className="size-8 animate-spin text-white/80" />
        </div>
      )}

      {state.paused && !state.waiting && !state.error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            aria-label="Reproduzir"
            onClick={togglePlay}
            className="pointer-events-auto flex size-16 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-transform duration-200 ease-out hover:scale-105 active:scale-95"
          >
            <PlayIcon className="size-7 translate-x-0.5 fill-current" />
          </button>
        </div>
      )}

      {!state.error && (
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 flex flex-col gap-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-10 pb-3 transition-opacity duration-300 ease-out',
            controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <MediaRangeSlider
            ariaLabel="Progresso"
            value={state.duration ? state.currentTime / state.duration : 0}
            onChange={seekToRatio}
          />
          <div className="flex items-center gap-1">
            <Button
              type="button"
              aria-label={state.paused ? 'Reproduzir' : 'Pausar'}
              variant="ghost"
              size="icon"
              onClick={togglePlay}
              className="size-8 shrink-0 rounded-full text-white hover:bg-white/10 hover:text-white"
            >
              {state.paused ? (
                <PlayIcon className="size-4 fill-current" />
              ) : (
                <PauseIcon className="size-4 fill-current" />
              )}
            </Button>

            <div className="group/volume flex items-center">
              <Button
                type="button"
                aria-label={isSilent ? 'Ativar som' : 'Silenciar'}
                variant="ghost"
                size="icon"
                onClick={toggleMute}
                className="size-8 shrink-0 rounded-full text-white hover:bg-white/10 hover:text-white"
              >
                <VolumeIcon className="size-4" />
              </Button>
              <div className="w-0 overflow-hidden transition-[width] duration-200 ease-out group-hover/volume:w-16">
                <MediaRangeSlider
                  ariaLabel="Volume"
                  value={isSilent ? 0 : state.volume}
                  onChange={setVolumeRatio}
                  className="w-16"
                />
              </div>
            </div>

            <span className="pl-1 text-label-sm text-white/70">
              {formatTime(state.currentTime)} / {formatTime(state.duration)}
            </span>

            <div className="flex-1" />

            <PlaybackRateMenu
              rate={state.playbackRate}
              onChange={setPlaybackRate}
              triggerClassName="text-white hover:bg-white/10"
            />

            <Button
              type="button"
              aria-label={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              variant="ghost"
              size="icon"
              onClick={toggleFullscreen}
              className="size-8 shrink-0 rounded-full text-white hover:bg-white/10 hover:text-white"
            >
              {fullscreen ? (
                <Minimize2Icon className="size-4" />
              ) : (
                <Maximize2Icon className="size-4" />
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export { VideoPlayer }
