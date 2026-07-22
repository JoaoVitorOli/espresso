import { describe, expect, it } from 'vitest'

import { extractLinks, projectBlocks } from './block-projection'

describe('projectBlocks', () => {
  it('projects a flat paragraph into a single block row', () => {
    const doc = [{ type: 'p', children: [{ text: 'Olá mundo' }] }]

    expect(projectBlocks(doc, 'page-1')).toEqual([
      {
        id: 'page-1:0',
        parentBlockId: null,
        type: 'p',
        text: 'Olá mundo',
        position: 0,
      },
    ])
  })

  it('assigns sequential positions to sibling top-level blocks', () => {
    const doc = [
      { type: 'h1', children: [{ text: 'Título' }] },
      { type: 'p', children: [{ text: 'Corpo' }] },
    ]

    const rows = projectBlocks(doc, 'page-1')

    expect(rows.map((row) => [row.type, row.position])).toEqual([
      ['h1', 0],
      ['p', 1],
    ])
  })

  it('concatenates text across multiple inline leaves (bold, italic, etc.)', () => {
    const doc = [
      {
        type: 'p',
        children: [{ text: 'oi ' }, { text: 'mundo', bold: true }],
      },
    ]

    expect(projectBlocks(doc, 'page-1')[0].text).toBe('oi mundo')
  })

  it('includes text from inline elements (links) in the owning block', () => {
    const doc = [
      {
        type: 'p',
        children: [
          { text: 'veja ' },
          { type: 'a', url: 'https://x.com', children: [{ text: 'este link' }] },
        ],
      },
    ]

    expect(projectBlocks(doc, 'page-1')[0].text).toBe('veja este link')
  })

  it('does not include the linked page title as text for page_link nodes', () => {
    const doc = [
      {
        type: 'p',
        children: [
          { text: 'ver ' },
          { type: 'page_link', pageId: 'page-2', children: [{ text: '' }] },
        ],
      },
    ]

    expect(projectBlocks(doc, 'page-1')[0].text).toBe('ver ')
  })

  it('creates nested block rows for list items with a parentBlockId', () => {
    const doc = [
      {
        type: 'ul',
        children: [
          { type: 'li', children: [{ text: 'item 1' }] },
          { type: 'li', children: [{ text: 'item 2' }] },
        ],
      },
    ]

    const rows = projectBlocks(doc, 'page-1')

    expect(rows).toEqual([
      { id: 'page-1:0', parentBlockId: null, type: 'ul', text: '', position: 0 },
      { id: 'page-1:1', parentBlockId: 'page-1:0', type: 'li', text: 'item 1', position: 0 },
      { id: 'page-1:2', parentBlockId: 'page-1:0', type: 'li', text: 'item 2', position: 1 },
    ])
  })

  it('returns an empty array for an empty document', () => {
    expect(projectBlocks([], 'page-1')).toEqual([])
  })

  it('ignores nodes without a string type', () => {
    const doc = [{ text: 'texto solto' }, { type: 'p', children: [{ text: 'ok' }] }]

    expect(projectBlocks(doc, 'page-1')).toEqual([
      { id: 'page-1:0', parentBlockId: null, type: 'p', text: 'ok', position: 0 },
    ])
  })
})

describe('extractLinks', () => {
  it('returns an empty array when there are no page links', () => {
    const doc = [{ type: 'p', children: [{ text: 'sem links' }] }]

    expect(extractLinks(doc, 'page-1')).toEqual([])
  })

  it('extracts a page_link with the id of its enclosing block', () => {
    const doc = [
      {
        type: 'p',
        children: [
          { text: 'ver ' },
          { type: 'page_link', pageId: 'page-2', children: [{ text: '' }] },
        ],
      },
    ]

    expect(extractLinks(doc, 'page-1')).toEqual([
      { sourceBlockId: 'page-1:0', targetPageId: 'page-2' },
    ])
  })

  it('extracts multiple page_links from nested blocks', () => {
    const doc = [
      {
        type: 'ul',
        children: [
          {
            type: 'li',
            children: [
              { text: 'a ' },
              { type: 'page_link', pageId: 'page-2', children: [{ text: '' }] },
            ],
          },
          {
            type: 'li',
            children: [
              { text: 'b ' },
              { type: 'page_link', pageId: 'page-3', children: [{ text: '' }] },
            ],
          },
        ],
      },
    ]

    expect(extractLinks(doc, 'page-1')).toEqual([
      { sourceBlockId: 'page-1:1', targetPageId: 'page-2' },
      { sourceBlockId: 'page-1:2', targetPageId: 'page-3' },
    ])
  })

  it('deduplicates repeated links to the same page within one block', () => {
    const doc = [
      {
        type: 'p',
        children: [
          { type: 'page_link', pageId: 'page-2', children: [{ text: '' }] },
          { text: ' e ' },
          { type: 'page_link', pageId: 'page-2', children: [{ text: '' }] },
        ],
      },
    ]

    expect(extractLinks(doc, 'page-1')).toEqual([
      { sourceBlockId: 'page-1:0', targetPageId: 'page-2' },
    ])
  })
})
