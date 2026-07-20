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
  PaletteIcon,
  StrikethroughIcon,
  UnderlineIcon,
} from 'lucide-react'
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
      className="absolute top-full left-0 z-50 mt-1 w-56 rounded-md border border-border bg-popover p-3 shadow-[0_16px_40px_0_rgba(0,0,0,0.35)]"
      onMouseDown={(event) => event.preventDefault()}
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

function FloatingToolbar() {
  const editorId = useEditorId()
  const focusedEditorId = useEventEditorValue('focus')
  const [colorOpen, setColorOpen] = useState(false)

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
    return null
  }

  return (
    <div
      ref={floatingRef}
      {...floatingProps}
      className="z-50 flex items-center gap-0.5 rounded-md border border-border bg-popover p-1 shadow-[0_16px_40px_0_rgba(0,0,0,0.35)]"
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
          aria-label="Cor do texto"
          aria-expanded={colorOpen}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setColorOpen((open) => !open)}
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
