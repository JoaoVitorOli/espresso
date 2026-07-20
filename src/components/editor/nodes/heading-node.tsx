import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

function H1Element(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="h1"
      className="text-headline-lg text-foreground mt-8 mb-1 first:mt-0"
    >
      {props.children}
    </PlateElement>
  )
}

function H2Element(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="h2"
      className="text-headline-md text-foreground mt-6 mb-1 first:mt-0"
    >
      {props.children}
    </PlateElement>
  )
}

function H3Element(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="h3"
      className="text-body-lg font-semibold text-foreground mt-4 mb-0.5 first:mt-0"
    >
      {props.children}
    </PlateElement>
  )
}

export { H1Element, H2Element, H3Element }
