import type { TElement } from 'platejs'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement, useSelected } from 'platejs/react'

import { cn } from '@/lib/utils'

type TImageElement = TElement & { url: string }

function ImageElement(props: PlateElementProps<TImageElement>) {
  const selected = useSelected()

  return (
    <PlateElement {...props} className="my-3">
      <figure contentEditable={false} className="m-0">
        <img
          src={props.element.url}
          alt=""
          className={cn(
            'max-h-[480px] max-w-full rounded-md object-contain transition-shadow duration-200',
            selected && 'ring-2 ring-primary',
          )}
        />
      </figure>
      {props.children}
    </PlateElement>
  )
}

export { ImageElement }
