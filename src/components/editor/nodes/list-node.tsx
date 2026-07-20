import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

function BulletedListElement(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="ul"
      className="list-disc pl-6 text-body-lg text-foreground marker:text-muted-foreground"
    >
      {props.children}
    </PlateElement>
  )
}

function NumberedListElement(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="ol"
      className="list-decimal pl-6 text-body-lg text-foreground marker:text-muted-foreground"
    >
      {props.children}
    </PlateElement>
  )
}

function ListItemElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} as="li" className="py-0.5">
      {props.children}
    </PlateElement>
  )
}

function ListItemContentElement(props: PlateElementProps) {
  return <PlateElement {...props}>{props.children}</PlateElement>
}

export {
  BulletedListElement,
  ListItemContentElement,
  ListItemElement,
  NumberedListElement,
}
