import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

function ParagraphElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} className="text-body-lg text-foreground py-1">
      {props.children}
    </PlateElement>
  )
}

export { ParagraphElement }
