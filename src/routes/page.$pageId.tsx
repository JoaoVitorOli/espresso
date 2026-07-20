import { createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'

import { PageEditor } from '@/components/editor/page-editor'
import { workspaceStore } from '@/lib/workspace-store'

export const Route = createFileRoute('/page/$pageId')({ component: PageRoute })

function PageRoute() {
  const { pageId } = Route.useParams()
  const pages = useStore(workspaceStore, (state) => state.pages)
  const page = pages.find((row) => row.id === pageId)

  if (!page) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-body-md text-muted-foreground">Carregando página…</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-6 pt-9">
      <h1 className="text-headline-lg text-foreground">{page.title}</h1>
      <PageEditor key={page.id} pageId={page.id} content={page.content} />
    </div>
  )
}
