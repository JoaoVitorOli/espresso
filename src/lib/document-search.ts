import type { Descendant } from 'platejs'

import { parseEditorValue } from './editor-content'

type SearchablePage = {
  content: string
  id: string
  title: string
}

type SearchResult = {
  pageId: string
  snippet: string | null
  title: string
  titleMatch: boolean
}

function extractPlainText(nodes: Descendant[]): string {
  const parts: string[] = []

  function walk(node: Descendant) {
    if ('text' in node && typeof node.text === 'string') {
      if (node.text) parts.push(node.text)
      return
    }
    if ('children' in node && Array.isArray(node.children)) {
      for (const child of node.children) walk(child as Descendant)
    }
  }

  for (const node of nodes) walk(node)

  return parts.join(' ')
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function buildSnippet(
  text: string,
  normalizedText: string,
  normalizedQuery: string,
  radius = 60,
): string {
  const trimmed = text.trim()
  const index = normalizedText.indexOf(normalizedQuery)
  if (index === -1) {
    const truncated = trimmed.slice(0, radius * 2).trim()
    return trimmed.length > truncated.length ? `${truncated}…` : truncated
  }

  const start = Math.max(0, index - radius)
  const end = Math.min(text.length, index + normalizedQuery.length + radius)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < text.length ? '…' : ''

  return `${prefix}${text.slice(start, end).trim()}${suffix}`
}

function searchPages(pages: SearchablePage[], query: string): SearchResult[] {
  const trimmedQuery = query.trim()
  if (!trimmedQuery) return []

  const normalizedQuery = normalize(trimmedQuery)
  const results: SearchResult[] = []

  for (const page of pages) {
    const titleMatch = normalize(page.title).includes(normalizedQuery)

    const text = extractPlainText(parseEditorValue(page.content))
    const normalizedText = normalize(text)
    const contentMatch = normalizedText.includes(normalizedQuery)

    if (!titleMatch && !contentMatch) continue

    results.push({
      pageId: page.id,
      title: page.title,
      titleMatch,
      snippet: contentMatch
        ? buildSnippet(text, normalizedText, normalizedQuery)
        : null,
    })
  }

  return results.sort((a, b) => Number(b.titleMatch) - Number(a.titleMatch))
}

export { extractPlainText, normalize, searchPages }
export type { SearchablePage, SearchResult }
