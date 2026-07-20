import type { PlateElementProps } from 'platejs/react'
import { PlateElement, useSelected } from 'platejs/react'

import { cn } from '@/lib/utils'

function HrElement(props: PlateElementProps) {
  const selected = useSelected()

  return (
    <PlateElement {...props} className="py-3">
      <div contentEditable={false}>
        <hr
          className={cn(
            'h-px w-full rounded-full border-0 bg-border transition-colors duration-200',
            selected && 'bg-primary',
          )}
        />
      </div>
      {props.children}
    </PlateElement>
  )
}

export { HrElement }
