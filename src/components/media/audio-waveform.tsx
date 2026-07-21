import { useRef } from 'react'

import { cn } from '@/lib/utils'

function AudioWaveform({
  peaks,
  barCount,
  progress,
  onSeek,
  className,
}: {
  barCount: number
  className?: string
  onSeek: (ratio: number) => void
  peaks: number[] | null
  progress: number
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const bars = peaks ?? new Array(barCount).fill(0.28)

  function ratioFromClientX(clientX: number) {
    const track = trackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    if (rect.width === 0) return 0
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    onSeek(ratioFromClientX(event.clientX))
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label="Progresso"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      className={cn(
        'flex h-8 w-44 cursor-pointer items-center gap-[3px]',
        !peaks && 'animate-pulse',
        className,
      )}
    >
      {bars.map((peak, index) => {
        const played = index / bars.length < progress
        return (
          <div
            key={index}
            className={cn(
              'w-[3px] shrink-0 rounded-full transition-colors duration-150',
              played ? 'bg-primary' : 'bg-foreground/25',
            )}
            style={{ height: `${Math.max(peak * 100, 12)}%` }}
          />
        )
      })}
    </div>
  )
}

export { AudioWaveform }
