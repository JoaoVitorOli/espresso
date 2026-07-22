import { useMemo, useState } from 'react'
import { useStore } from '@tanstack/react-store'
import { CheckIcon, PlusIcon } from 'lucide-react'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  addPageTag,
  createTag,
  removePageTag,
  workspaceStore,
} from '@/stores/workspace-store'

import { TagChip } from './tag-chip'

function PageTagsPicker({ pageId }: { pageId: string }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const tags = useStore(workspaceStore, (state) => state.tags)
  const pageTags = useStore(workspaceStore, (state) => state.pageTags)

  const appliedTagIds = useMemo(
    () =>
      new Set(
        pageTags
          .filter((pageTag) => pageTag.pageId === pageId)
          .map((pageTag) => pageTag.tagId),
      ),
    [pageTags, pageId],
  )
  const appliedTags = tags.filter((tag) => appliedTagIds.has(tag.id))

  const trimmedQuery = query.trim()
  const normalizedQuery = trimmedQuery.toLowerCase()
  const matchingTags = tags.filter((tag) => tag.name.toLowerCase().includes(normalizedQuery))
  const hasExactMatch = tags.some((tag) => tag.name.toLowerCase() === normalizedQuery)

  async function handleToggleTag(tagId: string) {
    if (appliedTagIds.has(tagId)) {
      await removePageTag(pageId, tagId)
    } else {
      await addPageTag(pageId, tagId)
    }
  }

  async function handleCreateTag() {
    if (!trimmedQuery) return
    const tag = await createTag(trimmedQuery)
    await addPageTag(pageId, tag.id)
    setQuery('')
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {appliedTags.map((tag) => (
        <TagChip key={tag.id} label={tag.name} onRemove={() => removePageTag(pageId, tag.id)} />
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-label-sm text-muted-foreground transition-colors duration-150 hover:bg-surface-container-highest hover:text-foreground"
          >
            <PlusIcon className="size-3.5" />
            {appliedTags.length === 0 && 'Adicionar tag'}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar ou criar tag…"
            className="mb-2 w-full rounded-full border-0 bg-input px-3 py-2 text-body-md text-foreground outline-none ring-primary placeholder:text-muted-foreground focus-visible:ring-2"
          />
          <div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
            {matchingTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => handleToggleTag(tag.id)}
                className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors duration-150 hover:bg-surface-container-highest"
              >
                <TagChip label={tag.name} />
                {appliedTagIds.has(tag.id) && <CheckIcon className="size-3.5 text-primary" />}
              </button>
            ))}
            {trimmedQuery && !hasExactMatch && (
              <button
                type="button"
                onClick={handleCreateTag}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-label-md text-muted-foreground transition-colors duration-150 hover:bg-surface-container-highest hover:text-foreground"
              >
                <PlusIcon className="size-3.5" />
                Criar tag "{trimmedQuery}"
              </button>
            )}
            {matchingTags.length === 0 && !trimmedQuery && (
              <p className="px-2.5 py-1.5 text-label-md text-muted-foreground">
                Nenhuma tag ainda.
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

export { PageTagsPicker }
