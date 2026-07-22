import { describe, expect, it } from 'vitest'

import { extractPlainText, normalize, searchPages } from './document-search'

function contentOf(text: string) {
  return JSON.stringify([{ type: 'p', children: [{ text }] }])
}

describe('extractPlainText', () => {
  it('joins text from a flat paragraph', () => {
    expect(extractPlainText([{ type: 'p', children: [{ text: 'Olá mundo' }] }])).toBe(
      'Olá mundo',
    )
  })

  it('walks nested children such as list items', () => {
    const nodes = [
      {
        type: 'ul',
        children: [
          { type: 'li', children: [{ type: 'lic', children: [{ text: 'Item 1' }] }] },
          { type: 'li', children: [{ type: 'lic', children: [{ text: 'Item 2' }] }] },
        ],
      },
    ]
    expect(extractPlainText(nodes)).toBe('Item 1 Item 2')
  })

  it('skips empty text leaves', () => {
    const nodes = [{ type: 'p', children: [{ text: '' }, { text: 'oi' }] }]
    expect(extractPlainText(nodes)).toBe('oi')
  })

  it('returns an empty string for a document with no text', () => {
    expect(extractPlainText([{ type: 'p', children: [{ text: '' }] }])).toBe('')
  })
})

describe('normalize', () => {
  it('lowercases and strips accents', () => {
    expect(normalize('USUÁRIO')).toBe('usuario')
    expect(normalize('Coração')).toBe('coracao')
  })
})

describe('searchPages', () => {
  const pages = [
    { id: '1', title: 'Receitas de bolo', content: contentOf('Farinha, ovos e açúcar.') },
    { id: '2', title: 'Notas de reunião', content: contentOf('Discutimos o roadmap do produto.') },
    { id: '3', title: 'Roadmap 2026', content: contentOf('Sem relação com o resto.') },
  ]

  it('returns nothing for an empty or blank query', () => {
    expect(searchPages(pages, '')).toEqual([])
    expect(searchPages(pages, '   ')).toEqual([])
  })

  it('matches by title', () => {
    const results = searchPages(pages, 'bolo')
    expect(results.map((r) => r.pageId)).toEqual(['1'])
    expect(results[0].titleMatch).toBe(true)
  })

  it('matches by content when the title does not match', () => {
    const results = searchPages(pages, 'roadmap')
    const ids = results.map((r) => r.pageId).sort()
    expect(ids).toEqual(['2', '3'])
  })

  it('is case and accent insensitive', () => {
    expect(searchPages(pages, 'AÇUCAR')).toHaveLength(1)
    expect(searchPages(pages, 'reuniao')).toHaveLength(1)
  })

  it('ranks title matches before content-only matches', () => {
    const results = searchPages(pages, 'roadmap')
    expect(results[0].pageId).toBe('3')
  })

  it('returns an empty array when nothing matches', () => {
    expect(searchPages(pages, 'xyzxyz')).toEqual([])
  })

  it('includes a snippet only when the content matched', () => {
    const results = searchPages(pages, 'bolo')
    expect(results[0].snippet).toBeNull()

    const contentResults = searchPages(pages, 'farinha')
    expect(contentResults[0].snippet).toContain('Farinha')
  })
})
