import { useState } from 'react'
import {
  flip,
  offset,
  shift,
  useFloatingToolbar,
  useFloatingToolbarState,
} from '@platejs/floating'
import {
  BoldIcon,
  CodeIcon,
  ItalicIcon,
  LinkIcon,
  PaletteIcon,
  StrikethroughIcon,
  UnderlineIcon,
} from 'lucide-react'
import type { TElement } from 'platejs'
import { KEYS } from 'platejs'
import {
  useEditorId,
  useEditorRef,
  useEditorSelector,
  useEventEditorValue,
} from 'platejs/react'

import { cn } from '@/lib/utils'

const TEXT_COLORS = [
  { label: 'Cinza', value: '#9ca3af' },
  { label: 'Vermelho', value: '#f87171' },
  { label: 'Laranja', value: '#fb923c' },
  { label: 'Amarelo', value: '#facc15' },
  { label: 'Verde', value: '#4ade80' },
  { label: 'Azul', value: '#60a5fa' },
  { label: 'Roxo', value: '#c084fc' },
  { label: 'Rosa', value: '#f472b6' },
  { label: 'Lima', value: '#ccff00' },
]

const MARKS = [
  { icon: BoldIcon, key: KEYS.bold, label: 'Negrito' },
  { icon: ItalicIcon, key: KEYS.italic, label: 'Itálico' },
  { icon: UnderlineIcon, key: KEYS.underline, label: 'Sublinhado' },
  { icon: StrikethroughIcon, key: KEYS.strikethrough, label: 'Tachado' },
  { icon: CodeIcon, key: KEYS.code, label: 'Código' },
]

function MarkButton({
  icon: Icon,
  label,
  markKey,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  markKey: string
}) {
  const editor = useEditorRef()
  const active = useEditorSelector(
    (state) => !!state.api.marks()?.[markKey],
    [markKey],
  )

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        editor.tf.toggleMark(markKey)
        editor.tf.focus()
      }}
      className={cn(
        'flex size-8 items-center justify-center rounded-md transition-colors duration-150',
        active
          ? 'bg-primary text-primary-foreground'
          : 'text-foreground hover:bg-surface-container-highest',
      )}
    >
      <Icon className="size-4" />
    </button>
  )
}

function ColorPicker({ onDone }: { onDone: () => void }) {
  const editor = useEditorRef()
  const currentColor = useEditorSelector(
    (state) => state.api.marks()?.[KEYS.color] as string | undefined,
    [],
  )

  function applyColor(value: string) {
    editor.tf.addMarks({ [KEYS.color]: value })
    editor.tf.focus()
    onDone()
  }

  function clearColor() {
    editor.tf.removeMarks(KEYS.color)
    editor.tf.focus()
    onDone()
  }

  return (
    <div
      className="absolute top-full left-0 z-50 mt-1 w-56 rounded-md border border-border bg-popover p-3 shadow-[0_16px_40px_0_rgba(0,0,0,0.35)] animate-in fade-in-0 zoom-in-95 duration-150"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="grid grid-cols-5 gap-1.5">
        {TEXT_COLORS.map((color) => (
          <button
            key={color.value}
            type="button"
            aria-label={color.label}
            onClick={() => applyColor(color.value)}
            className={cn(
              'flex size-8 items-center justify-center rounded-full transition-transform duration-150 hover:scale-110',
              currentColor === color.value && 'ring-2 ring-ring',
            )}
          >
            <span
              className="size-5 rounded-full"
              style={{ backgroundColor: color.value }}
            />
          </button>
        ))}
        <label
          aria-label="Cor personalizada"
          className="relative flex size-8 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-110"
        >
          <span className="size-5 rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" />
          <input
            type="color"
            value={currentColor ?? '#ffffff'}
            onChange={(event) => applyColor(event.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      </div>
      <button
        type="button"
        onClick={clearColor}
        className="mt-2 w-full rounded-full px-3 py-1.5 text-label-md text-muted-foreground transition-colors duration-150 hover:bg-surface-container-highest hover:text-foreground"
      >
        Remover cor
      </button>
    </div>
  )
}

function LinkPicker({ onDone }: { onDone: () => void }) {
  const editor = useEditorRef()

  const selectedText = useEditorSelector((state) => {
    if (!state.selection) return ''
    return state.api.string(state.selection)
  }, [])

  const existingLinkNode = useEditorSelector((state) => {
    const entry = state.api.node<TElement>({ match: { type: KEYS.a } })
    return entry?.[0] as { url?: string } | undefined
  }, [])

  const [text, setText] = useState(selectedText)
  const [url, setUrl] = useState(existingLinkNode?.url ?? '')

  function handleApply() {
    if (!url.trim()) return

    const formattedUrl = /^https?:\/\//i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`

    const linkText = text.trim() || formattedUrl

    if (!editor.api.isCollapsed()) {
      editor.tf.deleteFragment()
    }

    editor.tf.unwrapNodes({ match: { type: KEYS.a } })

    editor.tf.insertNodes({
      type: KEYS.a,
      url: formattedUrl,
      children: [{ text: linkText }],
    })

    editor.tf.focus()
    onDone()
  }

  function handleRemove() {
    editor.tf.unwrapNodes({ match: { type: KEYS.a } })
    editor.tf.focus()
    onDone()
  }

  return (
    <div
      className="absolute top-full left-0 z-50 mt-1 flex w-72 flex-col gap-2.5 rounded-md border border-border bg-popover p-3 shadow-[0_16px_40px_0_rgba(0,0,0,0.35)] animate-in fade-in-0 zoom-in-95 duration-150"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex flex-col gap-1">
        <label className="text-label-sm font-semibold text-muted-foreground">
          Texto
        </label>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Texto do link"
          className="rounded-md border border-border bg-surface-container-lowest px-2.5 py-1.5 text-label-md text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-label-sm font-semibold text-muted-foreground">
          URL
        </label>
        <input
          type="text"
          autoFocus
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://exemplo.com"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleApply()
            }
          }}
          className="rounded-md border border-border bg-surface-container-lowest px-2.5 py-1.5 text-label-md text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        {existingLinkNode ? (
          <button
            type="button"
            onClick={handleRemove}
            className="rounded-md px-2.5 py-1 text-label-sm text-destructive hover:bg-destructive/10"
          >
            Remover
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handleApply}
          className="rounded-md bg-primary px-3 py-1.5 text-label-sm font-semibold text-primary-foreground hover:brightness-110 active:brightness-90"
        >
          Aplicar
        </button>
      </div>
    </div>
  )
}

function FloatingToolbar() {
  const editorId = useEditorId()
  const focusedEditorId = useEventEditorValue('focus')
  const [colorOpen, setColorOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)

  const hasLinkNode = useEditorSelector(
    (state) => !!state.api.node({ match: { type: KEYS.a } }),
    [],
  )

  const state = useFloatingToolbarState({
    editorId,
    focusedEditorId,
    floatingOptions: {
      placement: 'top',
      middleware: [offset(8), flip(), shift({ padding: 8 })],
    },
  })
  const { hidden, props: floatingProps, ref: floatingRef } = useFloatingToolbar(state)

  if (hidden) {
    if (colorOpen) setColorOpen(false)
    if (linkOpen) setLinkOpen(false)
    return null
  }

  return (
    <div
      ref={floatingRef}
      {...floatingProps}
      className="z-50 flex items-center gap-0.5 rounded-md border border-border bg-popover p-1 shadow-[0_16px_40px_0_rgba(0,0,0,0.35)] animate-in fade-in-0 zoom-in-95 duration-150"
    >
      {MARKS.map((mark) => (
        <MarkButton
          key={mark.key}
          icon={mark.icon}
          label={mark.label}
          markKey={mark.key}
        />
      ))}
      <div className="relative">
        <button
          type="button"
          aria-label="Link"
          aria-expanded={linkOpen}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setLinkOpen((open) => !open)
            if (colorOpen) setColorOpen(false)
          }}
          className={cn(
            'flex size-8 items-center justify-center rounded-md transition-colors duration-150',
            linkOpen || hasLinkNode
              ? 'bg-primary text-primary-foreground'
              : 'text-foreground hover:bg-surface-container-highest',
          )}
        >
          <LinkIcon className="size-4" />
        </button>
        {linkOpen && <LinkPicker onDone={() => setLinkOpen(false)} />}
      </div>
      <div className="relative">
        <button
          type="button"
          aria-label="Cor do texto"
          aria-expanded={colorOpen}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setColorOpen((open) => !open)
            if (linkOpen) setLinkOpen(false)
          }}
          className={cn(
            'flex size-8 items-center justify-center rounded-md transition-colors duration-150',
            colorOpen
              ? 'bg-surface-container-highest text-foreground'
              : 'text-foreground hover:bg-surface-container-highest',
          )}
        >
          <PaletteIcon className="size-4" />
        </button>
        {colorOpen && <ColorPicker onDone={() => setColorOpen(false)} />}
      </div>
    </div>
  )
}

export { FloatingToolbar }
