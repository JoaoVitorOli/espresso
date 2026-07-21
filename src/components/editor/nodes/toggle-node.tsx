import { useIsVisible, useToggleButton, useToggleButtonState, useToggleIndex } from '@platejs/toggle/react'
import { ChevronRightIcon } from 'lucide-react'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement } from 'platejs/react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

const TOGGLE_CONTENT_INDENT = 28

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
            'size-4 transition-transform duration-200 ease-out',
            open && 'rotate-90',
          )}
        />
      </button>
      <div className="flex-1 text-body-lg text-foreground">{props.children}</div>
    </PlateElement>
  )
}

type ToggleGroupInfo = {
  depth: number
  isFirst: boolean
  isLast: boolean
}

function useToggleGroupInfo(elementId: string): ToggleGroupInfo | null {
  const toggleIndex = useToggleIndex()

  return useMemo(() => {
    const enclosing = toggleIndex.get(elementId)
    if (!enclosing || enclosing.length === 0) return null

    const nearest = enclosing[enclosing.length - 1]
    const ids = Array.from(toggleIndex.keys())
    const myIndex = ids.indexOf(elementId)
    const prevEnclosing = myIndex > 0 ? toggleIndex.get(ids[myIndex - 1]) : undefined
    const nextEnclosing = toggleIndex.get(ids[myIndex + 1])

    return {
      depth: enclosing.length,
      isFirst: !prevEnclosing?.includes(nearest),
      isLast: !nextEnclosing?.includes(nearest),
    }
  }, [toggleIndex, elementId])
}

function ToggleContentWrapper({ children, element }: PlateElementProps) {
  const elementId = element.id as string
  const groupInfo = useToggleGroupInfo(elementId)
  const isVisible = useIsVisible(elementId)
  const [isAnimating, setIsAnimating] = useState(false)
  const wasVisibleRef = useRef(isVisible)

  useEffect(() => {
    if (wasVisibleRef.current !== isVisible) {
      wasVisibleRef.current = isVisible
      setIsAnimating(true)
    }
  }, [isVisible])

  if (!groupInfo) return children

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows] duration-200 ease-out',
        isVisible ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
      )}
      style={{ marginLeft: groupInfo.depth * TOGGLE_CONTENT_INDENT }}
      onTransitionEnd={(event) => {
        if (event.propertyName === 'grid-template-rows') setIsAnimating(false)
      }}
    >
      <div className={isVisible && !isAnimating ? 'overflow-visible' : 'overflow-hidden'}>
        <div
          className={cn(
            'bg-muted px-3',
            groupInfo.isFirst && 'rounded-t-xl pt-1',
            groupInfo.isLast && 'rounded-b-xl pb-1',
          )}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

const renderToggleContentWrapper = () => ToggleContentWrapper

export { ToggleElement, renderToggleContentWrapper }
