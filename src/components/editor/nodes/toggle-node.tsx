import { useToggleButton, useToggleButtonState } from '@platejs/toggle/react'
import { ChevronRightIcon } from 'lucide-react'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

import { cn } from '@/lib/utils'

function ToggleElement(props: PlateElementProps) {
  const state = useToggleButtonState(props.element.id as string)
  const { buttonProps, open } = useToggleButton(state)

  return (
    <PlateElement {...props} className="flex items-start gap-1 py-1">
      <button
        type="button"
        aria-label={open ? 'Recolher' : 'Expandir'}
        contentEditable={false}
        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground"
        {...buttonProps}
      >
        <ChevronRightIcon
          className={cn(
            'size-4 transition-transform duration-200',
            open && 'rotate-90',
          )}
        />
      </button>
      <div className="flex-1 text-body-lg text-foreground">{props.children}</div>
    </PlateElement>
  )
}

export { ToggleElement }
