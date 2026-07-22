import { describe, expect, it } from 'vitest'

import type { PageRow, WorkspaceRow } from './workspace-tree'
import { buildWorkspaceTree } from './workspace-tree'

function workspace(overrides: Partial<WorkspaceRow> & Pick<WorkspaceRow, 'id'>): WorkspaceRow {
  return { title: 'Untitled', position: 0, ...overrides }
}

function page(overrides: Partial<PageRow> & Pick<PageRow, 'id' | 'workspace_id'>): PageRow {
  return {
    title: 'Untitled',
    position: 0,
    icon_emoji: null,
    icon_image_url: null,
    banner_url: null,
    banner_position_y: null,
    ...overrides,
  }
}

describe('buildWorkspaceTree', () => {
  it('returns an empty array for no workspaces', () => {
    expect(buildWorkspaceTree([], [])).toEqual([])
  })

  it('returns workspaces with empty pages when none exist', () => {
    const workspaces = [workspace({ id: 'w1', title: 'Projetos' })]

    expect(buildWorkspaceTree(workspaces, [])).toEqual([
      { id: 'w1', title: 'Projetos', position: 0, pages: [] },
    ])
  })

  it('groups pages under their workspace', () => {
    const workspaces = [workspace({ id: 'w1' }), workspace({ id: 'w2' })]
    const pages = [
      page({ id: 'p1', workspace_id: 'w1' }),
      page({ id: 'p2', workspace_id: 'w2' }),
    ]

    const tree = buildWorkspaceTree(workspaces, pages)

    expect(tree.find((w) => w.id === 'w1')?.pages.map((p) => p.id)).toEqual(['p1'])
    expect(tree.find((w) => w.id === 'w2')?.pages.map((p) => p.id)).toEqual(['p2'])
  })

  it('sorts workspaces by position ascending', () => {
    const workspaces = [workspace({ id: 'b', position: 1 }), workspace({ id: 'a', position: 0 })]

    const tree = buildWorkspaceTree(workspaces, [])

    expect(tree.map((w) => w.id)).toEqual(['a', 'b'])
  })

  it('sorts pages within a workspace by position ascending', () => {
    const workspaces = [workspace({ id: 'w1' })]
    const pages = [
      page({ id: 'b', workspace_id: 'w1', position: 1 }),
      page({ id: 'a', workspace_id: 'w1', position: 0 }),
    ]

    const tree = buildWorkspaceTree(workspaces, pages)

    expect(tree[0].pages.map((p) => p.id)).toEqual(['a', 'b'])
  })
})
