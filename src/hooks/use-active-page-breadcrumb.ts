import { useParams } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'

import { workspaceStore } from '@/stores/workspace-store'

export function useActivePageBreadcrumb() {
  const { pageId } = useParams({ strict: false })
  const pages = useStore(workspaceStore, (state) => state.pages)
  const workspaces = useStore(workspaceStore, (state) => state.workspaces)

  const page = pageId ? pages.find((row) => row.id === pageId) : undefined
  const workspace = page
    ? workspaces.find((row) => row.id === page.workspace_id)
    : undefined

  if (!page || !workspace) return null

  return { workspaceTitle: workspace.title, pageTitle: page.title }
}
