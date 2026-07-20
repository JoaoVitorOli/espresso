import { ChevronDownIcon } from 'lucide-react'
import type { TElement } from 'platejs'
import type { PlateElementProps } from 'platejs/react'
import { PlateElement, useEditorRef } from 'platejs/react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const CODE_LANGUAGES: { label: string; value: string }[] = [
  { label: 'Texto simples', value: 'plaintext' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'Python', value: 'python' },
  { label: 'Rust', value: 'rust' },
  { label: 'Go', value: 'go' },
  { label: 'Java', value: 'java' },
  { label: 'C', value: 'c' },
  { label: 'C++', value: 'cpp' },
  { label: 'HTML', value: 'html' },
  { label: 'CSS', value: 'css' },
  { label: 'JSON', value: 'json' },
  { label: 'SQL', value: 'sql' },
  { label: 'Shell', value: 'bash' },
  { label: 'Markdown', value: 'markdown' },
]

type TCodeBlockElement = TElement & { lang?: string }

function CodeLanguagePicker({
  lang,
  onChange,
}: {
  lang: string
  onChange: (value: string) => void
}) {
  const current = CODE_LANGUAGES.find((language) => language.value === lang)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1 rounded-sm bg-surface-container-high px-2 py-1 text-label-sm text-muted-foreground transition-colors duration-150 hover:bg-surface-container-highest hover:text-foreground"
        >
          {current?.label ?? 'Texto simples'}
          <ChevronDownIcon className="size-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-64 overflow-y-auto">
        {CODE_LANGUAGES.map((language) => (
          <DropdownMenuItem
            key={language.value}
            onSelect={() => onChange(language.value)}
          >
            {language.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function CodeBlockElement(props: PlateElementProps<TCodeBlockElement>) {
  const editor = useEditorRef()

  function handleKeyDown(e: React.KeyboardEvent) {
    if (
      (e.key === 'Enter' && (e.metaKey || e.ctrlKey || e.shiftKey)) ||
      e.key === 'Escape'
    ) {
      e.preventDefault()
      const nextIndex = props.path[0] + 1
      editor.tf.insertNodes(
        { type: 'p', children: [{ text: '' }] },
        { at: [nextIndex], select: true },
      )
    }
  }

  return (
    <div onKeyDown={handleKeyDown}>
      <PlateElement
        {...props}
        as="pre"
        className="group relative my-3 overflow-x-auto rounded-md bg-surface-container-lowest p-4 font-mono text-label-md break-words whitespace-pre-wrap text-foreground"
      >
        <div
          contentEditable={false}
          className="mb-2 flex items-center justify-between border-b border-border/30 pb-2 select-none"
        >
          <span className="text-label-sm font-semibold text-muted-foreground">
            Código
          </span>
          <CodeLanguagePicker
            lang={props.element.lang ?? 'plaintext'}
            onChange={(value) =>
              editor.tf.setNodes({ lang: value }, { at: props.path })
            }
          />
        </div>
        {props.children}
      </PlateElement>
    </div>
  )
}

function CodeLineElement(props: PlateElementProps) {
  return <PlateElement {...props}>{props.children}</PlateElement>
}

export { CodeBlockElement, CodeLineElement }
