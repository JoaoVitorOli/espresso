import { useRef, useState } from 'react'

import { cn } from '@/lib/utils'

function MediaRangeSlider({
  value,
  onChange,
  ariaLabel,
  className,
}: {
  ariaLabel: string
  className?: string
  onChange: (ratio: number) => void
  value: number
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)

  function ratioFromClientX(clientX: number) {
    const track = trackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    if (rect.width === 0) return 0
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    onChange(ratioFromClientX(event.clientX))
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return
    onChange(ratioFromClientX(event.clientX))
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.releasePointerCapture(event.pointerId)
    setDragging(false)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      onChange(Math.max(0, value - 0.05))
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      onChange(Math.min(1, value + 0.05))
    }
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={cn(
        'group/slider relative flex h-4 w-full shrink-0 cursor-pointer touch-none items-center outline-none',
        className,
      )}
    >
      <div className="relative h-1 w-full rounded-full bg-white/20 transition-[height] duration-150 group-hover/slider:h-1.5">
        <div
          className="absolute h-full rounded-full bg-primary"
          style={{ width: `${value * 100}%` }}
        />
      </div>
      <div
        className={cn(
          'absolute top-1/2 size-3 -translate-1/2 rounded-full bg-primary opacity-0 shadow-[0_0_0_3px_rgba(0,0,0,0.35)] transition-opacity duration-150 group-hover/slider:opacity-100',
          dragging && 'opacity-100',
        )}
        style={{ left: `${value * 100}%` }}
      />
    </div>
  )
}

export { MediaRangeSlider }
