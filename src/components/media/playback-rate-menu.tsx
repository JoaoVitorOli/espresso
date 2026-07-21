import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

function PlaybackRateMenu({
  rate,
  onChange,
  triggerClassName,
}: {
  onChange: (rate: number) => void
  rate: number
  triggerClassName?: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Velocidade de reprodução"
          className={cn(
            'flex h-8 shrink-0 items-center rounded-full px-2.5 text-label-sm text-foreground transition-colors duration-150 hover:bg-accent',
            triggerClassName,
          )}
        >
          {rate}x
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top">
        {PLAYBACK_RATES.map((option) => (
          <DropdownMenuItem
            key={option}
            onSelect={() => onChange(option)}
            className={cn(option === rate && 'bg-primary/15 text-primary')}
          >
            {option}x
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { PlaybackRateMenu }
