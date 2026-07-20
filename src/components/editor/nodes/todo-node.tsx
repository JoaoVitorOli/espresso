import type { TTodoListItemElement } from '@platejs/list-classic'
import { useTodoListElement, useTodoListElementState } from '@platejs/list-classic/react'
import { CheckIcon } from 'lucide-react'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'

import { cn } from '@/lib/utils'

function TodoListElement(props: PlateElementProps<TTodoListItemElement>) {
  const state = useTodoListElementState({ element: props.element })
  const { checkboxProps } = useTodoListElement(state)

  return (
    <PlateElement {...props} className="flex items-start gap-2.5 py-0.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={checkboxProps.checked}
        contentEditable={false}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => checkboxProps.onCheckedChange(!checkboxProps.checked)}
        className={cn(
          'mt-1 flex size-[18px] shrink-0 items-center justify-center rounded-sm border-[1.5px] transition-colors duration-200',
          checkboxProps.checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-outline-variant bg-transparent text-transparent hover:border-outline',
        )}
      >
        <CheckIcon className="size-3" strokeWidth={3} />
      </button>
      <span
        className={cn(
          'flex-1 text-body-lg',
          checkboxProps.checked
            ? 'text-muted-foreground line-through'
            : 'text-foreground',
        )}
      >
        {props.children}
      </span>
    </PlateElement>
  )
}

export { TodoListElement }
