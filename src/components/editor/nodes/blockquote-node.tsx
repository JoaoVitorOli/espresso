import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

function BlockquoteElement(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="blockquote"
      className="my-2 border-l-2 border-outline-variant pl-4 text-body-lg text-muted-foreground italic"
    >
      {props.children}
    </PlateElement>
  )
}

export { BlockquoteElement }
