export type WorkspaceRow = {
  id: string
  title: string
  position: number
}

export type PageRow = {
  id: string
  workspace_id: string
  title: string
  position: number
  icon_emoji: string | null
  icon_image_url: string | null
  banner_url: string | null
  banner_position_y: number | null
}

export type WorkspaceTreeNode = WorkspaceRow & { pages: PageRow[] }

export function buildWorkspaceTree(
  workspaces: WorkspaceRow[],
  pages: PageRow[],
): WorkspaceTreeNode[] {
  const byPosition = <T extends { position: number }>(a: T, b: T) =>
    a.position - b.position

  return [...workspaces].sort(byPosition).map((workspace) => ({
    ...workspace,
    pages: pages
      .filter((page) => page.workspace_id === workspace.id)
      .sort(byPosition),
  }))
}
