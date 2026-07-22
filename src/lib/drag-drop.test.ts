import { describe, expect, it } from 'vitest'

import { classifyDropZone, resolveDrop } from './drag-drop'
import type { PageRow, WorkspaceRow } from './workspace-tree'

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

describe('classifyDropZone', () => {
  it('classifies the top band as "before"', () => {
    expect(classifyDropZone(0)).toBe('before')
    expect(classifyDropZone(0.24)).toBe('before')
  })

  it('classifies the middle band as "inside"', () => {
    expect(classifyDropZone(0.25)).toBe('inside')
    expect(classifyDropZone(0.5)).toBe('inside')
    expect(classifyDropZone(0.75)).toBe('inside')
  })

  it('classifies the bottom band as "after"', () => {
    expect(classifyDropZone(0.76)).toBe('after')
    expect(classifyDropZone(1)).toBe('after')
  })
})

describe('resolveDrop', () => {
  it('returns null when dropping an item onto itself', () => {
    const workspaces = [workspace({ id: 'w1' })]

    expect(
      resolveDrop(workspaces, [], { kind: 'workspace', id: 'w1' }, { kind: 'workspace', id: 'w1' }, 'before'),
    ).toBeNull()
  })

  it('page dropped on a workspace nests as the last page, ignoring the zone', () => {
    const workspaces = [workspace({ id: 'w1' })]
    const pages = [
      page({ id: 'p1', workspace_id: 'w1', position: 0 }),
      page({ id: 'dragged', workspace_id: 'w2', position: 0 }),
    ]

    const result = resolveDrop(
      workspaces,
      pages,
      { kind: 'page', id: 'dragged' },
      { kind: 'workspace', id: 'w1' },
      'before',
    )

    expect(result).toEqual({ kind: 'movePage', workspaceId: 'w1', index: 1 })
  })

  it('page dropped "before" another page reorders ahead of it within the same workspace', () => {
    const workspaces = [workspace({ id: 'w1' })]
    const pages = [
      page({ id: 'a', workspace_id: 'w1', position: 0 }),
      page({ id: 'b', workspace_id: 'w1', position: 1 }),
      page({ id: 'dragged', workspace_id: 'w1', position: 2 }),
    ]

    const result = resolveDrop(workspaces, pages, { kind: 'page', id: 'dragged' }, { kind: 'page', id: 'b' }, 'before')

    expect(result).toEqual({ kind: 'movePage', workspaceId: 'w1', index: 1 })
  })

  it('page dropped "after" another page reorders behind it', () => {
    const workspaces = [workspace({ id: 'w1' })]
    const pages = [
      page({ id: 'a', workspace_id: 'w1', position: 0 }),
      page({ id: 'b', workspace_id: 'w1', position: 1 }),
      page({ id: 'dragged', workspace_id: 'w1', position: 2 }),
    ]

    const result = resolveDrop(workspaces, pages, { kind: 'page', id: 'dragged' }, { kind: 'page', id: 'a' }, 'after')

    expect(result).toEqual({ kind: 'movePage', workspaceId: 'w1', index: 1 })
  })

  it('page dropped "before"/"after" another page in a different workspace moves it there', () => {
    const workspaces = [workspace({ id: 'w1' }), workspace({ id: 'w2' })]
    const pages = [
      page({ id: 'target', workspace_id: 'w2', position: 0 }),
      page({ id: 'dragged', workspace_id: 'w1', position: 0 }),
    ]

    const result = resolveDrop(
      workspaces,
      pages,
      { kind: 'page', id: 'dragged' },
      { kind: 'page', id: 'target' },
      'after',
    )

    expect(result).toEqual({ kind: 'movePage', workspaceId: 'w2', index: 1 })
  })

  it('page dropped "inside" another page is invalid (pages cannot nest)', () => {
    const workspaces = [workspace({ id: 'w1' })]
    const pages = [
      page({ id: 'target', workspace_id: 'w1', position: 0 }),
      page({ id: 'dragged', workspace_id: 'w1', position: 1 }),
    ]

    expect(
      resolveDrop(workspaces, pages, { kind: 'page', id: 'dragged' }, { kind: 'page', id: 'target' }, 'inside'),
    ).toBeNull()
  })

  it('workspace dropped "before"/"after" another workspace reorders them', () => {
    const workspaces = [workspace({ id: 'a', position: 0 }), workspace({ id: 'b', position: 1 })]

    const result = resolveDrop(workspaces, [], { kind: 'workspace', id: 'b' }, { kind: 'workspace', id: 'a' }, 'before')

    expect(result).toEqual({ kind: 'moveWorkspace', index: 0 })
  })

  it('workspace dropped "inside" another workspace is invalid (workspaces cannot nest)', () => {
    const workspaces = [workspace({ id: 'a' }), workspace({ id: 'b' })]

    expect(
      resolveDrop(workspaces, [], { kind: 'workspace', id: 'b' }, { kind: 'workspace', id: 'a' }, 'inside'),
    ).toBeNull()
  })

  it('workspace dropped onto a page is invalid', () => {
    const workspaces = [workspace({ id: 'w1' })]
    const pages = [page({ id: 'p1', workspace_id: 'w1' })]

    expect(
      resolveDrop(workspaces, pages, { kind: 'workspace', id: 'w1' }, { kind: 'page', id: 'p1' }, 'before'),
    ).toBeNull()
  })
})
