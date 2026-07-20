import { useEffect, useRef } from 'react'
import type { Value } from 'platejs'
import { Plate, PlateContent, usePlateEditor } from 'platejs/react'

import { parseEditorValue } from '@/lib/editor-content'
import { savePageContent } from '@/lib/workspace-store'

import { editorKit } from './editor-kit'
import { FloatingToolbar } from './floating-toolbar'

const AUTOSAVE_DEBOUNCE_MS = 800

function useAutosave(pageId: string) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      if (pendingRef.current !== null) {
        void savePageContent(pageId, pendingRef.current)
      }
    }
  }, [pageId])

  return (value: Value) => {
    pendingRef.current = JSON.stringify(value)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      if (pendingRef.current !== null) {
        void savePageContent(pageId, pendingRef.current)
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

  return (
    <Plate editor={editor} onChange={({ value }) => scheduleSave(value)}>
      <FloatingToolbar />
      <PlateContent
        className="min-h-[60vh] text-body-lg text-foreground outline-none"
        placeholder='Escreva algo, ou tecle "/" para comandos…'
      />
    </Plate>
  )
}

export { PageEditor }
