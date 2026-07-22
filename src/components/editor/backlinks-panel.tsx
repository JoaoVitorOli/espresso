import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { FileTextIcon, Link2Icon } from 'lucide-react'

import { listBacklinks } from '@/stores/workspace-store'
import type { Backlink } from '@/stores/workspace-store'

function BacklinksPanel({ pageId }: { pageId: string }) {
  const navigate = useNavigate()
  const [backlinks, setBacklinks] = useState<Backlink[]>([])

  useEffect(() => {
    let cancelled = false
    void listBacklinks(pageId).then((found) => {
      if (!cancelled) setBacklinks(found)
    })
    return () => {
      cancelled = true
    }
  }, [pageId])

  if (backlinks.length === 0) return null

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-6 pb-16">
      <div className="flex items-center gap-2 text-label-md text-muted-foreground">
        <Link2Icon className="size-3.5" />
        <span>
          {backlinks.length} {backlinks.length === 1 ? 'link' : 'links'} para esta página
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        {backlinks.map((backlink, index) => (
          <button
            key={`${backlink.sourcePageId}-${index}`}
            type="button"
            onClick={() =>
              navigate({ to: '/page/$pageId', params: { pageId: backlink.sourcePageId } })
            }
            className="flex flex-col gap-0.5 rounded-xl bg-surface-container px-4 py-2.5 text-left transition-colors duration-150 hover:bg-surface-container-high"
          >
            <span className="flex items-center gap-2 text-label-md text-foreground">
              <FileTextIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{backlink.sourcePageTitle}</span>
            </span>
            {backlink.blockText && (
              <span className="truncate pl-5 text-label-md text-muted-foreground">
                {backlink.blockText}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

export { BacklinksPanel }
