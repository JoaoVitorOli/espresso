import { useEffect, useRef } from 'react'
import type { Value } from 'platejs'
import { KEYS } from 'platejs'
import { Plate, PlateContent, usePlateEditor } from 'platejs/react'

import { extractLinks, projectBlocks } from '@/utils/block-projection'
import { parseEditorValue } from '@/utils/editor-content'
import { savePageContent } from '@/stores/workspace-store'

import { editorKit } from './editor-kit'
import { FloatingToolbar } from './floating-toolbar'

const AUTOSAVE_DEBOUNCE_MS = 800

function saveValue(pageId: string, value: Value) {
  const content = JSON.stringify(value)
  const blocks = projectBlocks(value, pageId)
  const links = extractLinks(value, pageId)
  void savePageContent(pageId, content, blocks, links)
}

function useAutosave(pageId: string) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<Value | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      if (pendingRef.current !== null) {
        saveValue(pageId, pendingRef.current)
      }
    }
  }, [pageId])

  return (value: Value) => {
    pendingRef.current = value
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      if (pendingRef.current !== null) {
        saveValue(pageId, pendingRef.current)
        pendingRef.current = null
      }
    }, AUTOSAVE_DEBOUNCE_MS)
  }
}

function PageEditor({ content, pageId }: { content: string; pageId: string }) {
  const editor = usePlateEditor({
    plugins: editorKit,
    value: () => parseEditorValue(content),
  })
  const scheduleSave = useAutosave(pageId)

  function handleEditorClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) {
      const children = editor.children
      const lastIndex = children.length - 1
      const lastChild = children[lastIndex] as { type?: string } | undefined
      if (lastChild && lastChild.type !== 'p') {
        editor.tf.insertNodes(
          { type: 'p', children: [{ text: '' }] },
          { at: [children.length], select: true },
        )
      }
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const pastedText = e.clipboardData.getData('text/plain')?.trim()
    if (!pastedText) return

    const isUrl = /^https?:\/\/[^\s]+$/i.test(pastedText)
    if (!isUrl) return

    const selection = editor.selection
    if (selection && !editor.api.isCollapsed()) {
      const selectedText = editor.api.string(selection)
      if (selectedText && selectedText.length > 0) {
        e.preventDefault()
        e.stopPropagation()

        // Limpa o fragmento selecionado para evitar duplicação do texto ou colar URL bruta
        editor.tf.deleteFragment()

        // Desembrulha links existentes no local da seleção
        editor.tf.unwrapNodes({ match: { type: KEYS.a } })

        // Insere o hiperlink com o texto original da seleção
        editor.tf.insertNodes({
          type: KEYS.a,
          url: pastedText,
          children: [{ text: selectedText }],
        })
      }
    }
  }

  return (
    <Plate editor={editor} onChange={({ value }) => scheduleSave(value)}>
      <FloatingToolbar />
      <PlateContent
        onClick={handleEditorClick}
        onPaste={handlePaste}
        className="min-h-[60vh] text-body-lg text-foreground outline-none pb-32"
        placeholder='Escreva algo, ou tecle "/" para comandos…'
      />
    </Plate>
  )
}

export { PageEditor }
