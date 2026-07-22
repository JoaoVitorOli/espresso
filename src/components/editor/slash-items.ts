import { KEYS } from 'platejs'
import type { TElement } from 'platejs'
import type { PlateEditor } from 'platejs/react'
import { insertCodeBlock } from '@platejs/code-block'
import { toggleBulletedList, toggleNumberedList } from '@platejs/list-classic'
import { openNextToggles } from '@platejs/toggle/react'
import {
  CodeIcon,
  FileIcon,
  FileVideoIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ImageIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  Music2Icon,
  PilcrowIcon,
  SquareChevronRightIcon,
  MinusIcon,
  TextQuoteIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { pickAttachment } from '@/utils/attachments'
import type { AttachmentKind } from '@/utils/attachments'

type SlashItem = {
  icon: React.ComponentType<{ className?: string }>
  keywords: string
  label: string
  onSelect: (editor: PlateEditor) => void
}

type SlashGroup = {
  items: SlashItem[]
  label: string
}

function insertVoidBlock(editor: PlateEditor, node: TElement) {
  const { selection } = editor
  const topLevelIndex = selection
    ? (editor.api.end(selection)?.path[0] ?? editor.children.length - 1)
    : editor.children.length - 1
  const topLevelNode = editor.api.node<TElement>([topLevelIndex])?.[0]
  const indent = topLevelNode?.indent

  const insertAt = [topLevelIndex + 1]
  editor.tf.insertNodes(
    { ...node, ...(indent ? { indent } : {}) },
    { at: insertAt, select: true },
  )
  editor.tf.insertNodes(
    { type: KEYS.p, children: [{ text: '' }], ...(indent ? { indent } : {}) },
    { at: [insertAt[0] + 1], select: true },
  )
}

async function insertAttachment(editor: PlateEditor, kind: AttachmentKind) {
  const result = await pickAttachment(kind)
  if (!result) return
  if (result.error || !result.url) {
    toast.error('Não foi possível anexar', { description: result.error })
    return
  }

  const typeByKind: Record<AttachmentKind, string> = {
    audio: KEYS.audio,
    file: KEYS.file,
    image: KEYS.img,
    video: KEYS.video,
  }

  editor.tf.focus()
  insertVoidBlock(editor, {
    type: typeByKind[kind],
    url: result.url,
    name: result.name,
    children: [{ text: '' }],
  })
}

const SLASH_GROUPS: SlashGroup[] = [
  {
    label: 'Blocos básicos',
    items: [
      {
        icon: PilcrowIcon,
        label: 'Texto',
        keywords: 'texto paragrafo paragraph text p',
        onSelect: (editor) => editor.tf.toggleBlock(KEYS.p),
      },
      {
        icon: Heading1Icon,
        label: 'Título 1',
        keywords: 'titulo heading h1',
        onSelect: (editor) => editor.tf.toggleBlock('h1'),
      },
      {
        icon: Heading2Icon,
        label: 'Título 2',
        keywords: 'titulo heading h2 subtitulo',
        onSelect: (editor) => editor.tf.toggleBlock('h2'),
      },
      {
        icon: Heading3Icon,
        label: 'Título 3',
        keywords: 'titulo heading h3',
        onSelect: (editor) => editor.tf.toggleBlock('h3'),
      },
      {
        icon: ListIcon,
        label: 'Lista com marcadores',
        keywords: 'lista bullet ul marcadores',
        onSelect: (editor) => toggleBulletedList(editor),
      },
      {
        icon: ListOrderedIcon,
        label: 'Lista numerada',
        keywords: 'lista numerada ordered ol numeros',
        onSelect: (editor) => toggleNumberedList(editor),
      },
      {
        icon: ListTodoIcon,
        label: 'Lista de tarefas',
        keywords: 'tarefa todo checkbox check',
        onSelect: (editor) => editor.tf.toggleBlock(KEYS.listTodoClassic),
      },
      {
        icon: SquareChevronRightIcon,
        label: 'Toggle',
        keywords: 'toggle recolher expandir collapse',
        onSelect: (editor) => {
          openNextToggles(editor)
          editor.tf.toggleBlock(KEYS.toggle)
        },
      },
      {
        icon: TextQuoteIcon,
        label: 'Citação',
        keywords: 'citacao quote blockquote',
        onSelect: (editor) => editor.tf.toggleBlock(KEYS.blockquote),
      },
      {
        icon: CodeIcon,
        label: 'Código',
        keywords: 'codigo code snippet block',
        onSelect: (editor) => insertCodeBlock(editor),
      },
      {
        icon: MinusIcon,
        label: 'Divisor',
        keywords: 'divisor divider hr linha separador',
        onSelect: (editor) =>
          insertVoidBlock(editor, { type: KEYS.hr, children: [{ text: '' }] }),
      },
    ],
  },
  {
    label: 'Mídia',
    items: [
      {
        icon: ImageIcon,
        label: 'Imagem',
        keywords: 'imagem image foto picture png jpg',
        onSelect: (editor) => void insertAttachment(editor, 'image'),
      },
      {
        icon: FileIcon,
        label: 'Arquivo',
        keywords: 'arquivo file pdf txt epub anexo',
        onSelect: (editor) => void insertAttachment(editor, 'file'),
      },
      {
        icon: FileVideoIcon,
        label: 'Vídeo',
        keywords: 'video mp4 filme',
        onSelect: (editor) => void insertAttachment(editor, 'video'),
      },
      {
        icon: Music2Icon,
        label: 'Áudio',
        keywords: 'audio som musica mp3',
        onSelect: (editor) => void insertAttachment(editor, 'audio'),
      },
    ],
  },
]

export { SLASH_GROUPS }
export type { SlashGroup, SlashItem }
