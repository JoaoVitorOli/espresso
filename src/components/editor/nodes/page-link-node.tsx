import { useNavigate } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { FileTextIcon } from 'lucide-react'
import type { TElement } from 'platejs'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement, useSelected } from 'platejs/react'

import { cn } from '@/lib/utils'
import { workspaceStore } from '@/stores/workspace-store'

type TPageLinkElement = TElement & { pageId: string }

function PageLinkElement(props: PlateElementProps<TPageLinkElement>) {
  const navigate = useNavigate()
  const selected = useSelected()
  const page = useStore(workspaceStore, (state) =>
    state.pages.find((row) => row.id === props.element.pageId),
  )

  return (
    <PlateElement
      {...props}
      as="span"
      attributes={{
        ...props.attributes,
        contentEditable: false,
        onClick: () => {
          if (page) {
            navigate({ to: '/page/$pageId', params: { pageId: page.id } })
          }
        },
      }}
      className={cn(
        'mx-0.5 inline-flex cursor-pointer items-center gap-1 rounded-sm bg-surface-container-high px-1.5 py-0.5 align-baseline text-foreground transition-[background-color,box-shadow] duration-200 hover:bg-surface-container-highest',
        selected && 'ring-2 ring-primary',
      )}
    >
      <FileTextIcon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="underline decoration-outline-variant underline-offset-2">
        {page?.title ?? 'Página removida'}
      </span>
      {props.children}
    </PlateElement>
  )
}

export { PageLinkElement }
export type { TPageLinkElement }
