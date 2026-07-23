import { Store } from '@tanstack/react-store'
import { invoke } from '@tauri-apps/api/core'

import type { BlockRow, LinkRow } from '@/utils/block-projection'
import type { PageRow, WorkspaceRow } from '@/utils/workspace-tree'

export type Workspace = WorkspaceRow & {
  created_at: string
  updated_at: string
}

export type Page = PageRow & {
  content: string
  created_at: string
  updated_at: string
}

export type Tag = {
  id: string
  name: string
  color: string
}

export type PageTag = {
  pageId: string
  tagId: string
}

type WorkspaceStoreState = {
  workspaces: Workspace[]
  pages: Page[]
  tags: Tag[]
  pageTags: PageTag[]
  status: 'idle' | 'loading' | 'loaded' | 'error'
  error: string | null
}

export const workspaceStore = new Store<WorkspaceStoreState>({
  workspaces: [],
  pages: [],
  tags: [],
  pageTags: [],
  status: 'idle',
  error: null,
})

export async function loadWorkspaceTree() {
  workspaceStore.setState((state) => ({
    ...state,
    status: 'loading',
    error: null,
  }))

  try {
    const [workspaces, pages, tags, pageTags] = await Promise.all([
      invoke<Workspace[]>('list_workspaces'),
      invoke<Page[]>('list_pages'),
      invoke<Tag[]>('list_tags'),
      invoke<PageTag[]>('list_page_tags'),
    ])
    workspaceStore.setState((state) => ({
      ...state,
      workspaces,
      pages,
      tags,
      pageTags,
      status: 'loaded',
    }))
  } catch (error) {
    workspaceStore.setState((state) => ({
      ...state,
      status: 'error',
      error: String(error),
    }))
  }
}

export async function createWorkspace(title: string) {
  const workspace = await invoke<Workspace>('create_workspace', { title })
  workspaceStore.setState((state) => ({
    ...state,
    workspaces: [...state.workspaces, workspace],
  }))
  return workspace
}

export async function createPage(workspaceId: string, title: string) {
  const page = await invoke<Page>('create_page', { workspaceId, title })
  workspaceStore.setState((state) => ({
    ...state,
    pages: [...state.pages, page],
  }))
  return page
}

export async function movePage(id: string, workspaceId: string, index: number) {
  await invoke('move_page', { id, workspaceId, index })
  await loadWorkspaceTree()
}

export async function moveWorkspace(id: string, index: number) {
  await invoke('move_workspace', { id, index })
  await loadWorkspaceTree()
}

export type PageSortBy = 'title' | 'created_at'

export async function sortWorkspacePages(workspaceId: string, sortBy: PageSortBy) {
  await invoke('sort_pages', { workspaceId, sortBy })
  await loadWorkspaceTree()
}

export async function savePageContent(
  id: string,
  content: string,
  blocks: BlockRow[],
  links: LinkRow[],
) {
  await Promise.all([
    invoke('update_page', { id, title: null, content }),
    invoke('sync_page_blocks', { pageId: id, blocks, links }),
  ])
  workspaceStore.setState((state) => ({
    ...state,
    pages: state.pages.map((page) =>
      page.id === id ? { ...page, content } : page,
    ),
  }))
}

export async function setPageIcon(
  id: string,
  icon: { emoji?: string | null; imageUrl?: string | null },
) {
  const iconEmoji = icon.emoji ?? null
  const iconImageUrl = icon.imageUrl ?? null
  await invoke('set_page_icon', { id, iconEmoji, iconImageUrl })
  workspaceStore.setState((state) => ({
    ...state,
    pages: state.pages.map((page) =>
      page.id === id
        ? { ...page, icon_emoji: iconEmoji, icon_image_url: iconImageUrl }
        : page,
    ),
  }))
}

export async function setPageBanner(
  id: string,
  banner: { url: string | null; positionY: number | null },
) {
  await invoke('set_page_banner', {
    id,
    bannerUrl: banner.url,
    bannerPositionY: banner.positionY,
  })
  workspaceStore.setState((state) => ({
    ...state,
    pages: state.pages.map((page) =>
      page.id === id
        ? { ...page, banner_url: banner.url, banner_position_y: banner.positionY }
        : page,
    ),
  }))
}

export async function renameWorkspace(id: string, title: string) {
  await invoke('update_workspace', { id, title })
  await loadWorkspaceTree()
}

export async function renamePage(id: string, title: string) {
  await invoke('update_page', { id, title })
  await loadWorkspaceTree()
}

export async function deleteWorkspace(id: string) {
  await invoke('delete_workspace', { id })
  await loadWorkspaceTree()
}

export async function deletePage(id: string) {
  await invoke('delete_page', { id })
  await loadWorkspaceTree()
}

export async function createTag(name: string) {
  const tag = await invoke<Tag>('create_tag', { name })
  workspaceStore.setState((state) => ({
    ...state,
    tags: [...state.tags, tag],
  }))
  return tag
}

export async function deleteTag(id: string) {
  await invoke('delete_tag', { id })
  workspaceStore.setState((state) => ({
    ...state,
    tags: state.tags.filter((tag) => tag.id !== id),
    pageTags: state.pageTags.filter((pageTag) => pageTag.tagId !== id),
  }))
}

export async function addPageTag(pageId: string, tagId: string) {
  await invoke('add_page_tag', { pageId, tagId })
  workspaceStore.setState((state) =>
    state.pageTags.some((pageTag) => pageTag.pageId === pageId && pageTag.tagId === tagId)
      ? state
      : { ...state, pageTags: [...state.pageTags, { pageId, tagId }] },
  )
}

export async function removePageTag(pageId: string, tagId: string) {
  await invoke('remove_page_tag', { pageId, tagId })
  workspaceStore.setState((state) => ({
    ...state,
    pageTags: state.pageTags.filter(
      (pageTag) => !(pageTag.pageId === pageId && pageTag.tagId === tagId),
    ),
  }))
}

export type PageSearchResult = {
  pageId: string
  title: string
  titleMatch: boolean
  snippet: string | null
}

export async function searchPages(query: string): Promise<PageSearchResult[]> {
  return invoke<PageSearchResult[]>('search_pages', { query })
}

export type Backlink = {
  sourcePageId: string
  sourcePageTitle: string
  blockText: string
}

export async function listBacklinks(pageId: string): Promise<Backlink[]> {
  return invoke<Backlink[]>('list_backlinks', { pageId })
}
