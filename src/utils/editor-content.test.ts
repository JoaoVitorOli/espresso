import { describe, expect, it } from 'vitest'

import { parseEditorValue } from './editor-content'

const EMPTY_DOC = [{ type: 'p', children: [{ text: '' }] }]

describe('parseEditorValue', () => {
  it('parses a valid Plate value from JSON', () => {
    const content = JSON.stringify([
      { type: 'p', children: [{ text: 'Olá' }] },
    ])

    expect(parseEditorValue(content)).toEqual([
      { type: 'p', children: [{ text: 'Olá' }] },
    ])
  })

  it('falls back to an empty document for the new-page placeholder "{}"', () => {
    expect(parseEditorValue('{}')).toEqual(EMPTY_DOC)
  })

  it('falls back to an empty document for an empty string', () => {
    expect(parseEditorValue('')).toEqual(EMPTY_DOC)
  })

  it('falls back to an empty document for invalid JSON', () => {
    expect(parseEditorValue('not json')).toEqual(EMPTY_DOC)
  })

  it('falls back to an empty document for a JSON array with no nodes', () => {
    expect(parseEditorValue('[]')).toEqual(EMPTY_DOC)
  })

  it('falls back to an empty document when JSON is not an array', () => {
    expect(parseEditorValue('{"a":1}')).toEqual(EMPTY_DOC)
  })
})
