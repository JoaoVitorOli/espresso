import type { PageRow, WorkspaceRow } from './workspace-tree'

export type DropZone = 'before' | 'inside' | 'after'

export function classifyDropZone(offsetRatio: number): DropZone {
  if (offsetRatio < 0.25) return 'before'
  if (offsetRatio > 0.75) return 'after'
  return 'inside'
}

export type DragKind = 'workspace' | 'page'
export type DragItem = { kind: DragKind; id: string }

export type DropResult =
  | { kind: 'movePage'; workspaceId: string; index: number }
  | { kind: 'moveWorkspace'; index: number }

const byPosition = <T extends { position: number }>(a: T, b: T) =>
  a.position - b.position

function resolvePageOntoPage(
  pages: PageRow[],
  draggedId: string,
  targetId: string,
  zone: DropZone,
): DropResult | null {
  if (zone === 'inside') return null

  const target = pages.find((page) => page.id === targetId)
  if (!target) return null

  const siblings = pages
    .filter(
      (page) =>
        page.workspace_id === target.workspace_id && page.id !== draggedId,
    )
    .sort(byPosition)
  const targetIndex = siblings.findIndex((page) => page.id === targetId)
  if (targetIndex === -1) return null

  const index = zone === 'before' ? targetIndex : targetIndex + 1
  return { kind: 'movePage', workspaceId: target.workspace_id, index }
}

function resolveWorkspaceOntoWorkspace(
  workspaces: WorkspaceRow[],
  draggedId: string,
  targetId: string,
  zone: DropZone,
): DropResult | null {
  if (zone === 'inside') return null

  const siblings = workspaces
    .filter((workspace) => workspace.id !== draggedId)
    .sort(byPosition)
  const targetIndex = siblings.findIndex(
    (workspace) => workspace.id === targetId,
  )
  if (targetIndex === -1) return null

  const index = zone === 'before' ? targetIndex : targetIndex + 1
  return { kind: 'moveWorkspace', index }
}

export function resolveDrop(
  workspaces: WorkspaceRow[],
  pages: PageRow[],
  dragged: DragItem,
  target: DragItem,
  zone: DropZone,
): DropResult | null {
  if (dragged.kind === target.kind && dragged.id === target.id) return null

  if (dragged.kind === 'page' && target.kind === 'workspace') {
    const siblingCount = pages.filter(
      (page) => page.workspace_id === target.id && page.id !== dragged.id,
    ).length
    return { kind: 'movePage', workspaceId: target.id, index: siblingCount }
  }

  if (dragged.kind === 'page' && target.kind === 'page') {
    return resolvePageOntoPage(pages, dragged.id, target.id, zone)
  }

  if (dragged.kind === 'workspace' && target.kind === 'workspace') {
    return resolveWorkspaceOntoWorkspace(
      workspaces,
      dragged.id,
      target.id,
      zone,
    )
  }

  return null
}
