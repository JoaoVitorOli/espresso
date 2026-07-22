import { useEffect, useMemo, useRef, useState } from 'react'
import { filterWords } from '@platejs/combobox'
import {
  useComboboxInput,
  useHTMLInputCursorState,
} from '@platejs/combobox/react'
import { useStore } from '@tanstack/react-store'
import { FileTextIcon } from 'lucide-react'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement, useEditorRef } from 'platejs/react'

import { cn } from '@/lib/utils'
import { workspaceStore } from '@/stores/workspace-store'

import { SLASH_GROUPS } from '../slash-items'
import type { SlashItem } from '../slash-items'

const MAX_PAGE_LINKS = 5

function usePageLinkItems(query: string): SlashItem[] {
  const pages = useStore(workspaceStore, (state) => state.pages)

  return useMemo(() => {
    const matching = query
      ? pages.filter((page) => filterWords(page.title, query))
      : pages
    return matching.slice(0, MAX_PAGE_LINKS).map((page) => ({
      icon: FileTextIcon,
      label: page.title,
      keywords: '',
      onSelect: (editor) => {
        editor.tf.insertNodes({
          type: 'page_link',
          pageId: page.id,
          children: [{ text: '' }],
        })
        editor.tf.insertText(' ')
      },
    }))
  }, [pages, query])
}

function SlashInputElement(props: PlateElementProps) {
  const editor = useEditorRef()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const cursorState = useHTMLInputCursorState(inputRef)
  const itemRefs = useRef<Map<number, HTMLButtonElement>>(new Map())
  const keyboardNavRef = useRef(false)
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null)

  const { props: inputProps, removeInput } = useComboboxInput({
    ref: inputRef,
    autoFocus: true,
    cursorState,
    cancelInputOnBackspace: true,
    onCancelInput: (cause) => {
      if (cause !== 'backspace') {
        editor.tf.insertText(`/${query}`)
      }
    },
  })

  const pageLinkItems = usePageLinkItems(query)

  const groups = useMemo(() => {
    const filtered = SLASH_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !query || filterWords(`${item.label} ${item.keywords}`, query),
      ),
    })).filter((group) => group.items.length > 0)

    if (pageLinkItems.length > 0) {
      filtered.push({ label: 'Link de página', items: pageLinkItems })
    }
    return filtered
  }, [query, pageLinkItems])

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  )
  const clampedIndex = Math.min(activeIndex, Math.max(flatItems.length - 1, 0))

  useEffect(() => {
    if (!keyboardNavRef.current) return
    keyboardNavRef.current = false
    itemRefs.current.get(clampedIndex)?.scrollIntoView({ block: 'nearest' })
  }, [clampedIndex])

  function selectItem(item: SlashItem) {
    removeInput(true)
    item.onSelect(editor)
  }

  function handlePointerMove(event: React.MouseEvent, index: number) {
    const { clientX, clientY } = event
    const last = lastPointerPosRef.current
    lastPointerPosRef.current = { x: clientX, y: clientY }
    if (last && last.x === clientX && last.y === clientY) return
    setActiveIndex(index)
  }

  function moveActive(direction: 1 | -1) {
    keyboardNavRef.current = true
    setActiveIndex((index) => {
      const count = Math.max(flatItems.length, 1)
      return (index + direction + count) % count
    })
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
      return
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      const item = flatItems[clampedIndex]
      if (item) selectItem(item)
      return
    }
    inputProps.onKeyDown(event)
  }

  let runningIndex = -1

  return (
    <PlateElement {...props} as="span" className="relative">
      <span contentEditable={false} className="text-muted-foreground">
        /
        <input
          ref={inputRef}
          value={query}
          size={Math.max(query.length, 1)}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={handleKeyDown}
          onBlur={inputProps.onBlur}
          className="bg-transparent text-foreground outline-none"
        />
        <span className="absolute top-full left-0 z-50 mt-1 max-h-80 w-72 overflow-y-auto rounded-md border border-border bg-popover p-2 shadow-[0_16px_40px_0_rgba(0,0,0,0.35)] animate-in fade-in-0 zoom-in-95 duration-150">
          {flatItems.length === 0 && (
            <span className="block px-3 py-2 text-label-md text-muted-foreground">
              Nenhum resultado
            </span>
          )}
          {groups.map((group) => (
            <span key={group.label} className="block">
              <span className="block px-3 py-1.5 text-label-sm text-muted-foreground uppercase">
                {group.label}
              </span>
              {group.items.map((item) => {
                runningIndex += 1
                const index = runningIndex
                const Icon = item.icon
                return (
                  <button
                    key={`${group.label}-${item.label}`}
                    ref={(element) => {
                      if (element) itemRefs.current.set(index, element)
                      else itemRefs.current.delete(index)
                    }}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectItem(item)}
                    onMouseMove={(event) => handlePointerMove(event, index)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-full px-3 py-1.5 text-left text-label-md text-foreground transition-colors duration-100',
                      index === clampedIndex &&
                        'bg-surface-container-highest',
                    )}
                  >
                    <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </span>
          ))}
        </span>
      </span>
      {props.children}
    </PlateElement>
  )
}

export { SlashInputElement }
