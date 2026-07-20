import type { Value } from 'platejs'

const EMPTY_VALUE: Value = [{ type: 'p', children: [{ text: '' }] }]

function parseEditorValue(content: string): Value {
  if (!content) return EMPTY_VALUE

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    return EMPTY_VALUE
  }

  if (!Array.isArray(parsed) || parsed.length === 0) return EMPTY_VALUE

  return parsed as Value
}

export { parseEditorValue }
