import { useStore } from '@tanstack/react-store'
import { LayoutIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Slider } from '@/components/ui/slider'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  CONTENT_WIDTH_PRESETS,
  getPresetIndex,
  setContentWidthPreset,
  setContentWidthStep,
  settingsStore,
} from '@/stores/settings-store'
import type { ContentWidthPresetId } from '@/stores/settings-store'
import { cn } from '@/lib/utils'

const MAX_STEP = CONTENT_WIDTH_PRESETS.length - 1

function ContentWidthSection() {
  const currentPresetId = useStore(
    settingsStore,
    (state) => state.contentWidthPreset,
  )
  const currentIndex = getPresetIndex(currentPresetId)
  const currentPreset =
    CONTENT_WIDTH_PRESETS[currentIndex] ?? CONTENT_WIDTH_PRESETS[2]

  function handleSliderChange([step]: number[]) {
    if (step === undefined) return
    setContentWidthStep(step)
  }

  function handleSelectPreset(presetId: ContentWidthPresetId) {
    setContentWidthPreset(presetId)
    const preset = CONTENT_WIDTH_PRESETS.find((p) => p.id === presetId)
    if (preset) {
      toast.success(`Largura do conteúdo: ${preset.label}`, {
        description: `Limite definido para ${preset.value}`,
      })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutIcon className="size-4 text-muted-foreground" />
          <h3 className="text-label-md font-semibold text-foreground">
            Largura do conteúdo
          </h3>
        </div>

        <span className="rounded-full bg-primary/15 px-3 py-1 text-label-sm font-semibold text-primary">
          {currentPreset.label} · {currentPreset.value}
        </span>
      </div>

      <p className="text-body-md text-muted-foreground">
        Arraste o slider para ajustar o limite de largura dos textos na tela.
      </p>

      <div className="flex flex-col gap-3 px-1 pt-2">
        <div className="relative">
          <Slider
            min={0}
            max={MAX_STEP}
            step={1}
            value={[currentIndex]}
            onValueChange={handleSliderChange}
          />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between">
            {CONTENT_WIDTH_PRESETS.map((preset, index) => (
              <span
                key={preset.id}
                className={cn(
                  'size-1 rounded-full transition-colors duration-150',
                  index <= currentIndex
                    ? 'bg-primary-foreground/70'
                    : 'bg-outline-variant',
                )}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CONTENT_WIDTH_PRESETS.map((preset) => {
            const isSelected = currentPresetId === preset.id
            return (
              <Tooltip key={preset.id} delayDuration={400}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-label-sm transition-[background-color,color,transform] duration-150 active:scale-[0.97]',
                      isSelected
                        ? 'bg-primary font-semibold text-primary-foreground'
                        : 'bg-surface-container-high text-muted-foreground hover:bg-surface-container-highest hover:text-foreground',
                    )}
                  >
                    {preset.label}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{preset.description}</TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export { ContentWidthSection }
