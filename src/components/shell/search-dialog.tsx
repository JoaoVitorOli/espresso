import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { FileTextIcon, SearchIcon } from 'lucide-react'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { searchPages } from '@/utils/document-search'
import { cn } from '@/lib/utils'
import { workspaceStore } from '@/stores/workspace-store'

function SearchDialog({
  open,
  onOpenChange,
}: {
  onOpenChange: (open: boolean) => void
  open: boolean
}) {
  const navigate = useNavigate()
  const pages = useStore(workspaceStore, (state) => state.pages)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const itemRefs = useRef<Map<number, HTMLButtonElement>>(new Map())
  const keyboardNavRef = useRef(false)
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null)

  const results = useMemo(() => searchPages(pages, query), [pages, query])
  const clampedIndex = Math.min(activeIndex, Math.max(results.length - 1, 0))

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (!keyboardNavRef.current) return
    keyboardNavRef.current = false
    itemRefs.current.get(clampedIndex)?.scrollIntoView({ block: 'nearest' })
  }, [clampedIndex])

  function selectResult(pageId: string) {
    onOpenChange(false)
    navigate({ to: '/page/$pageId', params: { pageId } })
  }

  function moveActive(direction: 1 | -1) {
    if (results.length === 0) return
    keyboardNavRef.current = true
    setActiveIndex((index) => (index + direction + results.length) % results.length)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const result = results[clampedIndex]
      if (result) selectResult(result.pageId)
    }
  }

  function handlePointerMove(event: React.MouseEvent, index: number) {
    const { clientX, clientY } = event
    const last = lastPointerPosRef.current
    lastPointerPosRef.current = { x: clientX, y: clientY }
    if (last && last.x === clientX && last.y === clientY) return
    setActiveIndex(index)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[20%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <DialogTitle className="sr-only">Buscar documentos</DialogTitle>

        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar por título ou conteúdo..."
            className="w-full bg-transparent text-body-md text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim() === '' && (
            <p className="px-3 py-6 text-center text-label-md text-muted-foreground">
              Digite pra buscar em títulos e conteúdo das páginas.
            </p>
          )}

          {query.trim() !== '' && results.length === 0 && (
            <p className="px-3 py-6 text-center text-label-md text-muted-foreground">
              Nenhum resultado para "{query}".
            </p>
          )}

          {results.map((result, index) => (
            <button
              key={result.pageId}
              ref={(element) => {
                if (element) itemRefs.current.set(index, element)
                else itemRefs.current.delete(index)
              }}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectResult(result.pageId)}
              onMouseMove={(event) => handlePointerMove(event, index)}
              className={cn(
                'flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left transition-colors duration-100',
                index === clampedIndex && 'bg-surface-container-highest',
              )}
            >
              <span className="flex items-center gap-2 text-label-md text-foreground">
                <FileTextIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{result.title}</span>
              </span>
              {result.snippet && (
                <span className="truncate pl-6 text-label-md text-muted-foreground">
                  {result.snippet}
                </span>
              )}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export { SearchDialog }
