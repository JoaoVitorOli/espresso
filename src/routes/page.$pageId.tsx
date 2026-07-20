import { createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'

import { Breadcrumb } from '@/components/shell/breadcrumb'
import { isSidebarLayoutCollapsed, sidebarStore } from '@/lib/sidebar-store'
import { useActivePageBreadcrumb } from '@/lib/use-active-page-breadcrumb'
import { workspaceStore } from '@/lib/workspace-store'

export const Route = createFileRoute('/page/$pageId')({ component: PageRoute })

function PageRoute() {
  const { pageId } = Route.useParams()
  const pages = useStore(workspaceStore, (state) => state.pages)
  const page = pages.find((row) => row.id === pageId)
  const breadcrumb = useActivePageBreadcrumb()
  const sidebarLayoutCollapsed = useStore(sidebarStore, (state) =>
    isSidebarLayoutCollapsed(state.phase),
  )

  if (!page) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-body-md text-muted-foreground">Carregando página…</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-6 pt-9">
      {/*{breadcrumb && !sidebarLayoutCollapsed && (
        <Breadcrumb
          workspaceTitle={breadcrumb.workspaceTitle}
          pageTitle={breadcrumb.pageTitle}
        />
      )}*/}
      <h1 className="text-headline-lg text-foreground">{page.title}</h1>
    </div>
  )
}
